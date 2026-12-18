"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useSession } from "next-auth/react";

export default function Navbar() {
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const links = [
    { name: "কিভাবে কাজ করে", href: "/#how-it-works" },
    { name: "ফিচারস", href: "/#features" },
    { name: "প্রাইসিং", href: "/#pricing" },
    { name: "যোগাযোগ", href: "/contact" },
  ];

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45 }}
      className="fixed inset-x-0 top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl"
    >
      <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2"
          aria-label="OrderShohoz হোম"
        >
          <img src="/logo.png" alt="" className="h-10 w-12 object-contain" />
          <span className="brand-latin text-xl font-bold tracking-tight text-slate-950">
            OrderShohoz
          </span>
        </Link>

        <div className="hidden h-18 items-center lg:flex">
          {links.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="group relative flex h-18 items-center px-4 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-950"
            >
              {item.name}
              <span className="absolute inset-x-4 bottom-0 h-0.5 origin-left scale-x-0 bg-emerald-700 transition-transform duration-300 group-hover:scale-x-100" />
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          {session ? (
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center gap-2 rounded-md bg-slate-950 px-5 text-sm font-bold text-white transition hover:bg-emerald-800"
            >
              ড্যাশবোর্ড <ArrowUpRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="mr-1 px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:text-emerald-700"
              >
                লগ ইন
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-11 items-center gap-2 rounded-md bg-slate-950 px-5 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                বিনামূল্যে শুরু করুন <ArrowUpRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="মেনু খুলুন"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="grid h-10 w-10 place-items-center rounded-md border border-slate-200 text-slate-700 lg:hidden"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </nav>

      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-t border-slate-200 bg-white px-5 py-5 lg:hidden"
        >
          <div className="mx-auto max-w-7xl space-y-1">
            {links.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-md px-3 py-3 text-base font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
              >
                {item.name}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-3 pt-4">
              <Link
                href="/login"
                className="grid h-11 place-items-center rounded-md border border-slate-300 text-sm font-bold text-slate-700"
              >
                লগ ইন
              </Link>
              <Link
                href="/signup"
                className="grid h-11 place-items-center rounded-md bg-emerald-700 text-sm font-bold text-white"
              >
                শুরু করুন
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </motion.header>
  );
}
