import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Demo mode. The MCP server's booking links open the listing with the booking
// panel filled in (src/lib/mcp/booking-rules.ts bookingLink).

test("a booking link from an AI assistant fills in the booking panel", async ({ page }) => {
  await page.goto("/spaces/space-1?date=2030-03-05&time=10:30&duration=hourly&units=3&people=4&from=ai#book");
  const panel = page.locator("#book");
  await expect(panel.getByText("Filled in from your AI assistant")).toBeVisible();
  await expect(panel.getByLabel("Start date")).toHaveValue("2030-03-05");
  await expect(panel.getByLabel("Start time (Kochi time)")).toHaveValue("10:30");
  await expect(panel.getByLabel("Hours")).toHaveValue("3");
  await expect(panel.getByLabel("People")).toHaveValue("4");
});

test("a plain listing visit shows no AI note", async ({ page }) => {
  await page.goto("/spaces/space-1");
  await expect(page.locator("#book")).toBeVisible();
  await expect(page.getByText("Filled in from your AI assistant")).toHaveCount(0);
});

test("the Book with AI page shows the connector address", async ({ page }) => {
  await page.goto("/ai");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Book a space from your AI assistant");
  await expect(page.getByText(/\/mcp$/).first()).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});

test("the MCP endpoint answers initialize and lists its tools", async ({ request }) => {
  const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" };
  const init = await request.post("/mcp", {
    headers,
    data: { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "e2e", version: "1" } } },
  });
  expect(init.status()).toBe(200);
  expect((await init.json()).result.serverInfo.name).toBe("spacego");
  const list = await request.post("/api/mcp", {
    headers: { ...headers, "mcp-protocol-version": "2025-06-18" },
    data: { jsonrpc: "2.0", id: 2, method: "tools/list" },
  });
  const names = (await list.json()).result.tools.map((t: { name: string }) => t.name).sort();
  expect(names).toEqual(["check_availability", "create_booking_link", "get_quote", "get_space", "search_spaces"]);
});

test("the header's Connect AI button shows the connector address to copy", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Connect AI" }).click();
  const panel = page.getByRole("dialog", { name: "Connect SpaceGo to your AI assistant" });
  await expect(panel.getByText(/\/mcp$/)).toBeVisible();
  await expect(panel.getByRole("button", { name: "Copy connector address" })).toBeVisible();
  const results = await new AxeBuilder({ page }).include("header").withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});
