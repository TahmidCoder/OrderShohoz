"use client";

import { motion } from "framer-motion";
import { 
  Timer, Box, Calculator, Clock, ShieldCheck, Store, BarChart2, Palette 
} from "lucide-react";

export default function Features() {
  const features = [
    { icon: Timer, title: "Lightning Fast Setup", desc: "Create forms in 60 seconds", badge: "60 sec", gradient: "from-orange-500 to-red-500" },
    { icon: Box, title: "Smart Inventory", desc: "Real-time stock tracking", badge: "100% accuracy", gradient: "from-blue-500 to-cyan-500" },
    { icon: Calculator, title: "Auto Calculations", desc: "Delivery charges automated", badge: "Zero errors", gradient: "from-purple-500 to-pink-500" },
    { icon: Clock, title: "Time Saver", desc: "No more inbox management", badge: "30+ hrs/month", gradient: "from-emerald-500 to-teal-500" },
    { icon: ShieldCheck, title: "Data Security", desc: "Your data is always safe", badge: "Bank-level", gradient: "from-indigo-500 to-blue-600" },
    { icon: Store, title: "Customer Portal", desc: "Professional experience", badge: "5-star rated", gradient: "from-yellow-500 to-orange-500" },
    { icon: BarChart2, title: "Sales Analytics", desc: "Track your growth", badge: "Real-time", gradient: "from-green-500 to-emerald-600" },
    { icon: Palette, title: "Custom Branding", desc: "Make it yours", badge: "Pro only", gradient: "from-pink-500 to-rose-600" },
  ];

  return (
    <section className="py-32 bg-white relative overflow-hidden" id="features">
      {/* Animated Background Pattern */}
      <div className="absolute inset-0 opacity-[0.02]">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-20"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200/50 text-indigo-700 text-sm font-semibold mb-6">
            Powerful Features
          </span>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-6">
            <span className="text-slate-900">Everything You Need</span>{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600">
              to Succeed
            </span>
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Professional tools that make you look like an enterprise, backed by cutting-edge technology
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.05, duration: 0.5 }}
              className="group relative"
            >
              {/* Hover Glow Effect */}
              <div className={`absolute -inset-0.5 bg-gradient-to-r ${feature.gradient} rounded-2xl opacity-0 group-hover:opacity-30 blur transition-opacity duration-500`} />
              
              {/* Card */}
              <div className="relative h-full bg-white p-6 rounded-2xl border border-slate-200/80 shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2">
                {/* Icon and Badge Row */}
                <div className="flex justify-between items-start mb-6">
                  {/* Icon */}
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 relative`}>
                    <feature.icon className="w-7 h-7 text-white" />
                    <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} rounded-xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity`} />
                  </div>
                  
                  {/* Badge */}
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-gradient-to-r ${feature.gradient} text-white shadow-sm group-hover:shadow-lg transition-shadow`}>
                    {feature.badge}
                  </span>
                </div>

                {/* Content */}
                <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-indigo-600 transition-all">
                  {feature.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed font-medium">
                  {feature.desc}
                </p>

                {/* Bottom Accent Line */}
                <div className={`mt-6 h-1 w-0 group-hover:w-full bg-gradient-to-r ${feature.gradient} rounded-full transition-all duration-500`} />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom Stats */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto"
        >
          {[
            { value: "99.9%", label: "Uptime" },
            { value: "24/7", label: "Support" },
            { value: "50K+", label: "Orders" },
            { value: "5-Star", label: "Rated" }
          ].map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 mb-2">
                {stat.value}
              </div>
              <div className="text-sm text-slate-600 font-semibold">
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
