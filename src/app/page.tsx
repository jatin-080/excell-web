import Link from "next/link";
import Footer from "@/components/Footer";
import HeroSearch from "@/components/HeroSearch";
import ContinueStudying from "@/components/ContinueStudying";
import { CATEGORIES } from "@/data/categories";
import { buildPageMetadata } from "@/lib/siteConfig";
export const metadata = buildPageMetadata({
  title: "EXCELL — Your study space",
  description:
    "Notes, original practice questions, and a quiet place to focus. Start with Electronics and Electrical Engineering.",
  path: "/",
});
export default function HomePage() {
  return (
    <>
      <main id="main-content" className="flex-1">
        <HeroSearch />
        <div className="mx-auto max-w-6xl space-y-10 px-4 pb-16 sm:px-6">
          <ContinueStudying />
          <section aria-labelledby="study-heading">
            <h2 id="study-heading" className="text-lg font-semibold">
              Choose a subject
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {CATEGORIES.map((category) => (
                <Link
                  key={category.slug}
                  href={`/streams/${category.slug}`}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 text-[var(--color-text-primary)] no-underline hover:border-[var(--color-accent)]"
                >
                  {category.name}
                  <span className="float-right" aria-hidden="true">
                    →
                  </span>
                </Link>
              ))}
            </div>
            <Link href="/resources" className="mt-4 inline-block text-sm">
              Browse all notes →
            </Link>
          </section>
          <section
            aria-label="Study shortcuts"
            className="grid gap-4 sm:grid-cols-3"
          >
            {[
              [
                "/practice",
                "Try a short practice",
                "Find out what you remember.",
              ],
              [
                "/flashcards",
                "Review your flashcards",
                "Revisit the ideas that need another look.",
              ],
              [
                "/tools/focus",
                "Make space to focus",
                "A study timer and optional background sound.",
              ],
            ].map(([href, title, description]) => (
              <Link
                key={href}
                href={href}
                className="rounded-xl border border-[var(--color-border)] p-5 text-[var(--color-text-primary)] no-underline"
              >
                <h2 className="m-0 text-base font-medium">{title}</h2>
                <p className="mb-0 text-sm text-[var(--color-text-secondary)]">
                  {description}
                </p>
              </Link>
            ))}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
