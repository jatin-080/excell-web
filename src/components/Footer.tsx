"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import FeedbackModal from "@/components/FeedbackModal";

const footerLinks = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Use" },
];

const emptySubscribe = () => () => {};

export default function Footer() {
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const year = useSyncExternalStore(
    emptySubscribe,
    () => new Date().getFullYear(),
    () => 2026
  );

  return (
    <>
      <footer
        role="contentinfo"
        data-print-hide="true"
        className="mt-auto border-t border-[var(--color-border)] bg-[var(--color-bg-surface)] py-8 print:hidden"
      >
        <div className="mx-auto flex w-full max-w-[1800px] flex-col items-center justify-between gap-4 px-4 text-center sm:px-6 md:flex-row md:text-left lg:px-10 xl:px-12">
          {/* Brand */}
          <span className="text-base font-bold tracking-tight text-[var(--color-accent)]">
            EXCELL
          </span>

          {/* Links */}
          <nav aria-label="Footer navigation">
            <ul className="m-0 flex list-none flex-wrap items-center justify-center gap-x-6 gap-y-1.5 p-0">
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
              <li>
                <button
                  type="button"
                  id="footer-feedback-trigger"
                  onClick={() => setFeedbackOpen(true)}
                  className="cursor-pointer border-0 bg-transparent p-0 text-sm font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-hover)] hover:underline"
                >
                  Request Subject / Report Issue
                </button>
              </li>
            </ul>
          </nav>

          {/* Copyright */}
          <p className="m-0 text-xs text-[var(--color-text-muted)]">
            © {year} EXCELL. For educational use only.
          </p>
        </div>
      </footer>

      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        initialType="request-subject"
        sourceContext="Footer Link"
      />
    </>
  );
}
