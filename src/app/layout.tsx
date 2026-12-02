import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EXCELL — Engineering Study Resources for Indian Students",
  description:
    "Free PYQs, notes, and tools for Electronics and Electrical Engineering students in India. Structured, clean, and mobile-first.",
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
      <body>{children}</body>
    </html>
  );
}
