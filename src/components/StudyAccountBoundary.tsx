"use client";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getLastStudyOwner,
  getStudyOwner,
  selectStudyOwner,
} from "@/lib/studyStorage";
import { toggleFocusAudio, getFocusAudioSnapshot } from "@/lib/focusAudio";
export default function StudyAccountBoundary({
  children,
}: {
  children: ReactNode;
}) {
  const [owner, setOwner] = useState<string | null>(() =>
    isSupabaseConfigured() ? null : "guest",
  );
  const [error, setError] = useState(false);
  useEffect(() => {
    const client = createClient();
    if (!client) {
      selectStudyOwner(null);
      return;
    }
    let active = true;
    const change = (id: string | null) => {
      if (!active) return;
      const switched = getStudyOwner() !== (id || "guest");
      selectStudyOwner(id);
      setOwner(id || "guest");
      setError(false);
      if (switched && getFocusAudioSnapshot().isPlaying) toggleFocusAudio();
      window.dispatchEvent(new Event("storage"));
    };
    if (!navigator.onLine) change(getLastStudyOwner());
    // Supabase emits INITIAL_SESSION and subsequent sign-in/sign-out changes.
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION" && !session && !navigator.onLine) return;
      if (
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT"
      )
        change(session?.user.id ?? null);
    });
    void client.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) {
          if (navigator.onLine) setError(true);
        } else if (data.session || navigator.onLine)
          change(data.session?.user.id ?? null);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  if (owner === null)
    return (
      <div role="status" className="mx-auto max-w-xl px-6 py-16 text-sm">
        {error
          ? "Could not open your saved study space. Reload to try again."
          : "Opening your study space…"}
      </div>
    );
  return <Fragment key={owner}>{children}</Fragment>;
}
