"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { EXEC_SPRING } from "@/components/MotionPrimitives";
import { TOOLS_TRAY_ITEMS } from "@/data/navigation";

function ToolsNavList({ pathname }: { pathname: string | null }) {
  const shouldReduce = useReducedMotion();

  return (
    <div
      data-print-hide="true"
      className="border-b border-[var(--color-border)] bg-[var(--color-bg-surface)] print:hidden"
    >
      <div className="mx-auto w-full max-w-[1800px] px-4 py-3 sm:px-6 lg:px-10 xl:px-12">
        <LayoutGroup id="tools-subnav-tabs">
          <nav
            aria-label="Academic tools navigation"
            className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0"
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
                  className={`relative inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium whitespace-nowrap no-underline transition-colors duration-150 ${
                    isActive
                      ? "border-[var(--color-accent)] text-[var(--color-accent)]"
                      : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/40 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="toolsnav-active-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[7px] bg-[var(--color-accent-light)]"
                    />
                  )}
                  <span className="relative z-10">{item.title}</span>
                  <span
                    className={`relative z-10 rounded px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase ${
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
        </LayoutGroup>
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
