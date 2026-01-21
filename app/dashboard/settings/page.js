"use client";

import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import { motion } from "framer-motion";
import { User, Mail, Lock, Save, LogOut, Palette, Building2, Image as ImageIcon, CheckCircle, Loader, Package, Trash2, AlertTriangle } from "lucide-react";
import { compressImage } from "@/lib/compressImage";
import { toast } from "sonner";

import { hasFeatureAccess } from "@/lib/planRestrictions";

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [userPlan, setUserPlan] = useState('free');
  
  const [updateData, setUpdateData] = useState({
    name: '',
    shopName: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    lowStockThreshold: 20
  });

  const [branding, setBranding] = useState({
    businessName: '',
    logo: '',
    primaryColor: '#2563eb'
  });

  useEffect(() => {
    setIsMounted(true);
    const { getUserData } = require('@/lib/userStorage');
    const localData = getUserData();
    // Prioritize local storage plan, fallback to session
    setUserPlan(localData?.plan || session?.user?.plan || 'free');

    if (localData) {
      setUpdateData(prev => ({ 
        ...prev, 
        name: localData.name || '',
        shopName: localData.shopName || '',
        lowStockThreshold: localData.lowStockThreshold || 20
      }));
      setBranding({
        businessName: localData.branding?.businessName || '',
        logo: localData.branding?.logo || '',
        primaryColor: localData.branding?.primaryColor || '#2563eb'
      });
    } else if (session?.user) {
        setUpdateData(prev => ({ 
          ...prev, 
          name: session.user.name || '',
          shopName: session.user.shopName || '',
          lowStockThreshold: session.user.lowStockThreshold || 20
        }));
        if (session.user.branding) {
            setBranding({
              businessName: session.user.branding.businessName || '',
              logo: session.user.branding.logo || '',
              primaryColor: session.user.branding.primaryColor || '#2563eb'
            });
        }
    }
  }, [session]);

  const isPro = userPlan === 'pro'; // Keep isPro for generic UI elements but use hasFeatureAccess for features

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: updateData.name,
          shopName: updateData.shopName,
          lowStockThreshold: updateData.lowStockThreshold
        })
      });

      const data = await res.json();

      if (res.ok) {
        const { saveUserData, getUserData } = require('@/lib/userStorage');
        const currentUserData = getUserData();
        saveUserData({ ...currentUserData, ...data.user });
        
        await update({
          ...session,
          user: {
            ...session.user,
            name: data.user.name,
            shopName: data.user.shopName
          }
        });
        toast.success('Profile updated successfully!');
      } else {
        toast.error(data.error || 'Failed to update profile');
      }
    } catch (error) {
      toast.error('Error updating profile');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBranding = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/user/branding', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(branding)
      });
      const data = await res.json();
      if (res.ok) {
        const { saveUserData, getUserData } = require('@/lib/userStorage');
        const currentUserData = getUserData();
        saveUserData({ ...currentUserData, branding: data.branding });

        await update({ 
          ...session, 
          user: { ...session.user, branding: data.branding } 
        });
        toast.success('Branding updated successfully!');
      } else {
        toast.error(data.error || 'Failed to update branding');
      }
    } catch (error) {
      toast.error('Error updating branding');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    
    // Compress image before upload
    let uploadFile = file;
    try {
      uploadFile = await compressImage(file, { maxWidth: 1200, quality: 0.7 });
    } catch (err) {
      console.error('Compression failed, using original', err);
    }

    const formData = new FormData();
    formData.append('file', uploadFile);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        setBranding({ ...branding, logo: data.url });
        toast.success('Logo uploaded successfully');
      } else {
        toast.error('Upload failed');
      }
    } catch (error) {
       toast.error('Upload error');
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = async () => {
    const { clearUserData } = require('@/lib/userStorage');
    clearUserData();
    await signOut({ callbackUrl: '/login' });
  };

  const handleDeleteAccount = async () => {
    const confirmText = "DELETE MY ACCOUNT";
    const userInput = prompt(`Are you absolutely sure? This will permanently delete your account, all forms, orders, and stats. This action CANNOT be undone.\n\nType "${confirmText}" to confirm:`);
    
    if (userInput !== confirmText) {
      if (userInput !== null) toast.error("Account deletion cancelled - confirmation text didn't match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/user/delete-account', {
        method: 'DELETE'
      });

      if (res.ok) {
        toast.success('Account deleted successfully');
        handleLogout();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed to delete account');
      }
    } catch (error) {
      toast.error('Error deleting account');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="mb-8 p-6 bg-white rounded-3xl border border-slate-100 flex items-center justify-between shadow-sm">
        <div>
          <h1 className="text-3xl font-black text-slate-900 mb-1">Settings</h1>
          <p className="text-slate-500 font-medium">Manage your account and brand identity</p>
        </div>
        <div className={`px-4 py-2 rounded-2xl font-black text-xs uppercase tracking-widest ${
          (isMounted && isPro) ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-slate-100 text-slate-500'
        }`}>
          {!isMounted ? '...' : (isPro ? '👑 Pro Member' : '📦 Free Version')}
        </div>
      </div>

      <div className="grid gap-8">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           className={`bg-white rounded-[2.5rem] p-8 md:p-10 border shadow-sm relative overflow-hidden ${(isMounted && hasFeatureAccess(userPlan, 'customBranding')) ? 'border-slate-100' : 'border-slate-200 opacity-80'}`}
        >
          {isMounted && !hasFeatureAccess(userPlan, 'customBranding') && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center p-6 text-center">
               <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
                  <Palette className="w-8 h-8 text-blue-600" />
               </div>
               <h3 className="text-xl font-extrabold text-slate-900 mb-2 tracking-tight">Custom Branding is Pro</h3>
               <p className="text-slate-500 font-medium mb-6 max-w-xs">Upgrade to Pro to use your own logo, business name, and primary brand colors.</p>
               <button onClick={() => window.location.href='/dashboard/upgrade'} className="bg-blue-600 text-white font-black px-8 py-3 rounded-2xl shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
                  Upgrade Now
               </button>
            </div>
          )}

          <div className="flex items-center justify-between mb-8">
             <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                  <Palette className="w-6 h-6 text-blue-600" />
                  Custom Branding
                </h2>
                <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">Make the checkout experience yours</p>
             </div>
             {hasFeatureAccess(userPlan, 'customBranding') && (
               <button 
                  onClick={handleUpdateBranding} 
                  disabled={loading}
                  className="bg-blue-600 text-white font-black px-6 py-3 rounded-2xl shadow-xl shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? <Loader className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Branding
               </button>
             )}
          </div>

          <div className="grid md:grid-cols-2 gap-8">
             <div className="space-y-6">
                <div>
                   <label className="text-xs font-black text-slate-900 uppercase tracking-widest ml-1 mb-2 block">Business Name</label>
                   <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input 
                        type="text"
                        value={branding.businessName}
                        onChange={(e) => setBranding({...branding, businessName: e.target.value})}
                        className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-slate-900 transition-all"
                        placeholder="e.g. Acme Clothing"
                      />
                   </div>
                </div>

                <div>
                   <label className="text-xs font-black text-slate-900 uppercase tracking-widest ml-1 mb-2 block">Primary Brand Color</label>
                   <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl border-2 border-slate-100 flex-shrink-0 relative overflow-hidden">
                         <input 
                            type="color"
                            value={branding.primaryColor}
                            onChange={(e) => setBranding({...branding, primaryColor: e.target.value})}
                            className="absolute inset-0 w-[200%] h-[200%] -translate-x-1/4 -translate-y-1/4 cursor-pointer"
                         />
                      </div>
                      <input 
                        type="text"
                        value={branding.primaryColor}
                        onChange={(e) => setBranding({...branding, primaryColor: e.target.value})}
                        className="flex-1 px-6 py-4 bg-slate-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-slate-900 font-mono transition-all"
                      />
                   </div>
                </div>
             </div>

             <div>
                <label className="text-xs font-black text-slate-900 uppercase tracking-widest ml-1 mb-2 block">Business Logo</label>
                <div className="relative group aspect-video rounded-3xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-6 transition-all hover:border-blue-300">
                   {branding.logo ? (
                     <div className="relative w-full h-full flex items-center justify-center">
                        <img src={branding.logo} alt="Logo" className="max-h-full max-w-full object-contain" />
                        <button onClick={() => setBranding({...branding, logo: ''})} className="absolute top-0 right-0 p-2 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-all">
                           <LogOut className="w-4 h-4 rotate-180" />
                        </button>
                     </div>
                   ) : (
                     <label className="cursor-pointer flex flex-col items-center gap-3">
                        <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center text-slate-400 group-hover:text-blue-600 transition-colors">
                           {uploading ? <Loader className="w-6 h-6 animate-spin" /> : <ImageIcon className="w-6 h-6" />}
                        </div>
                        <span className="text-sm font-bold text-slate-500">Click to upload logo</span>
                        <input type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} disabled={uploading}/>
                     </label>
                   )}
                </div>
                <p className="text-[10px] font-bold text-slate-400 mt-4 text-center">Transparent PNG or SVG recommended, Max 2MB</p>
             </div>
          </div>
        </motion.div>

        {/* Profile Information */}
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ delay: 0.1 }}
           className="bg-white rounded-[2.5rem] p-8 md:p-10 border border-slate-100 shadow-sm"
        >
          <div className="flex items-center justify-between mb-8">
             <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                <User className="w-6 h-6 text-blue-600" />
                Profile Details
             </h2>
             <button onClick={handleUpdateProfile} className="bg-slate-900 text-white font-black px-6 py-3 rounded-2xl active:scale-95 transition-all flex items-center gap-2">
                <Save className="w-4 h-4" />
                Update Profile
             </button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
             <div>
                <label className="text-xs font-black text-slate-900 uppercase tracking-widest ml-1 mb-2 block">Full Name</label>
                <div className="relative">
                   <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                   <input 
                      type="text"
                      value={updateData.name}
                      onChange={(e) => setUpdateData({ ...updateData, name: e.target.value })}
                      className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-slate-900 transition-all"
                   />
                </div>
             </div>
             <div>
                <label className="text-xs font-black text-slate-900 uppercase tracking-widest ml-1 mb-2 block">Email Address</label>
                <div className="relative">
                   <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                   <input 
                      type="email"
                      value={session?.user?.email || ''}
                      disabled
                      className="w-full pl-12 pr-6 py-4 bg-slate-100 border-2 border-transparent rounded-2xl font-bold text-slate-400 italic"
                   />
                </div>
             </div>
             <div>
                <label className="text-xs font-black text-slate-900 uppercase tracking-widest ml-1 mb-2 block">Unique Shop Name</label>
                <div className="relative">
                   <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">@</span>
                   <input 
                      type="text"
                      value={updateData.shopName}
                      onChange={(e) => setUpdateData({ ...updateData, shopName: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                      className="w-full pl-10 pr-6 py-4 bg-slate-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-blue-600 transition-all font-mono"
                      placeholder="my-shop-name"
                   />
                </div>
                 <p className="text-[10px] text-slate-400 mt-2 ml-1 font-medium">Your public URL: OrderShohoj.com/<span className="text-blue-600 font-bold">{updateData.shopName || 'shop-name'}</span>/order/...</p>
             </div>
             <div>
                <label className="text-xs font-black text-slate-900 uppercase tracking-widest ml-1 mb-2 block">Stock Alert Threshold</label>
                <div className="relative">
                   <Package className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                   <input 
                      type="number"
                      value={updateData.lowStockThreshold}
                      onChange={(e) => setUpdateData({ ...updateData, lowStockThreshold: e.target.value })}
                      className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold text-slate-900 transition-all"
                      placeholder="Alert when stock <= ?"
                   />
                </div>
                <p className="text-[10px] text-slate-400 mt-2 ml-1 font-medium">Get alerted when any form's stock reaches this value or below.</p>
             </div>
          </div>
        </motion.div>

        {/* Logout Section */}
        <div className="flex justify-between items-center p-8 bg-red-50 rounded-[2rem] border border-red-100">
           <div>
              <h3 className="font-extrabold text-red-900">Finish Session</h3>
              <p className="text-red-600/60 text-sm font-medium">Log out from your current device.</p>
           </div>
           <button onClick={handleLogout} className="bg-red-600 text-white font-black px-8 py-3 rounded-2xl shadow-xl shadow-red-500/20 active:scale-95 transition-all flex items-center gap-2">
              <LogOut className="w-5 h-5" />
              Sign Out
           </button>
        </div>

        {/* Danger Zone */}
        <div className="p-8 bg-slate-50 rounded-[2rem] border border-slate-200 mt-4 overflow-hidden relative">
           <div className="absolute top-0 right-0 p-8 opacity-5">
              <AlertTriangle className="w-24 h-24" />
           </div>
           <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div>
                 <h3 className="font-extrabold text-slate-900 flex items-center gap-2">
                    <Trash2 className="w-5 h-5 text-red-600" />
                    Danger Zone
                 </h3>
                 <p className="text-slate-500 text-sm font-medium mt-1">Permanently delete your account and all associated data.</p>
                 <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest mt-2 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Warning: This action is permanent and irreversible
                 </p>
              </div>
              <button 
                onClick={handleDeleteAccount} 
                disabled={loading}
                className="bg-white border-2 border-red-100 text-red-600 hover:bg-red-600 hover:text-white font-black px-8 py-3 rounded-2xl active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                 {loading ? <Loader className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                 Delete My Account
              </button>
           </div>
        </div>
      </div>
    </div>
  );
}

