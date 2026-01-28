"use client";

import { motion } from "framer-motion";
import { Target, Users, Shield, Rocket } from "lucide-react";

export default function AboutSection() {
  const values = [
    {
      icon: Target,
      title: "আমাদের লক্ষ্য",
      desc: "বাংলাদেশি ক্ষুদ্র ও মাঝারি উদ্যোক্তাদের ব্যবসা পরিচালনা সহজতর করা এবং প্রযুক্তির মাধ্যমে তাদের সক্ষমতা বৃদ্ধি করা।",
      color: "blue"
    },
    {
      icon: Users,
      title: "গ্রাহক সন্তুষ্টি",
      desc: "আমরা বিশ্বাস করি আমাদের গ্রাহকদের সাফল্যই আমাদের সাফল্য। তাই আমরা সর্বদা সেরা সেবা দিতে অঙ্গীকারবদ্ধ।",
      color: "emerald"
    },
    {
      icon: Shield,
      title: "নিরাপত্তা ও ভরসা",
      desc: "আপনার ব্যবসার ডাটা আমাদের কাছে আমানত। আমরা সর্বোচ্চ নিরাপত্তা নিশ্চিত করি যাতে আপনি নিশ্চিন্তে ব্যবসা করতে পারেন।",
      color: "purple"
    },
    {
      icon: Rocket,
      title: "উদ্ভাবন",
      desc: "আমরা প্রতিনিয়ত আমাদের প্ল্যাটফর্মকে আরও উন্নত করছি যাতে আপনি আধুনিক বিশ্বের সাথে তাল মিলিয়ে চলতে পারেন।",
      color: "orange"
    }
  ];

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-20">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6"
          >
            আমাদের সম্পর্কে
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-xl text-slate-600 max-w-3xl mx-auto"
          >
            OrderShohoz একটি স্মার্ট অর্ডার ম্যানেজমেন্ট প্ল্যাটফর্ম যা বাংলাদেশি ব্যবসায়ীদের জীবন সহজ করতে তৈরি করা হয়েছে। 
            আমরা ব্যবসায়িক জটিলতা কমিয়ে বিক্রয় বৃদ্ধিতে সাহায্য করি।
          </motion.p>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {values.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="p-8 rounded-3xl bg-slate-50 hover:bg-white hover:shadow-xl transition-all duration-300 border border-slate-100 group"
            >
              <div className={`w-14 h-14 rounded-2xl bg-${item.color}-100 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                <item.icon className={`w-7 h-7 text-${item.color}-600`} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-4">{item.title}</h3>
              <p className="text-slate-600 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Story Section */}
        <div className="mt-32 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-[3rem] p-8 md:p-16 text-white overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/20 rounded-full -ml-32 -mb-32 blur-3xl" />
          
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6">আমাদের গল্প</h2>
              <div className="space-y-4 text-blue-50 text-lg leading-relaxed">
                <p>
                  ২০২৪ সালে OrderShohoz যাত্রা শুরু করে একটি সাধারণ সমস্যা সমাধানের লক্ষ্য নিয়ে - বাংলাদেশি এফ-কমার্স এবং ছোট ব্যবসায়ীরা কীভাবে আরও সহজে অর্ডার গ্রহণ করতে পারে।
                </p>
                <p>
                  আমরা দেখেছি শত শত উদ্যোক্তা ইনবক্সে অর্ডার নিতে গিয়ে হিমশিম খাচ্ছে, পেমেন্ট হিসাব রাখতে ভুল করছে এবং স্টক ম্যানেজমেন্টে জটিলতায় পড়ছে। এই সব সমস্যার একটি সহজ সমাধান হিসেবেই আমাদের এই প্ল্যাটফর্ম।
                </p>
                <p>
                  আজ আমরা গর্বিত যে আমাদের এই প্ল্যাটফর্ম ব্যবহার করে হাজারো উদ্যোক্তা তাদের ব্যবসা সফলভাবে পরিচালনা করছেন।
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "সক্রিয় ব্যবসায়ী", value: "১০০০+" },
                { label: "প্রসেসড অর্ডার", value: "৫০,০০০+" },
                { label: "সন্তুষ্ট কাস্টমার", value: "৯৯%" },
                { label: "সাপোর্ট", value: "২৪/৭" }
              ].map((stat, i) => (
                <div key={i} className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
                  <div className="text-3xl font-bold mb-1">{stat.value}</div>
                  <div className="text-blue-100 text-sm">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
