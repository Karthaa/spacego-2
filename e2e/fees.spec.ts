import { test, expect } from "@playwright/test";

test("fees page shows the brokerage, the worked example and every cancellation policy", async ({ page }) => {
  await page.goto("/fees");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fees, payment and cancellations");
  await expect(page.getByText("brokerage from hosts", { exact: true })).toBeVisible();

  const example = page.getByTestId("fee-example");
  await expect(example).toContainText("₹1,000");
  await expect(example).toContainText("₹100");
  await expect(example).toContainText("₹1,100");

  const table = page.getByRole("table", { name: "Cancellation policies" });
  for (const policy of ["Flexible", "Moderate", "Strict"]) {
    await expect(table.getByRole("rowheader", { name: policy })).toBeVisible();
  }
  await expect(page.getByText("The 10% service fee is always refunded")).toBeVisible();
  await expect(page.getByRole("heading", { name: "For guests" })).toBeVisible();
});

test("footer, terms and the booking panel point to the same terms", async ({ page }) => {
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Fees for hosts" })).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Fees and cancellations" }).click();
  await expect(page).toHaveURL(/\/fees$/);

  await page.goto("/spaces/space-1");
  await expect(page.getByText(/You pay the host the total shown, which includes SpaceGo's 10% service fee/)).toBeVisible();
});
