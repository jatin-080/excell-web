import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StreamDirectoryView from "@/components/StreamDirectoryView";
import { resolveCategoryBySlug } from "@/data/categories";
import { getSubjectsByStream } from "@/data/subjects";

const category = resolveCategoryBySlug("electronics-engineering")!;
const subjects = getSubjectsByStream("electronics-engineering");

export const metadata: Metadata = {
  title: "Electronics Engineering — Subjects, PYQs & Notes | EXCELL",
  description: category.description,
};

export default function ElectronicsPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <StreamDirectoryView category={category} subjects={subjects} />
      </main>
      <Footer />
    </>
  );
}
