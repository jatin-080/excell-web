"use client";

import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useNavbarHost } from "@/components/AppShellProviders";
import { useCommandSearch } from "@/components/CommandSearch";
import { PRIMARY_NAV_LINKS } from "@/data/navigation";
import { createClient } from "@/lib/supabase/client";

function NavbarContent({ pathname }: { pathname: string | null }) {
  const { openSearch } = useCommandSearch();
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState("");
  useEffect(() => {
    const client = createClient();
    if (!client) return;
    let active = true;
    void client.auth
      .getSession()
      .then(({ data }) => {
        if (active) setUser(data.session?.user ?? null);
      })
      .catch(() => {});
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const section = PRIMARY_NAV_LINKS.find((link) =>
    link.matchPrefixes.some(
      (prefix) => pathname === prefix || pathname?.startsWith(`${prefix}/`),
    ),
  );
  const secondary =
    section?.label === "Study"
      ? [
          ["/streams", "Subjects"],
          ["/resources", "Notes"],
          ["/pyqs", "Question sets"],
        ]
      : section?.label === "Practice"
        ? [
            ["/practice", "Practice"],
            ["/flashcards", "Flashcards"],
            ["/progress", "Progress & backup"],
          ]
        : section?.label === "Saved"
          ? [
              ["/pinboard", "Formula board"],
              ["/practice#saved-questions", "Saved questions"],
            ]
          : [];

  async function signOut() {
    setAuthError("");
    const result = await createClient()?.auth.signOut({ scope: "local" });
    if (result?.error) setAuthError("Could not sign out. Please retry.");
    else setUser(null);
  }

  return (
    <header
      data-print-hide="true"
      className="sticky top-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-bg-surface)] print:hidden"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          aria-label="EXCELL home"
          className="text-xl font-semibold tracking-tight text-[var(--color-accent)] no-underline"
        >
          EXCELL
        </Link>
        <nav
          aria-label="Main navigation"
          className="order-3 flex w-full items-center justify-between gap-2 sm:order-none sm:w-auto sm:gap-5"
        >
          {PRIMARY_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={section === link ? "page" : undefined}
              className={`rounded-md px-2 py-2 text-sm no-underline ${section === link ? "bg-[var(--color-accent-light)] font-semibold text-[var(--color-accent)]" : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4 text-sm">
          <button
            type="button"
            onClick={openSearch}
            className="cursor-pointer border-0 bg-transparent p-2 text-[var(--color-text-secondary)]"
          >
            Search
          </button>
          {user ? (
            <details className="relative">
              <summary className="cursor-pointer">Account</summary>
              <div className="absolute right-0 mt-3 w-56 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-4 shadow-lg">
                <p className="m-0 truncate text-xs text-[var(--color-text-secondary)]">
                  {user.email}
                </p>
                <Link href="/progress" className="my-3 block">
                  Progress & backup
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="cursor-pointer"
                >
                  Sign out
                </button>
                {authError && <p role="alert">{authError}</p>}
              </div>
            </details>
          ) : (
            <Link
              href={`/signin?next=${encodeURIComponent(pathname ?? "/")}`}
              className="text-[var(--color-text-secondary)] no-underline"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
      {secondary.length > 0 && (
        <nav
          aria-label={`${section?.label} navigation`}
          className="mx-auto flex max-w-6xl gap-5 overflow-x-auto px-4 pb-3 text-xs sm:px-6"
        >
          {secondary.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="shrink-0 text-[var(--color-text-secondary)] no-underline hover:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export interface NavbarProps {
  hostInstance?: boolean;
}
function NavbarWithPathname() {
  return <NavbarContent pathname={usePathname()} />;
}
export default function Navbar({ hostInstance = false }: NavbarProps = {}) {
  const { isHosted, isExamHidden } = useNavbarHost();
  if ((isHosted && !hostInstance) || (hostInstance && isExamHidden))
    return null;
  return (
    <Suspense fallback={<NavbarContent pathname={null} />}>
      <NavbarWithPathname />
    </Suspense>
  );
}
