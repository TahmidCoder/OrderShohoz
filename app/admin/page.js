'use client';

import { useState, useEffect, Fragment } from 'react';
import { 
  Users, FileText, TrendingUp, Search, Shield, 
  ChevronDown, ChevronUp, Zap, Check, Loader,
  Clock, XCircle, CheckCircle2, Package, Eye, ShoppingCart, 
  Sparkles, LayoutDashboard, Settings, Layers, Trash2,
  BarChart4, ArrowUpRight, Crown, Filter, ChevronRight, MoreVertical,
  Smartphone, CreditCard
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

const getTimeRemaining = (expiryDate) => {
  if (!expiryDate) return null;
  const remaining = new Date(expiryDate) - new Date();
  // if (remaining <= 0) return null;
  
  const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) return `${days}d ${hours}h left`;
  return `${hours}h ${minutes}m left`;
};

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedUser, setExpandedUser] = useState(null);
  const [updating, setUpdating] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, upgrades, maintenance
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('os_admin_auth');
    if (saved === 'tahmid') {
      setIsAdminAuthenticated(true);
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdminAuthenticated) {
      fetchStats();
    }
  }, [isAdminAuthenticated]);

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (adminPassword === 'tahmid') {
      localStorage.setItem('os_admin_auth', 'tahmid');
      setIsAdminAuthenticated(true);
      toast.success("Welcome back, Commander");
    } else {
      toast.error("Security code incorrect");
    }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/stats', {
        headers: { 'x-admin-password': 'tahmid' }
      });
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setStats(data);
    } catch (error) {
      toast.error('Failed to load system metrics');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePlan = async (userId, newPlan) => {
    if (!confirm(`Switch user to ${newPlan.toUpperCase()} plan?`)) return;
    
    setUpdating(userId);
    try {
        const res = await fetch('/api/admin/update-user', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              'x-admin-password': 'tahmid'
            },
            body: JSON.stringify({ userId, plan: newPlan })
        });
        
        if (res.ok) {
            toast.success("License updated successfully");
            fetchStats();
        } else {
            toast.error("Modification failed");
        }
    } catch (e) {
        toast.error("Network error during update");
    } finally {
        setUpdating(null);
    }
  };

  const cleanupRequests = async () => {
    if (!confirm('This will delete all duplicate and old upgrade requests, keeping only the most recent processed ones. Proceed?')) return;
    
    setLoading(true);
    try {
      const res = await fetch('/api/admin/maintenance/cleanup-requests', {
        method: 'POST',
        headers: { 'x-admin-password': 'tahmid' }
      });
      if (res.ok) {
        toast.success("Database cleanup completed");
        fetchStats();
      } else {
        toast.error("Cleanup process failed");
      }
    } catch (e) {
      toast.error("Error during maintenance");
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = stats?.users?.filter(u => 
    (u.name || '').toLowerCase().includes(search.toLowerCase()) || 
    (u.email || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.shopName || '').toLowerCase().includes(search.toLowerCase())
  ) || [];

  if (loading && !stats) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <Shield className="w-6 h-6 text-indigo-600 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 relative overflow-hidden">
        {/* Background Accents */}
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-50 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-50 blur-[120px] rounded-full"></div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-white/80 backdrop-blur-xl rounded-[2.5rem] p-12 shadow-[0_20px_50px_rgba(79,70,229,0.1)] border border-slate-200 relative z-10"
        >
          <div className="flex flex-col items-center text-center mb-10">
            <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-3xl flex items-center justify-center text-white mb-6 shadow-xl shadow-indigo-500/20">
              <Shield size={40} />
            </div>
            <h1 className="text-4xl font-black text-slate-900 mb-2 tracking-tight">Admin Portal</h1>
            <p className="text-slate-500 font-medium">Elevated privileges required</p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-6">
            <div className="relative group">
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Access Secret"
                className="w-full px-8 py-5 bg-slate-50 border border-slate-200 rounded-2xl focus:border-indigo-500 focus:bg-white focus:outline-none font-bold transition-all text-center text-slate-900 placeholder:text-slate-400 relative z-10"
                autoFocus
              />
            </div>
            <button
              type="submit"
              className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl shadow-xl shadow-indigo-600/20 active:scale-[0.98] transition-all relative overflow-hidden group"
            >
              <span className="relative z-10">Login to System</span>
            </button>
          </form>
          
          <div className="mt-10 text-center">
            <Link href="/" className="text-sm font-bold text-slate-400 hover:text-indigo-600 transition-colors">
              ← Return to Dashboard
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Sidebar Navigation */}
      <div className="fixed left-0 top-0 bottom-0 w-24 bg-white border-r border-slate-200 flex flex-col items-center py-8 z-50">
        <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white mb-12 shadow-lg shadow-indigo-600/20">
          <Shield size={24} />
        </div>
        
        <div className="flex-1 flex flex-col gap-8">
           {[
             { id: 'overview', icon: LayoutDashboard },
             { id: 'users', icon: Users },
             { id: 'upgrades', icon: Zap },
             { id: 'maintenance', icon: Settings }
           ].map((item) => (
             <button
               key={item.id}
               onClick={() => setActiveTab(item.id)}
               className={`p-4 rounded-2xl transition-all relative group ${
                 activeTab === item.id 
                 ? 'bg-indigo-50 text-indigo-600 shadow-sm' 
                 : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
               }`}
             >
               <item.icon size={26} />
               <div className="absolute left-[110%] top-1/2 -translate-y-1/2 px-3 py-1 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                 {item.id}
               </div>
             </button>
           ))}
        </div>

        <button 
          onClick={() => {
            localStorage.removeItem('os_admin_auth');
            setIsAdminAuthenticated(false);
          }}
          className="p-4 text-slate-400 hover:text-red-500 transition-colors"
        >
          <MoreVertical size={24} />
        </button>
      </div>

      <div className="pl-24">
        {/* Top Header */}
        <header className="h-24 border-b border-slate-200 bg-white/50 backdrop-blur-md sticky top-0 z-40 px-12 flex items-center justify-between">
           <div className="flex items-center gap-4">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight capitalize">{activeTab}</h2>
              <div className="h-4 w-[1px] bg-slate-200"></div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                System Operational
              </div>
           </div>

           <div className="flex items-center gap-6">
              <div className="relative group hidden md:block">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text" 
                  placeholder="Universal Search..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-slate-100 border border-transparent rounded-2xl pl-12 pr-6 py-2.5 text-sm font-medium w-64 focus:w-80 transition-all focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
              <button onClick={fetchStats} className="p-3 bg-slate-100 rounded-2xl hover:bg-slate-200 transition-all text-slate-500">
                <MoreVertical size={20} />
              </button>
           </div>
        </header>

        <main className="p-12 max-w-[1600px] mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-12">
               {/* Hero Stats */}
               <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                  {[
                    { label: 'Total Users', value: stats?.totalUsers, icon: Users, color: 'blue' },
                    { label: 'Active Forms', value: stats?.totalForms, icon: FileText, color: 'indigo' },
                    { label: 'Total Orders', value: stats?.totalOrders, icon: BarChart4, color: 'emerald' },
                    { label: 'Pro Members', value: stats?.users?.filter(u => u.plan === 'pro').length, icon: Crown, color: 'amber' }
                  ].map((stat, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="bg-white border border-slate-200 p-8 rounded-[2rem] relative overflow-hidden group hover:border-indigo-500 shadow-sm hover:shadow-xl transition-all"
                    >
                      <div className="relative z-10 flex flex-col justify-between h-full">
                         <div className="flex items-center justify-between mb-8">
                            <div className={`w-14 h-14 bg-slate-50 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all`}>
                               <stat.icon size={28} />
                            </div>
                            <ArrowUpRight className="text-slate-300 group-hover:text-indigo-600 transition-colors" />
                         </div>
                         <div>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">{stat.label}</p>
                            <h3 className="text-4xl font-black text-slate-900 tracking-tighter">{stat.value || 0}</h3>
                         </div>
                      </div>
                    </motion.div>
                  ))}
               </div>

               {/* Activity & Performance Grid */}
               <div className="grid lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 bg-white border border-slate-200 rounded-[2.5rem] p-10 shadow-sm">
                     <div className="flex items-center justify-between mb-10">
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">Top Performance</h3>
                        <Link href="/admin" className="text-xs font-black text-indigo-600 uppercase tracking-widest hover:text-indigo-700 transition-colors">Analytical View</Link>
                     </div>
                     <div className="space-y-6">
                        {stats?.popularForms?.map((form, i) => (
                          <div key={i} className="flex items-center gap-6 p-6 bg-slate-50 rounded-3xl border border-transparent hover:border-indigo-100 hover:bg-white hover:shadow-md transition-all group">
                             <div className="w-12 h-12 flex items-center justify-center font-black text-lg text-slate-400 bg-white border border-slate-200 rounded-2xl group-hover:text-indigo-600 transition-colors">
                               {i+1}
                             </div>
                             <div className="flex-1 min-w-0">
                                <h4 className="font-black text-slate-800 truncate pr-4 group-hover:text-indigo-600 transition-colors">{form.title}</h4>
                                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Provider: {form.ownerName}</div>
                             </div>
                             <div className="flex gap-8">
                                <div className="text-right">
                                   <div className="text-[10px] font-black text-slate-400 uppercase mb-1">Orders</div>
                                   <div className="text-lg font-black text-emerald-600">{form.orderCount}</div>
                                </div>
                                <div className="text-right">
                                   <div className="text-[10px] font-black text-slate-400 uppercase mb-1">Views</div>
                                   <div className="text-lg font-black text-slate-600">{form.views || 0}</div>
                                </div>
                             </div>
                          </div>
                        ))}
                     </div>
                  </div>

                  <div className="flex flex-col gap-8">
                     <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-[2.5rem] p-10 text-white relative overflow-hidden group shadow-lg shadow-indigo-200">
                        <div className="relative z-10">
                           <Layers className="w-10 h-10 mb-8 text-white/50" />
                           <h4 className="text-xs font-black uppercase tracking-[0.2em] opacity-80 mb-2">Platform Efficiency</h4>
                           <div className="text-5xl font-black mb-4">
                             {stats?.totalUsers > 0 ? (stats.totalOrders / stats.totalUsers).toFixed(1) : 0}
                           </div>
                           <p className="text-indigo-100 font-bold text-sm leading-relaxed">Average order volume per registered user across the infrastructure.</p>
                        </div>
                        <div className="absolute top-0 right-0 p-8 opacity-10 blur-xl group-hover:blur-none transition-all">
                           <BarChart4 size={120} />
                        </div>
                     </div>

                     <div className="bg-white border border-slate-200 rounded-[2.5rem] p-10 shadow-sm flex-1">
                        <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-8">User Segments</h4>
                        <div className="space-y-8">
                           {[
                             { label: 'Free Accounts', value: stats?.users?.filter(u => u.plan === 'free').length, color: 'bg-slate-200' },
                             { label: 'Pro Licenses', value: stats?.users?.filter(u => u.plan === 'pro').length, color: 'bg-indigo-600' }
                           ].map((p, i) => (
                             <div key={i}>
                                <div className="flex justify-between items-end mb-3">
                                   <span className="text-sm font-black text-slate-600">{p.label}</span>
                                   <span className="text-2xl font-black text-slate-900">{p.value}</span>
                                </div>
                                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                                   <motion.div 
                                     initial={{ width: 0 }}
                                     animate={{ width: `${stats?.totalUsers > 0 ? (p.value / stats?.totalUsers) * 100 : 0}%` }}
                                     className={`h-full ${p.color} rounded-full`}
                                   />
                                </div>
                             </div>
                           ))}
                        </div>
                     </div>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-8">
               <div className="bg-white border border-slate-200 rounded-[2.5rem] overflow-hidden shadow-sm">
                  <div className="p-10 border-b border-slate-100 flex flex-col md:flex-row gap-6 justify-between items-center bg-slate-50/50">
                     <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100">
                           <Users size={24} />
                        </div>
                        <div>
                           <h3 className="text-xl font-black text-slate-900">User Registry</h3>
                           <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{filteredUsers.length} records found</p>
                        </div>
                     </div>
                     
                     <div className="flex items-center gap-4 w-full md:w-auto">
                        <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 flex items-center gap-3 w-full md:w-80 shadow-sm">
                           <Filter size={18} className="text-slate-400" />
                           <input 
                             type="text" 
                             placeholder="Filter Identity..." 
                             value={search}
                             onChange={(e) => setSearch(e.target.value)}
                             className="bg-transparent text-sm font-bold focus:outline-none w-full text-slate-900"
                           />
                        </div>
                     </div>
                  </div>

                  <div className="overflow-x-auto">
                     <table className="w-full text-left">
                        <thead>
                           <tr className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200">
                              <th className="px-10 py-6">User Identity</th>
                              <th className="px-6 py-6 text-center">Subscription</th>
                              <th className="px-6 py-6 text-center">Assets / Engagement</th>
                              <th className="px-10 py-6 text-right">Actions</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                           {filteredUsers.map(user => (
                              <Fragment key={user._id}>
                                 <tr className="hover:bg-slate-50/50 transition-all group">
                                    <td className="px-10 py-8">
                                       <div className="flex items-center gap-4">
                                          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-500 group-hover:bg-indigo-600 group-hover:text-white transition-all transform group-hover:scale-105">
                                             {user.name?.[0].toUpperCase()}
                                          </div>
                                          <div>
                                             <div className="font-black text-slate-900 text-lg leading-tight group-hover:text-indigo-600 transition-colors">{user.name}</div>
                                             <div className="text-xs font-bold text-slate-500 mt-0.5 tracking-tight">{user.email}</div>
                                          </div>
                                       </div>
                                    </td>
                                    <td className="px-6 py-8">
                                       <div className="flex justify-center">
                                          {user.plan === 'pro' ? (
                                             <div className="flex flex-col items-center gap-1">
                                                <span className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm">
                                                   <Zap className="w-3 h-3" /> Pro License
                                                </span>
                                                {getTimeRemaining(user.planExpiresAt) && (
                                                   <span className="text-[10px] font-bold text-indigo-500 flex items-center gap-1">
                                                      <Clock size={10} /> {getTimeRemaining(user.planExpiresAt)}
                                                      
                                                   </span>
                                                )}
                                                </div>
                                          ) : (
                                             <span className="px-4 py-2 bg-slate-50 text-slate-400 border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest">
                                                Standard
                                             </span>
                                          )}
                                       </div>
                                    </td>
                                    <td className="px-6 py-8">
                                       <div className="flex flex-col items-center gap-1">
                                          <div className="flex items-center gap-3">
                                             <div className="flex items-center gap-1.5 text-slate-700">
                                                <FileText size={14} className="text-slate-400" />
                                                <span className="font-black text-base">{user.formCount}</span>
                                             </div>
                                             <div className="h-3 w-[1px] bg-slate-200"></div>
                                             <div className="flex items-center gap-1.5 text-slate-700">
                                                <ShoppingCart size={14} className="text-slate-400" />
                                                <span className="font-black text-base">{user.totalOrders || 0}</span>
                                             </div>
                                          </div>
                                          <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Global Stream</div>
                                       </div>
                                    </td>
                                    <td className="px-10 py-8 text-right">
                                       <div className="flex items-center justify-end gap-3">
                                          <button 
                                            onClick={() => handleUpdatePlan(user._id, user.plan === 'pro' ? 'free' : 'pro')}
                                            disabled={updating === user._id}
                                            className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                               user.plan === 'free' 
                                                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100' 
                                                  : 'bg-white text-red-600 border border-red-100 hover:bg-red-50'
                                            }`}
                                          >
                                             {updating === user._id ? 'Updating...' : (user.plan === 'free' ? 'Authorize Pro' : 'Revoke Access')}
                                          </button>
                                          <button 
                                            onClick={() => setExpandedUser(expandedUser === user._id ? null : user._id)}
                                            className="p-3 bg-white border border-slate-200 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 rounded-2xl transition-all shadow-sm"
                                          >
                                             {expandedUser === user._id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                          </button>
                                       </div>
                                    </td>
                                 </tr>
                                 <AnimatePresence>
                                    {expandedUser === user._id && (
                                       <motion.tr 
                                         initial={{ opacity: 0, height: 0 }}
                                         animate={{ opacity: 1, height: 'auto' }}
                                         exit={{ opacity: 0, height: 0 }}
                                         className="bg-slate-50/50"
                                       >
                                          <td colSpan={4} className="px-10 py-10">
                                             <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                                                <div className="lg:col-span-1 space-y-4">
                                                   <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Metadata</h5>
                                                   <div className="space-y-3">
                                                      <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                                                         <div className="text-[9px] text-slate-400 font-black uppercase mb-1">Created At</div>
                                                         <div className="text-sm font-bold text-slate-900">{new Date(user.createdAt).toLocaleDateString()}</div>
                                                      </div>
                                                      <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
                                                         <div className="text-[9px] text-slate-400 font-black uppercase mb-1">Asset ID</div>
                                                         <div className="text-[10px] font-mono text-indigo-600 truncate">{user._id}</div>
                                                      </div>
                                                   </div>
                                                </div>
                                                <div className="lg:col-span-3">
                                                   <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Form Assets</h5>
                                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                      {user.forms?.length > 0 ? user.forms.map(form => (
                                                         <div key={form.id} className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:shadow-md transition-all flex items-center justify-between group/card">
                                                            <div className="flex-1 min-w-0">
                                                               <div className="font-bold text-slate-800 group-hover/card:text-indigo-600 truncate">{form.title}</div>
                                                               <div className="flex items-center gap-4 mt-2">
                                                                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                                                                     <Eye size={12} className="text-slate-300" /> {form.views}
                                                                  </div>
                                                                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                                                                     <Package size={12} className="text-slate-300" /> {form.orders}
                                                                  </div>
                                                               </div>
                                                            </div>
                                                            <ChevronRight size={18} className="text-slate-200 group-hover/card:text-indigo-600 group-hover/card:translate-x-1 transition-all" />
                                                         </div>
                                                      )) : (
                                                         <div className="col-span-full py-8 text-center bg-white rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 font-bold text-sm">
                                                            No active forms discovered.
                                                         </div>
                                                      )}
                                                   </div>
                                                </div>
                                             </div>
                                          </td>
                                       </motion.tr>
                                    )}
                                 </AnimatePresence>
                              </Fragment>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </div>
            </div>
          )}

          {activeTab === 'upgrades' && (
            <UpgradeRequestsTab onRefresh={fetchStats} />
          )}

          {activeTab === 'maintenance' && (
            <div className="max-w-2xl mx-auto space-y-8">
               <div className="bg-white border border-slate-200 rounded-[2.5rem] p-12 text-center shadow-sm">
                  <div className="w-20 h-20 bg-amber-50 text-amber-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-amber-50">
                     <Settings size={40} className="animate-spin-slow" />
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">System Maintenance</h3>
                  <p className="text-slate-500 font-medium mb-12">Authorized tools for database optimization and redundancy removal.</p>
                  
                  <div className="space-y-4">
                     <button 
                       onClick={cleanupRequests}
                       disabled={loading}
                       className="w-full py-6 bg-slate-50 border border-slate-200 hover:bg-white hover:border-indigo-500/30 rounded-3xl flex items-center justify-between px-8 group transition-all"
                     >
                        <div className="flex items-center gap-6">
                           <div className="w-14 h-14 bg-white border border-slate-200 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                              <Trash2 size={24} />
                           </div>
                           <div className="text-left">
                              <div className="font-black text-slate-900 group-hover:text-indigo-600 transition-colors">Cleanup Records</div>
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Purge Redundant Request IDs</div>
                           </div>
                        </div>
                        <ChevronRight className="text-slate-200 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
                     </button>
                  </div>
               </div>
            </div>
          )}
        </main>
      </div>

      <style jsx global>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
      `}</style>
    </div>
  );
}

