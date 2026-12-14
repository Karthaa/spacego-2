import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cancellationPolicyInfo, isCancellationPolicy, type CancellationPolicy } from "@/lib/cancellation";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { matchKnownPlaces } from "@/lib/geo/places";
import { getGeocodeProvider } from "@/lib/geo/geocode";
import { categoryNoun, isCategory } from "@/lib/categories";
import { siteOrigin } from "@/lib/site";
import type { DurationType, OperatingHours } from "./booking-rules";
import { pricedDurations } from "./booking-rules";
import { withRetry } from "./retry";

/**
 * Read-only access to published SpaceGo listings for the MCP server. It uses
 * the public (anon) key with no session, so it sees exactly what a signed-out
 * visitor sees: the sanitised `spacego_public_spaces` view, the public search
 * RPC, public review summaries and the public busy-slot RPC.
 */

const LOOKUP_TIMEOUT_MS = 6_000;
// Ids and slugs are plain tokens; anything else is never sent to PostgREST.
const SAFE_KEY = /^[A-Za-z0-9_-]{1,200}$/;

export class SpaceGoUnavailable extends Error {}

let anon: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (!isSupabaseConfigured()) throw new SpaceGoUnavailable("SpaceGo's database is not configured on this server.");
  if (!anon) {
    const { url, key } = getSupabaseConfig();
    anon = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return anon;
}

function timeout() {
  return AbortSignal.timeout(LOOKUP_TIMEOUT_MS);
}

export interface PublicSpace {
  id: string;
  slug: string;
  title: string;
  category: string;
  headline: string;
  description: string;
  location: { city: string; address: string; state: string; country: string; landmark: string; address_visibility: string };
  capacity: number;
  square_feet: number;
  pricing: Partial<Record<DurationType | "weekly", number | null>> & { currency?: string };
  amenities: string[];
  operating_hours: OperatingHours;
  house_rules: string[];
  verification_level: string;
  passport: Record<string, unknown>;
  images: { url: string; caption?: string; is_cover?: boolean }[];
  owner_name: string;
  instant_book: boolean;
  cancellation_policy: CancellationPolicy | null;
  is_demo: boolean;
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function toSpace(raw: unknown): PublicSpace | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  if (!str(d.id) || !str(d.title)) return null;
  const loc = (d.location && typeof d.location === "object" ? d.location : {}) as Record<string, unknown>;
  const pricing = (d.pricing && typeof d.pricing === "object" ? d.pricing : {}) as PublicSpace["pricing"];
  const hours = (d.operating_hours && typeof d.operating_hours === "object" ? d.operating_hours : {}) as OperatingHours;
  return {
    id: str(d.id),
    slug: str(d.slug),
    title: str(d.title),
    category: str(d.category),
    headline: str(d.headline),
    description: str(d.description),
    location: {
      city: str(loc.city),
      address: str(loc.address),
      state: str(loc.state),
      country: str(loc.country),
      landmark: str(loc.landmark),
      address_visibility: str(loc.address_visibility) || "approximate",
    },
    capacity: typeof d.capacity === "number" ? d.capacity : 0,
    square_feet: typeof d.square_feet === "number" ? d.square_feet : 0,
    pricing,
    amenities: Array.isArray(d.amenities) ? d.amenities.filter((a): a is string => typeof a === "string") : [],
    operating_hours: hours,
    house_rules: Array.isArray(d.house_rules) ? d.house_rules.filter((a): a is string => typeof a === "string") : [],
    verification_level: str(d.verification_level) || "listed",
    passport: (d.passport && typeof d.passport === "object" ? d.passport : {}) as Record<string, unknown>,
    images: Array.isArray(d.images)
      ? (d.images as unknown[]).filter(
          (i): i is PublicSpace["images"][number] => Boolean(i) && typeof (i as { url?: unknown }).url === "string"
        )
      : [],
    owner_name: str(d.owner_name),
    instant_book: d.instant_book === true,
    cancellation_policy: isCancellationPolicy(d.cancellation_policy) ? d.cancellation_policy : null,
    is_demo: d.is_demo === true,
  };
}

/** Public page for a listing. */
export function spaceUrl(space: Pick<PublicSpace, "id" | "slug">): string {
  return new URL(`/spaces/${encodeURIComponent(space.slug || space.id)}`, siteOrigin()).toString();
}

export interface Place {
  label: string;
  lat: number;
  lng: number;
}

/** An area name to a point: the built-in list first, then the geocoder when one is configured. */
export async function resolvePlace(query: string): Promise<Place | null> {
  const known = matchKnownPlaces(query, 1)[0];
  if (known) return { label: known.label, lat: known.lat, lng: known.lng };
  const provider = getGeocodeProvider();
  if (!provider) return null;
  try {
    const [first] = await provider.search(query, { country: "in", signal: timeout() });
    return first ? { label: first.label, lat: first.lat, lng: first.lng } : null;
  } catch {
    return null;
  }
}

export interface SearchParams {
  lat: number;
  lng: number;
  radiusM: number;
  categories?: string[];
  minCapacity?: number;
  maxPrice?: number;
  priceUnit?: DurationType;
  amenities?: string[];
  verifiedOnly?: boolean;
  instantOnly?: boolean;
  sort?: "distance" | "price_asc" | "price_desc" | "newest";
  limit: number;
}

