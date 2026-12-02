import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { INITIAL_SPACES } from "@/lib/data/mockData";
import type { Space } from "@/types";

/**
 * Server-side reads of the public listing view (spacego_public_spaces), for
 * metadata, structured data and the sitemap. The view is the same public read
 * model the browser uses, so nothing here is more than a visitor can see.
 */

/** The fields metadata and structured data need, read defensively from untyped JSON. */
export interface PublicSpaceSummary {
  id: string;
  slug: string;
  title: string;
  headline: string;
  description: string;
  category: string;
  city: string;
  state: string;
  country: string;
  /** Only present when the host shows the street address publicly. */
  address: string;
  image: string | null;
  images: string[];
  capacity: number;
  rating: number;
  reviewCount: number;
  isDemo: boolean;
  createdAt: string;
}

const LOOKUP_TIMEOUT_MS = 3000;
const LIST_TIMEOUT_MS = 5000;
const SITEMAP_LIMIT = 5000;
// Ids and slugs are plain tokens; anything else is not looked up remotely so it
// can never alter the PostgREST filter.
const SAFE_KEY = /^[A-Za-z0-9_-]{1,200}$/;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function imageUrls(images: unknown): { cover: string | null; all: string[] } {
  if (!Array.isArray(images)) return { cover: null, all: [] };
  const valid = images.filter(
    (img): img is { url: string; is_cover?: boolean } =>
      Boolean(img) && typeof img === "object" && /^https?:\/\//i.test(text((img as { url?: unknown }).url))
  );
  const cover = valid.find((img) => img.is_cover) ?? valid[0];
  return { cover: cover ? cover.url.trim() : null, all: valid.map((img) => img.url.trim()) };
}

export function summarizeSpace(raw: unknown, fallbackCreatedAt = ""): PublicSpaceSummary | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Partial<Record<keyof Space, unknown>>;
  const title = text(data.title);
  if (!title) return null;
  const location =
    data.location && typeof data.location === "object"
      ? (data.location as { city?: unknown; state?: unknown; country?: unknown; address?: unknown })
      : {};
  const { cover, all } = imageUrls(data.images);
  const isDemo = data.is_demo === true || String(data.is_demo) === "true";
  return {
    id: text(data.id),
    slug: text(data.slug),
    title,
    headline: text(data.headline),
    description: text(data.description),
    category: text(data.category),
    city: text(location.city),
    state: text(location.state),
    country: text(location.country),
    address: text(location.address),
    image: cover,
    images: all.slice(0, 6),
    capacity: num(data.capacity),
    rating: isDemo ? 0 : num(data.rating),
    reviewCount: isDemo ? 0 : Math.max(0, Math.trunc(num(data.review_count))),
    isDemo,
    createdAt: text(data.created_at) || fallbackCreatedAt,
  };
}

function anonClient() {
  const { url, key } = getSupabaseConfig();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function fetchRemoteSpace(key: string): Promise<PublicSpaceSummary | null> {
  if (!SAFE_KEY.test(key)) return null;
  const { data, error } = await anonClient()
    .from("spacego_public_spaces")
    .select("id,created_at,data")
    .or(`id.eq.${key},data->>slug.eq.${key}`)
    .limit(1)
    .abortSignal(AbortSignal.timeout(LOOKUP_TIMEOUT_MS));
  if (error || !data || data.length === 0) return null;
  const row = data[0] as { data: unknown; created_at?: string | null };
  return summarizeSpace(row.data, row.created_at ?? "");
}

function findLocalSpace(key: string): PublicSpaceSummary | null {
  const space = INITIAL_SPACES.find((s) => s.id === key || s.slug === key);
  return space ? summarizeSpace(space) : null;
}

/** One public listing by id or slug; null when it is missing or the lookup fails. Deduplicated per request. */
export const loadPublicSpace = cache(async (key: string): Promise<PublicSpaceSummary | null> => {
  try {
    if (isSupabaseConfigured()) return await fetchRemoteSpace(key);
    return findLocalSpace(key);
  } catch (error) {
    console.error("SpaceGo: could not load workspace metadata", error);
    return null;
  }
});

/**
 * Every published, non-demo listing, for the sitemap. Returns an empty list
 * when Supabase is not configured (local demo mode) or the read fails, so the
 * sitemap still lists the static pages.
 */
export async function listPublicSpacesForSitemap(): Promise<{ id: string; createdAt: string }[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const { data, error } = await anonClient()
      .from("spacego_public_spaces")
      .select("id,created_at,demo:data->>is_demo")
      .order("created_at", { ascending: false })
      .limit(SITEMAP_LIMIT)
      .abortSignal(AbortSignal.timeout(LIST_TIMEOUT_MS));
    if (error || !data) return [];
    return (data as { id: unknown; created_at: unknown; demo: unknown }[])
      .filter((row) => typeof row.id === "string" && row.id && String(row.demo) !== "true")
      .map((row) => ({ id: row.id as string, createdAt: typeof row.created_at === "string" ? row.created_at : "" }));
  } catch (error) {
    console.error("SpaceGo: could not list workspaces for the sitemap", error);
    return [];
  }
}
