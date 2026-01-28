"use client";

import { motion } from "framer-motion";
import { Star, Quote } from "lucide-react";

export default function Testimonials() {
  const testimonials = [
    {
      name: "রাজিব আহমেদ",
      role: "স্বত্বাধিকারী, ফ্যাশন বুটিক",
      avatar: "RA",
      rating: 5,
      text: "OrderShohoz আমার ব্যবসা বদলে দিয়েছে! আগে আমি ম্যানুয়ালি অর্ডার ম্যানেজ করতে ঘণ্টা ব্যয় করতাম। এখন সব কিছু অটোমেটেড এবং আমার কাস্টমাররা এই প্রফেশনাল অভিজ্ঞতা খুবই পছন্দ করছেন।",
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      name: "ফাতিমা খাতুন",
      role: "সিইও, অর্গানিক ফুডস বিডি",
      avatar: "FK",
      rating: 5,
      text: "অটোমেটিক ডেলিভারি ক্যালকুলেশন ফিচারটি আমার প্রতি মাসে ৩০+ ঘণ্টা সময় বাঁচিয়েছে। ড্যাশবোর্ডটি ব্যবহার করা এত সহজ যে আমার টিম মেম্বাররা কয়েক মিনিটেই শিখে ফেলেছে!",
      gradient: "from-purple-500 to-pink-500"
    },
    {
      name: "করিম হাসান",
      role: "প্রতিষ্ঠাতা, টেক এক্সেসরিজ",
      avatar: "KH",
      rating: 5,
      text: "আমার ব্যবসার জন্য সেরা ইনভেস্টমেন্ট! কাস্টম ব্র্যান্ডিং ফিচারের কারণে আমার অর্ডার ফর্মগুলো খুবই প্রফেশনাল দেখায়। প্রথম মাসেই সেলস ৪০% বেড়ে গেছে।",
      gradient: "from-emerald-500 to-teal-500"
    }
  ];

  return (
    <section className="py-32 bg-gradient-to-b from-white via-indigo-50/30 to-white relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-200/30 rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-20"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200/50 text-purple-700 text-sm font-semibold mb-6">
            গ্রাহকদের গল্প
          </span>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-6">
            <span className="text-slate-900">পছন্দ করেছে</span>{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600">
              ১০০০+ ব্যবসা
            </span>
          </h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            দেখুন বাংলাদেশের ব্যবসায়ীরা OrderShohoz সম্পর্কে কী বলছেন
          </p>
        </motion.div>

        {/* Testimonials Grid */}
        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.15, duration: 0.6 }}
              className="group relative"
            >
              {/* Glow Effect */}
              <div className={`absolute -inset-0.5 bg-gradient-to-r ${testimonial.gradient} rounded-3xl opacity-0 group-hover:opacity-30 blur transition-opacity duration-500`} />

              {/* Card */}
              <div className="relative h-full bg-white p-8 rounded-3xl border border-slate-200 shadow-lg hover:shadow-2xl transition-all duration-500">
                {/* Quote Icon */}
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${testimonial.gradient} flex items-center justify-center mb-6 shadow-lg`}>
                  <Quote className="w-6 h-6 text-white" />
                </div>

                {/* Stars */}
                <div className="flex gap-1 mb-6">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>

                {/* Testimonial Text */}
                <p className="text-slate-600 leading-relaxed mb-8 text-sm font-medium">
                  "{testimonial.text}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${testimonial.gradient} flex items-center justify-center text-white font-bold shadow-lg`}>
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">{testimonial.name}</div>
                    <div className="text-sm text-slate-500">{testimonial.role}</div>
                  </div>
                </div>

                {/* Bottom Accent */}
                <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${testimonial.gradient} rounded-b-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom Trust Badge */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="mt-16 text-center"
        >
          <div className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200/50 rounded-full">
            <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
            <span className="font-bold text-slate-900">৪.৯/৫</span>
            <span className="text-slate-600">৫০০+ রিভিউ থেকে</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

