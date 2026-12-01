import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CATEGORIES, resolveCategoryBySlug } from "@/data/categories";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ stream: c.slug }));
}

async function LegacyRedirect({
  params,
}: {
  params: Promise<{ stream: string }>;
}): Promise<never> {
  const { stream } = await params;
  const resolved = resolveCategoryBySlug(stream);
  return redirect(resolved ? `/streams/${resolved.slug}` : "/streams");
}

export default function LegacyStreamRedirectPage({
  params,
}: {
  params: Promise<{ stream: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LegacyRedirect params={params} />
    </Suspense>
  );
}
