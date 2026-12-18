"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { getUserData } from "@/lib/userStorage";
import {
  Home,
  FileText,
  Plus,
  List,
  Package,
  UsersRound,
  ArrowUpCircle,
  X,
} from "lucide-react";

export default function Sidebar({ isMobileOpen, setIsMobileOpen }) {
  const pathname = usePathname();
  const [isDesktop, setIsDesktop] = useState(true);
  const [loading, setLoading] = useState(true);
  const [hideUpgrade, setHideUpgrade] = useState(true); // Hidden by default to prevent flashing

  useEffect(() => {
    const checkScreen = () => setIsDesktop(window.innerWidth >= 1024);
    checkScreen();
    window.addEventListener("resize", checkScreen);

    // Check upgrade visibility
    const checkUpgradeVisibility = () => {
      const user = getUserData();
      if (!user) {
        setLoading(true);
        return;
      }

      // Show upgrade link for Free users.
      // For Pro users, they can use the persistent top alert or navigate directly if needed.
      // But let's show it if they are Free.
      setHideUpgrade(user.plan === "pro");
      setLoading(false);
    };

    checkUpgradeVisibility();
    const handleUserUpdate = () => checkUpgradeVisibility();
    window.addEventListener('order-sohoj:user-updated', handleUserUpdate);
    window.addEventListener('storage', handleUserUpdate);

    return () => {
      window.removeEventListener("resize", checkScreen);
      window.removeEventListener('order-sohoj:user-updated', handleUserUpdate);
      window.removeEventListener('storage', handleUserUpdate);
    };
  }, []);

  const menuItems = [
    { icon: Home, label: "Overview", href: "/dashboard", exact: true },
    { icon: Package, label: "Products", href: "/dashboard/products" },
    {
      icon: FileText,
      label: "Forms",
      submenu: [
        { icon: Plus, label: "Create Form", href: "/dashboard/form/create" },
        { icon: List, label: "My Forms", href: "/dashboard/form/myforms" },
      ],
    },
    { icon: Package, label: "Orders", href: "/dashboard/orders" },
    { icon: UsersRound, label: "Customers", href: "/dashboard/customers" },
  ];

  const isActive = (href, exact = false) => {
    if (exact) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const sidebarVariants = {
    open: { x: 0 },
    closed: { x: "-100%" },
  };

  return (
    <>
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={isDesktop ? "open" : isMobileOpen ? "open" : "closed"}
        variants={sidebarVariants}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed lg:sticky top-0 left-0 h-screen w-72 bg-white border-r border-slate-200 flex flex-col z-50 overflow-hidden"
      >
        {/* Logo */}
        <div className="h-20 flex items-center justify-between px-6 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-15 h-10 relative rounded-xl overflow-hidden ">
              <img
                src="/logo.png"
                alt="OrderShohoz Logo"
                className="object-cover w-full h-full"
              />
            </div>
            <span className="font-bold text-xl text-slate-900">
              OrderShohoz
            </span>
          </div>
          <button
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {menuItems.map((item, index) => (
            <div key={index}>
              {item.submenu ? (
                <div>
                  <div className="flex items-center gap-3 px-4 py-2 text-sm font-semibold text-slate-500 uppercase tracking-wide">
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </div>
                  <div className="ml-4 space-y-1 mt-1">
                    {item.submenu.map((subitem, subindex) => (
                      <Link
                        key={subindex}
                        href={subitem.href}
                        onClick={() => setIsMobileOpen(false)}
                        className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                          isActive(subitem.href)
                            ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <subitem.icon className="w-5 h-5" />
                        {subitem.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <Link
                  href={item.href}
                  onClick={() => setIsMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive(item.href, item.exact)
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </Link>
              )}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 shrink-0">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4">
            <p className="text-sm font-semibold text-slate-900 mb-1">
              Need help?
            </p>
            <p className="text-xs text-slate-600 mb-3">Contact us </p>
            <a
              href="https://m.me/TahmidFB"
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center py-2 bg-white text-blue-600 text-sm font-semibold rounded-lg hover:bg-blue-50 transition-colors"
            >
              Get Support
            </a>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
