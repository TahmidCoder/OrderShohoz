"use client";

import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { TrendingUp, Users, Zap, Package } from "lucide-react";
import { useEffect, useRef } from "react";

function Counter({ value, duration = 2 }) {
  const nodeRef = useRef(null);
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest));

  useEffect(() => {
    const controls = animate(count, value, { duration });
    return controls.stop;
  }, [count, value, duration]);

  useEffect(() => {
    const unsubscribe = rounded.on("change", (latest) => {
      if (nodeRef.current) {
        nodeRef.current.textContent = latest.toLocaleString();
      }
    });
    return () => unsubscribe();
  }, [rounded]);

  return <span ref={nodeRef}>0</span>;
}

export default function StatsCounter() {
  const stats = [
    {
      icon: Users,
      value: 1250,
      label: "Active Users",
      suffix: "+",
      gradient: "from-blue-500 to-cyan-500",
      iconBg: "from-blue-100 to-cyan-100"
    },
    {
      icon: Package,
      value: 50000,
      label: "Orders Processed",
      suffix: "+",
      gradient: "from-purple-500 to-pink-500",
      iconBg: "from-purple-100 to-pink-100"
    },
    {
      icon: TrendingUp,
      value: 98,
      label: "Success Rate",
      suffix: "%",
      gradient: "from-emerald-500 to-teal-500",
      iconBg: "from-emerald-100 to-teal-100"
    },
    {
      icon: Zap,
      value: 60,
      label: "Avg. Setup Time",
      suffix: "s",
      gradient: "from-orange-500 to-red-500",
      iconBg: "from-orange-100 to-red-100"
    }
  ];

  return (
    <section className="py-32 bg-white relative overflow-hidden">
      {/* Animated Background Pattern */}
      <div className="absolute inset-0 opacity-[0.03]">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle, #000 1px, transparent 1px)`,
          backgroundSize: '50px 50px'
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
          <span className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200/50 text-blue-700 text-sm font-semibold mb-6">
            Proven Results
          </span>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-6">
            <span className="text-slate-900">Numbers That</span>{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-600">
              Speak for Themselves
            </span>
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Join thousands of businesses scaling with OrderSohoj
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1, duration: 0.5, type: "spring" }}
              className="group relative"
            >
              {/* Glow Effect */}
              <div className={`absolute -inset-0.5 bg-gradient-to-r ${stat.gradient} rounded-3xl opacity-0 group-hover:opacity-30 blur-xl transition-opacity duration-500`} />

              {/* Card */}
              <div className="relative h-full bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-lg hover:shadow-2xl transition-all duration-500 text-center">
                {/* Icon */}
                <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br ${stat.iconBg} flex items-center justify-center group-hover:scale-110 transition-transform duration-500`}>
                  <stat.icon className={`w-8 h-8 bg-gradient-to-br ${stat.gradient} bg-clip-text text-transparent`} style={{ WebkitTextFillColor: 'transparent', backgroundClip: 'text' }} />
                    <div className="absolute inset-0 flex items-center justify-center">
                    <stat.icon className="w-8 h-8 text-transparent" style={{
                      stroke: `url(#gradient-${index})`,
                      fill: 'none'
                    }} />
                  </div>
                  <svg width="0" height="0">
                    <defs>
                      <linearGradient id={`gradient-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={stat.gradient.includes('blue') ? '#3b82f6' : stat.gradient.includes('purple') ? '#a855f7' : stat.gradient.includes('emerald') ? '#10b981' : '#f97316'} />
                        <stop offset="100%" stopColor={stat.gradient.includes('cyan') ? '#06b6d4' : stat.gradient.includes('pink') ? '#ec4899' : stat.gradient.includes('teal') ? '#14b8a6' : '#ef4444'} />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                {/* Number */}
                <div className={`text-4xl md:text-5xl font-extrabold mb-3 bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                  <Counter value={stat.value} />
                  {stat.suffix}
                </div>

                {/* Label */}
                <div className="text-slate-600 font-semibold text-sm md:text-base">
                  {stat.label}
                </div>

                {/* Pulse Animation */}
                <div className={`absolute top-4 right-4 w-2 h-2 rounded-full bg-gradient-to-r ${stat.gradient} animate-ping`} />
                <div className={`absolute top-4 right-4 w-2 h-2 rounded-full bg-gradient-to-r ${stat.gradient}`} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
