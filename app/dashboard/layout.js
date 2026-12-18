"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/dashboard/Sidebar";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import SubscriptionAlert from "@/components/dashboard/SubscriptionAlert";
import { syncUserWithServer } from "@/lib/userStorage";

export default function DashboardLayout({ children }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  const router = useRouter();

  useEffect(() => {
    syncUserWithServer();
    fetch("/api/user/plan-status")
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        setSubscriptionStatus(data ? {
          ...data,
          remainingDays: data.trialExpiresAt
            ? Math.ceil((new Date(data.trialExpiresAt).getTime() - Date.now()) / 86400000)
            : null,
        } : null);
        if (data && !data.accessActive) {
          router.replace("/dashboard/upgrade");
          return;
        }
        setAccessChecked(true);
      })
      .catch(() => setAccessChecked(true));
  }, [router]);

  if (!accessChecked) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />
      
      <div className="flex-1 flex flex-col min-w-0">
        <SubscriptionAlert status={subscriptionStatus} />
        <DashboardHeader setIsMobileOpen={setIsMobileOpen} />
        
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
