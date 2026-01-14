"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, Crown } from "lucide-react";
import Link from "next/link";
import { SUBSCRIPTION_CONFIG } from "@/lib/subscriptionConfig";

export default function SubscriptionAlert() {
  const [subStatus, setSubStatus] = useState(null);

  useEffect(() => {
    const checkSub = async () => {
      try {
        const res = await fetch('/api/user/subscription');
        const data = await res.json();
        setSubStatus(data);
      } catch (error) {
        console.error('Sub check failed');
      }
    };
    checkSub();
  }, []);

  if (!subStatus || subStatus.plan !== 'pro') return null;
  
  const { daysRemaining } = subStatus;
  
  if (daysRemaining !== null && daysRemaining <= SUBSCRIPTION_CONFIG.ALERT_THRESHOLD_DAYS && daysRemaining > 0) {
    return (
      <div className="bg-red-50 border-b border-red-100 px-6 py-3 flex items-center justify-between animate-in slide-in-from-top duration-500">
        <div className="flex items-center gap-3">
          <div className="bg-red-100 p-2 rounded-lg text-red-600">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-red-900">
              Subscription Alert: <span className="underline">{daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} remaining</span>
            </p>
            <p className="text-[10px] font-medium text-red-700">
              Upgrade your plan now to avoid all of your forms being disabled.
            </p>
          </div>
        </div>
        <Link 
          href="/dashboard/upgrade" 
          className="px-4 py-2 bg-red-600 text-white text-xs font-black rounded-xl shadow-lg shadow-red-500/20 hover:bg-red-700 transition-all flex items-center gap-2"
        >
          <Crown className="w-3 h-3" /> Upgrade Now
        </Link>
      </div>
    );
  }

  return null;
}
