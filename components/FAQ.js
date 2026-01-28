"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus } from "lucide-react";
import { useState } from "react";

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      question: "আমি কত দ্রুত OrderShohoz সেটআপ করতে পারি?",
      answer: "মাত্র ৬০ সেকেন্ডেই আপনি শুরু করতে পারেন! শুধু সাইন আপ করুন, আপনার প্রোডাক্ট যোগ করুন, এবং আপনার কাস্টম অর্ডার ফর্ম কাস্টমারদের সাথে শেয়ার করার জন্য তৈরি হয়ে যাবে।",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      question: "OrderShohoz ব্যবহার করার জন্য কি টেকনিক্যাল জ্ঞান প্রয়োজন?",
      answer: "একদমই না! OrderShohoz এমনভাবে ডিজাইন করা হয়েছে যেন সবাই সহজে ব্যবহার করতে পারে। আপনি যদি ফেসবুক ব্যবহার করতে পারেন, তবে OrderShohoz-ও ব্যবহার করতে পারবেন। কোনো কোডিং বা টেকনিক্যাল দক্ষতার প্রয়োজন নেই।",
      gradient: "from-purple-500 to-pink-500"
    },
    {
      question: "আমি কি আমার ব্র্যান্ড অনুযায়ী অর্ডার ফর্ম কাস্টমাইজ করতে পারি?",
      answer: "হ্যাঁ! প্রো প্ল্যান ব্যবহারকারীরা সম্পূর্ণ ব্র্যান্ডিং নিয়ন্ত্রণ পান - আপনার লোগো যোগ করুন, কালার নির্বাচন করুন এবং আপনার ব্র্যান্ডের সাথে মিল রেখে ইনভয়েস কাস্টমাইজ করুন।",
      gradient: "from-emerald-500 to-teal-500"
    },
    {
      question: "অটোমেটিক ডেলিভারি ক্যালকুলেশন কীভাবে কাজ করে?",
      answer: "OrderShohoz আপনার কাস্টমারের লোকেশন এবং অর্ডারের ওজনের ওপর ভিত্তি করে ডেলিভারি চার্জ স্মার্টলি হিসাব করে। আপনি একবার নিয়ম সেট করে দিন, বাকি সব কাজ অটোমেটিক হবে।",
      gradient: "from-orange-500 to-red-500"
    },
    {
      question: "আমার ব্যবসার তথ্য কি নিরাপদ?",
      answer: "অবশ্যই! আমরা আপনার তথ্য সুরক্ষিত রাখতে ব্যাংক-লেভেল এনক্রিপশন ব্যবহার করি। আপনার তথ্য নিরাপদে সংরক্ষিত থাকে এবং কখনো তৃতীয় পক্ষের সাথে শেয়ার করা হয় না। আমরা আন্তর্জাতিক নিরাপত্তা মান মেনে চলি।",
      gradient: "from-indigo-500 to-blue-600"
    },
    {
      question: "আপগ্রেড করার আগে আমি কি OrderShohoz ট্রায়াল দিতে পারি?",
      answer: "হ্যাঁ! আমাদের ফ্রি প্ল্যান দিয়ে শুরু করুন (কোনো ক্রেডিট কার্ডের প্রয়োজন নেই) এবং প্রতি মাসে ৫০টি পর্যন্ত অর্ডার ম্যানেজ করুন। আপনার ব্যবসা বাড়ার সাথে সাথে যেকোনো সময় প্রো প্ল্যানে আপগ্রেড করুন।",
      gradient: "from-pink-500 to-rose-500"
    }
  ];

  return (
    <section className="py-32 bg-gradient-to-b from-white via-slate-50 to-white relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-200/20 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-pink-200/20 rounded-full blur-3xl" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/50 text-indigo-700 text-sm font-semibold mb-6">
            FAQ
          </span>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-6">
            <span className="text-slate-900">সচরাচর জিজ্ঞাসিত</span>{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600">
              প্রশ্নাবলী
            </span>
          </h2>
          <p className="text-xl text-slate-600">
            OrderShohoz সম্পর্কে আপনার যা জানা প্রয়োজন
          </p>
        </motion.div>

        {/* FAQ Accordion */}
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5 }}
              className="group"
            >
              {/* Glow Effect */}
              <div className={`absolute -inset-0.5 bg-gradient-to-r ${faq.gradient} rounded-2xl opacity-0 ${openIndex === index ? 'opacity-20' : 'group-hover:opacity-10'} blur transition-opacity duration-500`} />

              {/* Accordion Item */}
              <div className={`relative bg-white rounded-2xl border-2 transition-all duration-300 ${
                openIndex === index 
                  ? `border-transparent shadow-xl` 
                  : 'border-slate-200 shadow-sm hover:shadow-lg'
              }`}>
                <div className={`absolute inset-0 bg-gradient-to-r ${faq.gradient} rounded-2xl opacity-0 ${openIndex === index ? 'opacity-5' : ''} transition-opacity duration-300`} />
                
                {/* Question Button */}
                <button
                  onClick={() => setOpenIndex(openIndex === index ? -1 : index)}
                  className="relative w-full px-6 md:px-8 py-6 flex items-center justify-between gap-4 text-left group"
                >
                  <span className={`text-lg font-bold transition-colors ${
                    openIndex === index 
                      ? `bg-gradient-to-r ${faq.gradient} bg-clip-text text-transparent`
                      : 'text-slate-900 group-hover:text-slate-700'
                  }`}>
                    {faq.question}
                  </span>
                  
                  {/* Toggle Icon */}
                  <div className={`flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br ${faq.gradient} flex items-center justify-center transition-transform duration-300 ${
                    openIndex === index ? 'rotate-180' : ''
                  }`}>
                    {openIndex === index ? (
                      <Minus className="w-5 h-5 text-white" />
                    ) : (
                      <Plus className="w-5 h-5 text-white" />
                    )}
                  </div>
                </button>

                {/* Answer */}
                <AnimatePresence>
                  {openIndex === index && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="relative px-6 md:px-8 pb-6">
                        <div className={`h-px bg-gradient-to-r ${faq.gradient} mb-4 opacity-20`} />
                        <p className="text-slate-600 leading-relaxed font-medium">
                          {faq.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Contact CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.7, duration: 0.6 }}
          className="mt-16 text-center"
        >
          <p className="text-slate-600 mb-4 font-medium">আরও প্রশ্ন আছে?</p>
          <button className="group inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:-translate-y-1 transition-all duration-300">
            সাপোর্টে যোগাযোগ করুন
            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </button>
        </motion.div>
      </div>
    </section>
  );
}

