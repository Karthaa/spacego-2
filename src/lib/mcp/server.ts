import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { CATEGORY_IDS, categoryNoun } from "@/lib/categories";
import { siteOrigin } from "@/lib/site";
import { GUEST_PAYMENT_NOTE } from "@/lib/host-terms";
import { RADIUS_OPTIONS_KM } from "@/lib/geo";
import {
  DURATION_TYPES,
  MAX_UNITS,
  bookingEnd,
  bookingLink,
  formatLocal,
  openingHoursProblems,
  parseStart,
  pricedDurations,
  quote,
  type DurationType,
} from "./booking-rules";
import {
  SpaceGoUnavailable,
  busySlots,
  getSpace,
  resolvePlace,
  reviewSummaries,
  searchSpaces,
  spaceUrl,
  summarise,
  type PublicSpace,
} from "./spacego";

export const MCP_SERVER_NAME = "spacego";
export const MCP_SERVER_VERSION = "1.0.0";

const INSTRUCTIONS = `SpaceGo is a marketplace for bookable spaces in Kochi, Kerala, India: coworking desks, private offices, meeting and training rooms, studios, event spaces, auditoriums and parking.

Your job here is to help one person find a space in Kochi that fits what they need, and nothing else. You're done when they have either a booking link for a space that fits, or the page of a venue that isn't on SpaceGo yet, where they can ask SpaceGo to bring it on board. You can't book, pay or contact a host for them: they always confirm on SpaceGo themselves.

How to help someone book:
1. search_spaces with an area in Kochi (for example "Kakkanad", "Infopark", "Edappally", "MG Road") and what they need.
2. get_space for the details of the ones they like.
3. check_availability for their date and time. Times are local time in Kochi (IST, UTC+05:30).
4. create_booking_link. Give the person the link: they sign in to SpaceGo there and send the request themselves. Nothing is booked until they do.

Rules: prices are in the listing's currency (usually INR) and include a 10% SpaceGo service fee in the total. Locations are approximate (about 500 m) and the street address is shared after the host confirms. Only say a space was checked by SpaceGo when checked_by_spacego is true. Listings with not_on_spacego_yet are real venues that haven't joined SpaceGo: they have no prices and can't be booked, so give the person the listing's url, where they can ask SpaceGo to bring the venue on board.

Before you answer, check your own work: the dates and times are in Kochi time, any total comes from get_quote or check_availability rather than your own arithmetic, every link is one a tool returned, and nothing you say about a space goes beyond what the tools returned.`;

function ok(data: unknown, text?: string): CallToolResult {
  return {
    content: [{ type: "text", text: text ? `${text}\n\n${JSON.stringify(data, null, 2)}` : JSON.stringify(data, null, 2) }],
    structuredContent: data as Record<string, unknown>,
  };
}

function fail(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

async function guarded(run: () => Promise<CallToolResult>): Promise<CallToolResult> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof SpaceGoUnavailable) return fail(err.message);
    return fail("Something went wrong on SpaceGo's side. Try again in a moment.");
  }
}

const durationSchema = z
  .enum(DURATION_TYPES as [DurationType, ...DurationType[]])
  .describe("hourly, daily or monthly. A month is 30 days.");

const slotShape = {
  space_id: z.string().min(1).max(200).describe("The id from search_spaces."),
  start: z
    .string()
    .min(10)
    .max(40)
    .describe('Local time in Kochi, "YYYY-MM-DDTHH:MM" (for example "2026-12-05T10:00"). A date alone means the opening time.'),
  duration_type: durationSchema,
  units: z.number().int().min(1).max(36).describe("How many hours (up to 12), days (up to 30) or months (up to 36)."),
  people: z.number().int().min(1).max(10000).default(1).describe("People, guests, or vehicles for parking."),
};

interface SlotInput {
  space_id: string;
  start: string;
  duration_type: DurationType;
  units: number;
  people: number;
}

interface SlotCheck {
  space: PublicSpace;
  start: Date;
  end: Date;
  available: boolean | null;
  problems: string[];
  notes: string[];
  quote: ReturnType<typeof quote>;
}

