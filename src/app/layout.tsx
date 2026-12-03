import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "katex/dist/katex.min.css";
import PwaRegister from "@/components/PwaRegister";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#4a6fa5",
};

export const metadata: Metadata = {
  title: "EXCELL — Engineering Study Resources for Indian Students",
  description:
    "Free PYQs, notes, and tools for Electronics and Electrical Engineering students in India. Structured, clean, and mobile-first.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "EXCELL",
  },
  keywords: [
    "engineering PYQs",
    "electronics engineering notes",
    "electrical engineering resources",
    "India engineering study material",
    "EXCELL education",
  ],
  openGraph: {
    title: "EXCELL — Engineering Study Resources",
    description: "PYQs, notes, and tools for Engineering students in India.",
    url: "https://excell.in",
    siteName: "EXCELL",
    locale: "en_IN",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} data-scroll-behavior="smooth">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
