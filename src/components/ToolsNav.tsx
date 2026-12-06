import Link from "next/link";
export default function ToolsNav() {
  return (
    <nav
      aria-label="Tools navigation"
      className="mx-auto flex max-w-6xl gap-5 overflow-x-auto px-4 py-3 text-xs print:hidden sm:px-6"
    >
      {[
        ["/tools", "All tools"],
        ["/tools/focus", "Focus"],
        ["/tools/grades", "Grades & targets"],
        ["/tools/calculators", "Calculators"],
      ].map(([href, label]) => (
        <Link
          key={href}
          href={href}
          className="shrink-0 text-[var(--color-text-secondary)] no-underline hover:underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