/** A directory listing: a real venue that hasn't joined SpaceGo and can't be booked. */
function notOnSpaceGo(space: PublicSpace): string {
  return `${space.title} isn't on SpaceGo yet, so it has no prices and can't be booked. Give the person ${spaceUrl(space)}, where they can ask SpaceGo to bring it on board, or search for a bookable space nearby.`;
}

/** Everything the database would refuse, checked before the person is sent to book. */
async function checkSlot(input: SlotInput): Promise<SlotCheck | string> {
  const space = await getSpace(input.space_id);
  if (!space) return "No published space has that id. Use search_spaces to find one.";
  if (space.is_demo) return notOnSpaceGo(space);

  const start = parseStart(input.start, space.operating_hours);
  if (!start) return 'Use a start like "2026-12-05T10:00" (local time in Kochi).';
  if (input.units > MAX_UNITS[input.duration_type]) {
    return `At most ${MAX_UNITS[input.duration_type]} units for a ${input.duration_type} booking.`;
  }
  const end = bookingEnd(start, input.duration_type, input.units);
  const problems: string[] = [];
  const notes: string[] = [];

  if (start.getTime() < Date.now() - 5 * 60_000) problems.push("That start time is in the past.");
  const q = quote(space.category, space.pricing, input.duration_type, input.units, input.people);
  if (!q) {
    const priced = pricedDurations(space.pricing);
    problems.push(
      priced.length
        ? `This space isn't offered ${input.duration_type}. It can be booked: ${priced.join(", ")}.`
        : "The host hasn't set prices yet, so it can't be booked."
    );
  }
  if (space.capacity > 0 && input.people > space.capacity) {
    problems.push(`It holds up to ${space.capacity}; you asked for ${input.people}.`);
  }
  problems.push(...openingHoursProblems(start, input.duration_type, input.units, space.operating_hours));

  let available: boolean | null = null;
  const busy = await busySlots(space.id, start, end);
  if (busy === null) {
    notes.push("SpaceGo couldn't read this space's calendar, so the host will confirm the time.");
  } else {
    const clash = busy.find((b) => start < b.end && end > b.start);
    if (clash) {
      problems.push(`Already booked from ${formatLocal(clash.start)} to ${formatLocal(clash.end)}.`);
      available = false;
    } else {
      available = true;
    }
  }
  if (problems.length > 0) available = false;
  if (available && !space.instant_book) notes.push("The host confirms each request, usually by email.");

  return { space, start, end, available, problems, notes, quote: q };
}

function slotSummary(c: SlotCheck) {
  return {
    space: { id: c.space.id, title: c.space.title, url: spaceUrl(c.space) },
    starts: formatLocal(c.start),
    ends: formatLocal(c.end),
    time_zone: "Asia/Kolkata (IST, UTC+05:30)",
    available: c.available,
    problems: c.problems,
    notes: c.notes,
    price: c.quote,
    instant_book: c.space.instant_book,
  };
}

/** The same search on the website's map. */
function discoverUrl(lat: number, lng: number, label: string, radiusKm: number): string {
  const r = RADIUS_OPTIONS_KM.find((o) => o >= radiusKm) ?? RADIUS_OPTIONS_KM.at(-1)!;
  const url = new URL("/discover", siteOrigin());
  url.searchParams.set("lat", lat.toFixed(5));
  url.searchParams.set("lng", lng.toFixed(5));
  url.searchParams.set("near", label);
  url.searchParams.set("r", String(r));
  return url.toString();
}

