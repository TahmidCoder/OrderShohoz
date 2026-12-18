"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock3 } from "lucide-react";

export default function SubscriptionAlert() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    fetch("/api/user/plan-status")
      .then(response => response.ok ? response.json() : null)
      .then(setStatus)
      .catch(() => null);
  }, []);

  if (!status?.trialActive || !status.trialExpiresAt) return null;
  const remainingMs = new Date(status.trialExpiresAt).getTime() - Date.now();
  const remainingDays = Math.ceil(remainingMs / 86400000);
  if (remainingDays > 3) return null;

  return (
    <div className="relative z-50 flex items-center justify-between gap-4 bg-slate-950 px-6 py-3 text-white">
      <div className="flex items-center gap-3">
        <Clock3 className="h-4 w-4 text-amber-400" />
        <p className="text-sm font-semibold">Your trial ends in {remainingDays} day{remainingDays === 1 ? "" : "s"}.</p>
      </div>
      <Link href="/dashboard/upgrade" className="whitespace-nowrap rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-950">
        Upgrade
      </Link>
    </div>
  );
}
