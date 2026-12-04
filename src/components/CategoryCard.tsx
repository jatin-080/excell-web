import Link from "next/link";
import { TactileCard } from "@/components/MotionPrimitives";
import type { Category } from "@/data/categories";

interface CategoryCardProps {
  category: Category;
}

export default function CategoryCard({ category }: CategoryCardProps) {
  const href = category.active ? `/streams/${category.slug}` : "#";

  return (
    <TactileCard disabled={!category.active} className="h-full">
      <Link
        href={href}
        id={`category-card-${category.slug}`}
        aria-label={`Browse ${category.name}`}
        aria-disabled={!category.active}
        tabIndex={category.active ? 0 : -1}
        className={`group block h-full rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 no-underline shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-150 ${
          category.active
            ? "cursor-pointer opacity-100 hover:border-[var(--color-accent)] hover:shadow-[var(--shadow-card-hover)]"
            : "cursor-default opacity-70"
        }`}
      >
        {/* Icon badge */}
        <div className="mb-4 inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent-light)] px-2.5 py-1.5 text-xs font-bold tracking-wider text-[var(--color-accent)]">
          {category.icon}
        </div>

        {/* Title */}
        <h2 className="mt-0 mb-1.5 text-[1.05rem] leading-snug font-semibold text-[var(--color-text-primary)]">
          {category.name}
        </h2>

        {/* Description */}
        <p className="mt-0 mb-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {category.description}
        </p>

        {/* Meta footer */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--color-text-muted)]">
            {category.subjectCount} syllabus subjects
          </span>

          {category.active ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent)]">
              Browse
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              >
                <line x1="2" y1="7" x2="12" y2="7" />
                <polyline points="8,3 12,7 8,11" />
              </svg>
            </span>
          ) : (
            <span className="rounded-full bg-[var(--color-bg-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-muted)]">
              Coming soon
            </span>
          )}
        </div>
      </Link>
    </TactileCard>
  );
}
