"use client";

import type { User } from "@supabase/supabase-js";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useNavbarHost } from "@/components/AppShellProviders";
import AuthSignInCard from "@/components/AuthSignInCard";
import { useCommandSearch } from "@/components/CommandSearch";
import { useKeyboardShortcuts } from "@/components/KeyboardShortcutsModal";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import NavDropdownTray from "@/components/NavDropdownTray";
import {
  STREAMS_TRAY_FOOTER,
  STREAMS_TRAY_ITEMS,
  TOOLS_TRAY_FOOTER,
  TOOLS_TRAY_ITEMS,
} from "@/data/navigation";
import { createClient } from "@/lib/supabase/client";

type TrayKey = "streams" | "tools" | null;

interface NavbarContentProps {
  pathname: string | null;
}

function isRouteActive(pathname: string | null, prefixes: string[]): boolean {
  if (!pathname) return false;
  return prefixes.some((prefix) =>
    prefix === "/"
      ? pathname === "/"
      : pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function getUserDisplayInfo(user: User): {
  displayName: string;
  shortName: string;
  email: string;
  avatarUrl: string | null;
  initial: string;
} {
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const fullName =
    typeof meta?.full_name === "string" && meta.full_name.trim()
      ? meta.full_name.trim()
      : typeof meta?.name === "string" && meta.name.trim()
      ? meta.name.trim()
      : "";
  const email = user.email?.trim() ?? "";
  const fallbackName = email ? email.split("@")[0] : "Learner";
  const displayName = fullName || fallbackName;
  const shortName = displayName.split(/\s+/)[0] || displayName;
  const rawAvatar =
    typeof meta?.avatar_url === "string" && meta.avatar_url.trim()
      ? meta.avatar_url.trim()
      : typeof meta?.picture === "string" && meta.picture.trim()
      ? meta.picture.trim()
      : null;
  const initialMatch = displayName.match(/[a-zA-Z0-9]/);
  const initial = (initialMatch?.[0] ?? "E").toUpperCase();

  return {
    displayName,
    shortName,
    email,
    avatarUrl: rawAvatar,
    initial,
  };
}

function NavbarContent({ pathname }: NavbarContentProps) {
  const { openSearch } = useCommandSearch();
  const { openShortcuts } = useKeyboardShortcuts();
  const shouldReduce = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openTray, setOpenTray] = useState<TrayKey>(null);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setOpenTray(null);
      setMenuOpen(false);
      setAccountMenuOpen(false);
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Subscribe to Supabase SSR auth session on client (no-op in local guest mode)
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    let active = true;

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.session?.user ?? null);
      })
      .catch(() => {
        // Keep guest mode cleanly on transient auth error.
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        setSignInModalOpen(false);
      } else {
        setAccountMenuOpen(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Close account dropdown on outside pointer click
  useEffect(() => {
    if (!accountMenuOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        accountMenuRef.current &&
        event.target instanceof Node &&
        !accountMenuRef.current.contains(event.target)
      ) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [accountMenuOpen]);

  // Close modal or account menu on Escape key
  useEffect(() => {
    if (!signInModalOpen && !accountMenuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSignInModalOpen(false);
        setAccountMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [signInModalOpen, accountMenuOpen]);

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
    setAccountMenuOpen(false);
  }

  function handleOpenSignInModal() {
    setOpenTray(null);
    setMenuOpen(false);
    setSignInModalOpen(true);
  }

  async function handleSignOut() {
    const supabase = createClient();
    if (!supabase || isSigningOut) {
      setUser(null);
      setAccountMenuOpen(false);
      setMenuOpen(false);
      return;
    }

    setIsSigningOut(true);
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore network issues on sign-out and clear local UI cleanly.
    } finally {
      setUser(null);
      setAccountMenuOpen(false);
      setMenuOpen(false);
      setIsSigningOut(false);
    }
  }

  const isHomeActive = isRouteActive(pathname, ["/"]);
  const isStreamsActive = isRouteActive(pathname, [
    "/streams",
    "/electronics",
    "/electrical",
  ]);
  const isPyqsActive = isRouteActive(pathname, ["/pyqs"]);
  const isNotesActive = isRouteActive(pathname, ["/resources"]);
  const isFlashcardsActive = isRouteActive(pathname, ["/flashcards"]);
  const isPinboardActive = isRouteActive(pathname, ["/pinboard"]);
  const isPracticeActive = isRouteActive(pathname, ["/practice"]);
  const isProgressActive = isRouteActive(pathname, ["/progress"]);
  const isToolsActive = isRouteActive(pathname, ["/tools"]);

  const userInfo = user ? getUserDisplayInfo(user) : null;
  const showAvatarImg = Boolean(
    userInfo?.avatarUrl && userInfo.avatarUrl !== failedAvatarUrl
  );
  const redirectTarget =
    pathname && pathname !== "/signin" ? pathname : "/practice";

  return (
    <>
      <header data-print-hide="true" className="sticky top-0 z-50 print:hidden">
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

            {/* Desktop nav with shared-element sliding indicator + smooth dropdown trays */}
            <LayoutGroup id="navbar-primary-nav">
              <nav
                aria-label="Main navigation"
                className="hidden items-center gap-0.5 md:flex lg:gap-1"
              >
                <Link
                  href="/"
                  onClick={handleNavigate}
                  className={`relative rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 lg:px-3 ${
                    isHomeActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {isHomeActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
                    >
                      <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
                    </motion.span>
                  )}
                  <span className="relative z-10">Home</span>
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
                  className={`relative rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 lg:px-3 ${
                    isPyqsActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {isPyqsActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
                    >
                      <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
                    </motion.span>
                  )}
                  <span className="relative z-10">PYQs</span>
                </Link>

                <Link
                  href="/resources"
                  onClick={handleNavigate}
                  className={`relative rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 lg:px-3 ${
                    isNotesActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {isNotesActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
                    >
                      <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
                    </motion.span>
                  )}
                  <span className="relative z-10">Notes</span>
                </Link>

                <Link
                  href="/flashcards"
                  onClick={handleNavigate}
                  title="Formula Flashcards"
                  className={`relative rounded-[var(--radius-md)] px-2 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 lg:px-2.5 ${
                    isFlashcardsActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {isFlashcardsActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
                    >
                      <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
                    </motion.span>
                  )}
                  <span className="relative z-10">Flashcards</span>
                </Link>

                <Link
                  href="/pinboard"
                  onClick={handleNavigate}
                  title="Exam-Eve Pinboard"
                  className={`relative rounded-[var(--radius-md)] px-2 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 lg:px-2.5 ${
                    isPinboardActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {isPinboardActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
                    >
                      <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
                    </motion.span>
                  )}
                  <span className="relative z-10">Pinboard</span>
                </Link>

                <Link
                  href="/practice"
                  onClick={handleNavigate}
                  title="Practice / Quiz Prep"
                  className={`relative rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 lg:px-3 ${
                    isPracticeActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {isPracticeActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
                    >
                      <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
                    </motion.span>
                  )}
                  <span className="relative z-10">Practice</span>
                </Link>

                <Link
                  href="/progress"
                  onClick={handleNavigate}
                  title="Topic-Wise Weakness Heatmap"
                  className={`relative rounded-[var(--radius-md)] px-2.5 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 lg:px-3 ${
                    isProgressActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {isProgressActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
                    >
                      <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
                    </motion.span>
                  )}
                  <span className="relative z-10">Progress</span>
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

              {/* Compact Command Search Trigger */}
              <button
                type="button"
                id="nav-search-trigger"
                onClick={openSearch}
                aria-label="Search study materials (Ctrl+K)"
                title="Instant Search (Ctrl + K)"
                className="ml-1 inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors duration-150 hover:border-[var(--color-accent)]/60 hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="9" r="6" />
                  <line x1="13.5" y1="13.5" x2="17.5" y2="17.5" />
                </svg>
                <span className="hidden lg:inline">Search</span>
                <kbd className="hidden rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1 py-0.5 font-mono text-[0.62rem] font-semibold text-[var(--color-text-muted)] xl:inline">
                  Ctrl K
                </kbd>
              </button>

              {/* Subtle Keyboard Shortcuts Trigger */}
              <button
                type="button"
                id="nav-shortcuts-trigger"
                onClick={openShortcuts}
                aria-label="Keyboard shortcuts (?)"
                title="Keyboard shortcuts (?)"
                className="ml-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-base)] font-mono text-xs font-bold text-[var(--color-text-secondary)] transition-colors duration-150 hover:border-[var(--color-accent)]/60 hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-accent)]"
              >
                ?
              </button>

              {userInfo ? (
                <div ref={accountMenuRef} className="relative ml-1.5 md:ml-2">
                  <button
                    type="button"
                    id="nav-account-btn"
                    onClick={() => setAccountMenuOpen((v) => !v)}
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    aria-controls="nav-account-menu"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-surface)] py-1 pr-2.5 pl-1 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-accent)]/50 hover:bg-[var(--color-bg-base)]"
                  >
                    {showAvatarImg && userInfo.avatarUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element -- External OAuth provider avatar */
                      <img
                        src={userInfo.avatarUrl}
                        alt={userInfo.displayName}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedAvatarUrl(userInfo.avatarUrl)}
                        className="h-6 w-6 rounded-full object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-accent)] text-xs font-bold text-white"
                      >
                        {userInfo.initial}
                      </span>
                    )}
                    <span className="hidden max-w-[100px] truncate text-xs font-semibold md:inline">
                      {userInfo.shortName}
                    </span>
                    <span
                      aria-hidden="true"
                      title="Cloud sync active"
                      className="h-2 w-2 rounded-full bg-emerald-500"
                    />
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 12 12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="text-[var(--color-text-muted)]"
                    >
                      <polyline points="3 4.5 6 7.5 9 4.5" />
                    </svg>
                  </button>

                  <AnimatePresence>
                    {accountMenuOpen && (
                      <motion.div
                        id="nav-account-menu"
                        role="menu"
                        aria-label="Account options"
                        initial={
                          shouldReduce
                            ? { opacity: 1 }
                            : { opacity: 0, y: -6, scale: 0.97 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                          shouldReduce
                            ? { opacity: 0 }
                            : { opacity: 0, y: -6, scale: 0.97 }
                        }
                        transition={
                          shouldReduce
                            ? { duration: 0 }
                            : { duration: 0.15, ease: EXEC_EASE }
                        }
                        className="absolute top-full right-0 z-50 mt-2 w-64 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-2 shadow-[var(--shadow-tray)]"
                      >
                      <div className="rounded-lg bg-[var(--color-bg-base)] px-3 py-2.5">
                        <p className="m-0 truncate text-sm font-semibold text-[var(--color-text-primary)]">
                          {userInfo.displayName}
                        </p>
                        {userInfo.email && (
                          <p className="mt-0.5 mb-0 truncate text-xs text-[var(--color-text-muted)]">
                            {userInfo.email}
                          </p>
                        )}
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[0.68rem] font-semibold text-emerald-700">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                          />
                          Cloud Sync Active
                        </div>
                      </div>

                      <div className="mt-1.5 space-y-0.5">
                        <Link
                          href="/practice"
                          role="menuitem"
                          onClick={handleNavigate}
                          className="block rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-secondary)] no-underline transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                        >
                          Practice Simulator
                        </Link>
                        <Link
                          href="/progress"
                          role="menuitem"
                          onClick={handleNavigate}
                          className="block rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-secondary)] no-underline transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                        >
                          Topic Progress Heatmap
                        </Link>
                        <Link
                          href="/flashcards"
                          role="menuitem"
                          onClick={handleNavigate}
                          className="block rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-secondary)] no-underline transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                        >
                          Formula Flashcards
                        </Link>
                      </div>

                      <div className="mt-1.5 border-t border-[var(--color-border)] pt-1.5">
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isSigningOut}
                          onClick={handleSignOut}
                          className="w-full cursor-pointer rounded-lg border-0 bg-transparent px-3 py-2 text-left text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50"
                        >
                          {isSigningOut ? "Signing out..." : "Sign out"}
                        </button>
                      </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <button
                  type="button"
                  id="nav-signin-btn"
                  onClick={handleOpenSignInModal}
                  className="ml-1.5 shrink-0 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-accent)] bg-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap text-[var(--color-accent)] transition-colors duration-150 hover:bg-[var(--color-accent-light)] md:ml-2 md:px-4"
                >
                  Sign in
                </button>
              )}
            </nav>
            </LayoutGroup>

            {/* Mobile Search + Hamburger */}
            <div className="flex items-center gap-1 md:hidden">
              <button
                type="button"
                id="mobile-search-trigger"
                aria-label="Open instant search"
                onClick={() => {
                  setMenuOpen(false);
                  openSearch();
                }}
                className="flex cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-base)] p-1.5 text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="9" r="6" />
                  <line x1="13.5" y1="13.5" x2="17.5" y2="17.5" />
                </svg>
              </button>

              <button
                id="mobile-menu-toggle"
                type="button"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-drawer"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex cursor-pointer items-center justify-center rounded-[var(--radius-md)] border-0 bg-transparent p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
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
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id="mobile-nav-drawer"
              initial={
                shouldReduce ? { opacity: 1 } : { opacity: 0, y: -8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.18, ease: EXEC_EASE }
              }
              className="relative z-20 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 px-4 pt-2.5 pb-4 shadow-[var(--shadow-tray)] backdrop-blur-md md:hidden"
            >
            <div className="grid grid-cols-2 gap-1">
              <Link
                href="/"
                onClick={handleNavigate}
                className="block rounded-[var(--radius-md)] px-2.5 py-1.5 text-sm font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
              >
                Home
              </Link>
              <Link
                href="/pyqs"
                onClick={handleNavigate}
                className="block rounded-[var(--radius-md)] px-2.5 py-1.5 text-sm font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
              >
                PYQ Browser
              </Link>
              <Link
                href="/resources"
                onClick={handleNavigate}
                className="block rounded-[var(--radius-md)] px-2.5 py-1.5 text-sm font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
              >
                Subject Notes
              </Link>
              <Link
                href="/flashcards"
                onClick={handleNavigate}
                className="block rounded-[var(--radius-md)] px-2.5 py-1.5 text-sm font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
              >
                Flashcards
              </Link>
              <Link
                href="/pinboard"
                onClick={handleNavigate}
                className="block rounded-[var(--radius-md)] px-2.5 py-1.5 text-sm font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
              >
                Pinboard
              </Link>
              <Link
                href="/practice"
                onClick={handleNavigate}
                className="block rounded-[var(--radius-md)] px-2.5 py-1.5 text-sm font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
              >
                Practice Tests
              </Link>
              <Link
                href="/progress"
                onClick={handleNavigate}
                className="block rounded-[var(--radius-md)] px-2.5 py-1.5 text-sm font-medium text-[var(--color-text-primary)] no-underline hover:bg-[var(--color-bg-muted)]"
              >
                Progress
              </Link>
            </div>

            <div className="mt-2.5 border-t border-[var(--color-border)] pt-2">
              <div className="mb-1 flex items-center justify-between px-1">
                <p className="m-0 text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                  Streams
                </p>
                <Link
                  href="/streams"
                  onClick={handleNavigate}
                  className="text-xs font-medium text-[var(--color-accent)] no-underline"
                >
                  View all →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {STREAMS_TRAY_ITEMS.slice(0, 2).map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={handleNavigate}
                    className="flex items-center justify-between gap-1 rounded-[var(--radius-md)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] no-underline hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                  >
                    <span className="truncate">{item.title}</span>
                    <span className="shrink-0 rounded bg-[var(--color-accent-light)] px-1.5 py-0.5 text-[0.65rem] font-semibold text-[var(--color-accent)]">
                      {item.badge}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-2.5 border-t border-[var(--color-border)] pt-2">
              <p className="mb-1 px-1 text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                Academic Tools
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {TOOLS_TRAY_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={handleNavigate}
                    className="flex items-center justify-between gap-1 rounded-[var(--radius-md)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] no-underline hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-primary)]"
                  >
                    <span className="truncate">{item.title}</span>
                    <span className="shrink-0 rounded bg-[var(--color-accent-light)] px-1 py-0.5 text-[0.62rem] font-semibold text-[var(--color-accent)]">
                      {item.badge}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2 border-t border-[var(--color-border)] pt-2.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openShortcuts();
                }}
                className="inline-flex w-full cursor-pointer items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-base)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-text-primary)]"
              >
                <span>Keyboard Shortcuts</span>
                <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 font-mono text-[0.68rem]">
                  ?
                </kbd>
              </button>

              {userInfo ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] p-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {showAvatarImg && userInfo.avatarUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element -- External OAuth provider avatar */
                      <img
                        src={userInfo.avatarUrl}
                        alt={userInfo.displayName}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedAvatarUrl(userInfo.avatarUrl)}
                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent)] text-xs font-bold text-white"
                      >
                        {userInfo.initial}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="m-0 truncate text-sm font-semibold text-[var(--color-text-primary)]">
                        {userInfo.displayName}
                      </p>
                      <p className="mt-0.5 mb-0 flex items-center gap-1.5 text-[0.7rem] font-medium text-emerald-700">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                        />
                        Cloud Sync Active
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSigningOut}
                    onClick={handleSignOut}
                    className="shrink-0 cursor-pointer rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    {isSigningOut ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenSignInModal}
                  className="inline-flex w-full cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-accent)] bg-transparent px-4 py-2 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-accent-light)]"
                >
                  Sign in
                </button>
              )}
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Understated Sign-In Modal */}
      <AnimatePresence>
        {signInModalOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="signin-modal-title"
            onClick={() => setSignInModalOpen(false)}
            initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.16, ease: EXEC_EASE }
            }
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px] print:hidden"
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
              initial={
                shouldReduce
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.96, y: 8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                shouldReduce
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: 6 }
              }
              transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
              className="w-full max-w-md"
            >
              <AuthSignInCard
                variant="modal"
                redirectPath={redirectTarget}
                onClose={() => setSignInModalOpen(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export interface NavbarProps {
  hostInstance?: boolean;
}

function NavbarWithPathname() {
  const pathname = usePathname();
  return <NavbarContent pathname={pathname} />;
}

export default function Navbar({ hostInstance = false }: NavbarProps = {}) {
  const { isHosted, isExamHidden } = useNavbarHost();

  if (isHosted && !hostInstance) {
    return null;
  }

  if (hostInstance && isExamHidden) {
    return null;
  }

  return (
    <Suspense fallback={<NavbarContent pathname={null} />}>
      <NavbarWithPathname />
    </Suspense>
  );
}
