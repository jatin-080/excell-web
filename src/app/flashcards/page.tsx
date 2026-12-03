import type { Metadata } from "next";
import FlashcardsClient from "@/components/flashcards/FlashcardsClient";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Formula Flashcards — Quick-Recall Mode | EXCELL",
  description:
    "Interactive engineering formula flashcards with KaTeX math rendering across Basic Circuits, Digital Logic, Signals & Systems, Engineering Math, and C Programming.",
};

export default function FlashcardsPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <FlashcardsClient />
      </main>
      <Footer />
    </>
  );
}