export interface SearchHit {
  space: PublicSpace;
  distanceM: number;
}

export async function searchSpaces(p: SearchParams): Promise<{ hits: SearchHit[]; total: number }> {
  const { data, error } = await withRetry(() =>
    db()
      .rpc("spacego_search_spaces", {
        p_lat: p.lat,
        p_lng: p.lng,
        p_radius_m: p.radiusM,
        p_categories: p.categories?.length ? p.categories : null,
        p_min_price: null,
        p_max_price: p.maxPrice ?? null,
        p_price_unit: p.priceUnit ?? null,
        p_amenities: p.amenities?.length ? p.amenities : null,
        p_min_capacity: p.minCapacity ?? null,
        p_verified_only: p.verifiedOnly ?? false,
        p_instant_only: p.instantOnly ?? false,
        p_sort: p.sort ?? "distance",
        p_limit: p.limit,
        p_offset: 0,
      })
      .abortSignal(timeout())
  );
  if (error) throw new SpaceGoUnavailable("Search is unavailable right now. Try again in a moment.");
  const rows = (data ?? []) as { data: unknown; distance_m: number; total_count: number }[];
  const hits = rows
    .map((r) => ({ space: toSpace(r.data), distanceM: Number(r.distance_m) || 0 }))
    .filter((h): h is SearchHit => h.space !== null);
  return { hits, total: rows.length ? Number(rows[0].total_count) || hits.length : 0 };
}

export async function getSpace(key: string): Promise<PublicSpace | null> {
  const k = key.trim();
  if (!SAFE_KEY.test(k)) return null;
  const { data, error } = await withRetry(() =>
    db().from("spacego_public_spaces").select("id,data").or(`id.eq.${k},data->>slug.eq.${k}`).limit(1).abortSignal(timeout())
  );
  if (error) throw new SpaceGoUnavailable("SpaceGo is unavailable right now. Try again in a moment.");
  if (!data || data.length === 0) return null;
  return toSpace((data[0] as { data: unknown }).data);
}

export async function reviewSummaries(ids: string[]): Promise<Map<string, { count: number; average: number }>> {
  const out = new Map<string, { count: number; average: number }>();
  const safe = ids.filter((id) => SAFE_KEY.test(id));
  if (safe.length === 0) return out;
  const { data, error } = await withRetry(() =>
    db()
      .from("spacego_public_review_summary")
      .select("space_id,review_count,average_rating")
      .in("space_id", safe)
      .abortSignal(timeout())
  );
  if (error || !data) return out;
  for (const row of data as { space_id: string; review_count: number; average_rating: number }[]) {
    out.set(row.space_id, { count: Number(row.review_count) || 0, average: Number(row.average_rating) || 0 });
  }
  return out;
}

/**
 * Confirmed bookings that hold the space between `from` and `to`, or null when
 * the busy-slot function isn't installed yet (20261209 migration) or fails.
 */
export async function busySlots(spaceId: string, from: Date, to: Date): Promise<{ start: Date; end: Date }[] | null> {
  if (!SAFE_KEY.test(spaceId)) return null;
  const { data, error } = await withRetry(() =>
    db()
      .rpc("spacego_space_busy_slots", {
        p_space_id: spaceId,
        p_from: from.toISOString(),
        p_to: to.toISOString(),
      })
      .abortSignal(timeout())
  );
  if (error || !Array.isArray(data)) return null;
  return (data as { start_at: string; end_at: string }[])
    .map((r) => ({ start: new Date(r.start_at), end: new Date(r.end_at) }))
    .filter((r) => !Number.isNaN(r.start.getTime()) && !Number.isNaN(r.end.getTime()));
}

/** The facts an assistant needs to present a listing, with nothing private in it. */
export function summarise(space: PublicSpace, extra: { distanceM?: number; reviews?: { count: number; average: number } } = {}) {
  const prices: Record<string, number> = {};
  for (const d of pricedDurations(space.pricing)) prices[d] = space.pricing[d] as number;
  return {
    id: space.id,
    title: space.title,
    type: isCategory(space.category) ? categoryNoun(space.category) : space.category,
    type_id: space.category,
    area: [
      space.location.address_visibility === "exact" ? space.location.landmark : "",
      space.location.city,
      space.location.state,
    ]
      .filter(Boolean)
      .join(", "),
    headline: space.headline,
    capacity: space.capacity,
    prices,
    currency: space.pricing.currency || "INR",
    instant_book: space.instant_book,
    cancellation: cancellationPolicyInfo(space.cancellation_policy)?.summary ?? "Ask the host before booking.",
    checked_by_spacego: space.verification_level !== "listed",
    reviews: extra.reviews && extra.reviews.count > 0 ? extra.reviews : { count: 0, average: null },
    ...(extra.distanceM !== undefined ? { distance_km: Math.round(extra.distanceM / 100) / 10 } : {}),
    ...(space.is_demo ? { not_on_spacego_yet: true, bookable: false } : {}),
    url: spaceUrl(space),
  };
}
