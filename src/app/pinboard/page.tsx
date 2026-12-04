import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import PinboardClient from "@/components/PinboardClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Exam-Eve Pinboard & Custom Cheat Sheet | EXCELL",
  description:
    "Collect pinned formulas from unit notes, flashcards, and PYQs into a personalized 2-column A4 cheat sheet.",
  path: "/pinboard",
});

export default function PinboardPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <PinboardClient />
      </main>
      <Footer />
    </>
  );
}
