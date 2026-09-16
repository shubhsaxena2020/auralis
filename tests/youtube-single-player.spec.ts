import { test, expect } from "@playwright/test";

test("YouTube playback keeps at most one iframe when Now Playing opens on desktop and mobile", async ({ page, isMobile }) => {
  await page.goto("/album/ral1");
  await page.getByRole("button", { name: "Play Dear Travelers of the Universe" }).click();
  await expect(page.getByText("Sunburn").first()).toBeVisible();

  if (isMobile) {
    await expect(page.getByRole("button", { name: "Close now playing" })).toBeVisible();
    await page.getByRole("button", { name: "Close now playing" }).click();
    await page.getByRole("button", { name: "Open now playing" }).click();
    await expect(page.getByRole("button", { name: "Close now playing" })).toBeVisible();
  } else {
    await expect(page.getByRole("button", { name: "Close panel" })).toBeVisible();
    await page.getByRole("button", { name: "Expand now playing" }).click();
  }

  await expect.poll(async () => page.locator('iframe[src*="youtube.com"]').count(), { timeout: 15000 }).toBeGreaterThan(0);
  await expect(page.getByRole("slider", { name: "Volume" }).first()).toBeVisible();
  expect(await page.locator('iframe[src*="youtube.com"]').count()).toBeLessThanOrEqual(1);

  if (isMobile) {
    await page.getByRole("button", { name: "Close now playing" }).click();
  } else {
    await page.getByRole("button", { name: "Close panel" }).click();
  }
  expect(await page.locator('iframe[src*="youtube.com"]').count()).toBeLessThanOrEqual(1);
});
