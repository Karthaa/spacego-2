// Unit tests for directory listings ("Not on SpaceGo yet", src/lib/directory.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  directoryDescription,
  directorySource,
  isDirectoryListing,
  shortPlace,
  venueNoun,
} from "../../src/lib/directory.ts";

const description = [
  "Anaarworx is a coworking space in Kochi (Kakkanad).",
  "It isn't on SpaceGo yet, so you can't book it here.",
  "Details from: https://cofynd.com/coworking/kochi",
].join("\n\n");

test("only listings marked is_demo are directory listings", () => {
  assert.equal(isDirectoryListing({ is_demo: true }), true);
  assert.equal(isDirectoryListing({ is_demo: false }), false);
  assert.equal(isDirectoryListing({}), false);
});

test("the source link is read from the last line and removed from the text", () => {
  assert.deepEqual(directorySource({ description }), {
    url: "https://cofynd.com/coworking/kochi",
    host: "cofynd.com",
  });
  assert.equal(
    directoryDescription({ description }),
    "Anaarworx is a coworking space in Kochi (Kakkanad).\n\nIt isn't on SpaceGo yet, so you can't book it here."
  );
});

test("only https sources become links", () => {
  assert.equal(directorySource({ description: "Details from: http://example.com/x" }), null);
  assert.equal(directorySource({ description: "Details from: javascript:alert(1)" }), null);
  assert.equal(directorySource({ description: "No source here" }), null);
  assert.equal(directorySource({ description: "Details from: https://www.regus.com/en/in/11389" }).host, "regus.com");
});

test("the short place shows the area only when the listing makes it public", () => {
  const location = { city: "Kochi", country: "India", landmark: "Kakkanad", address: "Kakkanad" };
  assert.equal(shortPlace({ location: { ...location, address_visibility: "exact" } }), "Kakkanad, Kochi");
  assert.equal(shortPlace({ location: { ...location, address_visibility: "approximate" } }), "Kochi, India");
  assert.equal(shortPlace({ location }), "Kochi, India");
});

test("venue nouns read naturally in a sentence", () => {
  assert.equal(venueNoun("coworking"), "coworking space");
  assert.equal(venueNoun("parking"), "car park");
  assert.equal(venueNoun("unknown"), "space");
});

test("mixByType takes one of each type in turn", async () => {
  const { mixByType } = await import("../../src/lib/directory.ts");
  const spaces = [
    { id: "a1", category: "auditorium" },
    { id: "a2", category: "auditorium" },
    { id: "a3", category: "auditorium" },
    { id: "c1", category: "coworking" },
    { id: "c2", category: "coworking" },
    { id: "p1", category: "parking" },
  ];
  const order = ["coworking", "auditorium", "parking"];
  assert.deepEqual(mixByType(spaces, order, 4).map((s) => s.id), ["c1", "a1", "p1", "c2"]);
  assert.deepEqual(mixByType(spaces, order, 10).map((s) => s.id), ["c1", "a1", "p1", "c2", "a2", "a3"]);
  assert.deepEqual(mixByType([], order, 4), []);
});
