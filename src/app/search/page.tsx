import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ResourceBrowserClient from "@/components/ResourceBrowserClient";

export const metadata: Metadata = {
  title: "Search Subjects, PYQs & Notes | EXCELL",
  description:
    "Search engineering subjects, practice question sets, and unit notes across Electronics and Electrical Engineering.",
};

export default function SearchPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ResourceBrowserClient
          mode="search"
          title="Search Study Resources"
          subtitle="Filter subjects, original practice question sets, and unit notes across active streams."
        />
      </main>
      <Footer />
    </>
  );
}
