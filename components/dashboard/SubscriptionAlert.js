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
  
  if (subStatus.secondsRemaining !== null && subStatus.secondsRemaining <= SUBSCRIPTION_CONFIG.ALERT_THRESHOLD_DAYS * 24 * 60 * 60 && subStatus.secondsRemaining > 0) {
    const days = Math.floor(subStatus.secondsRemaining / (24 * 60 * 60));
    const hours = Math.floor((subStatus.secondsRemaining % (24 * 60 * 60)) / (60 * 60));
    const minutes = Math.floor((subStatus.secondsRemaining % (60 * 60)) / 60);
    
    return (
      <div className="bg-gradient-to-r from-red-600 via-orange-600 to-red-600 text-white px-6 py-4 flex items-center justify-between shadow-2xl relative z-50 animate-pulse">
        <div className="flex items-center gap-4">
          <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-base font-black tracking-tight text-white leading-tight">
              PRO SUBSCRIPTION EXPIRING SOON!
            </p>
            <p className="text-xs font-bold text-white/90">
              Only {days > 0 ? `${days}d ` : ''}{hours}h {minutes}m remaining. Upgrade to prevent your forms from being disabled.
            </p>
          </div>
        </div>
        <Link 
          href="/dashboard/upgrade" 
          className="px-6 py-2.5 bg-white text-red-600 text-sm font-black rounded-xl shadow-xl hover:scale-105 transition-all flex items-center gap-2 whitespace-nowrap"
        >
          <Crown className="w-4 h-4" /> UPGRADE NOW
        </Link>
      </div>
    );
  }

  return null;
}
