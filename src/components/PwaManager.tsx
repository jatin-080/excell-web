"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const DISMISSED_STORAGE_KEY = "excell_pwa_install_dismissed_v1";
const DISMISSED_EVENT = "excell-pwa-dismissed-change";
const emptySubscribe = () => () => {};

function getIsStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
      true
  );
}

function subscribeDismissed(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(DISMISSED_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(DISMISSED_EVENT, handler);
  };
}

function getIsDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DISMISSED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export default function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalling, setIsInstalling] = useState<boolean>(false);

  const isStandalone = useSyncExternalStore(
    emptySubscribe,
    getIsStandalone,
    () => false
  );

  const dismissed = useSyncExternalStore(
    subscribeDismissed,
    getIsDismissed,
    () => false
  );

  // Register Service Worker strictly in production so `next dev` HMR never caches stale chunks.
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      typeof window === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    void navigator.serviceWorker
      .register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      })
      .catch(() => {
        // Ignore registration rejections gracefully in restricted environments.
      });
  }, []);

  // Capture browser install prompt
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function handleInstallClick() {
    if (!deferredPrompt || isInstalling) return;
    setIsInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
    } catch {
      // Ignore user prompt cancellations gracefully.
    } finally {
      setIsInstalling(false);
    }
  }

  function handleDismiss() {
    setDeferredPrompt(null);
    try {
      window.localStorage.setItem(DISMISSED_STORAGE_KEY, "1");
      window.dispatchEvent(new Event(DISMISSED_EVENT));
    } catch {
      // Ignore storage errors safely.
    }
  }

  if (!deferredPrompt || dismissed || isStandalone) {
    return null;
  }

  return (
    <aside
      aria-label="Install EXCELL application"
      className="fixed right-4 bottom-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 px-3.5 py-2.5 shadow-[var(--shadow-tray)] backdrop-blur-md print:hidden"
    >
      <div className="min-w-0">
        <p className="m-0 text-xs font-semibold text-[var(--color-text-primary)]">
          Install EXCELL App
        </p>
        <p className="m-0 truncate text-[0.7rem] text-[var(--color-text-secondary)]">
          Offline access to flashcards, notes &amp; calculators
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleInstallClick}
          disabled={isInstalling}
          className="cursor-pointer rounded-lg border-0 bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
        >
          {isInstalling ? "Installing..." : "Install App"}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="cursor-pointer rounded-md border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2 py-1 text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        >
          ✕
        </button>
      </div>
    </aside>
  );
}
