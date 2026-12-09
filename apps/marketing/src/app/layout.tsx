import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/marketing/SiteHeader";
import SiteFooter from "@/components/marketing/SiteFooter";
import { SITE_URL } from "@/data/siteContent";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "HotelOS - Complete Hospitality Management System",
    template: "%s | HotelOS",
  },
  description:
    "All-in-one software and hardware ecosystem for hotels, resorts, restaurants, cafes and bars.",
  applicationName: "HotelOS",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "HotelOS",
    locale: "en_IN",
    url: "/",
    title: "HotelOS - Complete Hospitality Management System",
    description:
      "One connected platform for hotel PMS, restaurant POS, guest portals and hardware.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="bg-background-50 text-brand-900 flex min-h-full flex-col font-sans antialiased">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
