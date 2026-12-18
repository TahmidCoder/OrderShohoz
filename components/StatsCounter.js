"use client";

import { motion } from "framer-motion";
import { TrendingUp, Users, Zap, Package } from "lucide-react";

export default function StatsCounter() {
  const stats = [
    { icon: Users, value: "১,০৫০+", label: "সক্রিয় ব্যবহারকারী" },
    { icon: Package, value: "৫০ হাজার+", label: "অর্ডার প্রসেসড" },
    { icon: TrendingUp, value: "৯৯.৯%", label: "সিস্টেম আপটাইম" },
    { icon: Zap, value: "৬০ সেকেন্ড", label: "দ্রুত সেটআপ" },
  ];

  return (
    <section className="border-y border-slate-200 bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-xl">
          <p className="text-sm font-bold text-emerald-700">প্রমাণিত ফলাফল</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-950 sm:text-4xl">
            সংখ্যায় বদলাচ্ছে কাজের ধরন
          </h2>
        </div>
        <div className="grid grid-cols-2 border-y border-slate-200 md:grid-cols-4">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className="border-r border-slate-200 px-3 py-7 last:border-r-0 md:px-6"
            >
              <stat.icon className="mb-5 h-5 w-5 text-emerald-700" />
              <p className="text-2xl font-bold text-slate-950 sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-500">
                {stat.label}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
