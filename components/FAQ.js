"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus } from "lucide-react";
import { useState } from "react";

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      question: "How quickly can I set up OrderSohoj?",
      answer: "You can be up and running in just 60 seconds! Simply sign up, add your products, and your custom order form will be ready to share with customers.",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      question: "Do I need technical knowledge to use OrderSohoj?",
      answer: "Not at all! OrderSohoj is designed to be incredibly user-friendly. If you can use Facebook, you can use OrderSohoj. No coding or technical skills required.",
      gradient: "from-purple-500 to-pink-500"
    },
    {
      question: "Can I customize the order forms with my brand?",
      answer: "Yes! Pro plan users get full branding control - add your logo, choose your colors, and customize invoices to match your brand perfectly.",
      gradient: "from-emerald-500 to-teal-500"
    },
    {
      question: "How does the automatic delivery calculation work?",
      answer: "OrderSohoj intelligently calculates delivery charges based on your customer's location and order weight. You set the rules once, and it handles everything automatically.",
      gradient: "from-orange-500 to-red-500"
    },
    {
      question: "Is my business data secure?",
      answer: "Absolutely! We use bank-level encryption to protect your data. Your information is stored securely and never shared with third parties. We're compliant with international security standards.",
      gradient: "from-indigo-500 to-blue-600"
    },
    {
      question: "Can I try OrderSohoj before upgrading?",
      answer: "Yes! Start with our Free plan (no credit card required) and try up to 50 orders per month. Upgrade to Pro anytime as your business grows.",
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
            <span className="text-slate-900">Frequently Asked</span>{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600">
              Questions
            </span>
          </h2>
          <p className="text-xl text-slate-600">
            Everything you need to know about OrderSohoj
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
          <p className="text-slate-600 mb-4 font-medium">Still have questions?</p>
          <button className="group inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50 hover:-translate-y-1 transition-all duration-300">
            Contact Support
            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
