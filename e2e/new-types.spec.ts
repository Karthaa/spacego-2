import { test, expect } from "@playwright/test";

// Demo mode (no Supabase env). demo-kochi-9 (parking) and demo-kochi-10
// (auditorium) are real Kochi places shown as directory listings ("Not on
// SpaceGo yet", is_demo). demo-kochi-11 (hall) and demo-kochi-12 (car park)
// are made-up sample listings with prices.

test("home shows tiles for every type, including Parking and Auditoriums", async ({ page }) => {
  await page.goto("/");
  const browse = page.locator("section", { has: page.locator("#browse-heading") });
  await expect(browse.getByRole("link")).toHaveCount(1 + 8); // "All spaces" + 8 types
  // Each type tile shows SpaceGo's floor plan for that type, not a stock photo.
  const tiles = [
    ["Auditoriums", "auditorium"],
    ["Parking", "parking"],
  ] as const;
  for (const [label, id] of tiles) {
    const tile = browse.getByRole("link", { name: new RegExp(`^${label}`) });
    await expect(tile).toHaveAttribute("href", `/spaces?category=${id}`);
    await expect(tile.locator("svg.sg-plan")).toHaveCount(1);
    await expect(tile.locator("img")).toHaveCount(0);
  }
});

test("parking filter on /spaces shows the directory car park as Not on SpaceGo yet", async ({ page }) => {
  await page.goto("/spaces");
  await page.getByRole("button", { name: "Parking", exact: true }).click();
  const card = page.locator("article", { hasText: "Vyttila Mobility Hub parking" });
  await expect(card).toBeVisible();
  await expect(card.getByText("Not on SpaceGo yet", { exact: true })).toBeVisible();
  await expect(card.getByText("Parking", { exact: true })).toBeVisible();
  await expect(card.getByText("Vyttila, Kochi")).toBeVisible();
  await expect(card.getByText(/₹/)).toHaveCount(0);
  await expect(page.locator("article", { hasText: "Ernakulam Town Hall" })).toHaveCount(0);
});

test("auditorium filter works on /discover", async ({ page }) => {
  await page.goto("/discover?lat=9.98160&lng=76.29990&near=Kochi&cat=auditorium");
  await page.waitForLoadState("networkidle");
  const card = page.locator("article", { hasText: "Ernakulam Town Hall" });
  await expect(card).toBeVisible();
  await expect(card.getByText("Not on SpaceGo yet", { exact: true })).toBeVisible();
  await expect(page.locator("article", { hasText: "Vyttila Mobility Hub parking" })).toHaveCount(0);
});

