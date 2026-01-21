"use client";

import { motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";

/**
 * Order Limit Warning Banner
 * Shows warning when free users are approaching their monthly order limit
 */
export default function OrderLimitWarning({ isPro, currentOrders, limit = 50 }) {
  // Don't show for Pro users
  if (isPro) return null;
  
  // Only show when user has used 2 or more orders
  if (currentOrders < 2) return null;

  const isAtLimit = currentOrders >= limit;
  const ordersRemaining = Math.max(0, limit - currentOrders);

  return (
    <motion.div 
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className={`${isAtLimit ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'} border-2 rounded-3xl p-6 relative overflow-hidden mb-8`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 ${isAtLimit ? 'bg-red-600' : 'bg-orange-600'} rounded-2xl flex items-center justify-center text-white shadow-lg`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className={`text-lg font-black ${isAtLimit ? 'text-red-900' : 'text-orange-900'}`}>
              {isAtLimit ? 'Order Limit Reached!' : 'Order Limit Warning'}
            </h3>
            <p className={`${isAtLimit ? 'text-red-700' : 'text-orange-700'} font-medium`}>
              {isAtLimit 
                ? `You've used all ${limit} monthly orders. Upgrade to Pro for unlimited orders.`
                : `You've used ${currentOrders} of ${limit} monthly orders. ${ordersRemaining} remaining.`
              }
            </p>
          </div>
        </div>
        <Link 
          href="/dashboard/upgrade"
          className={`px-6 py-3 ${isAtLimit ? 'bg-red-600 hover:bg-red-700' : 'bg-orange-600 hover:bg-orange-700'} text-white font-black rounded-xl transition-all shadow-lg whitespace-nowrap`}
        >
          Upgrade to Pro
        </Link>
      </div>
    </motion.div>
  );
}
