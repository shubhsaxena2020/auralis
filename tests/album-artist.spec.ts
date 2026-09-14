import { test, expect } from "@playwright/test";

test("album route loads, plays, and links to its artist", async ({ page }) => {
  await page.goto("/album/al1");
  await expect(page.getByRole("heading", { name: "Low Water" })).toBeVisible();
  await page.getByRole("button", { name: "Play Low Water" }).click();
  await expect(page.getByRole("button", { name: "Pause" }).first()).toBeVisible();

  await page.getByRole("link", { name: "Marlow Vance" }).first().click();
  await expect(page).toHaveURL(/\/artist\/ar1/);
});

test("artist route loads popular tracks and discography", async ({ page }) => {
  await page.goto("/artist/ar1");
  await expect(page.getByRole("heading", { name: "Marlow Vance" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Popular" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Discography" })).toBeVisible();
  await page.getByRole("link", { name: "Wire & Bone 2022" }).click();
  await expect(page).toHaveURL(/\/album\/al2/);
});
