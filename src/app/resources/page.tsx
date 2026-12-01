import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ResourceBrowserClient from "@/components/ResourceBrowserClient";

export const metadata: Metadata = {
  title: "Subject Notes & Study Resources | EXCELL",
  description:
    "Concise unit-wise engineering notes, key formulas, and conceptual summaries for Electronics and Electrical subjects.",
};

export default function ResourcesPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ResourceBrowserClient
          mode="notes"
          title="Subject Notes & Study Summaries"
          subtitle="Concise unit-wise notes and formula sheets organized by stream and topic."
        />
      </main>
      <Footer />
    </>
  );
}
