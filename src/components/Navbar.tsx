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
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useNavbarHost } from "@/components/AppShellProviders";
import AuthSignInCard from "@/components/AuthSignInCard";
import { useCommandSearch } from "@/components/CommandSearch";
import { useKeyboardShortcuts } from "@/components/KeyboardShortcutsModal";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import NavDropdownTray from "@/components/NavDropdownTray";
import {
  isNavRouteActive,
  NAV_CLUSTERS,
  type NavClusterKey,
} from "@/data/navigation";
import { createClient } from "@/lib/supabase/client";

const POPOVER_CLOSE_GRACE_MS = 120;

interface NavbarContentProps {
  pathname: string | null;
}

interface PathScopedOpenState {
  open: boolean;
  pathname: string | null;
}

interface PopoverOpenState {
  cluster: NavClusterKey | null;
  pathname: string | null;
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

  // Scope transient open state to the pathname on which it was opened so any
  // route change (via link click, search modal, or browser navigation) closes
  // popovers, drawers, and menus immediately without a post-render effect.
  const [menuState, setMenuState] = useState<PathScopedOpenState>({
    open: false,
    pathname: null,
  });
  const [popoverState, setPopoverState] = useState<PopoverOpenState>({
    cluster: null,
    pathname: null,
  });
  const [accountMenuState, setAccountMenuState] =
    useState<PathScopedOpenState>({
      open: false,
      pathname: null,
    });
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const headerRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const menuOpen = menuState.open && menuState.pathname === pathname;
  const openCluster =
    popoverState.cluster && popoverState.pathname === pathname
      ? popoverState.cluster
      : null;
  const accountMenuOpen =
    accountMenuState.open && accountMenuState.pathname === pathname;

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    clearCloseTimer();
  }, [pathname, clearCloseTimer]);

  useEffect(() => {
    const handlePopState = () => {
      clearCloseTimer();
      setPopoverState({ cluster: null, pathname: null });
      setMenuState({ open: false, pathname: null });
      setAccountMenuState({ open: false, pathname: null });
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      clearCloseTimer();
    };
  }, [clearCloseTimer]);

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
        setAccountMenuState({ open: false, pathname: null });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Dismiss open cluster popovers, mobile drawer, or account menu on outside click/tap
  useEffect(() => {
    if (!openCluster && !menuOpen && !accountMenuOpen) return;

    function handleOutsidePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;

      if (openCluster && navRef.current && !navRef.current.contains(target)) {
        clearCloseTimer();
        setPopoverState({ cluster: null, pathname });
      }

      if (
        accountMenuOpen &&
        accountMenuRef.current &&
        !accountMenuRef.current.contains(target)
      ) {
        setAccountMenuState({ open: false, pathname });
      }

      if (menuOpen && headerRef.current && !headerRef.current.contains(target)) {
        setMenuState({ open: false, pathname });
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
    };
  }, [openCluster, menuOpen, accountMenuOpen, pathname, clearCloseTimer]);

  // Dismiss open overlays on Escape key
  useEffect(() => {
    if (!signInModalOpen && !accountMenuOpen && !openCluster && !menuOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      if (signInModalOpen) {
        setSignInModalOpen(false);
        return;
      }
      if (accountMenuOpen) {
        setAccountMenuState({ open: false, pathname });
        return;
      }
      if (openCluster) {
        clearCloseTimer();
        setPopoverState({ cluster: null, pathname });
        return;
      }
      if (menuOpen) {
        setMenuState({ open: false, pathname });
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    signInModalOpen,
    accountMenuOpen,
    openCluster,
    menuOpen,
    pathname,
    clearCloseTimer,
  ]);

  function handleHoverOpenCluster(cluster: NavClusterKey) {
    clearCloseTimer();
    setAccountMenuState({ open: false, pathname });
    setPopoverState({ cluster, pathname });
  }

  function handleScheduleCloseCluster() {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setPopoverState((prev) => ({ cluster: null, pathname: prev.pathname }));
      closeTimerRef.current = null;
    }, POPOVER_CLOSE_GRACE_MS);
  }

  function handleCloseClusterImmediate() {
    clearCloseTimer();
    setPopoverState({ cluster: null, pathname });
  }

  function handleToggleCluster(cluster: NavClusterKey) {
    clearCloseTimer();
    setAccountMenuState({ open: false, pathname });
    setPopoverState((prev) =>
      prev.cluster === cluster && prev.pathname === pathname
        ? { cluster: null, pathname }
        : { cluster, pathname }
    );
  }

  function handleNavigate() {
    clearCloseTimer();
    setPopoverState({ cluster: null, pathname });
    setMenuState({ open: false, pathname });
    setAccountMenuState({ open: false, pathname });
  }

  function handleOpenSearch() {
    handleNavigate();
    openSearch();
  }

  function handleOpenShortcuts() {
    handleNavigate();
    openShortcuts();
  }

  function handleOpenSignInModal() {
    handleNavigate();
    setSignInModalOpen(true);
  }

  async function handleSignOut() {
    const supabase = createClient();
    if (!supabase || isSigningOut) {
      setUser(null);
      setAccountMenuState({ open: false, pathname });
      setMenuState({ open: false, pathname });
      return;
    }

    setIsSigningOut(true);
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore network issues on sign-out and clear local UI cleanly.
    } finally {
      setUser(null);
      setAccountMenuState({ open: false, pathname });
      setMenuState({ open: false, pathname });
      setIsSigningOut(false);
    }
  }

  const userInfo = user ? getUserDisplayInfo(user) : null;
  const showAvatarImg = Boolean(
    userInfo?.avatarUrl && userInfo.avatarUrl !== failedAvatarUrl
  );
  const redirectTarget =
    pathname && pathname !== "/signin" ? pathname : "/practice";

  return (
    <>
      <header
        ref={headerRef}
        data-print-hide="true"
        className="sticky top-0 z-50 print:hidden"
      >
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

            {/* Desktop 4-cluster navigation */}
            <LayoutGroup id="navbar-primary-nav">
              <nav
                ref={navRef}
                aria-label="Main navigation"
                className="hidden items-center gap-1 md:flex"
              >
                {NAV_CLUSTERS.map((cluster) => {
                  const isClusterActive = isNavRouteActive(
                    pathname,
                    cluster.matchPrefixes
                  );

                  if (cluster.kind === "link") {
                    return (
                      <Link
                        key={cluster.key}
                        href={cluster.href}
                        onClick={handleNavigate}
                        aria-current={isClusterActive ? "page" : undefined}
                        className={`relative inline-flex items-center rounded-[var(--radius-md)] px-3 py-1.5 text-[0.875rem] font-medium whitespace-nowrap no-underline transition-colors duration-150 ${
                          isClusterActive
                            ? "text-[var(--color-text-primary)]"
                            : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-text-primary)]"
                        }`}
                      >
                        {isClusterActive && (
                          <motion.span
                            layoutId="nav-active-pill"
                            transition={
                              shouldReduce ? { duration: 0 } : EXEC_SPRING
                            }
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] will-change-transform"
                          >
                            <span className="absolute inset-x-2.5 bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent)]" />
                          </motion.span>
                        )}
                        <span className="relative z-10">{cluster.label}</span>
                      </Link>
                    );
                  }

                  return (
                    <NavDropdownTray
                      key={cluster.key}
                      cluster={cluster}
                      pathname={pathname}
                      isOpen={openCluster === cluster.key}
                      isActiveRoute={isClusterActive}
                      onHoverOpen={() => handleHoverOpenCluster(cluster.key)}
                      onScheduleClose={handleScheduleCloseCluster}
                      onCloseImmediate={handleCloseClusterImmediate}
                      onToggle={() => handleToggleCluster(cluster.key)}
                      onNavigate={handleNavigate}
                    />
                  );
                })}
              </nav>
            </LayoutGroup>

            {/* Desktop right-side utility controls */}
            <div className="hidden items-center gap-1.5 md:flex">
              {/* Compact Command Search Trigger */}
              <button
                type="button"
                id="nav-search-trigger"
                onClick={handleOpenSearch}
                aria-label="Search study materials (Ctrl+K)"
                title="Instant Search (Ctrl + K)"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors duration-150 hover:border-[var(--color-accent)]/60 hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]"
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
                onClick={handleOpenShortcuts}
                aria-label="Keyboard shortcuts (?)"
                title="Keyboard shortcuts (?)"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-base)] font-mono text-xs font-bold text-[var(--color-text-secondary)] transition-colors duration-150 hover:border-[var(--color-accent)]/60 hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-accent)]"
              >
                ?
              </button>

              {userInfo ? (
                <div ref={accountMenuRef} className="relative ml-0.5 md:ml-1">
                  <button
                    type="button"
                    id="nav-account-btn"
                    onClick={() => {
                      handleCloseClusterImmediate();
                      setAccountMenuState((prev) =>
                        prev.open && prev.pathname === pathname
                          ? { open: false, pathname }
                          : { open: true, pathname }
                      );
                    }}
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
                  className="ml-0.5 shrink-0 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-accent)] bg-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap text-[var(--color-accent)] transition-colors duration-150 hover:bg-[var(--color-accent-light)] md:ml-1 md:px-4"
                >
                  Sign in
                </button>
              )}
            </div>

            {/* Mobile Search + Hamburger */}
            <div className="flex items-center gap-1 md:hidden">
              <button
                type="button"
                id="mobile-search-trigger"
                aria-label="Open instant search"
                onClick={handleOpenSearch}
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
                onClick={() =>
                  setMenuState((prev) =>
                    prev.open && prev.pathname === pathname
                      ? { open: false, pathname }
                      : { open: true, pathname }
                  )
                }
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

        {/* Subtle top-anchored graduated frosted backdrop blur over scrolled page */}
        <div
          aria-hidden="true"
          className="nav-graduated-blur pointer-events-none absolute inset-x-0 top-full z-10 h-10"
        />
        <div
          aria-hidden="true"
          className={`nav-graduated-blur-tray pointer-events-none absolute inset-x-0 top-full z-10 h-24 transition-opacity duration-180 motion-reduce:transition-none ${
            openCluster ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Mobile navigation drawer — flat grouped sections (no nested dropdowns) */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id="mobile-nav-drawer"
              initial={shouldReduce ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.18, ease: EXEC_EASE }
              }
              className="relative z-20 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 px-4 pt-3 pb-4 shadow-[var(--shadow-tray)] backdrop-blur-md md:hidden"
            >
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-3"
              >
                {NAV_CLUSTERS.map((cluster, index) => {
                  const sectionBorderClass =
                    index > 0
                      ? "border-t border-[var(--color-border)] pt-2.5"
                      : "";

                  if (cluster.kind === "link") {
                    const isPinboardActive = isNavRouteActive(
                      pathname,
                      cluster.matchPrefixes
                    );

                    return (
                      <div key={cluster.key} className={sectionBorderClass}>
                        <Link
                          href={cluster.href}
                          onClick={handleNavigate}
                          aria-current={isPinboardActive ? "page" : undefined}
                          className={`flex items-center justify-between rounded-[var(--radius-md)] px-2.5 py-2 text-sm font-medium no-underline transition-colors ${
                            isPinboardActive
                              ? "bg-[var(--color-accent-light)]/70 text-[var(--color-accent)]"
                              : "text-[var(--color-text-primary)] hover:bg-[var(--color-bg-muted)]"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${
                                isPinboardActive
                                  ? "bg-[var(--color-accent)]"
                                  : "bg-[var(--color-border)]"
                              }`}
                            />
                            <span>{cluster.label}</span>
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-xs text-[var(--color-text-muted)]"
                          >
                            →
                          </span>
                        </Link>
                      </div>
                    );
                  }

                  return (
                    <div key={cluster.key} className={sectionBorderClass}>
                      <p className="mt-0 mb-1.5 px-2.5 text-[0.68rem] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase">
                        {cluster.label}
                      </p>
                      <div className="flex flex-col gap-0.5">
                        {cluster.items.map((item) => {
                          const isItemActive = isNavRouteActive(
                            pathname,
                            item.matchPrefixes,
                            item.exactMatch
                          );

                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={handleNavigate}
                              aria-current={isItemActive ? "page" : undefined}
                              className={`flex items-start gap-2 rounded-[var(--radius-md)] px-2.5 py-1.5 no-underline transition-colors ${
                                isItemActive
                                  ? "bg-[var(--color-accent-light)]/70"
                                  : "hover:bg-[var(--color-bg-muted)]"
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                  isItemActive
                                    ? "bg-[var(--color-accent)]"
                                    : "bg-[var(--color-border)]"
                                }`}
                              />
                              <span className="min-w-0 flex-1">
                                <span
                                  className={`block text-[0.84rem] leading-snug font-medium ${
                                    isItemActive
                                      ? "text-[var(--color-accent)]"
                                      : "text-[var(--color-text-primary)]"
                                  }`}
                                >
                                  {item.label}
                                </span>
                                <span className="block text-xs leading-snug text-[var(--color-text-secondary)]">
                                  {item.description}
                                </span>
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </nav>

              <div className="mt-3 flex flex-col gap-2 border-t border-[var(--color-border)] pt-2.5">
                <button
                  type="button"
                  onClick={handleOpenShortcuts}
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
