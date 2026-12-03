import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import ProgressHeatmapClient from "@/components/progress/ProgressHeatmapClient";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Topic-Wise Weakness Heatmap & Progress | EXCELL",
  description:
    "Review topic-by-topic accuracy across Basic Circuits, Digital Logic, Engineering Math, and C Programming, and drill your weakest topics directly.",
  path: "/progress",
});

export default function ProgressPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ProgressHeatmapClient />
      </main>
      <Footer />
    </>
  );
}
