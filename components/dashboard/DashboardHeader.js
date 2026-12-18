"use client";

import { useSession, signOut } from "next-auth/react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, Bell, User, Settings, LogOut, Crown } from "lucide-react";

export default function DashboardHeader({ setIsMobileOpen }) {
  const { data: session } = useSession();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const notificationRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userData, setUserData] = useState(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    // Import here to ensure client-side only
    const { getUserData } = require("@/lib/userStorage");
    const localData = getUserData();
    if (localData) {
      setUserData(localData);
    }

    // Listen for storage changes in the same tab
    const handleStorageChange = () => {
      setUserData(getUserData());
    };
    window.addEventListener("storage", handleStorageChange);

    // We can also poll or use a custom event if we want more real-time
    const interval = setInterval(() => {
      setUserData(getUserData());
    }, 2000);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
        setUnreadCount(
          data.notifications?.filter((n) => !n.isRead).length || 0,
        );
      }
    } catch (error) {
      console.error("Failed to fetch notifications");
    }
  };

  const deleteNotifications = async () => {
    if (notifications.length === 0) return;
    try {
      await fetch("/api/notifications", { method: "DELETE" });
      setUnreadCount(0);
      setNotifications([]);
    } catch (error) {
      console.error("Failed to delete notifications");
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000); // Polling every 1 min
    return () => clearInterval(interval);
  }, []);

  const prevNotificationsOpen = useRef(notificationsOpen);
  useEffect(() => {
    if (prevNotificationsOpen.current === true && notificationsOpen === false) {
      deleteNotifications();
    }
    prevNotificationsOpen.current = notificationsOpen;
  }, [notificationsOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    const { clearUserData } = require("@/lib/userStorage");
    clearUserData();
    await signOut({ callbackUrl: "/login" });
  };

  const displayName = userData?.name || session?.user?.name || "User";
  const displayPlan = userData?.plan || session?.user?.plan || "free";
  const displayEmail = userData?.email || session?.user?.email;
  const firstLetter = displayName.charAt(0).toUpperCase() || "U";
  const isPro = displayPlan === "pro";

  return (
    <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-30">
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className="lg:hidden p-2 hover:bg-slate-100 rounded-lg transition-colors"
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* Page Title (can be dynamic) */}
      <div className="hidden lg:block">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
      </div>

      {/* Right Side */}
      <div className="flex items-center gap-4">
        {/* Upgrade Button (show only for free users AFTER mount) */}
        {isMounted && !isPro && (
          <a
            href="/dashboard/upgrade"
            className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-semibold rounded-xl hover:from-emerald-700 hover:to-teal-700 transition-all shadow-lg shadow-emerald-500/30"
          >
            <Crown className="w-4 h-4" />
            Upgrade to Pro
          </a>
        )}

        {/* Notifications */}
        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              if (unreadCount > 0) {
                // Mark as "seen" locally or just leave it.
                // The user wants them deleted ONLY when menu is closed.
              }
            }}
            className="relative p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Bell className="w-5 h-5 text-slate-600" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
            )}
          </button>

          <AnimatePresence>
            {notificationsOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
              >
                <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="font-bold text-slate-900">Notifications</h3>
                  <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
                    {unreadCount} New
                  </span>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length > 0 ? (
                    <div className="divide-y divide-slate-50">
                      {notifications.slice(0, 3).map((n) => (
                        <div
                          key={n._id}
                          className={`p-4 hover:bg-slate-50 transition-colors ${!n.isRead ? "bg-blue-50/30" : ""}`}
                        >
                          <p className="text-sm font-medium text-slate-800 line-clamp-2">
                            {n.message}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-400 text-sm">
                      No notifications yet
                    </div>
                  )}
                </div>
                <div className="p-3 bg-slate-50 text-center border-t border-slate-100">
                  <a
                    href="/dashboard/orders"
                    className="text-xs font-bold text-blue-600 hover:underline"
                    onClick={() => setNotificationsOpen(false)}
                  >
                    See all ({notifications.length}) Orders
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-3 hover:bg-slate-100 rounded-xl p-2 transition-colors min-w-[120px]"
          >
            {!isMounted ? (
              <div className="flex items-center gap-3 animate-pulse">
                <div className="w-10 h-10 rounded-full bg-slate-100 shadow-sm"></div>
                <div className="hidden md:block space-y-2">
                  <div className="h-3 bg-slate-100 rounded w-20"></div>
                  <div className="h-2 bg-slate-100 rounded w-12"></div>
                </div>
              </div>
            ) : (
              <>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold shadow-lg">
                  {firstLetter}
                </div>
                <div className="hidden md:block text-left">
                  <div className="text-sm font-semibold text-slate-900">
                    {displayName}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    {isPro ? (
                      <>
                        <Crown className="w-3 h-3 text-yellow-500" />
                        Pro Plan
                      </>
                    ) : (
                      "Free Plan"
                    )}
                  </div>
                </div>
              </>
            )}
          </button>

          {/* Dropdown Menu */}
          <AnimatePresence>
            {dropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
              >
                <div className="p-4 border-b border-slate-100">
                  <div className="font-semibold text-slate-900">
                    {displayName}
                  </div>
                  <div className="text-xs text-slate-500">{displayEmail}</div>
                </div>
                <div className="p-2">
                  <a
                    href="/settings"
                    className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </a>
                  {!isPro && (
                    <a
                      href="/dashboard/upgrade"
                      className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                    >
                      <Crown className="w-4 h-4" />
                      Upgrade to Pro
                    </a>
                  )}
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
