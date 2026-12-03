"use client";

import React, { useEffect, useState } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

/** Google's "G" mark, in its brand colours (decorative). */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/**
 * Asks the Supabase project whether Google sign-in is switched on. The button
 * appears only when it is, so the page never offers a provider that would fail.
 */
function useGoogleEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let cancelled = false;
    const { url, key } = getSupabaseConfig();
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => (r.ok ? r.json() : null))
      .then((settings: { external?: { google?: boolean } } | null) => {
        if (!cancelled) setEnabled(Boolean(settings?.external?.google));
      })
      .catch(() => {
        /* No settings: keep the button hidden and leave email sign-in as it is. */
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return enabled;
}

/**
 * "Continue with Google", for the sign-in and register pages. New Google
 * accounts become members (the database trigger defaults the role); after
 * Google, Supabase returns to /auth/callback, which exchanges the code.
 */
export function GoogleSignIn({ next, onError }: { next: string; onError?: (message: string) => void }) {
  const enabled = useGoogleEnabled();
  const [busy, setBusy] = useState(false);
  if (!enabled) return null;

  const start = async () => {
    setBusy(true);
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    // On success the browser is already leaving for Google.
    if (error) {
      setBusy(false);
      onError?.("Google sign-in isn't available right now. Use your email and password instead.");
    }
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => void start()}
        disabled={busy}
        className="flex h-12 w-full items-center justify-center gap-3 rounded-md border border-line-strong bg-surface px-4 text-base font-semibold text-ink transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-wait disabled:opacity-70"
      >
        <GoogleMark />
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      <div className="flex items-center gap-3 text-sm text-ink-subtle" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or use your email
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
