import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "katex/dist/katex.min.css";
import AppShellProviders from "@/components/AppShellProviders";
import PwaRegister from "@/components/PwaRegister";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/siteConfig";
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
  metadataBase: new URL(SITE_URL),
  title: "EXCELL — Engineering Study Resources for Indian Students",
  description:
    "Free PYQs, notes, formula flashcards, and interactive calculators for Electronics and Electrical Engineering students in India. Structured, clean, and mobile-first.",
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
    title: SITE_NAME,
  },
  keywords: [
    "engineering PYQs",
    "electronics engineering notes",
    "electrical engineering resources",
    "India engineering study material",
    "EXCELL education",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "EXCELL — Engineering Study Resources",
    description:
      "PYQs, notes, formula flashcards, practice tests, and engineering calculators for students in India.",
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 512,
        height: 512,
        alt: "EXCELL — Engineering Study Resources",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "EXCELL — Engineering Study Resources",
    description:
      "PYQs, notes, formula flashcards, practice tests, and engineering calculators for students in India.",
    images: [DEFAULT_OG_IMAGE],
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
        <AppShellProviders>
          {children}
          <PwaRegister />
        </AppShellProviders>
      </body>
    </html>
  );
}
