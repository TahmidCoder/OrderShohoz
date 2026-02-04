"use client";

import { motion } from "framer-motion";
import { UserPlus, PackagePlus, Zap, ArrowRight } from "lucide-react";

export default function Steps() {
  const steps = [
    {
      icon: UserPlus,
      title: "অ্যাকাউন্ট তৈরি করুন",
      desc: "মুহূর্তেই সাইন আপ করুন এবং সেরা অনলাইন অর্ডার ম্যানেজমেন্ট টুল ব্যবহার শুরু করুন।",
      color: "blue",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      icon: PackagePlus,
      title: "প্রোডাক্ট এবং ফর্ম যোগ করুন",
      desc: "আমাদের ইনভেন্টরি ম্যানেজমেন্ট সিস্টেম ব্যবহার করে পণ্য আপলোড করুন ও ফর্ম সাজান।",
      color: "indigo",
      gradient: "from-indigo-500 to-purple-500"
    },
    {
      icon: Zap,
      title: "তাৎক্ষণিকভাবে অর্ডার ম্যানেজ করুন",
      desc: "অর্ডার রিসিভ করুন এবং রিয়েল-টাইমে ডেলিভারি স্ট্যাটাস ট্র্যাক করুন।",
      color: "emerald",
      gradient: "from-emerald-500 to-teal-500"
    },
  ];

  return (
    <section className="py-32 bg-gradient-to-b from-white via-slate-50 to-white relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-blue-100 rounded-full blur-3xl opacity-20" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-100 rounded-full blur-3xl opacity-20" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-20"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/50 text-blue-700 text-sm font-semibold mb-6">
            সহজ প্রক্রিয়া
          </span>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 mb-6">
            শুরু করুন <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">৩টি সহজ ধাপে</span>
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            আপনার অনলাইন ব্যবসা ম্যানেজ করার জন্য সবচেয়ে সহজ SaaS সলিউশন।
          </p>
        </motion.div>

        {/* Steps Grid */}
        <div className="grid md:grid-cols-3 gap-8 relative">
          {/* Connecting Arrows (Desktop) */}
          <div className="hidden md:block absolute top-[5rem] left-[25%] right-[25%] -z-10">
            <div className="flex justify-between items-center">
              <ArrowRight className="w-8 h-8 text-slate-300" />
              <ArrowRight className="w-8 h-8 text-slate-300" />
            </div>
          </div>

          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.2, duration: 0.6 }}
              className="group relative"
            >
              {/* Card */}
              <div className="relative bg-white p-8 rounded-3xl border border-slate-200/80 shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2">
                {/* Gradient Glow on Hover */}
                <div className={`absolute -inset-0.5 bg-gradient-to-r ${step.gradient} rounded-3xl opacity-0 group-hover:opacity-20 blur transition-opacity duration-500`} />
                
                <div className="relative">
                  {/* Step Number */}
                  <div className="absolute -top-4 -right-4 w-12 h-12 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center text-slate-500 font-bold text-lg shadow-lg">
                    {index + 1}
                  </div>

                  {/* Icon Container */}
                  <div className={`w-20 h-20 mx-auto mb-8 rounded-2xl bg-gradient-to-br ${step.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-500 relative`}>
                    <step.icon className="w-10 h-10 text-white" />
                    <div className={`absolute inset-0 bg-gradient-to-br ${step.gradient} rounded-2xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity`} />
                  </div>

                  {/* Content */}
                  <h3 className="text-2xl font-bold text-slate-900 mb-4 text-center group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-indigo-600 transition-all">
                    {step.title}
                  </h3>
                  <p className="text-slate-600 leading-relaxed text-center font-medium">
                    {step.desc}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.8, duration: 0.6 }}
          className="text-center mt-16"
        >
          <button className="group inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:-translate-y-1 transition-all duration-300">
            আপনার যাত্রা শুরু করুন
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