function UpgradeRequestsTab({ onRefresh }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [filter, setFilter] = useState('pending');

  useEffect(() => {
    fetchRequests();
  }, [filter]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/upgrade-requests?status=${filter}`, {
        headers: { 'x-admin-password': 'tahmid' }
      });
      const data = await res.json();
      setRequests(data.requests || []);
    } catch (error) {
      toast.error('Failed to intercept requests');
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async (requestId, action, adminNote = '') => {
    if (!confirm(`Finalize ${action.toUpperCase()} Action?`)) return;

    setProcessing(requestId);
    try {
      const res = await fetch('/api/admin/upgrade-requests', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-admin-password': 'tahmid'
        },
        body: JSON.stringify({ requestId, action, adminNote })
      });

      if (res.ok) {
        toast.success(`Request ${action}d successfully`);
        fetchRequests();
        onRefresh();
      } else {
        toast.error('Authorization failed');
      }
    } catch (error) {
      toast.error('Protocol Error');
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-[2.5rem] overflow-hidden shadow-sm">
      <div className="p-10 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row gap-8 justify-between items-center">
        <div>
           <h3 className="text-2xl font-black text-slate-900 tracking-tight">Financial Pipeline</h3>
           <p className="text-xs font-black text-slate-400 mt-1 uppercase tracking-widest">Incoming Subscription Authorizations</p>
        </div>
        
        <div className="flex gap-2 p-1.5 bg-white rounded-2xl border border-slate-200 shadow-sm">
          {['all', 'pending', 'approved', 'rejected'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                filter === status
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-24 text-center">
          <div className="w-12 h-12 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin mx-auto"></div>
        </div>
      ) : requests.length === 0 ? (
        <div className="p-24 text-center">
            <div className="w-20 h-20 bg-slate-50 border border-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6 text-slate-300">
               <Zap size={32} />
            </div>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">No active requests logged in this sector</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {requests.map((request, idx) => (
            <motion.div 
              key={request._id} 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="p-10 hover:bg-slate-50/30 transition-all group"
            >
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
                <div className="flex-1 space-y-6">
                  <div className="flex items-center gap-4">
                      <div className="h-10 w-1 bg-indigo-600 rounded-full shadow-[0_0_10px_rgba(79,70,229,0.5)]"></div>
                      <div>
                         <div className="font-black text-xl text-slate-900 group-hover:text-indigo-600 transition-colors">{request.userId?.name || 'External Operator'}</div>
                         <div className="text-xs font-bold text-slate-500 tracking-tight">{request.userId?.email}</div>
                      </div>
                      <StatusBadge status={request.status} />
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl relative overflow-hidden group/box hover:bg-white hover:border-indigo-100 transition-all">
                      <div className="text-[9px] text-slate-400 font-black uppercase mb-1 tracking-widest">Communication</div>
                      <div className="font-mono font-bold text-xs text-slate-900 relative z-10">{request.phone}</div>
                      <Smartphone size={40} className="absolute right-[-10%] bottom-[-10%] opacity-[0.03] text-indigo-600" />
                    </div>
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl relative overflow-hidden group/box hover:bg-white hover:border-indigo-100 transition-all">
                      <div className="text-[9px] text-slate-400 font-black uppercase mb-1 tracking-widest">Ref Code</div>
                      <div className="font-mono font-bold text-xs text-indigo-600 relative z-10">{request.refCode}</div>
                      <Filter size={40} className="absolute right-[-10%] bottom-[-10%] opacity-[0.03] text-indigo-600" />
                    </div>
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl relative overflow-hidden lg:col-span-2 group/box hover:bg-white hover:border-emerald-100 transition-all">
                       <div className="text-[9px] text-slate-400 font-black uppercase mb-1 tracking-widest">Transaction Hash</div>
                       <div className="font-mono font-bold text-xs text-emerald-600 relative z-10">{request.trxId}</div>
                       <CreditCard size={40} className="absolute right-[-10%] bottom-[-10%] opacity-[0.03] text-emerald-600" />
                    </div>
                  </div>

                  <div className="flex items-center gap-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                     <div className="flex items-center gap-2">
                        <Clock size={12} className="text-slate-300" /> {new Date(request.createdAt).toLocaleString()}
                     </div>
                     {request.isFirstUpgrade && (
                       <div className="flex items-center gap-2 text-amber-500 font-black">
                          <Sparkles size={12} /> Introductory Plan (৳{request.amount})
                       </div>
                     )}
                  </div>
                </div>

                {request.status === 'pending' && (
                  <div className="flex gap-3 w-full lg:w-48">
                    <button
                      onClick={() => handleProcess(request._id, 'approve')}
                      disabled={processing === request._id}
                      className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all shadow-lg shadow-indigo-100 active:scale-[0.98] disabled:opacity-50"
                    >
                      Authorize
                    </button>
                    <button
                      onClick={() => handleProcess(request._id, 'reject')}
                      disabled={processing === request._id}
                      className="p-4 bg-white hover:bg-red-50 text-red-500 border border-slate-200 hover:border-red-100 rounded-2xl transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                      <XCircle size={20} />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    pending: 'bg-amber-50 text-amber-600 border-amber-100',
    approved: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    rejected: 'bg-red-50 text-red-600 border-red-100'
  };

  const icons = {
    pending: Clock,
    approved: CheckCircle2,
    rejected: XCircle
  };

  const Icon = icons[status] || Clock;

  return (
    <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border ${styles[status]}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}
