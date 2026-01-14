"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Package, 
  CheckCircle, 
  Clock, 
  Users,
  DollarSign,
  Filter,
  ArrowRight,
  Plus,
  Calendar,
  BarChart3,
  TrendingUp,
  PieChart as PieChartIcon
} from "lucide-react";
import Link from "next/link";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  Cell
} from 'recharts';

const SkeletonCard = () => (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm animate-pulse h-32 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-slate-100 rounded-xl"></div>
        </div>
        <div className="space-y-2">
            <div className="h-6 bg-slate-100 rounded w-1/2"></div>
            <div className="h-4 bg-slate-100 rounded w-1/4"></div>
        </div>
    </div>
);

const SkeletonChart = () => (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm animate-pulse h-[400px] overflow-hidden">
        <div className="flex items-center justify-between mb-6">
            <div className="h-6 bg-slate-100 rounded w-32"></div>
            <div className="h-6 bg-slate-100 rounded w-24"></div>
        </div>
        <div className="space-y-4">
            <div className="h-48 bg-slate-50 rounded-xl w-full"></div>
            <div className="grid grid-cols-3 gap-4">
                <div className="h-20 bg-slate-50 rounded-xl"></div>
                <div className="h-20 bg-slate-50 rounded-xl"></div>
                <div className="h-20 bg-slate-50 rounded-xl"></div>
            </div>
        </div>
    </div>
);

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    delivered: 0,
    customers: 0,
    revenue: 0,
    todaysStats: {
        orders: 0,
        revenue: 0,
        customers: 0
    },
    chartData: [],
    busiestDay: { date: 'N/A', count: 0 }
  });
  const [forms, setForms] = useState([]);
  const [selectedForm, setSelectedForm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
        setLoading(true);
        try {
            const [formsRes, analyticsRes] = await Promise.all([
                fetch('/api/forms'),
                fetch(`/api/analytics?formId=${selectedForm}`)
            ]);

            const formsData = await formsRes.json();
            const analyticsData = await analyticsRes.json();

            setForms(formsData.forms || []);
            setStats(analyticsData);
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };
    
    loadData();
  }, [selectedForm]);

  const statCards = [
    {
      label: "Total Orders",
      value: stats.total,
      icon: Package,
      bg: "bg-blue-50 text-blue-600"
    },
    {
      label: "Gross Revenue",
      value: `৳${stats.revenue.toLocaleString()}`,
      icon: DollarSign,
      bg: "bg-emerald-50 text-emerald-600"
    },
    {
      label: "Customers",
      value: stats.customers,
      icon: Users,
      bg: "bg-violet-50 text-violet-600"
    },
    {
      label: "Pending",
      value: stats.pending,
      icon: Clock,
      bg: "bg-orange-50 text-orange-600"
    }
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      {/* Header & Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-1 tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-slate-500 font-medium">
            Welcome back, <span className="text-blue-600 font-bold">{session?.user?.name || 'User'}</span>!
          </p>
        </div>
        
        <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <Filter className="w-5 h-5 text-slate-400 ml-2" />
          <select
            value={selectedForm}
            onChange={(e) => setSelectedForm(e.target.value)}
            className="bg-transparent font-bold text-slate-700 focus:outline-none pr-8 py-1 cursor-pointer"
          >
            <option value="">All Form Sources</option>
            {forms.map(form => (
              <option key={form._id} value={form._id}>{form.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Container for all sections */}
      <div className="space-y-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
                 <>
                    <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
                 </>
            ) : (
                statCards.map((stat, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.05 }}
                        className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:shadow-xl transition-all group"
                    >
                        <div className={`w-12 h-12 rounded-2xl ${stat.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                            <stat.icon className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-2xl font-black text-slate-900 leading-none">
                                {stat.value}
                            </h3>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                        </div>
                    </motion.div>
                ))
            )}
          </div>

          {/* Charts & Highlights Section */}
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Today's Analytics with Chart */}
            <div className="lg:col-span-2 space-y-6">
                {loading ? <SkeletonChart /> : (
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col h-full"
                    >
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                                    <TrendingUp className="w-6 h-6 text-blue-600" />
                                    Today's Analytics
                                </h2>
                                <p className="text-sm font-medium text-slate-500">Real-time performance metrics</p>
                            </div>
                            <div className="px-4 py-1.5 bg-blue-50 text-blue-700 font-bold rounded-full text-xs border border-blue-100 shadow-sm">
                                {new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </div>
                        </div>
                        
                        {/* Today's Mini Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 group hover:border-blue-200 transition-colors">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 group-hover:text-blue-500 transition-colors">Orders Today</p>
                                <h3 className="text-3xl font-black text-slate-900">{stats.todaysStats?.orders || 0}</h3>
                            </div>
                            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 group hover:border-emerald-200 transition-colors">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 group-hover:text-emerald-500 transition-colors">Revenue Today</p>
                                <h3 className="text-3xl font-black text-slate-900">৳{stats.todaysStats?.revenue?.toLocaleString() || 0}</h3>
                            </div>
                            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 group hover:border-violet-200 transition-colors">
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 group-hover:text-violet-500 transition-colors">Customers Today</p>
                                <h3 className="text-3xl font-black text-slate-900">{stats.todaysStats?.customers || 0}</h3>
                            </div>
                        </div>

                        {/* Orders Trend Chart */}
                        <div className="flex-1 min-h-[300px] w-full mt-auto">
                            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <BarChart3 className="w-4 h-4" /> 30-Day Activity Trend
                            </h3>
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={stats.chartData}>
                                    <defs>
                                        <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis 
                                        dataKey="date" 
                                        axisLine={false} 
                                        tickLine={false} 
                                        tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 600}}
                                        minTickGap={30}
                                        tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, {month: 'short', day: 'numeric'})}
                                    />
                                    <YAxis 
                                        axisLine={false} 
                                        tickLine={false} 
                                        tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 600}}
                                    />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                                    />
                                    <Area 
                                        type="monotone" 
                                        dataKey="orders" 
                                        stroke="#3b82f6" 
                                        strokeWidth={3}
                                        fillOpacity={1} 
                                        fill="url(#colorOrders)" 
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </motion.div>
                )}
            </div>

            {/* Side Actions & Information */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-black text-slate-900">Quick Actions</h2>
                    <ArrowRight className="w-5 h-5 text-slate-300" />
                </div>
                <div className="space-y-4">
                  <Link 
                    href="/dashboard/form/create"
                    className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 hover:bg-blue-50 transition-all group border border-transparent hover:border-blue-100"
                  >
                    <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform shadow-sm">
                      <Plus className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-slate-900 group-hover:text-blue-700 transition-colors">Start New Form</h4>
                      <p className="text-xs font-medium text-slate-500">Create a product form</p>
                    </div>
                  </Link>
                  
                  <Link 
                    href="/dashboard/orders"
                    className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 hover:bg-violet-50 transition-all group border border-transparent hover:border-violet-100"
                  >
                    <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center text-violet-600 group-hover:scale-110 transition-transform shadow-sm">
                      <Package className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-slate-900 group-hover:text-violet-700 transition-colors">Order Queue</h4>
                      <p className="text-xs font-medium text-slate-500">Review pending orders</p>
                    </div>
                  </Link>
                </div>
              </motion.div>

              {/* Pro Plan Card */}
              <motion.div
                 initial={{ opacity: 0, scale: 0.9 }}
                 animate={{ opacity: 1, scale: 1 }}
                 className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-800 rounded-3xl p-8 text-white shadow-2xl"
              >
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <PieChartIcon className="w-32 h-32" />
                </div>
                <div className="relative z-10">
                    <div className="flex items-center justify-between mb-4">
                        <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-lg text-[10px] font-black uppercase tracking-widest">Enterprise Access</div>
                    </div>
                    <h2 className="font-black text-2xl mb-2 leading-tight italic">Scale Better with OrderSohoj</h2>
                    <p className="text-white/70 text-sm mb-6 font-medium leading-relaxed">
                        Your business is growing! Unlock advanced analytics and multi-user support with Enterprise.
                    </p>
                    <button className="w-full py-4 bg-white text-blue-800 font-black rounded-2xl text-sm shadow-xl hover:bg-blue-50 transition-all active:scale-95">
                        Upgrade To Enterprise
                    </button>
                </div>
              </motion.div>

              {/* Summary Stats */}
              <motion.div 
                className="p-6 bg-slate-900 rounded-3xl text-white"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                  <h4 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Merchant Health</h4>
                  <div className="space-y-4">
                     <div className="flex justify-between items-end border-b border-slate-800 pb-3">
                        <span className="text-sm font-bold text-slate-400">Total Forms</span>
                        <span className="text-xl font-black">{forms.length}</span>
                     </div>
                     <div className="flex justify-between items-end">
                        <span className="text-sm font-bold text-slate-400">Busiest Day</span>
                        <span className="text-sm font-black text-blue-400">{stats.busiestDay?.date !== 'N/A' ? new Date(stats.busiestDay.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : 'N/A'}</span>
                     </div>
                  </div>
              </motion.div>
            </div>
          </div>
      </div>
    </div>
  );
}
