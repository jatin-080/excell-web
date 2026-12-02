"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const footerLinks = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
];

const emptySubscribe = () => () => {};

export default function Footer() {
  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026
  );

  return (
    <footer
      role="contentinfo"
      className="mt-auto border-t border-[var(--color-border)] bg-[var(--color-bg-surface)] py-8"
    >
      <div className="mx-auto flex w-full max-w-[1800px] flex-col items-center justify-between gap-4 px-4 text-center sm:px-6 md:flex-row md:text-left lg:px-10 xl:px-12">
        {/* Brand */}
        <span className="text-base font-bold tracking-tight text-[var(--color-accent)]">
          EXCELL
        </span>

        {/* Links */}
        <nav aria-label="Footer navigation">
          <ul className="m-0 flex list-none flex-wrap justify-center gap-x-6 gap-y-1 p-0">
            {footerLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-[var(--color-text-secondary)] no-underline hover:text-[var(--color-text-primary)] hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Copyright */}
        <p className="m-0 text-xs text-[var(--color-text-muted)]">
          © {year} EXCELL. For educational use only.
        </p>
      </div>
    </footer>
  );
}
