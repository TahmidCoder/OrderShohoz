import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { motion } from "framer-motion";
import AboutSection from "@/components/AboutSection";

export const metadata = {
  title: "About OrderShohoz | The Best Order Management SaaS in Bangladesh",
  description: "Learn about OrderShohoz, the mission behind the #1 online order management tool helping small businesses in Bangladesh grow.",
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white font-sans selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden">
      <Navbar />
      <div className="pt-20">
        <AboutSection />
      </div>
      <Footer />
    </main>
  );
}
