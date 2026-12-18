"use client";

import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";

export default function Testimonials() {
  const testimonials = [
    {
      name: "রাজিব আহমেদ",
      role: "স্বত্বাধিকারী, ফ্যাশন বুটিক",
      avatar: "RA",
      rating: 5,
      text: "OrderShohoz সেরা অনলাইন অর্ডার ম্যানেজমেন্ট সিস্টেম! আগে ম্যানুয়ালি অর্ডার নিতাম, এখন সব অটোমেটেড। আমার কাস্টমাররা এই স্মার্ট সিস্টেম খুব পছন্দ করে।",
      gradient: "from-blue-500 to-cyan-500",
    },
    {
      name: "ফাতিমা খাতুন",
      role: "সিইও, অর্গানিক ফুডস বিডি",
      avatar: "FK",
      rating: 5,
      text: "অটোমেটিক ডেলিভারি ক্যালকুলেশন ফিচারটি আমার প্রতি মাসে ৩০+ ঘণ্টা সময় বাঁচিয়েছে। ড্যাশবোর্ডটি ব্যবহার করা এত সহজ যে আমার টিম মেম্বাররা কয়েক মিনিটেই শিখে ফেলেছে!",
      gradient: "from-purple-500 to-pink-500",
    },
    {
      name: "করিম হাসান",
      role: "প্রতিষ্ঠাতা, টেক এক্সেসরিজ",
      avatar: "KH",
      rating: 5,
      text: "আমার ব্যবসার জন্য সেরা ইনভেস্টমেন্ট! কাস্টম ব্র্যান্ডিং ফিচারের কারণে আমার অর্ডার ফর্মগুলো খুবই প্রফেশনাল দেখায়। প্রথম মাসেই সেলস ৪০% বেড়ে গেছে।",
      gradient: "from-emerald-500 to-teal-500",
    },
  ];

  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <p className="text-sm font-bold text-emerald-700">
            ব্যবসায়ীদের অভিজ্ঞতা
          </p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">
            বাংলাদেশি ব্যবসায়ীরা যেভাবে ব্যবহার করছেন
          </h2>
        </motion.div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <motion.article
              key={testimonial.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="flex min-h-72 flex-col rounded-lg border border-slate-200 p-7"
            >
              <div className="flex items-center justify-between">
                <Quote className="h-6 w-6 text-emerald-700" />
                <div className="flex gap-0.5 text-amber-500">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
              </div>
              <p className="mt-7 flex-1 leading-7 text-slate-700">
                “{testimonial.text}”
              </p>
              <div className="mt-8 border-t border-slate-100 pt-5">
                <p className="font-bold text-slate-950">{testimonial.name}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {testimonial.role}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
