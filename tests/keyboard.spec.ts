import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("space toggles playback outside of text inputs", async ({ page }) => {
  await page.getByRole("button", { name: "Play Focus" }).click();
  await expect(page.getByRole("button", { name: "Pause" }).first()).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Play" }).first()).toBeVisible();
});

test("space inside the search input types a space instead of toggling playback", async ({ page }) => {
  await page.getByRole("button", { name: "Play Focus" }).click();
  // Client-side navigation, so in-memory playback state survives the route
  // change the way it would for a real user (a full page.goto would reload
  // the app and reset the player, which isn't persisted).
  await page.getByRole("link", { name: "Search" }).click();
  const box = page.getByRole("searchbox");
  await box.click();
  await box.pressSequentially("Nine Rivers");
  await expect(box).toHaveValue("Nine Rivers");
  await expect(page.getByRole("button", { name: "Pause" }).first()).toBeVisible();
});

test("the shortcuts help overlay opens on ? and closes on Escape", async ({ page, isMobile }) => {
  test.skip(isMobile, "'?' is a desktop keyboard shortcut; touch devices have no physical/software key to press it");
  // A fresh page load has no real focus target yet, which can make
  // keyboard.press events unreliable; a body click establishes it, matching
  // how a real user's first interaction would.
  await page.locator("body").click();
  await page.keyboard.press("?");
  await expect(page.getByRole("heading", { name: "Keyboard shortcuts" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Keyboard shortcuts" })).toBeHidden();
});

test("Escape closes a TrackRow context menu (regression)", async ({ page }) => {
  await page.goto("/album/al1");
  const row = page.getByRole("button", { name: /Low Water Marlow Vance/ });
  await row.getByRole("button", { name: "More options" }).click();
  await expect(page.getByRole("menuitem", { name: "Add to queue" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem", { name: "Add to queue" })).toBeHidden();
});