/** A new server per request: the endpoint is stateless. */
export function createSpaceGoMcpServer(): McpServer {
  const server = new McpServer(
    { name: MCP_SERVER_NAME, version: MCP_SERVER_VERSION, title: "SpaceGo", websiteUrl: siteOrigin() },
    { instructions: INSTRUCTIONS, capabilities: { tools: {} } }
  );

  server.registerTool(
    "search_spaces",
    {
      title: "Search spaces",
      description:
        "Find spaces near an area in Kochi (or by coordinates). Returns up to 20 published listings with prices, capacity, distance and a link. Listings with not_on_spacego_yet can't be booked yet.",
      inputSchema: {
        area: z.string().min(2).max(120).optional().describe('An area or landmark, for example "Kakkanad", "Infopark", "MG Road, Kochi".'),
        latitude: z.number().min(-85).max(85).optional(),
        longitude: z.number().min(-180).max(180).optional(),
        radius_km: z.number().min(0.25).max(50).default(5).describe("How far from the area to look, 0.25 to 50 km."),
        type: z
          .array(z.enum(CATEGORY_IDS as unknown as [string, ...string[]]))
          .max(8)
          .optional()
          .describe(`Space types: ${CATEGORY_IDS.join(", ")}.`),
        people: z.number().int().min(1).max(10000).optional().describe("Smallest capacity needed."),
        max_price: z.number().positive().optional().describe("Highest rate for price_unit, in INR."),
        price_unit: durationSchema.optional().describe("Which rate max_price and price sorting use."),
        instant_book_only: z.boolean().default(false),
        checked_only: z.boolean().default(false).describe("Only spaces with checks recorded by SpaceGo."),
        sort: z.enum(["distance", "price_asc", "price_desc", "newest"]).default("distance"),
        limit: z.number().int().min(1).max(20).default(10),
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async (args) =>
      guarded(async () => {
        let lat = args.latitude;
        let lng = args.longitude;
        let label = "the given coordinates";
        if (lat === undefined || lng === undefined) {
          if (!args.area) return fail("Give an area (for example \"Kakkanad\") or a latitude and longitude.");
          const place = await resolvePlace(args.area);
          if (!place) return fail(`SpaceGo doesn't know "${args.area}". Try a Kochi area such as Kakkanad, Edappally, MG Road, Vyttila or Kaloor.`);
          lat = place.lat;
          lng = place.lng;
          label = place.label;
        }
        const { hits, total } = await searchSpaces({
          lat,
          lng,
          radiusM: Math.round(args.radius_km * 1000),
          categories: args.type,
          minCapacity: args.people,
          maxPrice: args.max_price,
          priceUnit: args.max_price !== undefined || args.sort.startsWith("price") ? args.price_unit : undefined,
          verifiedOnly: args.checked_only,
          instantOnly: args.instant_book_only,
          sort: args.sort,
          limit: args.limit,
        });
        const reviews = await reviewSummaries(hits.map((h) => h.space.id));
        const results = hits.map((h) => summarise(h.space, { distanceM: h.distanceM, reviews: reviews.get(h.space.id) }));
        const data = {
          searched_near: label,
          radius_km: args.radius_km,
          total_matches: total,
          results,
          distances: "Straight-line distance from the area's centre to the space's approximate location.",
          browse_url: discoverUrl(lat, lng, label, args.radius_km),
        };
        return ok(
          data,
          results.length
            ? `Found ${total} space${total === 1 ? "" : "s"} within ${args.radius_km} km of ${label}.`
            : `No published spaces within ${args.radius_km} km of ${label} match. Try a wider radius or fewer filters.`
        );
      })
  );

  server.registerTool(
    "get_space",
    {
      title: "Get a space",
      description: "Full details of one published space: description, prices, capacity, amenities, opening hours, house rules, what SpaceGo checked, and reviews.",
      inputSchema: { space_id: z.string().min(1).max(200).describe("The id from search_spaces, or the listing's slug.") },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ space_id }) =>
      guarded(async () => {
        const space = await getSpace(space_id);
        if (!space) return fail("No published space has that id. Use search_spaces to find one.");
        const reviews = (await reviewSummaries([space.id])).get(space.id);
        const p = space.passport as Record<string, unknown>;
        const checks: string[] = [];
        if (space.verification_level !== "listed") {
          if (p.identity_verified === true) checks.push("Host identity checked");
          if (p.property_authority_verified === true) checks.push("Host's right to list checked");
          if (p.permitted_use_confirmed === true) checks.push("Permitted use confirmed");
          if (p.power_backup_tested === true) checks.push("Power backup tested");
          if (p.fire_safety_inspected === true) checks.push("Fire safety inspected");
          if (typeof p.connectivity_tested_mbps === "number" && p.connectivity_tested_mbps > 0) {
            checks.push(`Internet measured at ${p.connectivity_tested_mbps} Mbps`);
          }
        }
        const data = {
          ...summarise(space, { reviews }),
          description: space.description.slice(0, 2000),
          size_sq_ft: space.square_feet || null,
          amenities: space.amenities,
          opening_hours: space.operating_hours,
          house_rules: space.house_rules,
          checked_by_spacego: checks.length > 0 ? checks : false,
          checked_on: checks.length > 0 && typeof p.inspected_at === "string" ? p.inspected_at : undefined,
          address:
            space.location.address_visibility === "exact" && space.location.address
              ? space.location.address
              : "Shared with the guest once the host confirms the booking.",
          host: space.owner_name || undefined,
          photos: space.images.slice(0, 6).map((i) => i.url),
        };
        return ok(data, `${space.title}, a ${categoryNoun(space.category).toLowerCase()} in ${data.area || "Kochi"}.`);
      })
  );

  server.registerTool(
    "check_availability",
    {
      title: "Check availability",
      description:
        "Check whether a space can be booked for a time: opening hours, capacity, prices and existing confirmed bookings. Returns the price for that slot.",
      inputSchema: slotShape,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async (args) =>
      guarded(async () => {
        const c = await checkSlot(args);
        if (typeof c === "string") return fail(c);
        const data = slotSummary(c);
        return ok(
          data,
          c.available === false
            ? `Not available: ${c.problems.join(" ")}`
            : c.available
              ? "Available. Use create_booking_link to let the person book it."
              : "Probably available; the host will confirm."
        );
      })
  );

  server.registerTool(
    "get_quote",
    {
      title: "Get a price",
      description: "The total price for a booking, as SpaceGo will charge it: the host's rate, the 10% service fee and the total.",
      inputSchema: {
        space_id: slotShape.space_id,
        duration_type: durationSchema,
        units: slotShape.units,
        people: slotShape.people,
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ space_id, duration_type, units, people }) =>
      guarded(async () => {
        const space = await getSpace(space_id);
        if (!space) return fail("No published space has that id. Use search_spaces to find one.");
        if (space.is_demo) return fail(notOnSpaceGo(space));
        const q = quote(space.category, space.pricing, duration_type, units, people);
        if (!q) {
          const priced = pricedDurations(space.pricing);
          return fail(priced.length ? `Not offered ${duration_type}. It can be booked: ${priced.join(", ")}.` : "The host hasn't set prices yet.");
        }
        return ok({ space: { id: space.id, title: space.title }, ...q }, `Total ${q.currency} ${q.total} (includes a ${q.currency} ${q.service_fee} service fee).`);
      })
  );

  server.registerTool(
    "create_booking_link",
    {
      title: "Create a booking link",
      description:
        "Checks the slot, then returns a SpaceGo link with the booking filled in. The person opens it, signs in and sends the request (or books instantly where the host allows). Nothing is booked until they do.",
      inputSchema: { ...slotShape, note: z.string().max(500).optional().describe("Not sent anywhere; repeat it to the person so they can add it on the booking form.") },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async (args) =>
      guarded(async () => {
        const c = await checkSlot(args);
        if (typeof c === "string") return fail(c);
        if (c.available === false) return fail(`This slot can't be booked: ${c.problems.join(" ")}`);
        const link = bookingLink({
          origin: siteOrigin(),
          spaceKey: c.space.slug || c.space.id,
          start: c.start,
          duration: args.duration_type,
          units: args.units,
          people: args.people,
        });
        const data = {
          ...slotSummary(c),
          booking_link: link,
          what_happens_next: c.space.instant_book
            ? "They sign in on SpaceGo and confirm; the booking is confirmed straight away with an access code."
            : "They sign in on SpaceGo and send the request; the host accepts or declines, and SpaceGo lets them know.",
          payment: GUEST_PAYMENT_NOTE,
        };
        return ok(data, `Booking link for ${c.space.title}, ${data.starts}: ${link}`);
      })
  );

  return server;
}
