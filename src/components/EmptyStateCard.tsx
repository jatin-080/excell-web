import Link from "next/link";
import type { ReactNode } from "react";

export type EmptyStateIconKind =
  | "pin"
  | "check"
  | "search"
  | "grid"
  | "notebook";

export interface EmptyStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface EmptyStateCardProps {
  icon: EmptyStateIconKind;
  badge?: string;
  title: string;
  description: string;
  primaryAction?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  compact?: boolean;
  className?: string;
  dataTestAttr?: string;
}

function renderIcon(kind: EmptyStateIconKind): ReactNode {
  switch (kind) {
    case "pin":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M5 3.5h10a.75.75 0 0 1 .75.75V16.5L10 12.75 4.25 16.5V4.25A.75.75 0 0 1 5 3.5z" />
        </svg>
      );
    case "check":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7.5" />
          <polyline points="6.8 10.2 9.1 12.5 13.5 7.8" />
        </svg>
      );
    case "search":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="9" cy="9" r="5.5" />
          <line x1="13.2" y1="13.2" x2="17" y2="17" />
        </svg>
      );
    case "grid":
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="5.5" height="5.5" rx="1.2" />
          <rect x="11.5" y="3" width="5.5" height="5.5" rx="1.2" />
          <rect x="3" y="11.5" width="5.5" height="5.5" rx="1.2" />
          <rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1.2" />
        </svg>
      );
    case "notebook":
    default:
      return (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="3" width="12" height="14" rx="2" />
          <line x1="7.5" y1="7" x2="12.5" y2="7" />
          <line x1="7.5" y1="10.5" x2="12.5" y2="10.5" />
          <line x1="7.5" y1="14" x2="10.5" y2="14" />
        </svg>
      );
  }
}

function ActionButton({
  action,
  variant,
}: {
  action: EmptyStateAction;
  variant: "primary" | "secondary";
}) {
  const classes =
    variant === "primary"
      ? "inline-flex cursor-pointer items-center justify-center rounded-lg border-0 bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-white no-underline transition-colors hover:bg-[var(--color-accent-hover)]"
      : "inline-flex cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-4 py-2 text-xs font-semibold text-[var(--color-text-primary)] no-underline transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]";

  if (action.href) {
    return (
      <Link href={action.href} className={classes}>
        {action.label}
      </Link>
    );
  }

  return (
    <button type="button" onClick={action.onClick} className={classes}>
      {action.label}
    </button>
  );
}

export default function EmptyStateCard({
  icon,
  badge,
  title,
  description,
  primaryAction,
  secondaryAction,
  compact = false,
  className = "",
  dataTestAttr,
}: EmptyStateCardProps) {
  return (
    <section
      data-empty-state={dataTestAttr ?? icon}
      className={`rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] text-center shadow-[var(--shadow-card)] ${
        compact ? "p-6" : "p-8 sm:p-10"
      } ${className}`.trim()}
    >
      <div className="mx-auto max-w-lg">
        <div className="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-accent)]">
          {renderIcon(icon)}
        </div>

        {badge && (
          <div className="mb-2">
            <span className="inline-block rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[var(--color-text-secondary)]">
              {badge}
            </span>
          </div>
        )}

        <h2
          className={`mt-0 mb-1.5 font-bold text-[var(--color-text-primary)] ${
            compact ? "text-base" : "text-lg"
          }`}
        >
          {title}
        </h2>

        <p className="mx-auto mt-0 mb-5 max-w-md text-xs leading-relaxed text-[var(--color-text-secondary)] sm:text-sm">
          {description}
        </p>

        {(primaryAction || secondaryAction) && (
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {primaryAction && (
              <ActionButton action={primaryAction} variant="primary" />
            )}
            {secondaryAction && (
              <ActionButton action={secondaryAction} variant="secondary" />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
