"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { TOOLS_TRAY_ITEMS } from "@/data/navigation";

function ToolsNavList({ pathname }: { pathname: string | null }) {
  return (
    <div className="border-b border-[var(--color-border)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto w-full max-w-[1800px] px-4 py-3 sm:px-6 lg:px-10 xl:px-12">
        <nav
          aria-label="Academic tools navigation"
          className="flex flex-wrap items-center gap-2 sm:gap-2.5"
        >
          {TOOLS_TRAY_ITEMS.map((item) => {
            const isActive =
              item.href === "/tools"
                ? pathname === "/tools"
                : pathname === item.href ||
                  Boolean(pathname?.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium no-underline transition-colors duration-150 ${
                  isActive
                    ? "border-[var(--color-accent)] bg-[var(--color-accent-light)] text-[var(--color-accent)]"
                    : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
                }`}
              >
                <span>{item.title}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase ${
                    isActive
                      ? "bg-[var(--color-accent)] text-white"
                      : "bg-[var(--color-bg-muted)] text-[var(--color-text-muted)]"
                  }`}
                >
                  {item.badge}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

function ToolsNavWithPathname() {
  const pathname = usePathname();
  return <ToolsNavList pathname={pathname} />;
}

export default function ToolsNav() {
  return (
    <Suspense fallback={<ToolsNavList pathname={null} />}>
      <ToolsNavWithPathname />
    </Suspense>
  );
}
