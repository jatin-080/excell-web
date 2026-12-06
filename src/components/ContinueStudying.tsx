"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  readSubjectMasteryState,
  subscribeSubjectMastery,
  EMPTY_SUBJECT_MASTERY_STATE,
} from "@/lib/subjectMasteryStorage";
export default function ContinueStudying() {
  const records = useSyncExternalStore(
    subscribeSubjectMastery,
    readSubjectMasteryState,
    () => EMPTY_SUBJECT_MASTERY_STATE,
  );
  const latest = Object.values(records)
    .flatMap((record) => (record.lastActivity ? [record.lastActivity] : []))
    .filter(
      (item) =>
        item.route.startsWith("/") &&
        !item.route.startsWith("//") &&
        !item.route.includes("\\"),
    )
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
  if (!latest) return null;
  return (
    <section
      aria-label="Continue studying"
      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)] p-5"
    >
      <p className="mt-0 text-xs text-[var(--color-text-secondary)]">
        Last opened on this device
      </p>
      <Link href={latest.route} className="text-base font-medium">
        Continue: {latest.title} →
      </Link>
    </section>
  );
}
