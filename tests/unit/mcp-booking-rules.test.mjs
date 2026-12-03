// Unit tests for the booking rules the MCP server and the listing page share
// (src/lib/mcp/booking-rules.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bookingEnd,
  bookingLink,
  formatLocal,
  openingHoursProblems,
  parseClock,
  parseStart,
  quote,
} from "../../src/lib/mcp/booking-rules.ts";

const HOURS = { open: "09:00", close: "19:00", days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };

test("local times are read as Kochi time (IST)", () => {
  assert.equal(parseStart("2026-12-05T10:00")?.toISOString(), "2026-12-05T04:30:00.000Z");
  assert.equal(parseStart("2026-12-05 10:00")?.toISOString(), "2026-12-05T04:30:00.000Z");
  // A date alone starts at the opening time.
  assert.equal(parseStart("2026-12-05", { open: "07:30" })?.toISOString(), "2026-12-05T02:00:00.000Z");
  assert.equal(parseStart("2026-12-05")?.toISOString(), "2026-12-05T03:30:00.000Z");
  // Times with a zone are taken as given.
  assert.equal(parseStart("2026-12-05T10:00:00Z")?.toISOString(), "2026-12-05T10:00:00.000Z");
  assert.equal(parseStart("2026-12-05T10:00+05:30")?.toISOString(), "2026-12-05T04:30:00.000Z");
});

test("impossible dates and garbage are refused", () => {
  assert.equal(parseStart("2026-02-31T10:00"), null);
  assert.equal(parseStart("tomorrow at 10"), null);
  assert.equal(parseStart("2026-12-05T25:00"), null);
});

test("clock strings", () => {
  assert.equal(parseClock("9:00"), "09:00");
  assert.equal(parseClock("7:30 pm"), "19:30");
  assert.equal(parseClock("12 AM"), "00:00");
  assert.equal(parseClock("13 pm"), null);
  assert.equal(parseClock(""), null);
});

test("duration rule matches the database", () => {
  const start = new Date("2026-12-05T04:30:00Z");
  assert.equal(bookingEnd(start, "hourly", 3).toISOString(), "2026-12-05T07:30:00.000Z");
  assert.equal(bookingEnd(start, "daily", 2).toISOString(), "2026-12-07T04:30:00.000Z");
  assert.equal(bookingEnd(start, "monthly", 1).toISOString(), "2027-01-04T04:30:00.000Z");
});

test("opening hours", () => {
  // Saturday 5 Dec 2026, 10:00 to 12:00: fine.
  assert.deepEqual(openingHoursProblems(parseStart("2026-12-05T10:00"), "hourly", 2, HOURS), []);
  // Runs past closing.
  assert.equal(openingHoursProblems(parseStart("2026-12-05T18:00"), "hourly", 2, HOURS).length, 1);
  // Before opening.
  assert.equal(openingHoursProblems(parseStart("2026-12-05T08:00"), "hourly", 1, HOURS).length, 1);
  // Sunday is closed, for hourly and daily.
  assert.match(openingHoursProblems(parseStart("2026-12-06T10:00"), "hourly", 1, HOURS)[0], /closed on Sun/);
  assert.match(openingHoursProblems(parseStart("2026-12-06"), "daily", 1, HOURS)[0], /closed on Sun/);
  // Monthly bookings and spaces without hours are not checked.
  assert.deepEqual(openingHoursProblems(parseStart("2026-12-06"), "monthly", 1, HOURS), []);
  assert.deepEqual(openingHoursProblems(parseStart("2026-12-06T03:00"), "hourly", 1, undefined), []);
});

test("quotes match spacego_create_booking", () => {
  const desk = quote("coworking", { hourly: 150, daily: 600, currency: "INR" }, "daily", 2, 3);
  assert.deepEqual([desk.base, desk.service_fee, desk.total, desk.priced_per_person], [3600, 360, 3960, true]);
  // Halls are hired whole: guests don't multiply the rate.
  const hall = quote("auditorium", { hourly: 5000, currency: "INR" }, "hourly", 3, 200);
  assert.deepEqual([hall.base, hall.service_fee, hall.total, hall.priced_per_person], [15000, 1500, 16500, false]);
  // Monthly is never per person.
  const office = quote("private_office", { monthly: 25000 }, "monthly", 1, 4);
  assert.equal(office.total, 27500);
  // No rate for that duration.
  assert.equal(quote("meeting_room", { hourly: 500 }, "daily", 1, 1), null);
});

test("booking links open the listing with the booking filled in", () => {
  const url = new URL(
    bookingLink({
      origin: "https://spacego.example",
      spaceKey: "infopark-meeting-room",
      start: parseStart("2026-12-05T10:00"),
      duration: "hourly",
      units: 2,
      people: 4,
    })
  );
  assert.equal(url.pathname, "/spaces/infopark-meeting-room");
  assert.equal(url.searchParams.get("date"), "2026-12-05");
  assert.equal(url.searchParams.get("time"), "10:00");
  assert.equal(url.searchParams.get("duration"), "hourly");
  assert.equal(url.searchParams.get("units"), "2");
  assert.equal(url.searchParams.get("people"), "4");
  assert.equal(url.hash, "#book");
});

test("local formatting", () => {
  assert.equal(formatLocal(new Date("2026-12-05T04:30:00Z")), "Sat 5 Dec 2026, 10:00");
});
