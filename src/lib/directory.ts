import type { Space } from "@/types";

/**
 * Directory listings ("Not on SpaceGo yet"): real venues that haven't joined
 * SpaceGo. They are stored with is_demo = true, carry no prices, and the
 * database refuses bookings for them (20261211_spacego_directory_listings.sql).
 * Visitors can ask SpaceGo to bring the venue on board instead.
 */
export const DIRECTORY_LABEL = "Not on SpaceGo yet";

export function isDirectoryListing(space: Pick<Space, "is_demo">): boolean {
  return space.is_demo === true;
}

const SOURCE_LINE = /^Details from:\s*(https:\/\/\S+)\s*$/m;
const ILLUSTRATIVE_NOTE = /^The photos are illustrative, not of this venue\.\s*$/m;

/**
 * The public page the listing's details come from. It is the last line of the
 * description ("Details from: https://…"). Only https links are returned.
 */
export function directorySource(space: Pick<Space, "description">): { url: string; host: string } | null {
  const match = SOURCE_LINE.exec(space.description ?? "");
  if (!match) return null;
  try {
    const url = new URL(match[1]);
    if (url.protocol !== "https:") return null;
    return { url: url.toString(), host: url.hostname.replace(/^www\./, "") };
  } catch {
    return null;
  }
}

/** The description without the "Details from:" line, which the page shows as a link instead. */
export function directoryDescription(space: Pick<Space, "description">): string {
  // Directory listings no longer show photos, so the note about illustrative photos goes too.
  return (space.description ?? "").replace(SOURCE_LINE, "").replace(ILLUSTRATIVE_NOTE, "").replace(/\n{3,}/g, "\n\n").trim();
}

/** "Kakkanad, Kochi" when the listing shows its area, else the city and country. */
export function shortPlace(space: Pick<Space, "location">): string {
  const { location } = space;
  const area = location.address_visibility === "exact" ? location.landmark : "";
  return [area, location.city, area ? "" : location.country].filter(Boolean).join(", ");
}

/** What the venue is, for sentences ("a real coworking space in Kochi"). */
export function venueNoun(category: string): string {
  const nouns: Record<string, string> = {
    coworking: "coworking space",
    private_office: "office space",
    meeting_room: "meeting room",
    training_room: "training room",
    studio: "studio",
    event_space: "event venue",
    auditorium: "auditorium",
    parking: "car park",
  };
  return nouns[category] ?? "space";
}

/**
 * Up to `limit` spaces, taking one of each type in turn (in `order`), so a
 * short list shows every kind of space instead of only the newest type.
 */
export function mixByType<T extends { category: string }>(spaces: T[], order: readonly string[], limit: number): T[] {
  const groups = new Map<string, T[]>();
  for (const space of spaces) {
    const list = groups.get(space.category) ?? [];
    list.push(space);
    groups.set(space.category, list);
  }
  const keys = [...order.filter((k) => groups.has(k)), ...[...groups.keys()].filter((k) => !order.includes(k))];
  const out: T[] = [];
  for (let round = 0; out.length < limit; round++) {
    let added = false;
    for (const key of keys) {
      const item = groups.get(key)?.[round];
      if (item && out.length < limit) {
        out.push(item);
        added = true;
      }
    }
    if (!added) break;
  }
  return out;
}
