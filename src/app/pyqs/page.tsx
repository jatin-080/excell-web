import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ResourceBrowserClient from "@/components/ResourceBrowserClient";

export const metadata: Metadata = {
  title: "PYQ Browser — Practice Question Sets | EXCELL",
  description:
    "Browse original and modified engineering previous year practice question sets across Electronics and Electrical Engineering.",
};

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
