import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile-only checks");
  await page.goto("/");
});

test("bottom navigation and mini player are usable, and full Now Playing opens", async ({ page }) => {
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await page.getByRole("button", { name: "Play Focus" }).click();

  const miniPlayer = page.getByRole("button", { name: "Open now playing" });
  await expect(miniPlayer).toBeVisible();
  await miniPlayer.click();

  await expect(page.getByRole("button", { name: "Close now playing" })).toBeVisible();
  await expect(page.getByText("Low Water").first()).toBeVisible();
});

test("Queue tab is reachable from the mobile Now Playing sheet", async ({ page }) => {
  await page.getByRole("button", { name: "Play Focus" }).click();
  await page.getByRole("button", { name: "Open now playing" }).click();
  await page.getByRole("button", { name: "Queue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Next from queue" })).toBeVisible();
});

test("no horizontal overflow on home, search, or a playlist page", async ({ page }) => {
  for (const path of ["/", "/search", "/playlist/pl1"]) {
    await page.goto(path);
    const [scrollWidth, clientWidth] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(scrollWidth, `overflow on ${path}`).toBeLessThanOrEqual(clientWidth + 1);
  }
});
