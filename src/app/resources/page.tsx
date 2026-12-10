import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ResourceBrowserClient from "@/components/ResourceBrowserClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Subject Notes & Printable Formula Sheets | EXCELL",
  description:
    "Concise unit-wise engineering notes, highlighted KaTeX formula boxes, and printable quick formula sheets for Electronics and Electrical subjects.",
  path: "/resources",
});

export default function ResourcesPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ResourceBrowserClient
          mode="notes"
          title="Subject Notes"
          subtitle="Unit-wise summaries, key equations, and printable formula sheets."
        />
      </main>
      <Footer />
    </>
  );
}
