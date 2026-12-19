"use client";

import Link from "next/link";
import { Clock3 } from "lucide-react";
import { SUBSCRIPTION_CONFIG } from "@/lib/subscriptionConfig";

export default function SubscriptionAlert({ status = null }) {
  const isActive =
    (status?.trialActive && status.subscriptionType === "trial") ||
    (status?.paidActive && status.subscriptionType === "pro");
  if (!isActive || !status?.remainingDays) return null;
  const remainingDays = status.remainingDays;
  if (remainingDays === null || remainingDays === undefined) return null;
  if (remainingDays > SUBSCRIPTION_CONFIG.ALERT_THRESHOLD_DAYS) return null;

  const label = status.subscriptionType === "pro" ? "Pro subscription" : "trial";

  return (
    <div className="relative z-50 flex items-center justify-between gap-4 bg-slate-950 px-6 py-3 text-white">
      <div className="flex items-center gap-3">
        <Clock3 className="h-4 w-4 text-amber-400" />
        <p className="text-sm font-semibold">Your {label} ends in {remainingDays} day{remainingDays === 1 ? "" : "s"}.</p>
      </div>
      <Link href="/dashboard/upgrade" className="whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-950">
        Upgrade
      </Link>
    </div>
  );
}
