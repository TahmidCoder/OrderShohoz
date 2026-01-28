"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { LayoutDashboard, Mail, MapPin, Phone, ArrowRight } from "lucide-react";

export default function Footer() {
  const footerLinks = {
    Product: [
      { name: "ফিচারস", href: "/#features" },
      { name: "প্রাইসিং", href: "/#pricing" },
      { name: "সিকিউরিটি", href: "#" },
      { name: "রোডম্যাপ", href: "#" }
    ],
    Company: [
      { name: "আমাদের সম্পর্কে", href: "/about" },
      { name: "ব্লগ", href: "#" },
      { name: "ক্যারিয়ার", href: "#" },
      { name: "যোগাযোগ", href: "/contact" }
    ],
    Resources: [
      { name: "ডকুমেন্টেশন", href: "#" },
      { name: "হেল্প সেন্টার", href: "#" },
      { name: "কমিউনিটি", href: "#" },
      { name: "স্ট্যাটাস", href: "#" }
    ],
    Legal: [
      { name: "গোপনীয়তা", href: "#" },
      { name: "শর্তাবলী", href: "#" },
      { name: "কুকিজ পলিসি", href: "#" },
      { name: "লাইসেন্স", href: "#" }
    ]
  };

  return (
    <footer className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
      
      {/* Main Footer Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-12">
        {/* Top Section - CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <div className="max-w-3xl mx-auto bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-12 shadow-2xl">
            <h3 className="text-3xl md:text-4xl font-bold mb-4">শুরু করতে প্রস্তুত?</h3>
            <p className="text-lg text-blue-100 mb-8">১০০০+ ব্যবসায়ীদের সাথে যোগ দিন যারা ইতোমধ্যে OrderShohoz ব্যবহার করছেন</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="/signup" className="group px-8 py-4 bg-white text-blue-600 font-bold rounded-xl hover:bg-blue-50 transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 inline-flex items-center justify-center">
                ফ্রি ট্রায়াল শুরু করুন
                <ArrowRight className="inline-block ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>
              <button className="px-8 py-4 bg-white/10 backdrop-blur-sm border-2 border-white/30 text-white font-bold rounded-xl hover:bg-white/20 transition-all">
                ডেমো শিডিউল করুন
              </button>
            </div>
          </div>
        </motion.div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 mb-16">
          {/* Brand Column */}
          <div className="col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-16 h-12 relative rounded-xl overflow-hidden shadow-lg">
                <img src="/logo.jpg" alt="OrderShohoz Logo" className="object-cover w-full h-full" />
              </div>
              <span className="font-bold text-2xl tracking-tight">OrderShohoz</span>
            </div>
            <p className="text-slate-400 mb-6 leading-relaxed">
              বাংলাদেশি ছোট ব্যবসার জন্য একটি অল-ইন-ওয়ান অর্ডার ম্যানেজমেন্ট প্ল্যাটফর্ম।
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-slate-400 hover:text-white transition-colors group">
                <Mail className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span className="text-sm">support@OrderShohoz.com</span>
              </div>
              <div className="flex items-center gap-3 text-slate-400 hover:text-white transition-colors group">
                <Phone className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span className="text-sm">+880 1XXX-XXXXXX</span>
              </div>
              <div className="flex items-center gap-3 text-slate-400 hover:text-white transition-colors group">
                <MapPin className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span className="text-sm">Dhaka, Bangladesh</span>
              </div>
            </div>
          </div>

          {/* Links Columns */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-bold text-white mb-4">{category}</h4>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link.name}>
                    <Link 
                      href={link.href} 
                      className="text-slate-400 hover:text-white transition-colors text-sm font-medium inline-flex items-center group"
                    >
                      {link.name}
                      <ArrowRight className="w-3 h-3 ml-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-700/50">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-400 text-sm">
              &copy; {new Date().getFullYear()} OrderShohoz. সর্বস্বত্ব সংরক্ষিত। বাংলাদেশে 💙 দিয়ে তৈরি
            </p>
            
            {/* Social Icons */}
            <div className="flex items-center gap-4">
              {["Facebook", "Twitter", "LinkedIn", "Instagram"].map((social) => (
                <button
                  key={social}
                  className="w-10 h-10 rounded-full bg-slate-800/50 border border-slate-700 hover:bg-slate-700 hover:border-blue-500 hover:text-blue-400 transition-all group flex items-center justify-center"
                  aria-label={social}
                >
                  <span className="text-xs font-bold">{social[0]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Gradient Line */}
      <div className="h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600" />
    </footer>
  );
}