test("a directory listing can't be booked: no prices, no form, an Ask button instead", async ({ page }) => {
  await page.goto("/spaces/demo-kochi-10");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ernakulam Town Hall");
  await expect(page.getByRole("note").filter({ hasText: "Not on SpaceGo yet." })).toContainText(
    "This is a real auditorium in Kochi, but it can't be booked here yet."
  );
  const main = page.locator("main");
  await expect(main.getByText(/₹/)).toHaveCount(0);
  await expect(main.getByRole("button", { name: /Book now|Request to book|Send request/ })).toHaveCount(0);
  await expect(main.getByText(/Reviewed by SpaceGo|SpaceGo Ready|SpaceGo Pro|New listing/)).toHaveCount(0);
  await expect(main.getByRole("heading", { name: /What SpaceGo checked|Reviews|Opening hours|Hosted by/i })).toHaveCount(0);
  await expect(main.getByRole("link", { name: /Where these details come from \(openstreetmap\.org\)/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.openstreetmap\.org\//
  );

  await page.getByRole("complementary").getByRole("button", { name: "Ask SpaceGo for this space" }).click();
  const dialog = page.getByRole("dialog", { name: "Ask SpaceGo for this space" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel("City or area")).toHaveValue("Ernakulam North");
  await expect(dialog.getByRole("textbox", { name: /Requirements/ })).toHaveValue(/Please bring Ernakulam Town Hall/);
});

test("directory listing pages are kept out of search results", async ({ page }) => {
  await page.goto("/spaces/demo-kochi-10");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.goto("/spaces/space-1");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test("parking capacity reads as vehicles", async ({ page }) => {
  await page.goto("/spaces/demo-kochi-12");
  await expect(page.getByText("Up to 120 vehicles")).toBeVisible();
  await expect(page.getByLabel("Vehicles")).toBeVisible();
});

test("a regular listing is not marked as a directory listing", async ({ page }) => {
  await page.goto("/spaces/space-1");
  await expect(page.getByText("Not on SpaceGo yet")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ask SpaceGo for this space" })).toHaveCount(0);
});

test("footer links to the new types, and the local build has no test-site banner", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer.getByRole("link", { name: "Auditoriums" })).toHaveAttribute("href", "/spaces?category=auditorium");
  await expect(footer.getByRole("link", { name: "Parking" })).toHaveAttribute("href", "/spaces?category=parking");
  await expect(page.getByText("Demo site with sample listings")).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

// Prices match the database rule (spacego_create_booking): halls and event
// venues are hired whole; parking is per vehicle; desks are per person.
function totalRow(page: import("@playwright/test").Page) {
  return page.locator("dl div", { hasText: "Estimated total" }).locator("dd");
}

test("a hall is priced for the whole venue, whatever the guest count", async ({ page }) => {
  await page.goto("/spaces/demo-kochi-11"); // Kadavanthra Sample Hall: 25,000 a day
  await expect(page.getByText("/ day, whole venue").first()).toBeVisible();
  await page.getByRole("spinbutton", { name: "Guests" }).fill("200");
  await expect(page.getByText(/× 1 day, whole venue/)).toBeVisible();
  await expect(totalRow(page)).toHaveText("₹27,500"); // 25,000 + 10% fee, not x 200
});

test("parking is priced per vehicle", async ({ page }) => {
  await page.goto("/spaces/demo-kochi-12"); // Kaloor Sample Car Park: 20 an hour
  await page.getByLabel("Booking length").selectOption("hourly");
  await page.getByRole("spinbutton", { name: "Hours" }).fill("3");
  await page.getByRole("spinbutton", { name: "Vehicles" }).fill("2");
  await expect(page.getByText(/× 3 hours × 2 vehicles/)).toBeVisible();
  await expect(totalRow(page)).toHaveText("₹132"); // 20 x 3 x 2 = 120, + 12 fee
});

test("home shows bookable spaces first, then real venues by type with counts", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Spaces you can book" })).toBeVisible();
  const venues = page.locator("section", { has: page.getByRole("heading", { level: 2, name: "Find the right venue" }) });
  await expect(venues.getByRole("button", { name: /^All types 2$/ })).toHaveAttribute("aria-pressed", "true");
  await venues.getByRole("button", { name: /^Auditoriums 1$/ }).click();
  await expect(venues.locator("article")).toHaveCount(1);
  await expect(venues.locator("article", { hasText: "Ernakulam Town Hall" })).toBeVisible();
  await expect(venues.getByRole("link", { name: "See all 1" })).toHaveAttribute("href", "/spaces?category=auditorium");

  const browse = page.locator("section", { has: page.locator("#browse-heading") });
  await expect(browse.getByRole("link", { name: /^Parking/ })).toContainText(/\d+ places?/);
});

test("directory venues show a floor plan, never a photo that could pass for the place", async ({ page }) => {
  await page.goto("/spaces");
  const card = page.locator("article", { hasText: "Ernakulam Town Hall" });
  await expect(card.locator("svg.sg-plan")).toHaveCount(1);
  await expect(card.locator("img")).toHaveCount(0);

  await page.goto("/spaces/demo-kochi-10");
  await expect(page.locator("main svg.sg-plan").first()).toBeVisible();
  await expect(page.getByText("illustrative", { exact: false })).toHaveCount(0);
});
