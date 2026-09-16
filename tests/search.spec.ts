import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/search");
});

test("no-results state renders cleanly with no stray characters", async ({ page }) => {
  const box = page.getByRole("searchbox");
  await box.fill("xyznotfound12345");
  const status = page.getByText(/No results found/);
  await expect(status).toBeVisible();
  // Regression: a `results && (0 || 0 || 0 || 0)` truthiness bug used to
  // render a literal "0" text node next to the search box.
  const strayZero = page.locator("body").getByText(/^0$/, { exact: true });
  await expect(strayZero).toHaveCount(0);
});

test("typing an artist name surfaces their tracks and albums, not just the artist", async ({ page }) => {
  const box = page.getByRole("searchbox");
  await box.fill("Marlow");
  await expect(page.getByRole("heading", { name: "Songs" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Albums" })).toBeVisible();
  await expect(page.getByText("Low Water", { exact: true }).first()).toBeVisible();
});

test("clear button empties the query and returns to browse state", async ({ page }) => {
  const box = page.getByRole("searchbox");
  await box.fill("Nine Rivers");
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(box).toHaveValue("");
  await expect(page.getByRole("heading", { name: "Explore the local catalog" })).toBeVisible();
});

test("rapid changing queries do not leave stale results", async ({ page }) => {
  const box = page.getByRole("searchbox");
  await box.fill("Marlow");
  await box.fill("Nine Rivers");
  await page.waitForTimeout(400);
  await expect(page.getByText("Cascade Theory").first()).toBeVisible();
  await expect(page.getByText("Low Water", { exact: true })).toHaveCount(0);
});
