import Link from "next/link";
import FocusTimer from "@/components/FocusTimer";
import FocusAudioControl from "@/components/FocusAudioControl";
import { buildPageMetadata } from "@/lib/siteConfig";
export const metadata = buildPageMetadata({
  title: "Focus | EXCELL",
  description: "A quiet study timer and optional white, brown or pink noise.",
  path: "/tools/focus",
});
export default function FocusPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-semibold">One small session</h1>
        <p className="text-[var(--color-text-secondary)]">
          Choose one thing to work on. Ten minutes is a fine place to start.
        </p>
      </div>
      <FocusTimer />
      <section aria-label="Background sound">
        <h2 className="text-base font-medium">
          A little background sound, if it helps
        </h2>
        <FocusAudioControl />
        <p className="text-xs text-[var(--color-text-muted)]">
          Keep the volume comfortable. Silence works too.
        </p>
      </section>
      <div className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
        <p>
          Your timer stays with you as you read. It pauses when you enter a
          practice test.
        </p>
        <p>
          Before starting, make the next step small: one page, one example, or
          three questions. After a difficult session, write down where to
          restart and call it a day.
        </p>
      </div>
      <div className="flex gap-5 text-sm">
        <Link href="/resources">Open notes →</Link>
        <Link href="/practice">Try a few questions →</Link>
      </div>
    </div>
  );
}
