'use client';

import { useState, useEffect, useMemo, useCallback, Fragment } from 'react';
import {
  LayoutDashboard, Users, Zap, Wrench, Search, Shield, LogOut, RefreshCw,
  Menu, X, Crown, FileText, ShoppingCart, Eye, Package, Clock, CheckCircle2,
  XCircle, Trash2, ChevronDown, Copy, Smartphone, Hash, CreditCard,
  Sparkles, Inbox, AlertTriangle, ArrowUpRight, TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

/* -------------------------------------------------------------------------- */
/*  Config & helpers                                                          */
/* -------------------------------------------------------------------------- */

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'upgrades', label: 'Upgrade requests', icon: Zap },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
];

const PAGE_META = {
  overview: { title: 'Overview', desc: 'A quick look at how your platform is doing.' },
  users: { title: 'Users', desc: 'Manage accounts, plans and see what each user has created.' },
  upgrades: { title: 'Upgrade requests', desc: 'Review payments and approve or reject Pro upgrades.' },
  maintenance: { title: 'Maintenance', desc: 'Tools to keep your database clean.' },
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : '—';

const getTimeRemaining = (expiryDate) => {
  if (!expiryDate) return null;
  const remaining = new Date(expiryDate) - new Date();
  if (remaining <= 0) return { text: 'Expired', expired: true };

  const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));

  return { text: days > 0 ? `${days}d ${hours}h left` : `${hours}h ${minutes}m left`, expired: false };
};

const initialOf = (name) => (name || '?').trim().charAt(0).toUpperCase() || '?';

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(String(text));
    toast.success('Copied');
  } catch {
    toast.error('Could not copy');
  }
};

/* -------------------------------------------------------------------------- */
/*  Small UI building blocks                                                  */
/* -------------------------------------------------------------------------- */

function Card({ className = '', children }) {
  return (
    <div className={`bg-white border border-slate-200 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}>
      {children}
    </div>
  );
}

function Spinner({ className = 'w-5 h-5' }) {
  return <div className={`${className} border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin`} />;
}

function EmptyState({ icon: Icon = Inbox, title, text }) {
  return (
    <div className="py-16 px-6 text-center">
      <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center">
        <Icon size={22} />
      </div>
      <p className="font-semibold text-slate-800">{title}</p>
      {text && <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">{text}</p>}
    </div>
  );
}

function PlanBadge({ plan }) {
  return plan === 'pro' ? (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200">
      <Crown size={12} /> Pro
    </span>
  ) : (
    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200">
      Free
    </span>
  );
}

function StatusBadge({ status }) {
  const map = {
    pending: { cls: 'bg-amber-50 text-amber-700 ring-amber-200', Icon: Clock, label: 'Pending' },
    approved: { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Icon: CheckCircle2, label: 'Approved' },
    rejected: { cls: 'bg-red-50 text-red-700 ring-red-200', Icon: XCircle, label: 'Rejected' },
  };
  const { cls, Icon, label } = map[status] || map.pending;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ring-inset ${cls}`}>
      <Icon size={12} /> {label}
    </span>
  );
}

function Avatar({ name, size = 'w-10 h-10' }) {
  return (
    <div className={`${size} shrink-0 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center text-sm font-semibold`}>
      {initialOf(name)}
    </div>
  );
}

