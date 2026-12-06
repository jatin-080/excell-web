import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ResourceBrowserClient from "@/components/ResourceBrowserClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Subject Notes & Printable Formula Sheets | EXCELL",
  description:
    "Short engineering notes and printable formula sheets, organised by subject.",
  path: "/resources",
});

export default function ResourcesPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ResourceBrowserClient
          mode="notes"
          title="Notes"
          subtitle="Pick a subject, then choose a topic. Your notes and formulas are all here."
        />
      </main>
      <Footer />
    </>
  );
}
