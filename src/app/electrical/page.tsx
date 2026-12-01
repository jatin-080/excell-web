import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StreamDirectoryView from "@/components/StreamDirectoryView";
import { resolveCategoryBySlug } from "@/data/categories";
import { getSubjectsByStream } from "@/data/subjects";

const category = resolveCategoryBySlug("electrical-engineering")!;
const subjects = getSubjectsByStream("electrical-engineering");

export const metadata: Metadata = {
  title: "Electrical Engineering — Subjects, PYQs & Notes | EXCELL",
  description: category.description,
};

export default function ElectricalPage() {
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