function ConfirmDialog({ dialog, onClose }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, busy, onClose]);

  const run = async () => {
    setBusy(true);
    try {
      await dialog.onConfirm();
    } finally {
      setBusy(false);
      onClose();
    }
  };

  const danger = dialog?.tone === 'danger';

  return (
    <AnimatePresence>
      {dialog && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !busy && onClose()}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6"
          >
            <div className={`w-11 h-11 rounded-full flex items-center justify-center mb-4 ${danger ? 'bg-red-50 text-red-600' : 'bg-indigo-50 text-indigo-600'}`}>
              <AlertTriangle size={20} />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">{dialog.title}</h3>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{dialog.description}</p>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={onClose}
                disabled={busy}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={run}
                disabled={busy}
                className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition disabled:opacity-60 flex items-center gap-2 ${
                  danger ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {busy && <Spinner className="w-4 h-4 !border-white/40 !border-t-white" />}
                {dialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*  Login                                                                     */
/* -------------------------------------------------------------------------- */

function LoginScreen({ onLogin }) {
  const [password, setPassword] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      onLogin();
      toast.success('Welcome back');
    } else {
      toast.error(res.status === 429 ? 'Too many attempts' : 'Incorrect access code');
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">
      {/* Brand side */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Shield size={20} />
          </div>
          <span className="font-semibold text-lg">Admin Console</span>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight">Everything about your platform, in one place.</h2>
          <p className="text-indigo-100 mt-4 leading-relaxed">
            Manage users, review upgrade payments and keep your data tidy with a clean, fast dashboard.
          </p>
        </div>
        <p className="relative text-sm text-indigo-200">Restricted area · Authorized staff only</p>
      </div>

      {/* Form side */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
          <div className="lg:hidden w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-6">
            <Shield size={22} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Sign in to Admin</h1>
          <p className="text-slate-500 mt-1.5 text-sm">Enter your access code to continue.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Access code</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoFocus
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm active:scale-[0.99] transition"
            >
              Sign in
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link href="/" className="text-sm text-slate-500 hover:text-indigo-600 transition">
              ← Back to dashboard
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Overview                                                                  */
/* -------------------------------------------------------------------------- */

function StatCard({ label, value, icon: Icon, tint, delay }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${tint}`}>
            <Icon size={18} />
          </div>
        </div>
        <p className="mt-3 text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
          {(value ?? 0).toLocaleString()}
        </p>
      </Card>
    </motion.div>
  );
}

function OverviewTab({ stats, pendingCount, goTo }) {
  const users = stats?.users || [];
  const totalUsers = stats?.totalUsers || 0;
  const proCount = users.filter((u) => u.plan === 'pro').length;
  const freeCount = Math.max(totalUsers - proCount, 0);
  const proPct = totalUsers > 0 ? Math.round((proCount / totalUsers) * 100) : 0;
  const avgOrders = totalUsers > 0 ? ((stats?.totalOrders || 0) / totalUsers).toFixed(1) : '0.0';
  const popular = stats?.popularForms || [];

  return (
    <div className="space-y-6">
      {pendingCount > 0 && (
        <button
          onClick={() => goTo('upgrades')}
          className="w-full flex items-center gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left hover:bg-amber-100/70 transition"
        >
          <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <Zap size={18} />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-900">
              {pendingCount} upgrade request{pendingCount > 1 ? 's' : ''} waiting for review
            </p>
            <p className="text-xs text-amber-700">Click to review payments</p>
          </div>
          <ArrowUpRight size={18} className="text-amber-700" />
        </button>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Total users" value={stats?.totalUsers} icon={Users} tint="bg-blue-50 text-blue-600" delay={0} />
        <StatCard label="Forms" value={stats?.totalForms} icon={FileText} tint="bg-indigo-50 text-indigo-600" delay={0.05} />
        <StatCard label="Orders" value={stats?.totalOrders} icon={ShoppingCart} tint="bg-emerald-50 text-emerald-600" delay={0.1} />
        <StatCard label="Pro members" value={proCount} icon={Crown} tint="bg-amber-50 text-amber-600" delay={0.15} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Top forms */}
        <Card className="lg:col-span-2">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-slate-900">Top performing forms</h3>
              <p className="text-sm text-slate-500">Ranked by number of orders</p>
            </div>
            <TrendingUp size={18} className="text-slate-300" />
          </div>
          {popular.length === 0 ? (
            <EmptyState icon={FileText} title="No data yet" text="Popular forms will appear here once orders start coming in." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {popular.map((form, i) => (
                <li key={i} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50/60 transition">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 text-sm font-semibold flex items-center justify-center">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 truncate">{form.title}</p>
                    <p className="text-xs text-slate-500 truncate">by {form.ownerName || 'Unknown'}</p>
                  </div>
                  <div className="flex gap-6 text-right">
                    <div>
                      <p className="text-[11px] text-slate-400">Orders</p>
                      <p className="text-sm font-semibold text-emerald-600 tabular-nums">{form.orderCount}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Views</p>
                      <p className="text-sm font-semibold text-slate-700 tabular-nums">{form.views || 0}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Side column */}
        <div className="space-y-6">
          <Card className="p-6 bg-gradient-to-br from-indigo-600 to-violet-700 border-transparent text-white">
            <p className="text-sm text-indigo-100">Average orders per user</p>
            <p className="text-4xl font-bold mt-2 tabular-nums">{avgOrders}</p>
            <p className="text-xs text-indigo-200 mt-3">Across all registered accounts</p>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900">Plan distribution</h3>
              <span className="text-xs font-semibold text-indigo-600">{proPct}% Pro</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${proPct}%` }}
                className="h-full bg-indigo-600 rounded-full"
              />
            </div>
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> Pro
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">{proCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-200" /> Free
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">{freeCount}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Users                                                                     */
/* -------------------------------------------------------------------------- */

function UsersTab({ stats, search, setSearch, updating, onTogglePlan }) {
  const [planFilter, setPlanFilter] = useState('all');
  const [expanded, setExpanded] = useState(null);

  const users = useMemo(() => {
    const q = search.toLowerCase();
    return (stats?.users || []).filter((u) => {
      const matchesSearch =
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.shopName || '').toLowerCase().includes(q);
      const matchesPlan = planFilter === 'all' || (planFilter === 'pro' ? u.plan === 'pro' : u.plan !== 'pro');
      return matchesSearch && matchesPlan;
    });
  }, [stats, search, planFilter]);

  return (
    <Card className="overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or shop…"
            className="w-full pl-10 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex p-1 bg-slate-100 rounded-xl">
            {[
              { id: 'all', label: 'All' },
              { id: 'pro', label: 'Pro' },
              { id: 'free', label: 'Free' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setPlanFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${
                  planFilter === f.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-sm text-slate-500 whitespace-nowrap">{users.length} users</span>
        </div>
      </div>

      {users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" text="Try a different search term or filter." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[720px]">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                <th className="px-6 py-3">User</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Forms</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => {
                const isOpen = expanded === user._id;
                const remaining = user.plan === 'pro' ? getTimeRemaining(user.planExpiresAt) : null;
                const isPro = user.plan === 'pro';

                return (
                  <Fragment key={user._id}>
                    <tr className={`transition ${isOpen ? 'bg-slate-50/70' : 'hover:bg-slate-50/50'}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={user.name} />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">{user.name || 'Unnamed'}</p>
                            <p className="text-sm text-slate-500 truncate">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-col items-start gap-1">
                          <PlanBadge plan={user.plan} />
                          {remaining && (
                            <span className={`text-xs flex items-center gap-1 ${remaining.expired ? 'text-red-500' : 'text-slate-500'}`}>
                              <Clock size={11} /> {remaining.text}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700 tabular-nums">
                        <span className="inline-flex items-center gap-1.5"><FileText size={14} className="text-slate-400" />{user.formCount ?? 0}</span>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700 tabular-nums">
                        <span className="inline-flex items-center gap-1.5"><ShoppingCart size={14} className="text-slate-400" />{user.totalOrders || 0}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => onTogglePlan(user)}
                            disabled={updating === user._id}
                            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-60 ${
                              isPro
                                ? 'text-red-600 bg-red-50 hover:bg-red-100'
                                : 'text-white bg-indigo-600 hover:bg-indigo-700'
                            }`}
                          >
                            {updating === user._id ? 'Updating…' : isPro ? 'Revoke Pro' : 'Grant Pro'}
                          </button>
                          <button
                            onClick={() => setExpanded(isOpen ? null : user._id)}
                            aria-label="Toggle details"
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition"
                          >
                            <ChevronDown size={18} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isOpen && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={5} className="px-6 pb-6 pt-2">
                          <div className="grid lg:grid-cols-3 gap-6">
                            <div className="space-y-3">
                              <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Account details</h5>
                              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 text-sm">
                                {user.shopName && (
                                  <div className="flex justify-between gap-4 px-4 py-3">
                                    <span className="text-slate-500">Shop</span>
                                    <span className="font-medium text-slate-900 truncate">{user.shopName}</span>
                                  </div>
                                )}
                                <div className="flex justify-between gap-4 px-4 py-3">
                                  <span className="text-slate-500">Joined</span>
                                  <span className="font-medium text-slate-900">{fmtDate(user.createdAt)}</span>
                                </div>
                                {isPro && user.planExpiresAt && (
                                  <div className="flex justify-between gap-4 px-4 py-3">
                                    <span className="text-slate-500">Pro expires</span>
                                    <span className="font-medium text-slate-900">{fmtDate(user.planExpiresAt)}</span>
                                  </div>
                                )}
                                <div className="flex items-center justify-between gap-4 px-4 py-3">
                                  <span className="text-slate-500">User ID</span>
                                  <button
                                    onClick={() => copyText(user._id)}
                                    className="flex items-center gap-1.5 font-mono text-xs text-indigo-600 hover:text-indigo-800 truncate"
                                    title="Copy ID"
                                  >
                                    <span className="truncate max-w-[120px]">{user._id}</span>
                                    <Copy size={12} />
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="lg:col-span-2">
                              <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                                Forms ({user.forms?.length || 0})
                              </h5>
                              {user.forms?.length > 0 ? (
                                <div className="grid sm:grid-cols-2 gap-3">
                                  {user.forms.map((form) => (
                                    <div key={form.id} className="bg-white border border-slate-200 rounded-xl p-4">
                                      <p className="font-medium text-slate-900 truncate">{form.title}</p>
                                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                                        <span className="flex items-center gap-1.5"><Eye size={13} /> {form.views} views</span>
                                        <span className="flex items-center gap-1.5"><Package size={13} /> {form.orders} orders</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="bg-white border border-dashed border-slate-300 rounded-xl py-8 text-center text-sm text-slate-500">
                                  This user has no forms yet.
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Upgrade requests                                                          */
/* -------------------------------------------------------------------------- */

function InfoChip({ icon: Icon, label, value, mono = true, accent = 'text-slate-900' }) {
  return (
    <button
      onClick={() => value && copyText(value)}
      title="Click to copy"
      className="group text-left p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-indigo-300 hover:bg-white transition min-w-0"
    >
      <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1">
        <span className="flex items-center gap-1.5"><Icon size={12} /> {label}</span>
        <Copy size={11} className="opacity-0 group-hover:opacity-100 transition" />
      </div>
      <p className={`text-sm font-semibold truncate ${mono ? 'font-mono' : ''} ${accent}`}>{value || '—'}</p>
    </button>
  );
}

function UpgradeRequestsTab({ onRefresh, askConfirm }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);
  const [filter, setFilter] = useState('pending');

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/upgrade-requests?status=${filter}`);
      const data = await res.json();
      setRequests(data.requests || []);
    } catch (error) {
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const processRequest = async (requestId, action, adminNote = '') => {
    setProcessing(requestId);
    try {
      const res = await fetch('/api/admin/upgrade-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, action, adminNote }),
      });

      if (res.ok) {
        toast.success(action === 'approve' ? 'Request approved' : 'Request rejected');
        fetchRequests();
        onRefresh();
      } else {
        toast.error('Action failed');
      }
    } catch (error) {
      toast.error('Network error');
    } finally {
      setProcessing(null);
    }
  };

  const handleProcess = (request, action) => {
    const approve = action === 'approve';
    askConfirm({
      title: approve ? 'Approve this upgrade?' : 'Reject this request?',
      description: `${request.userId?.name || 'This user'} ${
        approve ? 'will be upgraded to Pro.' : 'will not be upgraded.'
      } Check the transaction ID before you continue.`,
      confirmLabel: approve ? 'Approve' : 'Reject',
      tone: approve ? 'primary' : 'danger',
      onConfirm: () => processRequest(request._id, action),
    });
  };

  return (
    <Card className="overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex p-1 bg-slate-100 rounded-xl self-start">
          {['pending', 'approved', 'rejected', 'all'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium capitalize transition ${
                filter === status ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
        <button
          onClick={fetchRequests}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100 transition"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center"><Spinner className="w-8 h-8" /></div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={filter === 'pending' ? 'All caught up' : 'No requests found'}
          text={filter === 'pending' ? 'There are no pending upgrade requests right now.' : 'Nothing to show for this filter.'}
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {requests.map((request, idx) => (
            <motion.li
              key={request._id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx, 8) * 0.03 }}
              className="p-5 sm:p-6"
            >
              <div className="flex flex-col xl:flex-row gap-5 xl:items-center">
                <div className="flex-1 min-w-0 space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name={request.userId?.name} />
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{request.userId?.name || 'Unknown user'}</p>
                      <p className="text-sm text-slate-500 truncate">{request.userId?.email}</p>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <InfoChip icon={Smartphone} label="Phone" value={request.phone} />
                    <InfoChip icon={Hash} label="Ref code" value={request.refCode} accent="text-indigo-600" />
                    <InfoChip icon={CreditCard} label="Transaction ID" value={request.trxId} accent="text-emerald-600" />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5"><Clock size={12} /> {fmtDateTime(request.createdAt)}</span>
                    {request.isFirstUpgrade && (
                      <span className="flex items-center gap-1.5 text-amber-600 font-medium">
                        <Sparkles size={12} /> Introductory plan (৳{request.amount})
                      </span>
                    )}
                  </div>
                </div>

                {request.status === 'pending' && (
                  <div className="flex gap-2 xl:w-60">
                    <button
                      onClick={() => handleProcess(request, 'approve')}
                      disabled={processing === request._id}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition disabled:opacity-50"
                    >
                      <CheckCircle2 size={16} /> Approve
                    </button>
                    <button
                      onClick={() => handleProcess(request, 'reject')}
                      disabled={processing === request._id}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-red-600 hover:bg-red-50 hover:border-red-200 text-sm font-semibold transition disabled:opacity-50"
                    >
                      <XCircle size={16} /> Reject
                    </button>
                  </div>
                )}
              </div>
            </motion.li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Maintenance                                                               */
/* -------------------------------------------------------------------------- */

function MaintenanceTab({ busy, onCleanup }) {
  return (
    <div className="max-w-2xl">
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 shrink-0 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Trash2 size={20} />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-slate-900">Clean up upgrade requests</h3>
            <p className="text-sm text-slate-500 mt-1 leading-relaxed">
              Removes duplicate and old upgrade requests and keeps only the most recent processed ones. This cannot be undone.
            </p>
            <button
              onClick={onCleanup}
              disabled={busy}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition disabled:opacity-60"
            >
              {busy ? <Spinner className="w-4 h-4 !border-white/40 !border-t-white" /> : <Trash2 size={16} />}
              Run cleanup
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page shell                                                                */
/* -------------------------------------------------------------------------- */

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [search, setSearch] = useState('');
  const [updating, setUpdating] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [cleaning, setCleaning] = useState(false);

  const askConfirm = useCallback((d) => setDialog(d), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  useEffect(() => {
    fetch('/api/admin/auth')
      .then((res) => setIsAdminAuthenticated(res.ok))
      .finally(() => setCheckingAuth(false));
  }, []);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Failed to fetch');
      setStats(await res.json());
    } catch (error) {
      toast.error('Failed to load system metrics');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPendingCount = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/upgrade-requests?status=pending');
      const data = await res.json();
      setPendingCount((data.requests || []).length);
    } catch {
      /* badge is optional */
    }
  }, []);

  const refreshAll = useCallback(() => {
    fetchStats();
    fetchPendingCount();
  }, [fetchStats, fetchPendingCount]);

  useEffect(() => {
    if (isAdminAuthenticated) refreshAll();
  }, [isAdminAuthenticated, refreshAll]);

  const updatePlan = async (userId, newPlan) => {
    setUpdating(userId);
    try {
      const res = await fetch('/api/admin/update-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, plan: newPlan }),
      });
      if (res.ok) {
        toast.success('Plan updated');
        fetchStats();
      } else {
        toast.error('Update failed');
      }
    } catch (e) {
      toast.error('Network error during update');
    } finally {
      setUpdating(null);
    }
  };

  const handleTogglePlan = (user) => {
    const newPlan = user.plan === 'pro' ? 'free' : 'pro';
    askConfirm({
      title: newPlan === 'pro' ? 'Grant Pro access?' : 'Revoke Pro access?',
      description: `Switch ${user.name || 'this user'} to the ${newPlan.toUpperCase()} plan.`,
      confirmLabel: newPlan === 'pro' ? 'Grant Pro' : 'Revoke',
      tone: newPlan === 'pro' ? 'primary' : 'danger',
      onConfirm: () => updatePlan(user._id, newPlan),
    });
  };

  const runCleanup = async () => {
    setCleaning(true);
    try {
      const res = await fetch('/api/admin/maintenance/cleanup-requests', {
        method: 'POST',
      });
      if (res.ok) {
        toast.success('Database cleanup completed');
        refreshAll();
      } else {
        toast.error('Cleanup failed');
      }
    } catch (e) {
      toast.error('Error during maintenance');
    } finally {
      setCleaning(false);
    }
  };

  const handleCleanup = () =>
    askConfirm({
      title: 'Clean up upgrade requests?',
      description:
        'This will delete all duplicate and old upgrade requests, keeping only the most recent processed ones.',
      confirmLabel: 'Run cleanup',
      tone: 'danger',
      onConfirm: runCleanup,
    });

  const logout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {});
    setIsAdminAuthenticated(false);
    setStats(null);
  };

  const goTo = (id) => {
    setActiveTab(id);
    setMobileNav(false);
  };

  /* ---- gates ---- */
  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Spinner className="w-8 h-8" />
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return <LoginScreen onLogin={() => setIsAdminAuthenticated(true)} />;
  }

  const meta = PAGE_META[activeTab];

  const sidebar = (
    <div className="h-full flex flex-col bg-white">
      <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100">
        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
          <Shield size={18} />
        </div>
        <div className="leading-tight">
          <p className="font-semibold text-slate-900">Admin Console</p>
          <p className="text-xs text-slate-500">Control center</p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => goTo(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <item.icon size={18} className={active ? 'text-indigo-600' : 'text-slate-400'} />
              <span className="flex-1 text-left">{item.label}</span>
              {item.id === 'upgrades' && pendingCount > 0 && (
                <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-amber-500 text-white text-xs font-semibold flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-100 space-y-1">
        <Link
          href="/"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
        >
          <ArrowUpRight size={18} className="text-slate-400" /> Back to app
        </Link>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition"
        >
          <LogOut size={18} className="text-slate-400" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 selection:bg-indigo-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 border-r border-slate-200 z-30">{sidebar}</aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileNav && (
          <>
            <motion.div
              className="lg:hidden fixed inset-0 z-40 bg-slate-900/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNav(false)}
            />
            <motion.aside
              className="lg:hidden fixed inset-y-0 left-0 w-72 z-50 shadow-2xl"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.2 }}
            >
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="h-16 sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-slate-200 px-4 sm:px-8 flex items-center gap-3">
          <button
            onClick={() => setMobileNav(true)}
            className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-semibold text-slate-900 truncate">{meta.title}</h1>
          </div>
          <span className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Operational
          </span>
          <button
            onClick={refreshAll}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition"
            aria-label="Refresh data"
            title="Refresh"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </header>

        <main className="p-4 sm:p-8 max-w-[1400px] mx-auto">
          <p className="text-sm text-slate-500 mb-6">{meta.desc}</p>

          {loading && !stats && activeTab !== 'upgrades' && activeTab !== 'maintenance' ? (
            <div className="py-32 flex justify-center"><Spinner className="w-8 h-8" /></div>
          ) : (
            <>
              {activeTab === 'overview' && <OverviewTab stats={stats} pendingCount={pendingCount} goTo={goTo} />}
              {activeTab === 'users' && (
                <UsersTab
                  stats={stats}
                  search={search}
                  setSearch={setSearch}
                  updating={updating}
                  onTogglePlan={handleTogglePlan}
                />
              )}
              {activeTab === 'upgrades' && <UpgradeRequestsTab onRefresh={refreshAll} askConfirm={askConfirm} />}
              {activeTab === 'maintenance' && <MaintenanceTab busy={cleaning} onCleanup={handleCleanup} />}
            </>
          )}
        </main>
      </div>

      <ConfirmDialog dialog={dialog} onClose={closeDialog} />
    </div>
  );
}