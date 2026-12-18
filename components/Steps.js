"use client";

import { motion } from "framer-motion";
import { ArrowRight, ClipboardPlus, PackagePlus, Send } from "lucide-react";

export default function Steps() {
  const steps = [
    {
      number: "০১",
      icon: ClipboardPlus,
      title: "অ্যাকাউন্ট তৈরি করুন",
      desc: "ইমেইল দিয়ে দ্রুত অ্যাকাউন্ট খুলুন। কোনো টেকনিক্যাল সেটআপ প্রয়োজন নেই।",
    },
    {
      number: "০২",
      icon: PackagePlus,
      title: "পণ্য এবং ফর্ম যোগ করুন",
      desc: "আপনার পণ্য, দাম এবং ডেলিভারি এলাকার তথ্য যোগ করে একটি অর্ডার ফর্ম তৈরি করুন।",
    },
    {
      number: "০৩",
      icon: Send,
      title: "অর্ডার গ্রহণ ও প্রসেস করুন",
      desc: "ফর্ম শেয়ার করুন, অর্ডার দেখুন এবং প্রতিটি অর্ডারের বর্তমান স্ট্যাটাস ট্র্যাক করুন।",
    },
  ];

  return (
    <section id="how-it-works" className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl"
        >
          <p className="text-sm font-bold text-emerald-700">কিভাবে কাজ করে</p>
          <h2 className="mt-3 text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
            শুরু করার জন্য শুধু তিনটি ধাপ
          </h2>
          <p className="mt-4 text-lg leading-8 text-slate-600">
            জটিল সেটআপ নয়। কয়েক মিনিটের মধ্যেই আপনার ব্যবসার অর্ডারপ্রসেসিং
            চালু করুন।
          </p>
        </motion.div>

        <div className="mt-12 grid border-y border-slate-200 md:grid-cols-3">
          {steps.map((step, index) => (
            <motion.article
              key={step.number}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.12 }}
              className="border-b border-slate-200 py-8 last:border-b-0 md:border-b-0 md:border-r md:px-8 md:first:pl-0 md:last:border-r-0 md:last:pr-0"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-md bg-emerald-50 text-emerald-700">
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-bold text-slate-300">
                  {step.number}
                </span>
              </div>
              <h3 className="mt-8 text-xl font-bold text-slate-950">
                {step.title}
              </h3>
              <p className="mt-3 leading-7 text-slate-600">{step.desc}</p>
            </motion.article>
          ))}
        </div>

        <motion.a
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          href="/signup"
          className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-900"
        >
          নিজের অ্যাকাউন্ট তৈরি করুন <ArrowRight className="h-4 w-4" />
        </motion.a>
      </div>
    </section>
  );
}
