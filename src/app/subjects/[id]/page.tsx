import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import SubjectDetailView from "@/components/SubjectDetailView";
import { resolveCategoryBySlug } from "@/data/categories";
import { SUBJECTS } from "@/data/subjects";
import { buildPageMetadata } from "@/lib/siteConfig";

function findSubjectByIdOrSlug(id: string) {
  const normalized = id.trim().toLowerCase();
  return SUBJECTS.find(
    (s) =>
      s.slug.toLowerCase() === normalized ||
      s.code.toLowerCase() === normalized
  );
}

export function generateStaticParams() {
  return SUBJECTS.map((s) => ({ id: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const subject = findSubjectByIdOrSlug(id);
  if (!subject) {
    return { title: "Subject Not Found | EXCELL" };
  }
  return buildPageMetadata({
    title: `${subject.code} ${subject.name} — Mastery Hub | EXCELL`,
    description: subject.overview,
    path: `/subjects/${subject.slug}`,
  });
}

async function SubjectHubContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const subject = findSubjectByIdOrSlug(id);
  if (!subject) {
    notFound();
  }
  const category = resolveCategoryBySlug(subject.streamSlug);
  if (!category) {
    notFound();
  }

  return <SubjectDetailView category={category} subject={subject} />;
}

export default function SubjectHubPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-[1800px] px-4 py-10 text-sm text-[var(--color-text-secondary)] sm:px-6 lg:px-10 xl:px-12">
              Loading subject mastery hub…
            </div>
          }
        >
          <SubjectHubContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
