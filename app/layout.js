import { Outfit } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import { Toaster } from 'sonner';
import Script from "next/script";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: 'swap',
});

export const metadata = {
  title: {
    default: "OrderShohoz – Smart Order Management for Small Businesses",
    template: "%s | OrderShohoz",
  },
  description:
  "OrderShohoz হলো বাংলাদেশের অনলাইন ব্যবসার জন্য স্মার্ট অর্ডার ম্যানেজমেন্ট প্ল্যাটফর্ম। অনলাইনে অর্ডার নিন, কাস্টম ফর্ম তৈরি করুন এবং ব্যবসা সহজে পরিচালনা করুন।",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
};
export default function RootLayout({ children }) {
  return (
    <html lang="bn">
      <head>
        {/* Google Analytics */}
        <Script
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=G-TYPXSM3ZMF`}
        />
        <Script
          id="google-analytics"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-TYPXSM3ZMF', {
                page_path: window.location.pathname,
              });
            `,
          }}
        />
      </head>
      <body className={`${outfit.variable} antialiased font-sans bg-gray-50 text-slate-900`}>
        <AuthProvider>
          {children}
          <Toaster position="top-center" richColors />
        </AuthProvider>
      </body>
    </html>
  );
}
