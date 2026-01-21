"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Check, Sparkles, ArrowRight, Zap, Loader, Tag, AlertCircle, 
  Smartphone, QrCode, CreditCard, Copy, ChevronLeft, Clock
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { UPGRADE_HIDDEN_MS } from "@/lib/planRestrictions";

export default function UpgradePage() {
  const { data: session, update } = useSession();
  const router = useRouter();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [userPlanData, setUserPlanData] = useState(null);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [rejectedRequest, setRejectedRequest] = useState(null);
  const [inCooldown, setInCooldown] = useState(false);
  
  const [couponCode, setCouponCode] = useState("");
  const [couponValid, setCouponValid] = useState(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  
  const [paymentData, setPaymentData] = useState({
    phone: "",
    trxId: "",
    refCode: ""
  });

  const basePrice = 499;
  const finalPrice = Math.max(0, basePrice - couponDiscount);
  const isPro = userPlanData?.plan === 'pro';

  const fetchUserPlanData = async () => {
    try {
      const res = await fetch('/api/user/plan-status');
      if (res.ok) {
        const data = await res.json();
        setUserPlanData(data);
        return data;
      }
    } catch (error) {
      console.error('Failed to fetch plan data');
    }
    return null;
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [planRes, statusRes] = await Promise.all([
          fetchUserPlanData(),
          fetch('/api/upgrade')
        ]);

        if (planRes) {
          const planData = planRes;
          if (planData?.plan === 'pro' && planData?.planStartedAt) {
            const elapsed = Date.now() - new Date(planData.planStartedAt).getTime();
            if (elapsed < UPGRADE_HIDDEN_MS) {
              setInCooldown(true);
            }
          }
        }

        if (statusRes.ok) {
          const statusData = await statusRes.json();
          if (statusData.hasRequest && statusData.status === 'pending') {
            setPendingRequest(statusData);
          } else if (statusData.hasRequest && statusData.status === 'rejected') {
            setRejectedRequest(statusData);
          }
        }
      } catch (error) {
        console.error('Init error:', error);
      } finally {
        setLoading(false);
      }
    };
    init();

    // Generate distinct Reference Code: OS-XXXXXX
    const r = Math.floor(100000 + Math.random() * 900000);
    setPaymentData(prev => ({ ...prev, refCode: `OS-${r}` }));
  }, []);

  useEffect(() => {
    if (userPlanData?.bkashNumber) {
      setPaymentData(prev => ({ ...prev, phone: userPlanData.bkashNumber }));
    }
  }, [userPlanData]);

  // Keep interval for real-time cooldown expiration
  useEffect(() => {
    if (userPlanData?.planStartedAt && userPlanData?.plan === 'pro') {
      const interval = setInterval(() => {
        const elapsed = Date.now() - new Date(userPlanData.planStartedAt).getTime();
        if (elapsed >= UPGRADE_HIDDEN_MS && inCooldown) {
          setInCooldown(false);
        }
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [userPlanData, inCooldown]);

  const validateCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error("Please enter a coupon code");
      return;
    }

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode })
      });

      const data = await res.json();

      if (res.ok && data.valid) {
        setCouponValid(true);
        setCouponDiscount(data.discount);
        toast.success(`Coupon applied!`);
      } else {
        setCouponValid(false);
        setCouponDiscount(0);
        toast.error(data.message || "Invalid coupon code");
      }
    } catch (error) {
      toast.error("Failed to validate coupon");
    }
  };

  const handleTransactionSubmit = async (e) => {
    e.preventDefault();
    if (!paymentData.trxId) return toast.error("Please enter the Transaction ID");

    setLoading(true);
    try {
      const res = await fetch('/api/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...paymentData,
          couponCode: couponValid ? couponCode : null,
          amount: finalPrice
        })
      });

      if (res.ok) {
        setSubmitted(true);
        setRejectedRequest(null); // Clear rejection if re-submitting
        toast.success("Request Submitted Successfully");
        // Sync user data
        fetchUserPlanData();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to submit upgrade request");
      }
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getExpiryMessage = () => {
    if (!userPlanData?.planExpiresAt) return null;
    const expiryDate = new Date(userPlanData.planExpiresAt);
    const now = new Date();
    const diff = expiryDate - now;
    if (diff <= 0) return "Your Pro plan has expired.";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `Your plan will expire in ${hours} hours and ${minutes} minutes.`;
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  // View: Cooldown (Already Upgraded recently)
  if (inCooldown) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-12 px-4 text-center">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="max-w-xl w-full bg-white rounded-3xl p-10 border border-slate-200 shadow-xl">
          <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-8">
            <Zap className="w-12 h-12 text-indigo-600 fill-indigo-600" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-4">You are already Pro!</h2>
          <p className="text-lg text-slate-600 mb-8 leading-relaxed">
            Congratulations! You are currently enjoying all Pro features. 
            <br />
            Upgrading again is not allowed at this time.
          </p>
          <Link href="/dashboard" className="inline-flex items-center gap-2 px-8 py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg">
            Go to Dashboard <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </div>
    );
  }

  // View: Pending Request
  if (pendingRequest) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-12 px-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="max-w-xl w-full bg-white rounded-3xl p-10 border border-slate-200 shadow-xl text-center">
          <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-8">
            <Clock className="w-12 h-12 text-orange-600" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-4">Request Pending</h2>
          <p className="text-lg text-slate-600 mb-8 leading-relaxed">
            Your upgrade request has already been submitted and is currently being processed.
            <br />
            <span className="font-bold text-slate-900">Your upgrade will be completed within 24 hours.</span>
          </p>
          <Link href="/dashboard" className="inline-flex items-center gap-2 px-8 py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all">
            Go to Dashboard <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-12 px-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="max-w-xl w-full bg-white rounded-3xl p-10 border border-slate-200 shadow-xl text-center">
          <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-8">
            <Check className="w-12 h-12 text-emerald-600 stroke-[3px]" />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-4">Request Submitted!</h2>
          <p className="text-lg text-slate-600 mb-8 leading-relaxed">
            Thank you for your payment. We have received your request.
            <br />
            <span className="font-bold text-slate-900">Your plan will be extended once the admin approves your request.</span>
          </p>
          <Link href="/dashboard" className="inline-flex items-center gap-2 px-8 py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all">
            Go to Dashboard <ArrowRight className="w-5 h-5" />
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-12 px-4 pb-20">
      {rejectedRequest && !submitted && (
        <div className="max-w-4xl mx-auto mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-r-2xl shadow-sm">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-red-100 rounded-xl text-red-600">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-red-900 font-black uppercase text-xs tracking-widest mb-1">Upgrade Request Rejected</h3>
                <p className="text-red-700 font-bold text-sm mb-2">
                  Admin noted: {rejectedRequest.adminNote || 'No specific reason provided.'}
                </p>
                <p className="text-red-600/70 text-xs font-medium italic">
                  Rejected at {new Date(rejectedRequest.processedAt).toLocaleString()}. You can try submitting again below.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {isPro && (
        <div className="mb-8 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-start gap-4">
            <AlertCircle className="w-6 h-6 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-black mb-2">Pro Member</h3>
              <p className="text-white/90 font-medium">{getExpiryMessage()}</p>
            </div>
          </div>
        </div>
      )}
      
      <div className="text-center mb-12">
        <h1 className="text-4xl font-black text-slate-900 mb-2">{isPro ? 'Extend Your Pro Plan' : 'Upgrade to Pro'}</h1>
        <p className="text-slate-600">Complete the payment steps to unlock or extend Pro features</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="h-fit">
           <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-8 text-white relative overflow-hidden shadow-lg sticky top-8">
              <div className="absolute top-0 right-0 p-8 opacity-10"><Sparkles className="w-32 h-32" /></div>
              <div className="relative z-10">
                 <h3 className="text-2xl font-bold mb-1">Pro Plan</h3>
                 <p className="text-emerald-100 text-sm mb-6">Premium Access</p>
                 <div className="mb-6">
                    <div className="text-4xl font-black">৳{finalPrice}</div>
                    <span className="text-emerald-100 text-sm font-medium">/month</span>
                 </div>
                 <div className="space-y-3 pt-6 border-t border-white/20">
                    {["Unlimited Orders", "Unlimited Forms", "10 Images/Form", "Stock Management", "Advanced Analytics"].map((feat, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm font-medium">
                        <Check className="w-4 h-4 text-emerald-200" /> {feat}
                      </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>

        <div className="lg:col-span-2">
           <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[500px] flex flex-col">
              <div className="bg-slate-50 border-b border-slate-100 p-6 flex items-center justify-between">
                 {[1, 2, 3].map((s) => (
                    <div key={s} className="flex flex-col items-center gap-2 relative z-10">
                       <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= s ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                          {step > s ? <Check className="w-4 h-4" /> : s}
                       </div>
                    </div>
                 ))}
              </div>

              <div className="p-8 flex-1 flex flex-col">
                 <AnimatePresence mode="wait">
                    {step === 1 && (
                      <motion.div key="1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                         <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2"><Smartphone className="w-6 h-6 text-emerald-600" /> Your Details</h2>
                         <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Your bKash Number</label>
                            <input type="tel" value={paymentData.phone} onChange={(e) => setPaymentData({...paymentData, phone: e.target.value})} placeholder="01XXXXXXXXX" className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-600 focus:outline-none font-bold text-lg" />
                         </div>
                         <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                            <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2"><Tag className="w-4 h-4" /> Coupon Code</label>
                            {/* এই কুপ্ন কুদ দিলে ইউজার ৩৯৯ টাকা ছার পাবে */}
                            <p className="text-xs text-slate-500 mb-2">কুপন কোড থাকলে আপনি ৩৯৯ টাকা ছাড় পাবেন। আপনাকে ১০০ টাকা পেমেন্ট করতে হবে।</p>
                            <div className="flex gap-2">
                              <input type="text" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} disabled={couponValid} placeholder="Enter Code" className="flex-1 px-3 py-2 border border-slate-300 rounded-lg uppercase font-bold" />
                              {!couponValid && <button onClick={validateCoupon} className="bg-slate-900 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-slate-800">Apply</button>}
                            </div>
                            {couponValid && <p className="text-xs font-bold text-emerald-600 mt-2">✓ Applied successfully</p>}
                         </div>
                      </motion.div>
                    )}

                    {step === 2 && (
                      <motion.div key="2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1 text-center">
                         <h2 className="text-xl font-bold text-slate-900 flex items-center justify-center gap-2"><QrCode className="w-6 h-6 text-emerald-600" /> Scan to Pay</h2>
                         <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100">
                            <img src="/bkashQR.jpeg" alt="bKash QR" className="w-48 h-auto mx-auto rounded-lg shadow-sm border-4 border-white mb-4" />
                            <p className="font-bold text-slate-900 text-lg mb-1">Send Money: <span className="text-emerald-700">৳৪৯৯</span></p>
                            <p className="text-slate-600 font-medium text-sm">To: <span className="font-bold text-slate-900 select-all">01788675171</span> (Personal)</p>
                         </div>
                         <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
                            <p className="text-xs font-bold text-yellow-800 uppercase tracking-widest mb-2">Required Reference</p>
                            <p className="text-xs text-slate-500 mb-2">Copy the reference code and send it to the bKash app to complete the payment.</p>
                            <div onClick={() => {navigator.clipboard.writeText(paymentData.refCode); toast.success("Copied!");}} className="bg-white border-2 border-dashed border-yellow-400 rounded-lg p-3 cursor-pointer hover:bg-yellow-50 transition-colors flex items-center justify-center gap-2 group">
                               <span className="text-xl font-black text-slate-900 font-mono">{paymentData.refCode}</span>
                               <Copy className="w-4 h-4 text-slate-400 group-hover:text-yellow-600" />
                            </div>
                         </div>
                      </motion.div>
                    )}

                    {step === 3 && (
                      <motion.div key="3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6 flex-1">
                         <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2"><CreditCard className="w-6 h-6 text-emerald-600" /> Confirm Transaction</h2>
                         <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-sm text-slate-600">
                            <div className="flex justify-between"><span>Amount:</span><span className="font-bold text-slate-900">৳{finalPrice}</span></div>
                            <div className="flex justify-between"><span>Reference:</span><span className="font-bold text-slate-900">{paymentData.refCode}</span></div>
                         </div>
                         <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Transaction ID (TrxID)</label>
                            <input type="text" value={paymentData.trxId} onChange={(e) => setPaymentData({...paymentData, trxId: e.target.value})} placeholder="Enter TrxID" className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-600 focus:outline-none font-bold text-lg" />
                         </div>
                      </motion.div>
                    )}
                 </AnimatePresence>

                 <div className="mt-8 flex gap-4 pt-6 border-t border-slate-100">
                    {step > 1 && <button onClick={() => setStep(step - 1)} className="px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors flex items-center gap-2"><ChevronLeft className="w-5 h-5" /> Back</button>}
                    {step < 3 ? (
                       <button onClick={() => {if(step === 1 && paymentData.phone.length < 11) return toast.error("Invalid phone"); setStep(step + 1);}} className="ml-auto px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all flex items-center gap-2 shadow-lg shadow-emerald-200">Next Step <ArrowRight className="w-5 h-5" /></button>
                    ) : (
                       <button onClick={handleTransactionSubmit} disabled={loading} className="ml-auto px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center gap-2 shadow-xl disabled:opacity-50">
                          {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />} Submit Request
                       </button>
                    )}
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
