import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ResourceBrowserClient from "@/components/ResourceBrowserClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Original Question Sets | EXCELL",
  description:
    "Original engineering practice questions with worked answers. These are not past university exam papers.",
  path: "/pyqs",
});

export default function PyqsPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ResourceBrowserClient
          mode="pyqs"
          title="Question sets"
          subtitle="Original questions with worked answers. These are practice material, not past university papers."
        />
      </main>
      <Footer />
    </>
  );
}
