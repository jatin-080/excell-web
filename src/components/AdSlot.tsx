import type { QuizUiTheme } from "@/types/quiz";

export type AdSlotVariant = "banner" | "sidebar" | "result-card";

export interface AdSlotProps {
  variant: AdSlotVariant;
  slotId?: string;
  theme?: QuizUiTheme;
  className?: string;
}

const VARIANT_CONFIG: Record<
  AdSlotVariant,
  {
    containerClasses: string;
    label: string;
    dimensionsLabel: string;
    description: string;
  }
> = {
  banner: {
    containerClasses: "h-[90px] w-full max-w-[728px] mx-auto px-4",
    label: "Sponsored Banner Slot",
    dimensionsLabel: "728 × 90 · Fixed Height (0 CLS)",
    description:
      "Reserved non-intrusive placement for verified academic partners.",
  },
  sidebar: {
    containerClasses: "h-[250px] w-full px-4",
    label: "Sponsored Sidebar Slot",
    dimensionsLabel: "300 × 250 · Fixed Height (0 CLS)",
    description:
      "Positioned below the Question Palette without overlapping exam controls.",
  },
  "result-card": {
    containerClasses: "h-[120px] w-full px-5",
    label: "Sponsored Result Card",
    dimensionsLabel: "In-Feed Card · Fixed Height (0 CLS)",
    description:
      "Reserved slot for curated learning resources and study guides.",
  },
};

const ADSENSE_CLIENT_ID = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();

export default function AdSlot({
  variant,
  slotId = "excell-ad-slot",
  theme = "excell",
  className = "",
}: AdSlotProps) {
  if (!ADSENSE_CLIENT_ID) {
    return null;
  }

  const cfg = VARIANT_CONFIG[variant];

  const surfaceClasses =
    theme === "tcs"
      ? "border border-dashed border-[#cbd5e1] bg-[#f8fafc] text-[#475569] rounded"
      : "border border-dashed border-[var(--color-border)] bg-[var(--color-bg-muted)]/60 text-[var(--color-text-muted)] rounded-[var(--radius-lg)]";

  return (
    <aside
      aria-label="Advertisement slot"
      data-ad-slot={slotId}
      data-ad-variant={variant}
      className={`flex shrink-0 flex-col items-center justify-center overflow-hidden text-center select-none ${cfg.containerClasses} ${surfaceClasses} ${className}`}
    >
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span
          className={
            theme === "tcs"
              ? "rounded border border-[#cbd5e1] bg-white px-1.5 py-0.5 text-[0.65rem] font-semibold tracking-wider text-[#64748b] uppercase"
              : "rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 text-[0.65rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase"
          }
        >
          Ad Ready
        </span>
        <span
          className={
            theme === "tcs"
              ? "text-xs font-semibold text-[#334155]"
              : "text-xs font-semibold text-[var(--color-text-secondary)]"
          }
        >
          {cfg.label}
        </span>
      </div>
      <p className="mt-1 mb-0 text-[0.72rem] leading-snug opacity-90">
        {cfg.description}
      </p>
      <span className="mt-0.5 font-mono text-[0.65rem] opacity-75">
        {cfg.dimensionsLabel}
      </span>
    </aside>
  );
}
