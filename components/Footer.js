"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";

export default function Footer() {
  const footerLinks = {
    Product: [
      { name: "ফিচারস", href: "/#features" },
      { name: "প্রাইসিং", href: "/#pricing" },
    ],
    Company: [
      { name: "আমাদের সম্পর্কে", href: "/about" },
      { name: "যোগাযোগ", href: "/contact" },
    ],
    Resources: [
      { name: "ডকুমেন্টেশন", href: "#" },
      { name: "হেল্প সেন্টার", href: "#" },
      { name: "কমিউনিটি", href: "#" },
    ],
  };

  return (
    <footer className="bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-6 sm:py-20 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col items-start justify-between gap-8 border-b border-slate-800 pb-14 md:flex-row md:items-end"
        >
          <div className="max-w-2xl">
            <p className="text-sm font-bold text-emerald-400">পরের ধাপ</p>
            <h2 className="mt-3 text-3xl font-bold leading-tight sm:text-5xl">
              আজই শুরু করুন অর্ডার ব্যবস্থাপনা
            </h2>
          </div>
          <a
            href="/signup"
            className="inline-flex h-12 items-center gap-2 rounded-md bg-emerald-600 px-5 text-sm font-bold text-white transition hover:bg-emerald-500"
          >
            ফ্রি অ্যাকাউন্ট খুলুন <ArrowRight className="h-4 w-4" />
          </a>
        </motion.div>

        <div className="grid gap-10 pt-12 sm:grid-cols-2 md:grid-cols-5">
          <div className="sm:col-span-2 md:col-span-2">
            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt=""
                className="h-10 w-12 object-contain"
              />
              <span className="brand-latin text-xl font-bold">OrderShohoz</span>
            </div>
            <p className="mt-5 max-w-sm leading-7 text-slate-400">
              বাংলাদেশের ছোট ও মাঝারি ব্যবসার জন্য সহজ অনলাইন অর্ডার ও ইনভেন্টরি
              ব্যবস্থাপনা।
            </p>
            <a
              href="mailto:support@OrderShohoz.com"
              className="mt-5 inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white"
            >
              <Mail className="h-4 w-4" /> mdtahmid0003@gmail.com
            </a>
          </div>

          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h3 className="text-sm font-bold text-white">{category}</h3>
              <ul className="mt-4 space-y-3">
                {links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-sm text-slate-400 transition hover:text-white"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-800 pt-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {new Date().getFullYear()} OrderShohoz. সর্বস্বত্ব সংরক্ষিত।
          </p>
          <p>বাংলাদেশে তৈরি</p>
        </div>
      </div>
    </footer>
  );
}
