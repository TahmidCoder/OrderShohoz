
import { Outfit } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: 'swap',
});

export const metadata = {
  title: "OrderShohoz - Smart Order Management for Small Businesses",
  description: "Simplify your order workflow with OrderShohoz. The all-in-one platform for Bangladeshi small businesses to manage orders, forms, and growth.",
  icons: {
    icon: '/logo.jpg',
  }
};

import { Toaster } from 'sonner';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${outfit.variable} antialiased font-sans bg-gray-50 text-slate-900`}>
        <AuthProvider>
          {children}
          <Toaster position="top-center" richColors />
        </AuthProvider>
      </body>
    </html>
  );
}
