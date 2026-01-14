"use client";

import { useState } from "react";
import { SessionProvider } from "next-auth/react";
import Sidebar from "@/components/dashboard/Sidebar";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import SubscriptionAlert from "@/components/dashboard/SubscriptionAlert";

export default function DashboardLayout({ children }) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <SessionProvider>
      <div className="min-h-screen bg-slate-50 flex">
        <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />
        
        <div className="flex-1 flex flex-col min-w-0">
          <SubscriptionAlert />
          <DashboardHeader setIsMobileOpen={setIsMobileOpen} />
          
          <main className="flex-1 p-6 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SessionProvider>
  );
}
