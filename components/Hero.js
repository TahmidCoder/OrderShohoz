"use client";

import { motion } from "framer-motion";
import { ArrowRight, PlayCircle, Sparkles, TrendingUp, Users, Zap } from "lucide-react";

export default function Hero() {
  return (
    <section className="relative pt-32 pb-24 lg:pt-48 lg:pb-40 overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 -z-10">
        {/* Gradient Orbs */}
        <div className="absolute top-0 left-1/4 w-[800px] h-[800px] bg-gradient-to-br from-blue-400/30 to-indigo-400/30 rounded-full blur-3xl animate-float" />
        <div className="absolute top-40 right-1/4 w-[600px] h-[600px] bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "2s" }} />
        <div className="absolute -bottom-20 left-1/2 w-[700px] h-[700px] bg-gradient-to-br from-emerald-400/25 to-teal-400/25 rounded-full blur-3xl animate-float" style={{ animationDelay: "4s" }} />
        
        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:64px_64px]" />
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="text-center max-w-5xl mx-auto">
          {/* Badge */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/50 shadow-lg shadow-blue-100/50 text-blue-700 text-sm font-semibold mb-8 hover:shadow-blue-200/50 hover:border-blue-300/50 transition-all cursor-default group"
          >
            <Sparkles className="w-4 h-4 text-blue-600 group-hover:rotate-12 transition-transform" />
            <span>নতুন: স্মার্ট ইনভেন্টরি ট্র্যাকিং</span>
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600"></span>
            </span>
          </motion.div>
          
          {/* Main Headline */}
          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl lg:text-8xl font-extrabold tracking-tight mb-8 leading-[1.05]"
          >
            <span className="text-slate-900">অর্ডার ম্যানেজ করুন</span>{" "}
            <br className="hidden md:block"/>
            <span className="relative inline-block">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 animate-gradient">
                দ্রুত এবং সহজে
              </span>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ duration: 1, delay: 0.8 }}
                className="absolute -bottom-2 left-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-full"
              />
            </span>
          </motion.h1>
          
          {/* Subtitle */}
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-xl md:text-2xl text-slate-600 mb-12 max-w-3xl mx-auto leading-relaxed font-medium"
          >
            বাংলাদেশি ছোট ব্যবসার জন্য একটি অল-ইন-ওয়ান প্ল্যাটফর্ম।
            <span className="text-blue-600 font-semibold"> ডেলিভারি হিসাব স্বয়ংক্রিয় করুন</span>, স্টক ট্র্যাক করুন এবং সেকেন্ডেই অর্ডার ম্যানেজ করুন।
          </motion.p>

          {/* CTA Buttons */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
          >
            <a href="/signup" className="group w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-base font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-2xl shadow-blue-500/30 hover:shadow-blue-500/50 hover:-translate-y-1 duration-300 relative overflow-hidden">
              <span className="relative z-10 flex items-center">
                বিনামূল্যে শুরু করুন
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </span>
              <div className="absolute inset-0 bg-white/20 translate-x-full group-hover:translate-x-0 transition-transform duration-500 skew-x-12" />
            </a>
            <a href="#features" className="group w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-base font-bold text-slate-700 bg-white border-2 border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 transition-all shadow-lg hover:shadow-xl active:scale-95 duration-300">
              <PlayCircle className="mr-2 w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
              ফিচারস দেখুন
            </a>
          </motion.div>

          {/* Social Proof Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="flex flex-wrap items-center justify-center gap-8 mb-20 text-sm"
          >
            {[
              { icon: Users, label: "১০০০+ সক্রিয় ব্যবহারকারী", color: "blue" },
              { icon: TrendingUp, label: "৫০,০০০+ প্রসেসড অর্ডার", color: "emerald" },
              { icon: Zap, label: "৬০ সেকেন্ডে সেটআপ", color: "purple" }
            ].map((stat, i) => (
              <div key={i} className="flex items-center gap-2 text-slate-600 font-medium">
                <div className={`p-2 rounded-lg bg-${stat.color}-50 text-${stat.color}-600`}>
                  <stat.icon className="w-4 h-4" />
                </div>
                {stat.label}
              </div>
            ))}
          </motion.div>

          {/* Dashboard Preview */}
          <motion.div 
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="relative mx-auto max-w-6xl group"
          >
            {/* Glow Effect */}
            <div className="absolute -inset-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl opacity-20 blur-2xl group-hover:opacity-30 transition-opacity" />
            
            <div className="relative rounded-2xl bg-white p-3 shadow-2xl shadow-indigo-200/50 ring-1 ring-slate-900/5">
              <div className="aspect-[16/9] rounded-xl bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200/60 overflow-hidden relative isolate">
                
                {/* Dashboard Header */}
                <div className="h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 flex items-center justify-between px-6">
                  <div className="flex items-center gap-4">
                    <div className="flex gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-400 shadow-sm" />
                      <div className="w-3 h-3 rounded-full bg-amber-400 shadow-sm" />
                      <div className="w-3 h-3 rounded-full bg-emerald-400 shadow-sm" />
                    </div>
                    <div className="flex items-center gap-2 ml-4 px-3 py-1.5 bg-slate-100 rounded-lg">
                      <div className="w-3 h-3 text-slate-400">🔒</div>
                      <span style={{color: "#667eea"}} className="text-xs font-semibold text-slate-600">OrderShohoj.com/dashboard</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 border-2 border-blue-200 shadow-sm" />
                  </div>
                </div>

                {/* Dashboard Body */}
                <div className="flex h-full bg-slate-50/50">
                  {/* Sidebar */}
                  <div className="w-64 border-r border-slate-200/80 bg-white/50 backdrop-blur-sm hidden md:block p-6 space-y-3">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div 
                        key={i} 
                        className={`h-10 rounded-xl transition-all ${
                          i === 1 
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-500 shadow-lg shadow-blue-500/30 relative' 
                            : 'bg-slate-100/80 hover:bg-slate-200/80'
                        }`}
                      >
                        {i === 1 && <div className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-full" />}
                      </div>
                    ))}
                  </div>

                  {/* Main Content */}
                  <div className="flex-1 p-8 space-y-6">
                    {/* Header */}
                    <div className="flex justify-between items-center">
                      <div className="space-y-2">
                        <div className="h-8 w-56 bg-gradient-to-r from-slate-200 to-slate-100 rounded-lg animate-pulse" />
                        <div className="h-4 w-36 bg-slate-100 rounded-lg animate-pulse" />
                      </div>
                      <div className="h-11 w-40 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl shadow-lg shadow-blue-500/30 animate-pulse" />
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-3 gap-6">
                      {[
                        { color: "from-blue-500 to-indigo-500" },
                        { color: "from-emerald-500 to-teal-500" },
                        { color: "from-purple-500 to-pink-500" }
                      ].map((stat, i) => (
                        <div key={i} className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl border border-slate-200/60 shadow-lg hover:shadow-xl transition-shadow group">
                          <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${stat.color} mb-4 shadow-sm group-hover:scale-110 transition-transform`} />
                          <div className="h-4 w-20 bg-slate-100 rounded mb-3" />
                          <div className="h-8 w-16 bg-gradient-to-r from-slate-200 to-slate-100 rounded-lg" />
                        </div>
                      ))}
                    </div>

                    {/* Chart Area */}
                    <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-200/60 shadow-lg p-6">
                      <div className="h-4 w-32 bg-slate-200 rounded mb-4" />
                      <div className="h-48 bg-gradient-to-t from-slate-50 to-transparent rounded-xl flex items-end justify-between p-4 gap-2">
                        {[40, 70, 50, 90, 60, 80, 95, 75].map((height, i) => (
                          <div 
                            key={i} 
                            className="flex-1 bg-gradient-to-t from-blue-500 to-indigo-400 rounded-lg shadow-sm hover:shadow-lg transition-shadow" 
                            style={{ height: `${height}%` }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

