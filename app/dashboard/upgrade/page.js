"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Check, Zap, Shield, BarChart2, Palette, ArrowRight, ArrowLeft, Phone, CreditCard, ClipboardCheck, Sparkles, Clock, Loader } from "lucide-react";
import { SUBSCRIPTION_CONFIG } from "@/lib/subscriptionConfig";
import { toast } from "sonner";

export default function UpgradePage() {
  const { data: session } = useSession();
  const [step, setStep] = useState(1);
  const [paymentData, setPaymentData] = useState({
    phone: '',
    trxId: '',
    refCode: Math.random().toString(36).substring(7).toUpperCase()
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [subStatus, setSubStatus] = useState(null);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/user/subscription');
        const data = await res.json();
        setSubStatus(data);
      } catch (error) {
        console.error('Failed to fetch sub status');
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch('/api/user/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentData)
      });
      if (res.ok) {
        setSubmitted(true);
        toast.success('Upgrade request submitted successfully!');
      } else {
        toast.error('Failed to submit request');
      }
    } catch (error) {
      toast.error('Error submitting request');
    } finally {
      setSubmitting(false);
    }
  };

  const copyRef = () => {
    navigator.clipboard.writeText(paymentData.refCode);
    toast.success('Reference code copied!');
  };

  if (loading) {
    return (
        <div className="max-w-4xl mx-auto py-20 text-center">
            <Loader className="w-10 h-10 animate-spin mx-auto text-blue-600 mb-4" />
            <p className="text-slate-500 font-bold">Checking your status...</p>
        </div>
    );
  }

  const isAlertPeriod = subStatus?.plan === 'pro' && subStatus?.daysRemaining <= SUBSCRIPTION_CONFIG.ALERT_THRESHOLD_DAYS;

  if (subStatus?.plan === 'pro' && !isAlertPeriod) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 rounded-[3rem] p-16 text-white text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 blur-[100px] rounded-full" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/10 blur-[100px] rounded-full" />
          
          <div className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-orange-500/30">
            <Crown className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-5xl font-black mb-4 tracking-tight">You're already upgraded!</h1>
          <p className="text-blue-100 text-xl font-medium max-w-lg mx-auto leading-relaxed">
            Your Pro plan is active. You have <span className="text-yellow-400 font-black">{subStatus.daysRemaining} minutes</span> remaining in your current cycle.
          </p>
          <p className="text-blue-200/60 mt-4 text-sm font-bold uppercase tracking-widest">
            Renewal will be available in {subStatus.daysRemaining - SUBSCRIPTION_CONFIG.ALERT_THRESHOLD_DAYS} minutes
          </p>
          <div className="mt-10 flex gap-4 justify-center">
             <div className="px-6 py-3 bg-white/10 rounded-2xl border border-white/10 text-sm font-bold uppercase tracking-widest">Unlimited Everything</div>
             <div className="px-6 py-3 bg-white/10 rounded-2xl border border-white/10 text-sm font-bold uppercase tracking-widest">Active Status</div>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
         <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-8">
            <Check className="w-10 h-10 text-green-600" />
         </div>
         <h1 className="text-3xl font-black text-slate-900 mb-4">Request Received!</h1>
         <p className="text-slate-500 font-medium text-lg leading-relaxed mb-10">
            Our team will verify your transaction (<strong>{paymentData.trxId}</strong>) manually. Your account will automatically upgrade to Pro within 2-4 hours.
         </p>
         <button onClick={() => window.location.href='/dashboard'} className="px-10 py-4 bg-slate-900 text-white font-black rounded-2xl shadow-xl hover:bg-slate-800 transition-all">
            Back to Dashboard
         </button>
      </div>
    );
  }

  const proFeatures = [
    { icon: Zap, label: "Unlimited Orders", desc: "No monthly limits" },
    { icon: Crown, label: "Unlimited Forms", desc: "Create as many as you need" },
    { icon: Palette, label: "Custom Branding", desc: "Logo, colors, and invoices" },
    { icon: BarChart2, label: "Advanced Analytics", desc: "Track sales and growth" },
    { icon: Shield, label: "Priority Support", desc: "24/7 dedicated support" },
    { icon: Check, label: "10 Images per Product", desc: "High-quality galleries" }
  ];

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <div className="text-center mb-16">
        <h1 className="text-5xl font-black text-slate-900 mb-4 tracking-tight">
            {isAlertPeriod ? 'Extend Your' : 'Level Up to'} <span className="text-blue-600">Pro</span>
        </h1>
        <p className="text-xl text-slate-500 font-medium">
            {isAlertPeriod 
              ? `Your current plan expires in ${subStatus.daysRemaining} minutes. Extend now to keep your benefits!` 
              : 'Join 500+ merchants scaling their business with OrderSohoj'}
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-12 items-start">
        {/* Features Column */}
        <div className="grid grid-cols-1 gap-4">
           {proFeatures.map((f, i) => (
             <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                key={i} 
                className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6"
              >
                <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center shrink-0">
                   <f.icon className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                   <h3 className="font-black text-slate-900">{f.label}</h3>
                   <p className="text-sm font-medium text-slate-500">{f.desc}</p>
                </div>
             </motion.div>
           ))}
        </div>

        {/* Payment Flow Column */}
        <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-2xl relative">
           <div className="flex items-center justify-between mb-8">
              <div className="flex gap-2">
                 {[1, 2, 3].map(i => (
                   <div key={i} className={`h-1.5 rounded-full transition-all ${step >= i ? 'w-8 bg-blue-600' : 'w-4 bg-slate-100'}`} />
                 ))}
              </div>
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Step {step} of 3</span>
           </div>

           <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                   <div>
                      <h2 className="text-2xl font-black text-slate-900 mb-2">Connect your bKash</h2>
                      <p className="text-slate-500 font-medium">Enter the bKash number you will pay from.</p>
                   </div>
                   <div className="space-y-4">
                      <div className="relative">
                         <Phone className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                         <input 
                            type="text"
                            value={paymentData.phone}
                            onChange={(e) => setPaymentData({...paymentData, phone: e.target.value})}
                            className="w-full pl-14 pr-8 py-5 bg-slate-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-[1.5rem] outline-none font-bold text-lg"
                            placeholder="017XXXXXXXX"
                         />
                      </div>
                      <button 
                        onClick={() => paymentData.phone && setStep(2)}
                        disabled={!paymentData.phone}
                        className="w-full py-5 bg-slate-900 text-white font-black text-lg rounded-[1.5rem] shadow-xl hover:bg-slate-800 transition-all flex items-center justify-center gap-2 group disabled:opacity-50"
                      >
                         Continue <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                      </button>
                   </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-8"
                >
                   <div>
                      <h2 className="text-2xl font-black text-slate-900 mb-2">Manual Payment</h2>
                      <p className="text-slate-500 font-medium">Send payment manually to the following number.</p>
                   </div>
                   
                   <div className="p-8 bg-blue-600 rounded-[2rem] text-white space-y-6 shadow-xl shadow-blue-500/20">
                      <div className="flex justify-between items-center pb-6 border-b border-white/20">
                         <span className="text-sm font-bold opacity-60">Payable Amount</span>
                         <span className="text-3xl font-black">৳499</span>
                      </div>
                      <div className="space-y-1">
                         <span className="text-[10px] font-black uppercase tracking-widest opacity-60">bKash Personal Number</span>
                         <div className="flex justify-between items-center">
                            <span className="text-2xl font-black tracking-widest">01736-664421</span>
                            <button onClick={() => {navigator.clipboard.writeText('01736664421'); toast.success('Number copied!');}} className="p-2 bg-white/20 rounded-xl hover:bg-white/30"><Sparkles className="w-4 h-4" /></button>
                         </div>
                      </div>
                      <div className="space-y-1 bg-white/10 p-4 rounded-2xl border border-white/10">
                         <span className="text-[10px] font-black uppercase tracking-widest opacity-60 text-white">Reference Code (Important)</span>
                         <div className="flex justify-between items-center">
                            <span className="text-xl font-black text-yellow-400">{paymentData.refCode}</span>
                            <button onClick={copyRef} className="text-[10px] font-black underline uppercase">Copy</button>
                         </div>
                      </div>
                   </div>

                   <div className="flex gap-4">
                      <button onClick={() => setStep(1)} className="p-5 border-2 border-slate-100 rounded-[1.5rem] hover:bg-slate-50 transition-all">
                         <ArrowLeft className="w-6 h-6 text-slate-400" />
                      </button>
                      <button onClick={() => setStep(3)} className="flex-1 py-5 bg-slate-900 text-white font-black text-lg rounded-[1.5rem] shadow-xl hover:bg-slate-800 transition-all">
                         I've Sent Payment
                      </button>
                   </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div 
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                   <div>
                      <h2 className="text-2xl font-black text-slate-900 mb-2">Final Step</h2>
                      <p className="text-slate-500 font-medium">Verify your payment by entering the Transaction ID (TRX ID).</p>
                   </div>

                   <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="relative">
                         <CreditCard className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                         <input 
                            type="text"
                            value={paymentData.trxId}
                            onChange={(e) => setPaymentData({...paymentData, trxId: e.target.value})}
                            className="w-full pl-14 pr-8 py-5 bg-slate-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-[1.5rem] outline-none font-black text-lg placeholder:font-bold"
                            placeholder="e.g. AMK9J1V8X"
                            required
                         />
                      </div>
                      
                       <button 
                        type="submit"
                        disabled={submitting || !paymentData.trxId}
                        className="w-full py-5 bg-blue-600 text-white font-black text-lg rounded-[1.5rem] shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                      >
                         {submitting ? "Verifying..." : isAlertPeriod ? "Extend Pro Plan" : "Confirm Upgrade"}
                      </button>

                      <button type="button" onClick={() => setStep(2)} className="w-full text-slate-400 font-bold text-sm hover:text-slate-600 transition-colors py-2">
                         Wait, I need the details again
                      </button>
                   </form>
                </motion.div>
              )}
           </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
