"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, BarChart3, ShieldCheck, Lock, LogOut, UserCheck, UserX, ExternalLink, Search } from "lucide-react";
import { toast } from "sonner";

export default function AdminPanel() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      if (res.ok) {
        setIsLoggedIn(true);
        fetchUsers();
        toast.success('Admin login successful');
      } else {
        toast.error('Incorrect password');
      }
    } catch (error) {
      toast.error('Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users);
      }
    } catch (error) {
       console.error('Failed to fetch users');
    }
  };

  const togglePro = async (userId, currentPlan) => {
    const newPlan = currentPlan === 'pro' ? 'free' : 'pro';
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, plan: newPlan })
      });
      if (res.ok) {
        setUsers(users.map(u => u._id === userId ? { ...u, plan: newPlan } : u));
        toast.success(`User updated to ${newPlan} plan`);
      }
    } catch (error) {
      toast.error('Update failed');
    }
  };

  const approvePayment = async (userId) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, plan: 'pro', paymentStatus: 'approved' })
      });
      if (res.ok) {
        setUsers(users.map(u => u._id === userId ? { ...u, plan: 'pro', paymentInfo: { ...u.paymentInfo, status: 'approved' } } : u));
        toast.success('Payment approved and plan upgraded');
      }
    } catch (error) {
      toast.error('Approval failed');
    }
  };

  const filteredUsers = users.filter(u => 
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-8 rounded-[2rem] shadow-2xl border border-slate-100 max-w-md w-full">
           <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-6 mx-auto">
              <ShieldCheck className="w-8 h-8 text-blue-600" />
           </div>
           <h1 className="text-2xl font-black text-center text-slate-900 mb-2">Admin Panel</h1>
           <p className="text-center text-slate-500 mb-8 font-medium">Enter the secure password to continue</p>
           
           <form onSubmit={handleLogin} className="space-y-4">
              <div className="relative">
                 <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                 <input 
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-transparent focus:border-blue-600 focus:bg-white rounded-2xl outline-none font-bold"
                    placeholder="Password"
                    required
                 />
              </div>
              <button disabled={loading} className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
                 {loading ? "Verifying..." : "Login Admin"}
              </button>
           </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
         <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-slate-900 rounded-xl text-white">
                  <BarChart3 className="w-6 h-6" />
               </div>
               <span className="font-black text-xl tracking-tight">Sohoj<span className="text-blue-600">Admin</span></span>
            </div>
            <div className="flex items-center gap-4">
               <div className="relative hidden md:block w-64">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text"
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border-transparent border-2 focus:border-blue-600 focus:bg-white rounded-xl outline-none text-sm font-bold transition-all"
                  />
               </div>
               <button onClick={() => window.location.reload()} className="p-3 text-slate-600 hover:bg-slate-100 rounded-xl transition-all">
                  <LogOut className="w-6 h-6" />
               </button>
            </div>
         </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
         <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
               <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Total Users</p>
               <p className="text-3xl font-black text-slate-900">{users.length}</p>
            </div>
            <div className="bg-blue-600 p-6 rounded-3xl border border-blue-500 shadow-xl shadow-blue-500/10">
               <p className="text-xs font-black text-white/60 uppercase tracking-widest mb-2 text-white">Pro Users</p>
               <p className="text-3xl font-black text-white">{users.filter(u => u.plan === 'pro').length}</p>
            </div>
            <div className="bg-orange-600 p-6 rounded-3xl border border-orange-500 shadow-xl shadow-orange-500/10">
               <p className="text-xs font-black text-white/60 uppercase tracking-widest mb-2">Pending Upgrades</p>
               <p className="text-3xl font-black text-white">{users.filter(u => u.paymentInfo?.status === 'pending' && u.paymentInfo?.trxId).length}</p>
            </div>
         </div>

         <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
               <table className="w-full text-left border-collapse">
                  <thead>
                     <tr className="bg-slate-50/50">
                        <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest">User Details</th>
                        <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-center">Plan</th>
                        <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-center">Stats</th>
                        <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-center">Payment Info</th>
                        <th className="px-8 py-5 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                     {filteredUsers.map((user) => (
                        <tr key={user._id} className="hover:bg-slate-50/30 transition-colors">
                           <td className="px-8 py-6">
                              <div className="flex items-center gap-4">
                                 <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-900 font-black text-lg">
                                    {user.name?.[0]}
                                 </div>
                                 <div>
                                    <p className="font-black text-slate-900">{user.name}</p>
                                    <p className="text-xs font-bold text-slate-400">{user.email}</p>
                                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-tighter">@{user.shopName}</p>
                                 </div>
                              </div>
                           </td>
                           <td className="px-8 py-6 text-center">
                              <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                 user.plan === 'pro' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'bg-slate-100 text-slate-500'
                              }`}>
                                 {user.plan}
                              </span>
                           </td>
                           <td className="px-8 py-6">
                              <div className="flex items-center justify-center gap-6">
                                 <div className="text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase">Forms</p>
                                    <p className="font-black text-slate-900">{user.stats.forms}</p>
                                 </div>
                                 <div className="text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase">Orders</p>
                                    <p className="font-black text-slate-900">{user.stats.orders}</p>
                                 </div>
                                 <div className="text-center">
                                    <p className="text-[10px] font-black text-slate-400 uppercase">Users</p>
                                    <p className="font-black text-slate-900">{user.stats.customers}</p>
                                 </div>
                              </div>
                           </td>
                           <td className="px-8 py-6 text-center">
                              {user.paymentInfo?.trxId ? (
                                <div className="space-y-1">
                                   <p className="text-xs font-black text-blue-600">{user.paymentInfo.trxId}</p>
                                   <p className="text-[10px] font-bold text-slate-400 italic">via {user.paymentInfo.phone}</p>
                                   <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                                      user.paymentInfo.status === 'pending' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'
                                   }`}>
                                      {user.paymentInfo.status}
                                   </span>
                                </div>
                              ) : <span className="text-slate-300 text-xs">-</span>}
                           </td>
                           <td className="px-8 py-6 text-right">
                              <div className="flex items-center justify-end gap-2">
                                 {user.paymentInfo?.status === 'pending' && user.paymentInfo?.trxId && (
                                   <button 
                                      onClick={() => approvePayment(user._id)}
                                      className="p-2.5 bg-green-500 text-white rounded-xl shadow-lg shadow-green-500/20 hover:scale-105 active:scale-95 transition-all"
                                      title="Approve Upgrade"
                                    >
                                      <UserCheck className="w-5 h-5" />
                                   </button>
                                 )}
                                 <button 
                                    onClick={() => togglePro(user._id, user.plan)}
                                    className={`p-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 ${
                                       user.plan === 'pro' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                                    }`}
                                    title={user.plan === 'pro' ? "Demote to Free" : "Promote to Pro"}
                                  >
                                    {user.plan === 'pro' ? <UserX className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                                 </button>
                              </div>
                           </td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>
      </div>
    </div>
  );
}
