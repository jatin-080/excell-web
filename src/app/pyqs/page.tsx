import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ResourceBrowserClient from "@/components/ResourceBrowserClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "PYQ Reader & Practice Question Sets | EXCELL",
  description:
    "Browse original engineering previous year practice question sets with KaTeX math, step-by-step derivations, and timed practice tests.",
  path: "/pyqs",
});

export default function PyqsPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ResourceBrowserClient
          mode="pyqs"
          title="Previous Year Question Sets (PYQs)"
          subtitle="Original and syllabus-aligned practice question sets organized by stream and subject."
        />
      </main>
      <Footer />
    </>
  );
}
