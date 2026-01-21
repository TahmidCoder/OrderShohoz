"use client";

import { Package } from "lucide-react";

/**
 * Pro Feature Lock Component
 * Shows a lock overlay for features that are only available in Pro plan
 */
export default function ProFeatureLock({ 
  featureName = "This Feature",
  description = "This feature is available in Pro plan",
  children,
  isPro = false,
  showBadge = true
}) {
  if (isPro) {
    // Pro user - show feature normally with optional badge
    return (
      <div className="relative">
        {showBadge && (
          <span className="absolute top-4 right-4 z-10 text-[10px] font-black px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
            PRO
          </span>
        )}
        {children}
      </div>
    );
  }

  // Free user - show locked overlay
  return (
    <div className="relative">
      {/* Lock Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-50/95 to-slate-100/95 backdrop-blur-sm z-20 flex items-center justify-center rounded-2xl">
        <div className="text-center p-6">
          <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Package className="w-8 h-8 text-emerald-600" />
          </div>
          <p className="text-sm font-black text-slate-700 mb-2">🔒 Pro Feature</p>
          <p className="text-xs text-slate-500 mb-4 max-w-xs">{description}</p>
          <a 
            href="/dashboard/upgrade" 
            className="inline-block px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-black rounded-xl hover:from-emerald-600 hover:to-teal-600 transition-all shadow-lg"
          >
            Upgrade to Pro
          </a>
        </div>
      </div>
      
      {/* Blurred Content */}
      <div className="opacity-40 pointer-events-none">
        {children}
      </div>
    </div>
  );
}
