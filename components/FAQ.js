"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus } from "lucide-react";

const faqs = [
  {
    question: "OrderShohoz কী এবং এটি কীভাবে আমার ব্যবসাকে সাহায্য করে?",
    answer:
      "OrderShohoz হলো একটি স্মার্ট বা অনলাইন অর্ডার ম্যানেজমেন্ট সিস্টেম (Online Order Management System) যা বাংলাদেশি ছোট ব্যবসার জন্য তৈরি। এটি আপনাকে অর্ডার ট্র্যাক করতে, ইনভেন্টরি ম্যানেজ করতে এবং ডেলিভারি রিপোর্ট পেতে সাহায্য করে, যা আপনার সময় বাঁচায় এবং ব্যবসা বাড়াতে সাহায্য করে।",
  },
  {
    question: "আমি কি বিনামূল্যে OrderShohoz ব্যবহার করতে পারি?",
    answer:
      "হ্যাঁ! আমাদের একটি আজীবন ফ্রি প্ল্যান আছে। এটি দিয়ে আপনি প্রতি মাসে নির্দিষ্ট সংখ্যক অর্ডার ম্যানেজ করতে পারবেন। আপনার ব্যবসার পরিধি বাড়লে আপনি প্রো প্ল্যানে আপগ্রেড করতে পারবেন যা একটি পূর্ণাঙ্গ SaaS সলিউশন।",
  },
  {
    question: "আমার ডেটা কি নিরাপদ?",
    answer:
      "অবশ্যই। আমরা আপনার ডেটা এনক্রিপশন এবং নিরাপদ সার্ভারে সংরক্ষণ করি। আপনার ব্যবসার তথ্য সম্পূর্ণ গোপনীয় এবং নিরাপদ থাকে।",
  },
  {
    question: "আমি কি আমার নিজস্ব ব্র্যান্ডিং ব্যবহার করতে পারি?",
    answer:
      "হ্যাঁ, প্রো প্ল্যান ব্যবহারকারীরা তাদের নিজস্ব লোগো, কালার এবং ব্র্যান্ডিং ব্যবহার করে ইনভয়েস এবং অর্ডার ফর্ম কাস্টমাইজ করতে পারবেন। এটি আপনার কাস্টমারদের কাছে আপনার ব্যবসাকে আরও প্রফেশনাল করে তোলে।",
  },
  {
    question: "কাস্টমাররা কি অর্ডার করার সময় পেমেন্ট করতে পারবে?",
    answer:
      "বর্তমানে আমরা ক্যাশ অন ডেলিভারি (Cash on Delivery) ম্যানেজমেন্টে ফোকাস করছি। তবে শীঘ্রই আমরা অনলাইন পেমেন্ট গেটওয়ে ইন্টিগ্রেশন চালু করব।",
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <section className="bg-[#f6f8f5] py-20 sm:py-28" id="faq">
      <div className="mx-auto max-w-4xl px-5 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <p className="text-sm font-bold text-emerald-700">সচরাচর জিজ্ঞাসা</p>
          <h2 className="mt-3 text-3xl font-bold text-slate-950 sm:text-4xl">
            আপনার কিছু প্রশ্ন থাকতে পারে
          </h2>
        </motion.div>

        <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
          {faqs.map((faq, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className={`border-b border-slate-200 transition-colors ${
                openIndex === index
                  ? "bg-white"
                  : "bg-transparent hover:bg-white/60"
              }`}
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full flex items-center justify-between py-5 text-left focus:outline-none"
              >
                <span
                  className={`text-base font-bold sm:text-lg ${openIndex === index ? "text-emerald-800" : "text-slate-800"}`}
                >
                  {faq.question}
                </span>
                <span
                  className={`ml-4 shrink-0 p-1 rounded-full border transition-all ${
                    openIndex === index
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700 rotate-180"
                      : "bg-white border-slate-200 text-slate-400"
                  }`}
                >
                  {openIndex === index ? (
                    <Minus className="w-5 h-5" />
                  ) : (
                    <Plus className="w-5 h-5" />
                  )}
                </span>
              </button>

              <AnimatePresence>
                {openIndex === index && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="pb-5 pr-10 text-slate-600 leading-7">
                      {faq.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
