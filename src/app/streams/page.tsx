import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CategoryCard from "@/components/CategoryCard";
import StreamsSubjectGrid from "@/components/StreamsSubjectGrid";
import { CATEGORIES } from "@/data/categories";
import { SUBJECTS } from "@/data/subjects";
import { buildPageMetadata } from "@/lib/siteConfig";

export const metadata: Metadata = buildPageMetadata({
  title: "Engineering Streams | EXCELL",
  description:
    "Browse Electronics and Electrical Engineering disciplines to explore subjects, PYQs, and concise unit-wise notes.",
  path: "/streams",
});

export default function StreamsIndexPage() {
  const totalPyqs = SUBJECTS.reduce((sum, s) => sum + s.pyqs.length, 0);
  const totalNotes = SUBJECTS.reduce((sum, s) => sum + s.notes.length, 0);

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <div className="mx-auto w-full max-w-[1800px] px-4 py-8 sm:px-6 sm:py-10 lg:px-10 xl:px-12">
          <div className="mb-8 max-w-2xl">
            <p className="mt-0 mb-2 text-xs font-semibold tracking-widest text-[var(--color-accent)] uppercase">
              Academic Taxonomy
            </p>
            <h1 className="mt-0 mb-2 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              Engineering Streams
            </h1>
            <p className="m-0 text-base leading-relaxed text-[var(--color-text-secondary)]">
              Select a stream to browse semester-wise subjects, {totalPyqs}{" "}
              curated practice PYQ sets, and {totalNotes} concise unit notes.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CATEGORIES.map((category) => (
              <CategoryCard key={category.slug} category={category} />
            ))}
          </div>

          <StreamsSubjectGrid />
        </div>
      </main>
      <Footer />
    </>
  );
}
