"use client";

import { motion } from "framer-motion";
import { Check, Crown, Sparkles } from "lucide-react";

export default function Pricing() {
  return (
    <section className="py-32 bg-gradient-to-b from-white via-slate-50 to-white relative overflow-hidden" id="pricing">
      {/* Background Decorations */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl" />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-20"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/50 text-emerald-700 text-sm font-semibold mb-6">
            Flexible Pricing
          </span>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 mb-6">
            Simple, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Transparent Pricing</span>
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Start for free, upgrade as you grow. No hidden fees, ever.
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Free Plan */}
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            whileHover={{ y: -8, scale: 1.02 }}
            className="relative group"
          >
            {/* Card */}
            <div className="relative bg-white p-10 rounded-3xl border-2 border-slate-200 shadow-xl hover:shadow-2xl transition-all duration-500">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-slate-400 to-slate-500 rounded-t-3xl" />
              
              {/* Header */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-3xl font-bold text-slate-900">Free</h3>
                </div>
                <p className="text-slate-500 font-medium">Perfect for getting started</p>
              </div>

              {/* Price */}
              <div className="mb-8">
                <div className="flex items-baseline gap-2">
                  <span className="text-6xl font-extrabold text-slate-900 tracking-tight">৳0</span>
                  <span className="text-slate-500 font-semibold">/month</span>
                </div>
              </div>
              
              {/* Features */}
              <ul className="space-y-4 mb-10">
                {[
                  "50 orders per month",
                  "2 product forms",
                  "Basic dashboard",
                  "PDF invoices (branded)",
                  "Email support"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-slate-600 font-medium">
                    <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3 h-3 text-blue-600 stroke-[3px]" />
                    </div>
                    {feature}
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <a href="/signup" className="block w-full text-center py-4 px-6 bg-white border-2 border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900 transition-all shadow-sm hover:shadow-lg active:scale-95">
                Start Free
              </a>
            </div>
          </motion.div>

          {/* Pro Plan */}
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            whileHover={{ y: -8, scale: 1.02 }}
            className="relative group"
          >
            {/* Glow Effect */}
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 rounded-3xl opacity-20 group-hover:opacity-40 blur-xl transition-opacity duration-500" />
            
            {/* Popular Badge */}
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20">
              <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-bold rounded-full shadow-lg">
                <Crown className="w-4 h-4" />
                Most Popular
                <Sparkles className="w-4 h-4" />
              </div>
            </div>

            {/* Card */}
            <div className="relative bg-white p-10 rounded-3xl border-2 border-emerald-500 shadow-2xl">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-t-3xl" />
              
              {/* Header */}
              <div className="mb-8 mt-4">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">Pro</h3>
                </div>
                <p className="text-slate-500 font-medium">For growing businesses</p>
              </div>

              {/* Price */}
              <div className="mb-8">
                <div className="flex items-baseline gap-2">
                  <span className="text-6xl font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent tracking-tight">৳499</span>
                  <span className="text-slate-500 font-semibold">/month</span>
                </div>
              </div>
              
              {/* Features */}
              <ul className="space-y-4 mb-10">
                {[
                  "Unlimited orders",
                  "Unlimited product forms",
                  "Advanced dashboard + reports",
                  "Custom branding (Logo, Colors)",
                  "Stock management",
                  "Auto delivery calculation",
                  "Priority support (24/7)",
                  "Customer analytics"
                ].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-slate-700 font-bold">
                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-sm flex-shrink-0">
                      <Check className="w-3 h-3 text-white stroke-[3px]" />
                    </div>
                    {feature}
                  </li>
                ))}
                <li className="flex items-center gap-3 text-slate-400 font-medium">
                  <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-slate-400" />
                  </div>
                  Custom domain
                  <span className="ml-auto px-2 py-0.5 text-[10px] font-bold uppercase bg-slate-100 text-slate-500 rounded-full border border-slate-200">
                    Coming Soon
                  </span>
                </li>
              </ul>

              {/* CTA */}
              <a href="/signup" className="group/btn relative block w-full text-center py-4 px-6 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white font-bold rounded-xl shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all duration-300 overflow-hidden">
                <span className="relative z-10">Upgrade to Pro</span>
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                <div className="absolute inset-0 bg-white/20 translate-x-full group-hover/btn:translate-x-0 transition-transform duration-500 skew-x-12" />
              </a>
            </div>
          </motion.div>
        </div>

        {/* Trust Indicators */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="mt-16 text-center"
        >
          <p className="text-slate-500 font-medium mb-4">Trusted by 1000+ businesses across Bangladesh</p>
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <svg key={star} className="w-6 h-6 text-yellow-400 fill-current" viewBox="0 0 20 20">
                <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
              </svg>
            ))}
            <span className="ml-2 text-slate-600 font-semibold">4.9/5 rating</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
