"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import OrderLimitWarning from '@/components/OrderLimitWarning';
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
  PieChart as PieChartIcon,
  AlertTriangle,
  ChevronRight as ChevronRightIcon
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
import { hasFeatureAccess, getMaxOrders, canViewAnalytics } from "@/lib/planRestrictions";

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
            <div className="space-y-3">
                {[1,2,3,4,5].map(i => (
                    <div key={i} className="h-16 bg-slate-50 rounded-xl w-full"></div>
                ))}
            </div>
        </div>
    </div>
);

// Simple memory cache
const dashboardCache = {
    all: { data: null, timestamp: 0 },
    forms: {} // Keyed by formId
};

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    delivered: 0,
    customers: 0,
    revenue: 0,
    clicks: 0,
    views: 0,
    conversionRate: 0,
    todaysStats: {
        orders: 0,
        revenue: 0,
        views: 0,
        conversionRate: 0,
    },
    chartData: [],
    busiestDay: { date: 'N/A', count: 0 },
    stockInfo: null,
    recentOrders: []
  });
  const [forms, setForms] = useState([]);
  const [selectedForm, setSelectedForm] = useState("all"); // Default to 'all' explicitly
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [userPlan, setUserPlan] = useState('free');
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    const { getUserData } = require('@/lib/userStorage');
    const data = getUserData();
    setUserData(data);
    setUserPlan(data?.plan || session?.user?.plan || 'free');

    const interval = setInterval(() => {
        const updatedData = getUserData();
        setUserData(updatedData);
        setUserPlan(updatedData?.plan || session?.user?.plan || 'free');
    }, 2000);
    return () => clearInterval(interval);
  }, [session]);

  const fetchDashboardData = async (forceRefresh = false) => {
    setLoading(true);
    try {
        const now = Date.now();
        const cacheKey = selectedForm === 'all' || !selectedForm ? 'all' : selectedForm;
        const cacheEntry = dashboardCache[cacheKey === 'all' ? 'all' : 'forms'][cacheKey === 'all' ? 'data' : cacheKey];
        
        // 5 minute cache validity
        if (!forceRefresh && cacheEntry && (now - (cacheEntry.timestamp || 0) < 300000)) {
            setForms(cacheEntry.data.forms);
            setStats(cacheEntry.data.stats);
            setLoading(false);
            return;
        }

        const [formsRes, analyticsRes] = await Promise.all([
            fetch('/api/forms'),
            fetch(`/api/analytics?formId=${selectedForm}`)
        ]);

        const formsData = await formsRes.json();
        const analyticsData = await analyticsRes.json();

        const data = {
            forms: formsData.forms || [],
            stats: analyticsData
        };

        // Update Cache
        if (cacheKey === 'all') {
            dashboardCache.all = { data, timestamp: now };
        } else {
            dashboardCache.forms[cacheKey] = { data, timestamp: now };
        }

        setForms(data.forms);
        setStats(data.stats);
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedForm]);

  const handleRefresh = () => {
      fetchDashboardData(true);
  };

  // Free plan: Basic stats only (Income, Orders)
  // Pro plan: Advanced analytics (Income, Visitors, Conversion, Orders)
  const showAnalytics = canViewAnalytics(userPlan);
  const statCards = showAnalytics ? [
    {
      label: "Total Income",
      sublabel: "Delivered Only",
      value: `৳${stats.revenue.toLocaleString()}`,
      icon: DollarSign,
      color: "emerald",
      trend: stats.todaysStats?.revenue > 0 ? `+৳${stats.todaysStats.revenue}` : null
    },
    {
      label: "Conversion Rate",
      sublabel: "Orders / Views",
      value: `${stats.conversionRate || 0}%`,
      icon: TrendingUp,
      color: "blue",
      trend: stats.todaysStats?.conversionRate > 0 ? `${stats.todaysStats.conversionRate}% today` : null,
      proBadge: true
    },
    {
      label: "Form Views",
      sublabel: "Total Traffic",
      value: stats.views || 0,
      icon: Users,
      color: "orange",
      trend: stats.todaysStats?.views > 0 ? `+${stats.todaysStats.views} today` : null,
      proBadge: true
    },
    {
      label: "Total Orders",
      sublabel: "All Time",
      value: stats.total || 0,
      icon: Package,
      color: "violet",
      trend: stats.todaysStats?.orders > 0 ? `+${stats.todaysStats.orders} today` : null
    },
  ] : [
    {
      label: "Total Income",
      sublabel: "Delivered Only",
      value: `৳${stats.revenue.toLocaleString()}`,
      icon: DollarSign,
      color: "emerald",
      trend: stats.todaysStats?.revenue > 0 ? `+৳${stats.todaysStats.revenue}` : null
    },
    {
      label: "Total Orders",
      sublabel: "All Time",
      value: stats.total || 0,
      icon: Package,
      color: "violet",
      trend: stats.todaysStats?.orders > 0 ? `+${stats.todaysStats.orders} today` : null
    },
    {
      label: "Upgrade to Pro",
      sublabel: "Unlock Advanced Analytics",
      value: "🔒",
      icon: BarChart3,
      color: "orange",
      locked: true
    },
    {
      label: "Upgrade to Pro",
      sublabel: "Track Visitor Insights",
      value: "🔒",
      icon: TrendingUp,
      color: "blue",
      locked: true
    },
  ];

  const lowStockForms = forms.filter(form => 
    form.settings?.stockLimit !== null && 
    form.settings?.stockLimit !== undefined && 
    form.settings.stockLimit <= (userData?.lowStockThreshold || 20)
  );

  const displayName = userData?.name || session?.user?.name || 'User';

  if (!loading && forms.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-md w-full bg-white rounded-3xl p-10 border border-slate-200 shadow-xl"
            >
                <div className="w-20 h-20 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <Plus className="w-10 h-10 text-blue-600" />
                </div>
                <h1 className="text-3xl font-black text-slate-900 mb-4 flex items-center justify-center gap-2">
                    Welcome, 
                    {!userData ? (
                        <div className="h-8 w-32 bg-slate-100 animate-pulse rounded-lg"></div>
                    ) : (
                        <span className="text-blue-600">{displayName}</span>
                    )}!
                </h1>
                <p className="text-slate-600 mb-8 font-medium">
                    You haven't created any order forms yet. Create your first form to start collecting orders from your customers.
                </p>
                <Link 
                    href="/dashboard/form/create"
                    className="flex items-center justify-center gap-2 w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-blue-500/30 hover:shadow-2xl transition-all active:scale-95"
                >
                    <Plus className="w-5 h-5" />
                    Create Your First Form
                </Link>

                <button
                    onClick={() => setShowTutorial(true)}
                    className="flex items-center justify-center gap-2 w-full py-4 mt-4 bg-white text-slate-600 font-bold rounded-2xl border-2 border-slate-100 hover:border-blue-100 hover:text-blue-600 hover:bg-blue-50 transition-all active:scale-95"
                >
                    <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center">
                        <div className="w-0 h-0 border-t-[4px] border-t-transparent border-l-[8px] border-l-red-600 border-b-[4px] border-b-transparent ml-1"></div>
                    </div>
                    View a Tutorial
                </button>
            </motion.div>

            <AnimatePresence>
                {showTutorial && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm"
                        onClick={() => setShowTutorial(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="w-full max-w-4xl bg-black rounded-3xl overflow-hidden shadow-2xl relative"
                            onClick={e => e.stopPropagation()}
                        >
                            <button 
                                onClick={() => setShowTutorial(false)}
                                className="absolute top-4 right-4 z-10 w-10 h-10 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center backdrop-blur-md transition-all"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                            <div className="relative pt-[56.25%] w-full">
                                <iframe 
                                    className="absolute top-0 left-0 w-full h-full"
                                    src="https://www.youtube.com/embed/iRjRPnpFzWg?si=Ci-WZ6rboqixDy1H&autoplay=1" 
                                    title="Tutorial Video"
                                    frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                                    allowFullScreen
                                ></iframe>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      {/* Header & Filter */}
      <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-2">
            Dashboard
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium whitespace-nowrap">Welcome back,</span>
            {!userData ? (
                <div className="h-6 w-32 bg-slate-100 animate-pulse rounded-lg"></div>
            ) : (
                <span className="text-blue-600 font-bold">{displayName}</span>
            )}
            <span className="text-slate-500 font-medium">!</span>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button 
             onClick={handleRefresh} 
             className="p-2 bg-white border border-slate-200 rounded-2xl shadow-sm hover:bg-slate-50 text-slate-500 transition-colors"
             title="Refresh Data"
          >
             <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`lucide lucide-refresh-cw ${loading ? 'animate-spin' : ''}`}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
          </button>
          
          <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
            <Filter className="w-5 h-5 text-slate-400 ml-2" />
            <select
              value={selectedForm}
              onChange={(e) => setSelectedForm(e.target.value)}
              className="bg-transparent font-bold text-slate-700 focus:outline-none pr-8 py-1 cursor-pointer"
            >
              <option value="all">All Form Sources</option>
              {forms.map(form => (
                <option key={form._id} value={form._id}>
                  {form.title} {!form.isEnabled && '(Disabled)'}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Container for all sections */}
      <div className="space-y-8">
          {/* Low Stock Alerts */}
          {hasFeatureAccess(userPlan, 'stockManagement') && lowStockForms.length > 0 && (
            <motion.div 
               initial={{ opacity: 0, height: 0 }}
               animate={{ opacity: 1, height: 'auto' }}
               className="bg-red-50 border-2 border-red-200 rounded-3xl p-6 relative overflow-hidden group"
            >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-red-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-red-600/20">
                            <AlertTriangle className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-red-900">Low Stock Alert</h3>
                            <p className="text-red-700 font-medium">You have {lowStockForms.length} forms with critical stock levels.</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
                        {lowStockForms.map(form => (
                            <Link 
                                key={form._id}
                                href={`/dashboard/form/edit/${form._id}`}
                                className="px-4 py-2 bg-white border border-red-200 rounded-xl text-xs font-black text-red-600 whitespace-nowrap hover:bg-red-600 hover:text-white transition-all shadow-sm flex items-center gap-2"
                            >
                                {form.title} {form.productName ? `(${form.productName})` : ''}: {form.settings.stockLimit} left <ChevronRightIcon className="w-3 h-3" />
                            </Link>
                        ))}
                    </div>
                </div>
            </motion.div>
          )}
<OrderLimitWarning isPro={userPlan === 'pro'} currentOrders={stats.monthlyOrders || 0} limit={getMaxOrders(userPlan)} />
          {/* Main Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
                 <><SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard /></>
            ) : (
                statCards.map((stat, index) => {
                    const colorClasses = {
                        emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
                        blue: "bg-blue-50 text-blue-600 border-blue-100",
                        orange: "bg-orange-50 text-orange-600 border-orange-100",
                        violet: "bg-violet-50 text-violet-600 border-violet-100",
                        red: "bg-red-50 text-red-600 border-red-100"
                    };
                    const currentClass = colorClasses[stat.color] || colorClasses.blue;

                    return (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-slate-200/50 transition-all group relative overflow-hidden"
                        >
                            <div className={`absolute -right-4 -top-4 w-24 h-24 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity ${currentClass.split(' ')[1]}`}>
                                <stat.icon className="w-full h-full" />
                            </div>
                            
                            <div className="flex items-center justify-between mb-6">
                                <div className={`w-14 h-14 rounded-2xl ${currentClass.split(' ')[0]} flex items-center justify-center ${currentClass.split(' ')[1]}`}>
                                    <stat.icon className="w-7 h-7" />
                                </div>
                                {stat.trend && (
                                    <span className={`text-[10px] font-black px-2 py-1 ${currentClass.split(' ')[0]} ${currentClass.split(' ')[1]} rounded-lg border ${currentClass.split(' ')[2]}`}>
                                        {stat.trend}
                                    </span>
                                )}
                            </div>

                            <div className="relative z-10">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                                <h3 className="text-3xl font-black text-slate-900 tracking-tight mb-1">{stat.value}</h3>
                                <p className="text-xs font-bold text-slate-400">{stat.sublabel}</p>
                            </div>
                        </motion.div>
                    );
                })
            )}
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
              {/* Detailed Status Breakdown */}
              <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                      { label: 'Pending', value: stats.pending, color: 'orange', icon: Clock, status: 'pending' },
                      { label: 'Confirmed', value: stats.confirmed, color: 'blue', icon: CheckCircle, status: 'confirmed' },
                      { label: 'Delivered', value: stats.delivered, color: 'emerald', icon: Package, status: 'delivered' },
                      { label: 'Cancelled', value: stats.total - (stats.pending + stats.confirmed + stats.delivered), color: 'red', icon: AlertTriangle, status: 'cancelled' },
                  ].map((item, i) => {
                      const colorClasses = {
                          orange: "bg-orange-50 text-orange-600",
                          blue: "bg-blue-50 text-blue-600",
                          emerald: "bg-emerald-50 text-emerald-600",
                          red: "bg-red-50 text-red-600"
                      };
                      return (
                          <Link 
                              key={i} 
                              href={`/dashboard/orders?status=${item.status}`}
                              className="bg-white p-5 rounded-3xl border border-slate-100 flex items-center justify-between group hover:border-blue-200 hover:shadow-lg transition-all cursor-pointer"
                          >
                              <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-xl ${colorClasses[item.color]} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                      <item.icon className="w-5 h-5" />
                                  </div>
                                  <span className="text-xs font-black text-slate-500 uppercase tracking-wider">{item.label}</span>
                              </div>
                              <span className="text-xl font-black text-slate-900">{item.value}</span>
                          </Link>
                      );
                  })}
              </div>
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
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                            <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                                    Today's Orders
                                </p>
                                <h3 className="text-3xl font-black text-slate-900">{stats.todaysStats?.orders || 0}</h3>
                            </div>
                            <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-100">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    Today's Income
                                </p>
                                <h3 className="text-3xl font-black text-slate-900">৳{stats.todaysStats?.revenue?.toLocaleString() || 0}</h3>
                            </div>
                            {showAnalytics ? (
                              <>
                                <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-100">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                                        Today's Views
                                    </p>
                                    <h3 className="text-3xl font-black text-slate-900">{stats.todaysStats?.views || 0}</h3>
                                </div>
                                <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-100">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
                                        Today's Conversion
                                    </p>
                                    <h3 className="text-3xl font-black text-slate-900">{stats.todaysStats?.conversionRate || 0}%</h3>
                                </div>
                              </>
                            ) : (
                              <>
                                <Link href="/dashboard/upgrade" className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-100 relative overflow-hidden cursor-pointer block">
                                  <div className="absolute inset-0 bg-gradient-to-br from-slate-100/90 to-slate-200/90 z-10 flex items-center justify-center">
                                    <div className="text-center">
                                      <p className="text-xs font-black text-slate-600">🔒 Pro Only</p>
                                    </div>
                                  </div>
                                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse opacity-20" />
                                    Today's Views
                                  </p>
                                  <h3 className="text-3xl font-black text-slate-400">***</h3>
                                </Link>
                                <Link href="/dashboard/upgrade" className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-100 relative overflow-hidden cursor-pointer block">
                                  <div className="absolute inset-0 bg-gradient-to-br from-slate-100/90 to-slate-200/90 z-10 flex items-center justify-center">
                                    <div className="text-center">
                                      <p className="text-xs font-black text-slate-600">🔒 Pro Only</p>
                                    </div>
                                  </div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                        <div className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse opacity-20" />
                                        Today's Conversion
                                    </p>
                                    <h3 className="text-3xl font-black text-slate-400">***</h3>
                                </Link>
                              </>
                            )}
                        </div>

                        {/* Recent Orders List */}
                        <div className="flex-1 min-h-[300px] w-full mt-auto">
                            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Package className="w-4 h-4" /> Recent Orders
                            </h3>
                            <div className="bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden">
                                {(!stats.recentOrders || stats.recentOrders.length === 0) ? (
                                    <div className="p-8 text-center text-slate-500 text-sm">No recent orders found.</div>
                                ) : (
                                    <div className="divide-y divide-slate-100">
                                        {stats.recentOrders.map((order) => (
                                            <div key={order._id} className="p-4 flex items-center justify-between hover:bg-white transition-colors group cursor-default">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 font-bold text-xs shadow-sm">
                                                        {order.formId?.title?.substring(0,2).toUpperCase() || 'NA'}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-slate-900 text-sm">#{order._id.slice(-6).toUpperCase()}</h4>
                                                        <p className="text-xs text-slate-500">{order.customerData?.name || 'Customer'}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                                        order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' :
                                                        order.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                                                        order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                                                        'bg-orange-100 text-orange-700'
                                                    }`}>
                                                        {order.status}
                                                    </span>
                                                    {order.isEdited && (
                                                        <span className="ml-1 inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-700">
                                                            Edited
                                                        </span>
                                                    )}
                                                    <p className="text-xs font-bold text-slate-900 mt-1">৳{order.totalAmount?.toLocaleString()}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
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
                    <h2 className="font-black text-2xl mb-2 leading-tight italic">Scale Better with OrderShohoz</h2>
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
                      {stats.stockInfo && (
                        <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50 space-y-3">
                            <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Inventory Status</h5>
                            <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-slate-300">Initial Stock</span>
                                <span className="text-sm font-black text-white">{stats.stockInfo.initial}</span>
                            </div>
                            <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full transition-all duration-500 rounded-full ${
                                        (stats.stockInfo.current / stats.stockInfo.initial) < 0.2 ? 'bg-red-500' : 'bg-blue-500'
                                    }`}
                                    style={{ width: `${Math.min(100, (stats.stockInfo.current / stats.stockInfo.initial) * 100)}%` }}
                                ></div>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-slate-300">Remaining</span>
                                <span className={`text-sm font-black ${
                                    (stats.stockInfo.current / stats.stockInfo.initial) < 0.2 ? 'text-red-500 animate-pulse' : 'text-blue-400'
                                }`}>
                                    {stats.stockInfo.current} units
                                </span>
                            </div>
                        </div>
                      )}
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

