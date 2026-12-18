import { Hind_Siliguri, Manrope, Tiro_Bangla } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import { Toaster } from "sonner";
import Script from "next/script";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const tiroBangla = Tiro_Bangla({
  subsets: ["bengali", "latin"],
  weight: ["400"],
  variable: "--font-tiro-bangla",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://ordershohoz.xyz"),
  title: {
    default: "OrderShohoz – Free Online Order Managment Tool",
    template: "%s | OrderShohoz",
  },
  description:
    "rderShohoz, the best free online order management tool. Automate your small business, track inventory, and manage orders easily. Best for Bangladeshi e-commerce.",
  authors: [{ name: "OrderShohoz Team" }],
  creator: "OrderShohoz",
  publisher: "OrderShohoz",
  openGraph: {
    title: "OrderShohoz – Smart Order Management Tool",
    description:
      "The easiest way to manage online orders, inventory, and deliveries. Start for free today!",
    url: "https://ordershohoz.xyz",
    siteName: "OrderShohoz",
    images: [
      {
        url: "/og-image.png", // Ensure you have an OG image in public folder
        width: 1200,
        height: 630,
        alt: "OrderShohoz Dashboard",
      },
    ],
    locale: "bn_BD",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "OrderShohoz – Online Order Management Made Easy",
    description:
      "Automate your business with the #1 order management tool in Bangladesh.",
    images: ["/og-image.png"], // Check if this image exists or use a default
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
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
      <body
        className={`${manrope.variable} ${hindSiliguri.variable} ${tiroBangla.variable} antialiased bg-gray-50 text-slate-900`}
      >
        <AuthProvider>
          {children}
          <Toaster position="top-center" richColors />
        </AuthProvider>
      </body>
    </html>
  );
}
