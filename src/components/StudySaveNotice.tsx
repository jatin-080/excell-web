"use client";
import { useEffect, useState } from "react";
export default function StudySaveNotice() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const onError = () => setFailed(true);
    window.addEventListener("excell-storage-error", onError);
    return () => window.removeEventListener("excell-storage-error", onError);
  }, []);
  if (!failed) return null;
  return (
    <aside
      role="alert"
      className="fixed inset-x-3 bottom-20 z-[100] mx-auto max-w-xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
    >
      Your latest change could not be saved on this browser. Keep this page
      open, free some site storage, and retry.{" "}
      <button
        type="button"
        onClick={() => setFailed(false)}
        className="ml-2 cursor-pointer underline"
      >
        Dismiss
      </button>
    </aside>
  );
}
