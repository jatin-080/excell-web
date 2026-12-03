import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import StreamDirectoryView from "@/components/StreamDirectoryView";
import { CATEGORIES, resolveCategoryBySlug } from "@/data/categories";
import { StreamSlug, getSubjectsByStream } from "@/data/subjects";
import { buildPageMetadata } from "@/lib/siteConfig";

export function generateStaticParams() {
  return [
    ...CATEGORIES.map((c) => ({ stream: c.slug })),
    { stream: "electronics" },
    { stream: "electrical" },
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stream: string }>;
}): Promise<Metadata> {
  const { stream } = await params;
  const category = resolveCategoryBySlug(stream);
  if (!category) {
    return { title: "Stream Not Found | EXCELL" };
  }
  return buildPageMetadata({
    title: `${category.name} — Subjects, PYQs & Notes | EXCELL`,
    description: category.description,
    path: `/streams/${category.slug}`,
  });
}

async function StreamContent({
  params,
}: {
  params: Promise<{ stream: string }>;
}) {
  const { stream } = await params;
  const category = resolveCategoryBySlug(stream);

  if (!category) {
    notFound();
  }

  const subjects = getSubjectsByStream(category.slug as StreamSlug);
  return <StreamDirectoryView category={category} subjects={subjects} />;
}

export default function StreamPage({
  params,
}: {
  params: Promise<{ stream: string }>;
}) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-[1800px] px-4 py-10 text-sm text-[var(--color-text-secondary)] sm:px-6 lg:px-10 xl:px-12">
              Loading stream subjects…
            </div>
          }
        >
          <StreamContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
