"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Sidebar from "@/components/dashboard/Sidebar";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import SubscriptionAlert from "@/components/dashboard/SubscriptionAlert";
import { syncUserWithServer } from "@/lib/userStorage";
import { AlertTriangle, ArrowRight, ShieldAlert } from "lucide-react";

export default function DashboardLayout({ children }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);

  useEffect(() => {
    syncUserWithServer();
    fetch("/api/user/plan-status")
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        const now = Date.now();
        const activeExpiry = data?.paidActive
          ? data.planExpiresAt
          : data?.trialActive
            ? data.trialExpiresAt
            : null;
        setSubscriptionStatus(data ? {
          ...data,
          remainingDays: activeExpiry
            ? Math.ceil((new Date(activeExpiry).getTime() - now) / 86400000)
            : null,
          subscriptionType: data.paidActive ? "pro" : data.trialActive ? "trial" : null,
        } : null);
        setAccessChecked(true);
      })
      .catch(() => setAccessChecked(true));
  }, []);

  useEffect(() => {
    if (subscriptionStatus && !subscriptionStatus.accessActive) {
      const preventEscape = (event) => {
        if (event.key === "Escape") event.preventDefault();
      };
      document.addEventListener("keydown", preventEscape);
      return () => document.removeEventListener("keydown", preventEscape);
    }
  }, [subscriptionStatus]);

  if (!accessChecked) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
      </div>
    );
  }

  const accessInactive = subscriptionStatus && !subscriptionStatus.accessActive;

  return (
    <>
      <div className="min-h-screen bg-slate-50 flex">
        <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />

        <div className="flex-1 flex flex-col min-w-0">
          <SubscriptionAlert status={subscriptionStatus} />
          <DashboardHeader setIsMobileOpen={setIsMobileOpen} />

          <main className="flex-1 p-6 overflow-auto" aria-hidden={accessInactive ? "true" : undefined}>
            {children}
          </main>
        </div>
      </div>
      {accessInactive && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="expired-access-title"
        >
          <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-white p-8 shadow-2xl">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-700">
              <AlertTriangle className="h-4 w-4" /> Account access ended
            </div>
            <h2 id="expired-access-title" className="text-2xl font-black text-slate-950">
              Activate your account to continue
            </h2>
            <p className="mt-3 leading-relaxed text-slate-600">
              Your trial or paid period is no longer active. Dashboard data is locked for security until access is restored.
            </p>
            <Link
              href="/upgrade"
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3.5 font-bold text-white transition hover:bg-slate-800"
            >
              Review account activation <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
