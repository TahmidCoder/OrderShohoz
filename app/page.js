import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Steps from "@/components/Steps";
import Features from "@/components/Features";
import StatsCounter from "@/components/StatsCounter";
import Pricing from "@/components/Pricing";
import Testimonials from "@/components/Testimonials";
import FAQs from "@/components/FAQ";
import Footer from "@/components/Footer";

export default function Home() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "OrderShohoz কী এবং এটি কীভাবে আমার ব্যবসাকে সাহায্য করে?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "OrderShohoz হলো একটি স্মার্ট বা অনলাইন অর্ডার ম্যানেজমেন্ট সিস্টেম (Online Order Management System) যা বাংলাদেশি ছোট ব্যবসার জন্য তৈরি। এটি আপনাকে অর্ডার ট্র্যাক করতে, ইনভেন্টরি ম্যানেজ করতে এবং ডেলিভারি রিপোর্ট পেতে সাহায্য করে।"
        }
      },
      {
        "@type": "Question",
        "name": "আমি কি বিনামূল্যে OrderShohoz ব্যবহার করতে পারি?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "হ্যাঁ! আমাদের একটি আজীবন ফ্রি প্ল্যান আছে। এটি দিয়ে আপনি প্রতি মাসে নির্দিষ্ট সংখ্যক অর্ডার ম্যানেজ করতে পারবেন।"
        }
      }
    ]
  };

  return (
    <main className="min-h-screen bg-white font-sans selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "SoftwareApplication",
                "name": "OrderShohoz",
                "applicationCategory": "BusinessApplication",
                "operatingSystem": "Web",
                "offers": {
                  "@type": "Offer",
                  "price": "0",
                  "priceCurrency": "BDT",
                },
                "description": "The best online order management tool for small businesses in Bangladesh.",
                "aggregateRating": {
                  "@type": "AggregateRating",
                  "ratingValue": "4.8",
                  "ratingCount": "1000",
                },
              },
              faqSchema
            ]
          }),
        }}
      />
      <Navbar />
      <Hero />
      <Steps />
      <Features />
      <StatsCounter />
      <Pricing />
      <Testimonials />
      <FAQs />
      <Footer />
    </main>
  );
}
