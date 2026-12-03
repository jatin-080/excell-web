import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SubjectDetailView from "@/components/SubjectDetailView";
import { resolveCategoryBySlug } from "@/data/categories";
import { SUBJECTS, StreamSlug, getSubjectBySlug } from "@/data/subjects";
import { buildPageMetadata } from "@/lib/siteConfig";

export function generateStaticParams() {
  const entries: { stream: string; subject: string }[] = [];
  for (const subject of SUBJECTS) {
    entries.push({ stream: subject.streamSlug, subject: subject.slug });
    if (subject.streamSlug === "electronics-engineering") {
      entries.push({ stream: "electronics", subject: subject.slug });
    } else if (subject.streamSlug === "electrical-engineering") {
      entries.push({ stream: "electrical", subject: subject.slug });
    }
  }
  return entries;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stream: string; subject: string }>;
}): Promise<Metadata> {
  const { stream, subject: subjectSlug } = await params;
  const category = resolveCategoryBySlug(stream);
  if (!category) {
    return { title: "Subject Not Found | EXCELL" };
  }
  const subject = getSubjectBySlug(category.slug as StreamSlug, subjectSlug);
  if (!subject) {
    return { title: `${category.name} | EXCELL` };
  }
  return buildPageMetadata({
    title: `${subject.code} ${subject.name} — PYQs & Notes | EXCELL`,
    description: subject.overview,
    path: `/streams/${category.slug}/${subject.slug}`,
  });
}

async function SubjectContent({
  params,
}: {
  params: Promise<{ stream: string; subject: string }>;
}) {
  const { stream, subject: subjectSlug } = await params;
  const category = resolveCategoryBySlug(stream);

  if (!category) {
    notFound();
  }

  const subject = getSubjectBySlug(category.slug as StreamSlug, subjectSlug);
  if (!subject) {
    notFound();
  }

  return <SubjectDetailView category={category} subject={subject} />;
}

export default function SubjectDetailPage({
  params,
}: {
  params: Promise<{ stream: string; subject: string }>;
}) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-[1800px] px-4 py-10 text-sm text-[var(--color-text-secondary)] sm:px-6 lg:px-10 xl:px-12">
              Loading subject materials…
            </div>
          }
        >
          <SubjectContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
