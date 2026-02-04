"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus, HelpCircle } from "lucide-react";

const faqs = [
  {
    question: "OrderShohoz কী এবং এটি কীভাবে আমার ব্যবসাকে সাহায্য করে?",
    answer: "OrderShohoz হলো একটি স্মার্ট বা অনলাইন অর্ডার ম্যানেজমেন্ট সিস্টেম (Online Order Management System) যা বাংলাদেশি ছোট ব্যবসার জন্য তৈরি। এটি আপনাকে অর্ডার ট্র্যাক করতে, ইনভেন্টরি ম্যানেজ করতে এবং ডেলিভারি রিপোর্ট পেতে সাহায্য করে, যা আপনার সময় বাঁচায় এবং ব্যবসা বাড়াতে সাহায্য করে।"
  },
  {
    question: "আমি কি বিনামূল্যে OrderShohoz ব্যবহার করতে পারি?",
    answer: "হ্যাঁ! আমাদের একটি আজীবন ফ্রি প্ল্যান আছে। এটি দিয়ে আপনি প্রতি মাসে নির্দিষ্ট সংখ্যক অর্ডার ম্যানেজ করতে পারবেন। আপনার ব্যবসার পরিধি বাড়লে আপনি প্রো প্ল্যানে আপগ্রেড করতে পারবেন যা একটি পূর্ণাঙ্গ SaaS সলিউশন।"
  },
  {
    question: "আমার ডেটা কি নিরাপদ?",
    answer: "অবশ্যই। আমরা আপনার ডেটা এনক্রিপশন এবং নিরাপদ সার্ভারে সংরক্ষণ করি। আপনার ব্যবসার তথ্য সম্পূর্ণ গোপনীয় এবং নিরাপদ থাকে।"
  },
  {
    question: "আমি কি আমার নিজস্ব ব্র্যান্ডিং ব্যবহার করতে পারি?",
    answer: "হ্যাঁ, প্রো প্ল্যান ব্যবহারকারীরা তাদের নিজস্ব লোগো, কালার এবং ব্র্যান্ডিং ব্যবহার করে ইনভয়েস এবং অর্ডার ফর্ম কাস্টমাইজ করতে পারবেন। এটি আপনার কাস্টমারদের কাছে আপনার ব্যবসাকে আরও প্রফেশনাল করে তোলে।"
  },
  {
    question: "কাস্টমাররা কি অর্ডার করার সময় পেমেন্ট করতে পারবে?",
    answer: "বর্তমানে আমরা ক্যাশ অন ডেলিভারি (Cash on Delivery) ম্যানেজমেন্টে ফোকাস করছি। তবে শীঘ্রই আমরা অনলাইন পেমেন্ট গেটওয়ে ইন্টিগ্রেশন চালু করব।"
  }
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <section className="py-24 bg-white relative overflow-hidden" id="faq">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-blue-50 rounded-full blur-3xl opacity-60" />
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-indigo-50 rounded-full blur-3xl opacity-60" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-sm font-semibold mb-6">
            <HelpCircle className="w-4 h-4" />
            সচরাচর জিজ্ঞাসা
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4">
            আপনার মনে কি কোনো <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">প্রশ্ন আছে?</span>
          </h2>
          <p className="text-lg text-slate-600">
            আমাদের অর্ডার ম্যানেজমেন্ট টুল সম্পর্কে সাধারণ প্রশ্নের উত্তর এখানে দেখুন।
          </p>
        </div>

        {/* Accordion */}
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className={`rounded-2xl border transition-all duration-300 ${
                openIndex === index 
                  ? "bg-white border-blue-200 shadow-lg shadow-blue-500/10" 
                  : "bg-slate-50 border-transparent hover:bg-white hover:border-slate-200"
              }`}
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full flex items-center justify-between p-6 text-left focus:outline-none"
              >
                <span className={`text-lg font-bold ${openIndex === index ? "text-blue-700" : "text-slate-800"}`}>
                  {faq.question}
                </span>
                <span className={`ml-4 flex-shrink-0 p-1 rounded-full border transition-all ${
                   openIndex === index 
                    ? "bg-blue-100 border-blue-200 text-blue-600 rotate-180" 
                    : "bg-white border-slate-200 text-slate-400"
                }`}>
                  {openIndex === index ? <Minus className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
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
                    <div className="p-6 pt-0 text-slate-600 leading-relaxed border-t border-blue-50/50">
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
