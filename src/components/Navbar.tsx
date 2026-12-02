"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import NavDropdownTray from "@/components/NavDropdownTray";
import {
  STREAMS_TRAY_FOOTER,
  STREAMS_TRAY_ITEMS,
  TOOLS_TRAY_FOOTER,
  TOOLS_TRAY_ITEMS,
} from "@/data/navigation";

type TrayKey = "streams" | "tools" | null;

interface NavbarContentProps {
  pathname: string | null;
}

function isRouteActive(pathname: string | null, prefixes: string[]): boolean {
  if (!pathname) return false;
  return prefixes.some((prefix) =>
    prefix === "/" ? pathname === "/" : pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function NavbarContent({ pathname }: NavbarContentProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openTray, setOpenTray] = useState<TrayKey>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  function handleOpenTray(tray: Exclude<TrayKey, null>) {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenTray(tray);
  }

  function handleCloseTray() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setOpenTray(null);
      closeTimerRef.current = null;
    }, 100);
  }

  function handleNavigate() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenTray(null);
    setMenuOpen(false);
  }

  const isHomeActive = isRouteActive(pathname, ["/"]);
  const isStreamsActive = isRouteActive(pathname, [
    "/streams",
    "/electronics",
    "/electrical",
  ]);
  const isPyqsActive = isRouteActive(pathname, ["/pyqs"]);
  const isNotesActive = isRouteActive(pathname, ["/resources"]);
  const isPracticeActive = isRouteActive(pathname, ["/practice"]);
  const isToolsActive = isRouteActive(pathname, ["/tools"]);

  return (
    <header className="sticky top-0 z-50">
      {/* Main translucent sticky bar */}
      <div className="relative z-20 border-b border-[var(--color-border)]/85 bg-white/82 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1800px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10 xl:px-12">
          {/* Logo */}
          <Link
            href="/"
            onClick={handleNavigate}
            aria-label="EXCELL home"
            className="shrink-0 text-xl font-bold tracking-tight text-[var(--color-accent)] no-underline hover:text-[var(--color-accent-hover)]"
          >
            EXCELL
          </Link>

          {/* Desktop nav with smooth hover/focus dropdown trays */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-0.5 sm:flex md:gap-1"
          >
            <Link
              href="/"
              onClick={handleNavigate}
              className={`rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.9rem] font-medium no-underline transition-colors duration-150 md:px-3 ${
                isHomeActive
                  ? "bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]"
                  : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              Home
            </Link>

            <NavDropdownTray
              id="nav-tray-streams"
              label="Streams"
              href="/streams"
              isOpen={openTray === "streams"}
              isActiveRoute={isStreamsActive}
              align="left"
              items={STREAMS_TRAY_ITEMS}
              footerLink={STREAMS_TRAY_FOOTER}
              onOpen={() => handleOpenTray("streams")}
              onClose={handleCloseTray}
              onNavigate={handleNavigate}
            />

            <Link
              href="/pyqs"
              onClick={handleNavigate}
              className={`rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.9rem] font-medium no-underline transition-colors duration-150 md:px-3 ${
                isPyqsActive
                  ? "bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]"
                  : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              PYQs
            </Link>

            <Link
              href="/resources"
              onClick={handleNavigate}
              className={`rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.9rem] font-medium no-underline transition-colors duration-150 md:px-3 ${
                isNotesActive
                  ? "bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]"
                  : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              Notes
            </Link>

            <Link
              href="/practice"
              onClick={handleNavigate}
              title="Practice / Quiz Prep"
              className={`rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.9rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 md:px-3 ${
                isPracticeActive
                  ? "bg-[var(--color-bg-muted)] text-[var(--color-text-primary)]"
                  : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              Practice
            </Link>

            <NavDropdownTray
              id="nav-tray-tools"
              label="Tools"
              href="/tools"
              isOpen={openTray === "tools"}
              isActiveRoute={isToolsActive}
              align="right"
              items={TOOLS_TRAY_ITEMS}
              footerLink={TOOLS_TRAY_FOOTER}
              onOpen={() => handleOpenTray("tools")}
              onClose={handleCloseTray}
              onNavigate={handleNavigate}
            />

            <Link
              href="/signin"
              id="nav-signin-btn"
              onClick={handleNavigate}
              className="ml-1.5 shrink-0 rounded-[var(--radius-md)] border border-[var(--color-accent)] px-3 py-1.5 text-sm font-medium whitespace-nowrap text-[var(--color-accent)] no-underline transition-colors duration-150 hover:bg-[var(--color-accent-light)] md:ml-2 md:px-4"
            >
              Sign in
            </Link>
          </nav>

          {/* Mobile hamburger */}
          <button
            id="mobile-menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex cursor-pointer items-center justify-center rounded-[var(--radius-md)] border-0 bg-transparent p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)] sm:hidden"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              {menuOpen ? (
                <>
                  <line x1="4" y1="4" x2="18" y2="18" />
                  <line x1="18" y1="4" x2="4" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="19" y2="6" />
                  <line x1="3" y1="11" x2="19" y2="11" />
                  <line x1="3" y1="16" x2="19" y2="16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Subtle top-anchored graduated frosted backdrop blur fading out downward */}
      <div
        aria-hidden="true"
        className="nav-graduated-blur pointer-events-none absolute inset-x-0 top-full z-10 h-10"
      />
      <div
        aria-hidden="true"
        className={`nav-graduated-blur-tray pointer-events-none absolute inset-x-0 top-full z-10 h-24 transition-opacity duration-180 motion-reduce:transition-none ${
          openTray ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="relative z-20 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 px-4 pt-3 pb-5 shadow-[var(--shadow-tray)] backdrop-blur-md sm:hidden"
        >
          <div className="space-y-1">
            <Link
              href="/"
              onClick={handleNavigate}
              className="block rounded-[var(--radius-md)] px-2.5 py-2 text-[0.95rem] font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
            >
              Home
            </Link>
            <Link
              href="/pyqs"
              onClick={handleNavigate}
              className="block rounded-[var(--radius-md)] px-2.5 py-2 text-[0.95rem] font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
            >
              PYQ Browser
            </Link>
            <Link
              href="/resources"
              onClick={handleNavigate}
              className="block rounded-[var(--radius-md)] px-2.5 py-2 text-[0.95rem] font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
            >
              Subject Notes
            </Link>
            <Link
              href="/practice"
              onClick={handleNavigate}
              className="block rounded-[var(--radius-md)] px-2.5 py-2 text-[0.95rem] font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
            >
              Practice / Quiz Prep
            </Link>
          </div>

          <div className="mt-3 border-t border-[var(--color-border)] pt-3">
            <p className="mb-1.5 px-2.5 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              Streams
            </p>
            <div className="space-y-1">
              {STREAMS_TRAY_ITEMS.slice(0, 2).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleNavigate}
                  className="flex items-center justify-between rounded-[var(--radius-md)] px-2.5 py-2 text-sm font-medium text-[var(--color-text-secondary)] no-underline hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                >
                  <span>{item.title}</span>
                  <span className="rounded bg-[var(--color-accent-light)] px-1.5 py-0.5 text-[0.7rem] font-semibold text-[var(--color-accent)]">
                    {item.badge}
                  </span>
                </Link>
              ))}
              <Link
                href="/streams"
                onClick={handleNavigate}
                className="block rounded-[var(--radius-md)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-accent)] no-underline"
              >
                View all streams →
              </Link>
            </div>
          </div>

          <div className="mt-3 border-t border-[var(--color-border)] pt-3">
            <p className="mb-1.5 px-2.5 text-xs font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
              Academic Tools
            </p>
            <div className="space-y-1">
              {TOOLS_TRAY_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleNavigate}
                  className="flex items-center justify-between rounded-[var(--radius-md)] px-2.5 py-2 text-sm font-medium text-[var(--color-text-secondary)] no-underline hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                >
                  <span>{item.title}</span>
                  <span className="rounded bg-[var(--color-accent-light)] px-1.5 py-0.5 text-[0.7rem] font-semibold text-[var(--color-accent)]">
                    {item.badge}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-[var(--color-border)] pt-3">
            <Link
              href="/signin"
              onClick={handleNavigate}
              className="inline-flex rounded-[var(--radius-md)] border border-[var(--color-accent)] px-4 py-2 text-sm font-medium text-[var(--color-accent)] no-underline hover:bg-[var(--color-accent-light)]"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

function NavbarWithPathname() {
  const pathname = usePathname();
  return <NavbarContent pathname={pathname} />;
}

export default function Navbar() {
  return (
    <Suspense fallback={<NavbarContent pathname={null} />}>
      <NavbarWithPathname />
    </Suspense>
  );
}
