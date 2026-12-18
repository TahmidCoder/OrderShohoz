"use client";

import { motion } from "framer-motion";
import {
  BarChart3,
  Box,
  Calculator,
  Palette,
  ShieldCheck,
  Timer,
  Users,
} from "lucide-react";

export default function Features() {
  const features = [
    {
      icon: Timer,
      title: "দ্রুত সেটআপ",
      desc: "কোড বা টেকনিক্যাল দক্ষতা ছাড়াই নিজস্ব অর্ডার ফর্ম তৈরি করুন।",
    },
    {
      icon: Box,
      title: "ইনভেন্টরি নিয়ন্ত্রণ",
      desc: "প্রোডাক্ট ও স্টকের অবস্থা এক জায়গা থেকে দেখতে এবং আপডেট করতে পারবেন।",
    },
    {
      icon: Calculator,
      title: "ডেলিভারি হিসাব",
      desc: "অর্ডার অনুযায়ী ডেলিভারি চার্জ স্বয়ংক্রিয়ভাবে হিসাব করুন।",
    },
    {
      icon: BarChart3,
      title: "বিক্রয় রিপোর্ট",
      desc: "কোন পণ্য বা সময় বেশি বিক্রি হচ্ছে তা পরিষ্কার রিপোর্টে বুঝুন।",
    },
    {
      icon: ShieldCheck,
      title: "নিরাপদ ডেটা",
      desc: "গ্রাহক ও অর্ডারের তথ্য নিরাপদ সার্ভারে সংরক্ষিত থাকে।",
    },
    {
      icon: Palette,
      title: "ব্র্যান্ডেড ফর্ম",
      desc: "আপনার লোগো ও ব্র্যান্ডের সঙ্গতিতে অর্ডার পেজ সাজান।",
    },
  ];

  return (
    <section className="bg-[#f6f8f5] py-20 sm:py-28" id="features">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid items-end gap-6 md:grid-cols-2"
        >
          <div>
            <p className="text-sm font-bold text-emerald-700">মূল ফিচারস</p>
            <h2 className="mt-3 max-w-xl text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
              ব্যবসা চালাতে প্রয়োজনীয় সব টুল
            </h2>
          </div>
          <p className="max-w-xl text-lg leading-8 text-slate-600 md:justify-self-end">
            অর্ডার গ্রহণ থেকে রিপোর্ট পর্যন্ত প্রতিটি কাজকে সহজ, দ্রুত এবং
            গোছালো রাখুন।
          </p>
        </motion.div>

        <div className="mt-12 grid gap-px overflow-hidden border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <motion.article
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.06 }}
              className="group bg-white p-7 sm:p-8"
            >
              <span className="grid h-11 w-11 place-items-center rounded-md border border-emerald-100 bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white">
                <feature.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-6 text-lg font-bold text-slate-950">
                {feature.title}
              </h3>
              <p className="mt-2 leading-7 text-slate-600">{feature.desc}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
