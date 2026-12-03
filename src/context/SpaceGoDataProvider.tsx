"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { SpaceGoStore } from "@/lib/data/store";
import { useAuth } from "@/context/AuthContext";

const HYDRATION_TIMEOUT_MS = 8000;

// Pages that render straight away, so they are in the first HTML for visitors
// and search engines, while the data loads. Each either reads no workspace data
// or shows its own placeholder until useSpaceGoReady() is true. Anything that
// renders here must look the same on the server and on the first client render.
const PAGES_RENDERED_BEFORE_DATA = new Set(["/", "/about", "/contact", "/privacy", "/terms", "/ai"]);

const ReadyContext = createContext(true);

/** False until the first load of workspace data has finished (always true without Supabase). */
export function useSpaceGoReady(): boolean {
  return useContext(ReadyContext);
}

/**
 * Loads the data the signed-in viewer may see (public spaces for everyone,
 * plus RLS-filtered private rows for the signed-in user) and reloads it when
 * the user or their role changes. When Supabase is not configured this is a
 * pass-through and the demo keeps using localStorage.
 *
 * Must be rendered inside <AuthProvider>.
 */
export function SpaceGoDataProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const remote = SpaceGoStore.isRemoteEnabled();
  const [ready, setReady] = useState(!remote);
  const pathname = usePathname();

  const viewerId = user?.id ?? null;
  const viewerRole = user?.role ?? null;

  useEffect(() => {
    if (!remote || isLoading) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), HYDRATION_TIMEOUT_MS);
    });

    const next = viewerId && viewerRole ? { id: viewerId, role: viewerRole } : null;

    Promise.race([SpaceGoStore.hydrate(next), timeout])
      .then((result) => {
        if (result && !result.ok) {
          console.error("SpaceGo: some workspace data could not be loaded:", result.error);
        } else if (!result) {
          console.error("SpaceGo: loading workspace data timed out; showing what is available.");
        }
      })
      .finally(() => {
        if (timer) clearTimeout(timer);
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [remote, isLoading, viewerId, viewerRole]);

  if (!ready && !PAGES_RENDERED_BEFORE_DATA.has(pathname ?? "")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-6">
        <div className="text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
          <p className="text-sm font-medium text-slate-500">
            Loading workspace data…
          </p>
        </div>
      </div>
    );
  }

  return <ReadyContext.Provider value={ready}>{children}</ReadyContext.Provider>;
}

/**
 * Subscribe a component to store changes. Read store snapshots inside
 * `useMemo(() => ..., [version, ...])` so they refresh after hydration and
 * after every successful write.
 */
export function useSpaceGoVersion(): number {
  return useSyncExternalStore(
    SpaceGoStore.subscribe,
    SpaceGoStore.getVersion,
    () => 0
  );
}
