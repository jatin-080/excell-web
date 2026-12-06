"use client";
import { useEffect, useState } from "react";
import { downloadOfflinePack, getOfflinePackStatus } from "@/lib/offlinePack";
export default function OfflinePackControl() {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    void getOfflinePackStatus()
      .then((name) => setReady(Boolean(name)))
      .catch(() => {});
  }, []);
  async function download() {
    setBusy(true);
    setMessage("Preparing download…");
    try {
      await downloadOfflinePack((done, total) =>
        setMessage(`Downloading ${done} of ${total} files…`),
      );
      setReady(true);
      setMessage(
        "Download complete. Notes, local practice, flashcards and calculators are ready for offline use.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Download failed. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mt-8 rounded-xl border border-[var(--color-border)] p-5">
      <h2 className="mt-0 text-lg font-medium">Study without a connection</h2>
      <p className="text-sm text-[var(--color-text-secondary)]">
        Download the current notes, question bank and tools while online. This
        may use several megabytes. Account sign-in and remote question grading
        still need a connection.
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={() => void download()}
        className="cursor-pointer rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm disabled:opacity-50"
      >
        {busy
          ? "Downloading…"
          : ready
            ? "Update offline pack"
            : "Download offline pack"}
      </button>
      <p
        role="status"
        className="mb-0 text-xs text-[var(--color-text-secondary)]"
      >
        {message ||
          (ready
            ? "An offline pack is saved on this browser. Update it to get new content."
            : "No offline pack downloaded yet.")}
      </p>
    </section>
  );
}
