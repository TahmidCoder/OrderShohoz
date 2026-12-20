"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  Eye,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const statusStyles = {
  pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  confirmed: "bg-blue-50 text-blue-700 ring-blue-600/20",
  delivered: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  cancelled: "bg-red-50 text-red-700 ring-red-600/20",
};

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState(null);
  const [forms, setForms] = useState([]);
  const [selectedForm, setSelectedForm] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (formId = selectedForm) => {
    setLoading(true);
    try {
      const [analyticsRes, formsRes] = await Promise.all([
        fetch(`/api/analytics?formId=${encodeURIComponent(formId)}`, {
          cache: "no-store",
        }),
        fetch("/api/forms", { cache: "no-store" }),
      ]);
      if (analyticsRes.ok) setStats(await analyticsRes.json());
      if (formsRes.ok) setForms((await formsRes.json()).forms || []);
    } finally {
      setLoading(false);
    }
  }, [selectedForm]);

  useEffect(() => {
    load();
  }, [load]);

  const chartData = useMemo(() => {
    const source = new Map(
      (stats?.chartData || []).map((item) => [item.date, item.orders || 0]),
    );
    const bangladeshNow = new Date(Date.now() + 6 * 60 * 60 * 1000);
    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date(
        Date.UTC(
          bangladeshNow.getUTCFullYear(),
          bangladeshNow.getUTCMonth(),
          bangladeshNow.getUTCDate() - (13 - index),
        ),
      );
      const key = [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, "0"),
        String(date.getUTCDate()).padStart(2, "0"),
      ].join("-");
      return {
        key,
        date: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "Asia/Dhaka",
        }),
        orders: source.get(key) || 0,
      };
    });
  }, [stats]);

  const kpis = [
    {
      label: "Sales today",
      value: `৳${Number(stats?.todaysStats?.revenue || 0).toLocaleString()}`,
      icon: CircleDollarSign,
      tone: "text-emerald-700 bg-emerald-50",
    },
    {
      label: "Sales this month",
      value: `৳${Number(stats?.monthRevenue || 0).toLocaleString()}`,
      icon: CalendarDays,
      tone: "text-blue-700 bg-blue-50",
    },
    {
      label: "Pending orders",
      value: stats?.pending || 0,
      icon: ShoppingBag,
      tone: "text-amber-700 bg-amber-50",
    },
    {
      label: "Form views",
      value: stats?.views || 0,
      icon: Eye,
      tone: "text-sky-700 bg-sky-50",
    },
    {
      label: "Return / cancel rate",
      value: `${stats?.returnRate || 0}%`,
      icon: RotateCcw,
      tone: "text-violet-700 bg-violet-50",
    },
  ];

  if (loading && !stats) {
    return (
      <div className="mx-auto max-w-[1440px] space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-3">
            <div className="h-9 w-72 max-w-[70vw] animate-pulse rounded-lg bg-slate-200" />
            <div className="h-4 w-56 max-w-[55vw] animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-10 w-52 animate-pulse rounded-xl bg-slate-200" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-3">
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
                  <div className="h-8 w-20 animate-pulse rounded bg-slate-100" />
                </div>
                <div className="h-11 w-11 animate-pulse rounded-xl bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,.85fr)]">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <div className="mb-8 flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="h-5 w-5 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="flex h-[330px] items-end gap-3 overflow-hidden rounded-xl border-b border-slate-100 px-3 pb-3">
              {Array.from({ length: 14 }).map((_, index) => (
                <div
                  key={index}
                  className="flex-1 animate-pulse rounded-t-md bg-slate-100"
                  style={{ height: `${35 + ((index * 17) % 55)}%` }}
                />
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-950 p-6">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-700" />
            <div className="mt-3 h-6 w-44 animate-pulse rounded bg-slate-800" />
            <div className="mt-6 space-y-3">
              <div className="h-20 animate-pulse rounded-xl bg-slate-800" />
              <div className="h-20 animate-pulse rounded-xl bg-slate-900" />
            </div>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          <div className="border-b border-slate-100 px-6 py-5">
            <div className="h-5 w-32 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-3 w-48 animate-pulse rounded bg-slate-100" />
          </div>
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-6 border-b border-slate-100 px-6 py-5 last:border-0">
              <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
              <div className="h-4 flex-1 animate-pulse rounded bg-slate-100" />
              <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Welcome back 👋 {session?.user?.name ? `, ${session.user.name}` : ""}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Here is how your business is performing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedForm}
            onChange={(event) => setSelectedForm(event.target.value)}
            className="h-10 max-w-52 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-400"
            aria-label="Filter dashboard by form"
          >
            <option value="all">All forms</option>
            {forms.map((form) => (
              <option key={form._id} value={form._id}>
                {form.title}
              </option>
            ))}
          </select>
          <button
            onClick={() => load()}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </section>

      {!loading && forms.length === 0 ? (
        <motion.section
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(15,23,42,.04)]"
        >
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-blue-50 text-3xl">
            📝
          </div>
          <h2 className="mt-5 text-2xl font-black text-slate-950">You do not have any forms yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Create your first order form to start collecting orders and see your store activity here.
          </p>
          <Link
            href="/dashboard/form/create"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3 font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700"
          >
            Create Your First Form
          </Link>
        </motion.section>
      ) : (
        <>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((Kpi) => (
          <div
            key={Kpi.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)]"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">
                  {Kpi.label}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
                  {loading ? "—" : Kpi.value}
                </p>
              </div>
              <div
                className={`grid h-11 w-11 place-items-center rounded-xl ${Kpi.tone}`}
              >
                <Kpi.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,.85fr)]">
        <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,.04)] sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-950">
                Orders overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">Last 14 days</p>
            </div>
            <PackageCheck className="h-5 w-5 text-slate-400" />
          </div>
          <div className="h-[330px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  minTickGap={18}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    fontSize: 13,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="orders"
                  stroke="#2563eb"
                  strokeWidth={3}
                  fill="url(#ordersFill)"
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200/80 bg-slate-950 p-6 text-white">
          <p className="text-sm font-medium text-slate-400">Quick actions</p>
          <h2 className="mt-1 text-xl font-bold">Manage your store</h2>
          <div className="mt-6 space-y-3">
            <Link
              href="/dashboard/form/create"
              className="flex items-center justify-between rounded-xl bg-white p-4 text-slate-950 hover:bg-blue-50"
            >
              <div>
                <p className="font-bold">Create an order form</p>
                <p className="mt-1 text-xs text-slate-500">
                  Start collecting orders
                </p>
              </div>
              <ArrowUpRight className="h-5 w-5" />
            </Link>
            <Link
              href="/dashboard/orders"
              className="flex items-center justify-between rounded-xl border border-slate-700 p-4 hover:bg-slate-900"
            >
              <div>
                <p className="font-bold">View orders</p>
                <p className="mt-1 text-xs text-slate-400">
                  Review and update status
                </p>
              </div>
              <ArrowUpRight className="h-5 w-5" />
            </Link>
          </div>
        </aside>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,.04)]">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-950">Recent orders</h2>
            <p className="mt-1 text-sm text-slate-500">
              Latest activity across your store
            </p>
          </div>
          <Link
            href="/dashboard/orders"
            className="text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead>
              <tr className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-3">Order</th>
                <th className="px-6 py-3">Customer</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(stats?.recentOrders || []).map((order) => {
                const customer =
                  order.customerData && typeof order.customerData === "object"
                    ? Object.fromEntries(
                        order.customerData instanceof Map
                          ? order.customerData
                          : Object.entries(order.customerData),
                      )
                    : {};
                return (
                  <tr key={order._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-bold text-slate-950">
                      #{String(order._id).slice(-6).toUpperCase()}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-700">
                      {customer.name || customer.Name || "Customer"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ring-1 ring-inset ${statusStyles[order.status] || "bg-slate-50 text-slate-700 ring-slate-600/20"}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-slate-950">
                      ৳{Number(order.totalAmount || 0).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
              {(!stats?.recentOrders || stats.recentOrders.length === 0) && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    {loading ? "Loading orders..." : "No recent orders found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
