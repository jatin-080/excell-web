import OfflinePackControl from "@/components/OfflinePackControl";
import Link from "next/link";
import { TOOLS_TRAY_ITEMS } from "@/data/navigation";
import { buildPageMetadata } from "@/lib/siteConfig";
export const metadata = buildPageMetadata({
  title: "Study tools | EXCELL",
  description:
    "Focus timer, background sound, grade planning, and engineering calculators.",
  path: "/tools",
});
export default function ToolsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-semibold">Tools for your study day</h1>
      <p className="mb-8 text-[var(--color-text-secondary)]">
        A few useful helpers. Open one when you need it.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {TOOLS_TRAY_ITEMS.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-6 text-inherit no-underline hover:border-[var(--color-accent)]"
          >
            <h2 className="mt-0 text-lg font-medium">{tool.title} →</h2>
            <p className="mb-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {tool.description}
            </p>
          </Link>
        ))}
      </div>
      <OfflinePackControl />
    </div>
  );
}
