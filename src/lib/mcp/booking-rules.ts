/**
 * Booking rules shared by the MCP server and the listing page: local times,
 * opening hours, the duration rule and the price. No I/O, so it is unit-tested
 * directly (tests/unit/mcp-booking-rules.test.mjs).
 *
 * Every SpaceGo listing is in India today, so local time is IST (UTC+05:30).
 * When listings open elsewhere, the offset becomes a per-listing field and
 * `utcOffsetMinutes` reads it from there.
 */

import { bookingPrice, type DurationType } from "../pricing.ts";

export type { DurationType };

export const IST_OFFSET_MINUTES = 330;
export const DURATION_TYPES: readonly DurationType[] = ["hourly", "daily", "monthly"];

/**
 * Most units per booking: the listing page's limits (src/app/spaces/[id]/page.tsx),
 * which are inside the database's (744 hours, 366 days, 36 months), so a link
 * from the MCP server always opens with the same booking filled in.
 */
export const MAX_UNITS: Record<DurationType, number> = { hourly: 12, daily: 30, monthly: 36 };

const UNIT_MS: Record<DurationType, number> = {
  hourly: 3_600_000,
  daily: 86_400_000,
  // The database treats a month as 30 days.
  monthly: 30 * 86_400_000,
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export interface OperatingHours {
  open?: string;
  close?: string;
  days?: string[];
}

/** The listing's offset from UTC, in minutes. */
export function utcOffsetMinutes(): number {
  return IST_OFFSET_MINUTES;
}

function offsetSuffix(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `${sign}${hh}:${mm}`;
}

const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/;
const ZONED_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Reads a start time. "2026-12-05T10:00" (or "2026-12-05 10:00") is local time
 * at the space; a date alone means the space's opening time, or 09:00. A time
 * with "Z" or an offset is taken as given. Returns null when it can't be read.
 */
export function parseStart(input: string, hours?: OperatingHours, offset = utcOffsetMinutes()): Date | null {
  const value = input.trim();
  if (ZONED_RE.test(value)) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const m = LOCAL_RE.exec(value);
  if (!m) return null;
  const [, y, mo, d, hh, mi] = m;
  let time = hh !== undefined ? `${hh}:${mi}` : parseClock(hours?.open) ?? "09:00";
  if (!parseClock(time)) return null;
  time = parseClock(time)!;
  const date = new Date(`${y}-${mo}-${d}T${time}:00${offsetSuffix(offset)}`);
  if (Number.isNaN(date.getTime())) return null;
  // Reject dates that rolled over (2026-02-31 becomes March).
  const local = toLocalParts(date, offset);
  if (local.date !== `${y}-${mo}-${d}`) return null;
  return date;
}

/** "9:00", "09:00", "9 AM", "7:30 pm" → "HH:MM" (24-hour), or null. */
export function parseClock(value: string | undefined): string | null {
  if (!value) return null;
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*$/i.exec(value);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? "0");
  const ampm = m[3]?.toLowerCase();
  if (ampm) {
    if (h < 1 || h > 12) return null;
    if (ampm === "pm" && h !== 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
  }
  if (h > 24 || min > 59 || (h === 24 && min !== 0)) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function minutesOf(clock: string): number {
  const [h, m] = clock.split(":").map(Number);
  return h * 60 + m;
}

/** Local date ("YYYY-MM-DD"), clock ("HH:MM"), minutes since midnight and weekday. */
export function toLocalParts(date: Date, offset = utcOffsetMinutes()) {
  const shifted = new Date(date.getTime() + offset * 60_000);
  const iso = shifted.toISOString();
  return {
    date: iso.slice(0, 10),
    clock: iso.slice(11, 16),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
    weekday: DAY_NAMES[shifted.getUTCDay()],
  };
}

/** "Sat 5 Dec 2026, 10:00" in the space's local time. */
export function formatLocal(date: Date, offset = utcOffsetMinutes()): string {
  const p = toLocalParts(date, offset);
  const [y, m, d] = p.date.split("-").map(Number);
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
  return `${p.weekday} ${d} ${month} ${y}, ${p.clock}`;
}

/** End of a booking under the database's rule: N hours, N days or N x 30 days. */
export function bookingEnd(start: Date, duration: DurationType, units: number): Date {
  return new Date(start.getTime() + units * UNIT_MS[duration]);
}

function dayMatches(days: string[] | undefined, weekday: string): boolean {
  if (!days || days.length === 0) return true;
  const want = weekday.toLowerCase();
  return days.some((d) => d.trim().slice(0, 3).toLowerCase() === want);
}

/**
 * Problems with a slot against the listing's opening hours. Empty when the slot
 * fits, or when the host set no hours. Hourly bookings must start and end
 * within one open day; daily bookings must start on an open day. Monthly
 * bookings are not checked.
 */
export function openingHoursProblems(
  start: Date,
  duration: DurationType,
  units: number,
  hours: OperatingHours | undefined,
  offset = utcOffsetMinutes()
): string[] {
  const open = parseClock(hours?.open);
  const close = parseClock(hours?.close);
  const local = toLocalParts(start, offset);
  const problems: string[] = [];
  if (duration === "monthly") return problems;

  if (!dayMatches(hours?.days, local.weekday)) {
    problems.push(`The space is closed on ${local.weekday}. It opens on ${(hours?.days ?? []).join(", ")}.`);
    return problems;
  }
  if (duration !== "hourly" || !open || !close) return problems;

  const openMin = minutesOf(open);
  const closeMin = minutesOf(close);
  const startMin = local.minutes;
  const endMin = startMin + units * 60;
  if (closeMin <= openMin) return problems; // Overnight hours: not checked.
  if (startMin < openMin || endMin > closeMin) {
    problems.push(`Opening hours are ${open} to ${close}. The booking must start and end inside them.`);
  }
  return problems;
}

export interface Quote {
  duration_type: DurationType;
  units: number;
  people: number;
  rate: number;
  base: number;
  service_fee: number;
  total: number;
  currency: string;
  priced_per_person: boolean;
}

/** The price exactly as the database will charge it, or null when the host set no rate for that duration. */
export function quote(
  category: string,
  pricing: Partial<Record<DurationType, number | null>> & { currency?: string },
  duration: DurationType,
  units: number,
  people: number
): Quote | null {
  const rate = pricing[duration];
  if (typeof rate !== "number" || !(rate > 0)) return null;
  const { base, fee, total, perSeat } = bookingPrice(category, duration, rate, units, people);
  return {
    duration_type: duration,
    units,
    people,
    rate,
    base,
    service_fee: fee,
    total,
    currency: pricing.currency || "INR",
    priced_per_person: perSeat,
  };
}

/** Durations the host priced. */
export function pricedDurations(pricing: Partial<Record<DurationType, number | null>>): DurationType[] {
  return DURATION_TYPES.filter((d) => typeof pricing[d] === "number" && (pricing[d] as number) > 0);
}

export interface BookingLinkInput {
  origin: string;
  spaceKey: string;
  start: Date;
  duration: DurationType;
  units: number;
  people: number;
  offset?: number;
}

/**
 * The listing page with the booking panel filled in. The listing page reads
 * these parameters (src/app/spaces/[id]/page.tsx); the guest signs in there and
 * sends the request themselves.
 */
export function bookingLink({ origin, spaceKey, start, duration, units, people, offset }: BookingLinkInput): string {
  const local = toLocalParts(start, offset);
  const url = new URL(`/spaces/${encodeURIComponent(spaceKey)}`, origin);
  url.searchParams.set("date", local.date);
  url.searchParams.set("time", local.clock);
  url.searchParams.set("duration", duration);
  url.searchParams.set("units", String(units));
  url.searchParams.set("people", String(people));
  url.searchParams.set("from", "ai");
  url.hash = "book";
  return url.toString();
}
