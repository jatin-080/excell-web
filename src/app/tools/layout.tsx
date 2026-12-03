import type { Metadata } from "next";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ToolsNav from "@/components/ToolsNav";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Academic Tools & Engineering Calculators | EXCELL",
  description:
    "Client-side academic planners, grade calculators, quiz evaluators, and Electronics & Electrical engineering calculators.",
  path: "/tools",
});

export default function ToolsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ToolsNav />
        {children}
      </main>
      <Footer />
    </>
  );
}
