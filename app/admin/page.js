'use client';

import { useState, useEffect } from 'react';
import { 
  Users, FileText, TrendingUp, Search, Shield, Tag, 
  ChevronDown, ChevronUp, Zap, Check, AlertCircle, Loader,
  Clock, XCircle, CheckCircle2, Package, Eye, ShoppingCart
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedUser, setExpandedUser] = useState(null);
  const [updating, setUpdating] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, upgrades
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
      toast.success("Welcome, Admin");
    } else {
      toast.error("Incorrect password");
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
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePlan = async (userId, newPlan) => {
    if (!confirm(`Are you sure you want to change this user's plan to ${newPlan}?`)) return;
    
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
            toast.success("User plan updated");
            fetchStats();
        } else {
            toast.error("Failed to update");
        }
    } catch (e) {
        toast.error("Error updating user");
    } finally {
        setUpdating(null);
    }
  };

  const filteredUsers = stats?.users?.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.couponUsed?.code || '').toLowerCase().includes(search.toLowerCase())
  ) || [];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-[2rem] p-10 shadow-2xl border border-slate-200"
        >
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-4">
              <Shield size={32} />
            </div>
            <h1 className="text-3xl font-black text-slate-900">Admin Access</h1>
            <p className="text-slate-500 font-medium">Please enter the security password to proceed</p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter Password"
                className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 focus:outline-none font-bold transition-all text-center"
                autoFocus
              />
            </div>
            <button
              type="submit"
              className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-500/30 hover:bg-indigo-700 transition-all active:scale-[0.98]"
            >
              Unlock Dashboard
            </button>
          </form>
          
          <div className="mt-8 text-center">
            <Link href="/" className="text-sm font-bold text-slate-400 hover:text-indigo-600 transition-colors">
              ← Back to Homepage
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
       <div className="max-w-7xl mx-auto space-y-6">
          
          {/* Header */}
          <div className="flex items-center justify-between">
             <div className="flex items-center gap-4">
                <div className="p-4 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-2xl text-white shadow-lg shadow-indigo-500/30">
                    <Shield className="w-8 h-8" />
                </div>
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Admin Dashboard</h1>
                    <p className="text-slate-600 font-medium">System Overview & Management</p>
                </div>
             </div>
             <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    localStorage.removeItem('os_admin_auth');
                    setIsAdminAuthenticated(false);
                  }}
                  className="px-5 py-2.5 bg-white border-2 border-red-100 text-red-600 rounded-xl text-sm font-bold hover:bg-red-50 transition-all shadow-sm"
                >
                  Logout
                </button>
                <button 
                  onClick={fetchStats} 
                  className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-sm"
                >
                    Refresh Data
                </button>
             </div>
          </div>

          {/* Stats Overview Cards */}
          <div className="grid md:grid-cols-4 gap-6">
             <div className="bg-white p-6 rounded-2xl border-2 border-blue-100 shadow-sm hover:shadow-xl transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                    <Users className="w-6 h-6"/>
                  </div>
                  <span className="text-xs font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">TOTAL</span>
                </div>
                <p className="text-slate-500 font-bold text-sm mb-1">Total Users</p>
                <p className="text-4xl font-black text-slate-900">{stats?.totalUsers || 0}</p>
             </div>

             <div className="bg-white p-6 rounded-2xl border-2 border-purple-100 shadow-sm hover:shadow-xl transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                    <FileText className="w-6 h-6"/>
                  </div>
                  <span className="text-xs font-black text-purple-600 bg-purple-50 px-2 py-1 rounded-lg">FORMS</span>
                </div>
                <p className="text-slate-500 font-bold text-sm mb-1">Total Forms</p>
                <p className="text-4xl font-black text-slate-900">{stats?.totalForms || 0}</p>
             </div>

             <div className="bg-white p-6 rounded-2xl border-2 border-emerald-100 shadow-sm hover:shadow-xl transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                    <Package className="w-6 h-6"/>
                  </div>
                  <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">ORDERS</span>
                </div>
                <p className="text-slate-500 font-bold text-sm mb-1">Total Orders</p>
                <p className="text-4xl font-black text-slate-900">{stats?.totalOrders || 0}</p>
             </div>

             <div className="bg-gradient-to-br from-indigo-600 to-purple-600 p-6 rounded-2xl shadow-lg shadow-indigo-500/30 text-white">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
                    <Zap className="w-6 h-6"/>
                  </div>
                  <span className="text-xs font-black bg-white/20 backdrop-blur-sm px-2 py-1 rounded-lg">PRO</span>
                </div>
                <p className="text-white/80 font-bold text-sm mb-1">Pro Users</p>
                <p className="text-4xl font-black">{stats?.users?.filter(u => u.plan === 'pro').length || 0}</p>
             </div>
          </div>

          {/* Tab Navigation */}
          <div className="bg-white rounded-2xl border-2 border-slate-200 p-2 shadow-sm">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all ${
                  activeTab === 'overview'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                📊 Overview
              </button>
              <button
                onClick={() => setActiveTab('users')}
                className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all ${
                  activeTab === 'users'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                👥 Users
              </button>
              <button
                onClick={() => setActiveTab('upgrades')}
                className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all ${
                  activeTab === 'upgrades'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                ⚡ Upgrade Requests
              </button>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Popular Forms */}
              <div className="lg:col-span-2 bg-white rounded-2xl border-2 border-slate-200 shadow-sm p-6">
                 <h3 className="font-black text-xl mb-6 flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-emerald-600" /> 
                    Top Performing Forms
                 </h3>
                 <div className="space-y-3">
                    {stats?.popularForms?.map((form, i) => (
                       <div key={i} className="flex items-center gap-4 p-4 hover:bg-slate-50 rounded-xl transition-all border-2 border-transparent hover:border-indigo-100">
                          <div className="w-10 h-10 flex items-center justify-center font-black text-lg text-slate-400 bg-slate-100 rounded-xl">
                             #{i+1}
                          </div>
                          <div className="flex-1 min-w-0">
                             <div className="font-bold text-slate-900 truncate" title={form.title}>{form.title}</div>
                             <div className="text-xs text-slate-500 truncate">by {form.ownerName || 'Unknown'}</div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-center">
                              <div className="text-xs text-slate-500 font-bold">Views</div>
                              <div className="text-lg font-black text-blue-600">{form.views || 0}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-slate-500 font-bold">Orders</div>
                              <div className="text-lg font-black text-emerald-600">{form.orderCount}</div>
                            </div>
                          </div>
                       </div>
                    ))}
                    {(!stats?.popularForms || stats.popularForms.length === 0) && (
                       <div className="text-center text-slate-400 py-8">No data available</div>
                    )}
                 </div>
              </div>

              {/* Quick Stats */}
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border-2 border-slate-200 p-6 shadow-sm">
                  <h4 className="text-sm font-black text-slate-400 uppercase tracking-wider mb-4">Plan Distribution</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 font-bold">Free Users</span>
                      <span className="text-2xl font-black text-slate-900">
                        {stats?.users?.filter(u => u.plan === 'free').length || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 font-bold">Pro Users</span>
                      <span className="text-2xl font-black text-indigo-600">
                        {stats?.users?.filter(u => u.plan === 'pro').length || 0}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-6 text-white shadow-lg">
                  <h4 className="text-sm font-black text-white/80 uppercase tracking-wider mb-2">Average</h4>
                  <div className="text-3xl font-black mb-1">
                    {stats?.totalUsers > 0 ? (stats.totalOrders / stats.totalUsers).toFixed(1) : 0}
                  </div>
                  <div className="text-sm font-bold text-white/80">Orders per User</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
               <div className="p-6 border-b-2 border-slate-100 flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-50">
                  <h3 className="font-black text-xl">User Management</h3>
                  <div className="relative w-full md:w-80">
                     <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                     <input 
                        type="text" 
                        placeholder="Search users..." 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-indigo-400 transition-all"
                     />
                  </div>
               </div>

               <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                     <thead className="bg-slate-50 text-slate-600 font-black border-b-2 border-slate-200">
                        <tr>
                           <th className="px-6 py-4">User</th>
                           <th className="px-6 py-4">Plan</th>
                           <th className="px-6 py-4">Forms</th>
                           <th className="px-6 py-4">Orders</th>
                           <th className="px-6 py-4">Coupon</th>
                           <th className="px-6 py-4">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-100">
                        {filteredUsers.map(user => (
                           <>
                           <tr key={user._id} className="hover:bg-slate-50 group transition-all">
                              <td className="px-6 py-4">
                                 <div className="font-bold text-slate-900">{user.name}</div>
                                 <div className="text-slate-500 text-xs">{user.email}</div>
                              </td>
                              <td className="px-6 py-4">
                                 {user.plan === 'pro' ? (
                                     <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-full text-xs font-black shadow-lg shadow-indigo-500/30">
                                        <Zap className="w-3 h-3" /> PRO
                                     </span>
                                 ) : (
                                     <span className="inline-flex px-3 py-1.5 bg-slate-100 text-slate-600 rounded-full text-xs font-black">
                                        FREE
                                     </span>
                                 )}
                              </td>
                              <td className="px-6 py-4">
                                  <div className="font-black text-slate-900">{user.formCount}</div>
                                  <div className="text-xs text-slate-500">of {user.maxForms === Infinity ? '∞' : user.maxForms}</div>
                              </td>
                              <td className="px-6 py-4">
                                  <div className="font-black text-slate-900">{user.totalOrders || 0}</div>
                                  <div className="text-xs text-slate-500">
                                    {user.plan === 'free' ? `of ${user.maxOrders}/mo` : 'Unlimited'}
                                  </div>
                              </td>
                              <td className="px-6 py-4">
                                  {user.couponUsed ? (
                                     <span className="inline-flex items-center gap-1 px-2.5 py-1 border-2 border-yellow-200 bg-yellow-50 text-yellow-800 rounded-lg text-xs font-black font-mono">
                                        <Tag className="w-3 h-3" /> {user.couponUsed.code}
                                     </span>
                                  ) : (
                                     <span className="text-slate-400">-</span>
                                  )}
                              </td>
                              <td className="px-6 py-4">
                                 <div className="flex items-center gap-2">
                                    <button 
                                      onClick={() => handleUpdatePlan(user._id, user.plan === 'pro' ? 'free' : 'pro')}
                                      disabled={updating === user._id}
                                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all shadow-sm ${
                                         user.plan === 'free' 
                                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-500/30' 
                                            : 'bg-red-100 text-red-600 hover:bg-red-200'
                                      }`}
                                    >
                                       {updating === user._id ? '...' : (user.plan === 'free' ? '⬆ Upgrade' : '⬇ Downgrade')}
                                    </button>
                                    <button 
                                      onClick={() => setExpandedUser(expandedUser === user._id ? null : user._id)}
                                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                                    >
                                       {expandedUser === user._id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                                    </button>
                                 </div>
                              </td>
                           </tr>
                           {expandedUser === user._id && (
                              <tr className="bg-gradient-to-r from-slate-50 to-blue-50">
                                 <td colSpan={6} className="px-6 py-6">
                                    <h4 className="text-sm font-black text-slate-600 uppercase tracking-wider mb-4">User Forms & Performance</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                       {user.forms?.length > 0 ? user.forms.map(form => (
                                          <div key={form.id} className="bg-white p-4 rounded-xl border-2 border-slate-200 hover:border-indigo-300 transition-all shadow-sm">
                                             <div className="font-bold text-slate-900 mb-3 truncate" title={form.title}>{form.title}</div>
                                             <div className="flex gap-4 text-sm">
                                                <div className="flex items-center gap-1.5 text-blue-600">
                                                  <Eye className="w-4 h-4" />
                                                  <span className="font-black">{form.views || 0}</span>
                                                  <span className="text-xs text-slate-500">views</span>
                                                </div>
                                                <div className="flex items-center gap-1.5 text-emerald-600">
                                                  <ShoppingCart className="w-4 h-4" />
                                                  <span className="font-black">{form.orders || 0}</span>
                                                  <span className="text-xs text-slate-500">orders</span>
                                                </div>
                                             </div>
                                          </div>
                                       )) : (
                                          <div className="text-slate-400 italic text-sm col-span-full text-center py-4">No forms created yet</div>
                                       )}
                                    </div>
                                 </td>
                              </tr>
                           )}
                           </>
                        ))}
                     </tbody>
                  </table>
               </div>
            </div>
          )}

          {activeTab === 'upgrades' && (
            <UpgradeRequestsTab onRefresh={fetchStats} />
          )}

       </div>
    </div>
  );
}

// Upgrade Requests Component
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
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handleProcess = async (requestId, action, adminNote = '') => {
    if (!confirm(`Are you sure you want to ${action} this request?`)) return;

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
        toast.error('Failed to process request');
      }
    } catch (error) {
      toast.error('Error processing request');
    } finally {
      setProcessing(null);
    }
  };

  const getTimeRemaining = (expiryDate) => {
    if (!expiryDate) return null;
    const remaining = new Date(expiryDate) - new Date();
    if (remaining <= 0) return null;
    
    const hours = Math.floor(remaining / (1000 * 60 * 60));
    const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours} hours ${minutes} minutes`;
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b-2 border-slate-100 bg-slate-50">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-black text-xl">Upgrade Requests</h3>
          <button onClick={fetchRequests} className="px-4 py-2 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold hover:bg-slate-50">
            Refresh
          </button>
        </div>
        
        <div className="flex gap-2">
          {['all', 'pending', 'approved', 'rejected'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase transition-all ${
                filter === status
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border-2 border-slate-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center">
          <Loader className="w-8 h-8 animate-spin text-indigo-600 mx-auto" />
        </div>
      ) : requests.length === 0 ? (
        <div className="p-12 text-center text-slate-400">
          No {filter !== 'all' ? filter : ''} requests found
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {requests.map(request => (
            <div key={request._id} className="p-6 hover:bg-slate-50 transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="font-bold text-lg text-slate-900">{request.userId?.name || 'Unknown User'}</div>
                    <StatusBadge status={request.status} />
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                    <div>
                      <div className="text-xs text-slate-500 font-bold mb-1">Email</div>
                      <div className="font-medium text-slate-700">{request.userId?.email}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 font-bold mb-1">Phone</div>
                      <div className="font-mono font-bold text-slate-900">{request.phone}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 font-bold mb-1">Transaction ID</div>
                      <div className="font-mono font-bold text-slate-900">{request.trxId}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 font-bold mb-1">Reference</div>
                      <div className="font-mono font-bold text-slate-900">{request.refCode}</div>
                    </div>
                    {request.userId?.plan === 'pro' && request.userId?.planExpiresAt && (
                      <div className="bg-indigo-50 p-2 rounded-lg border border-indigo-100">
                        <div className="text-[10px] text-indigo-500 font-black uppercase tracking-wider mb-0.5">Remaining Pro Time</div>
                        <div className="font-black text-indigo-700">{getTimeRemaining(request.userId.planExpiresAt) || 'Expired'}</div>
                      </div>
                    )}
                  </div>

                  {request.couponCode && (
                    <div className="flex gap-2 mb-3">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-yellow-50 border-2 border-yellow-200 text-yellow-800 rounded-lg text-xs font-black">
                        <Tag className="w-3 h-3" /> Coupon: {request.couponCode}
                      </div>
                      {request.couponVerified && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border-2 border-emerald-200 text-emerald-800 rounded-lg text-xs font-black">
                          <CheckCircle2 className="w-3 h-3" /> Coupon Verified
                        </div>
                      )}
                    </div>
                  )}

                  <div className="text-xs text-slate-500">
                    Requested: {new Date(request.createdAt).toLocaleString()}
                  </div>
                </div>

                {request.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleProcess(request._id, 'approve')}
                      disabled={processing === request._id}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-black hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/30 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4 inline mr-1" />
                      Approve
                    </button>
                    <button
                      onClick={() => handleProcess(request._id, 'reject')}
                      disabled={processing === request._id}
                      className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-black hover:bg-red-700 transition-all shadow-lg shadow-red-500/30 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4 inline mr-1" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    pending: 'bg-orange-100 text-orange-700 border-orange-200',
    approved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    rejected: 'bg-red-100 text-red-700 border-red-200'
  };

  const icons = {
    pending: Clock,
    approved: CheckCircle2,
    rejected: XCircle
  };

  const Icon = icons[status] || Clock;

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase border-2 ${styles[status]}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}
