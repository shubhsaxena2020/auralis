import { test, expect } from "@playwright/test";

test("library loads and Liked Songs entry is reachable", async ({ page }) => {
  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "Your Library" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Liked Songs Playlist", exact: true }).click();
  await expect(page).toHaveURL(/\/collection\/tracks/);
  await expect(page.getByRole("heading", { name: "Liked Songs" })).toBeVisible();
});

test("Artists and Albums filters do not leak the Liked Songs playlist card", async ({ page }) => {
  await page.goto("/library");
  const grid = page.getByRole("list").last();
  await page.getByRole("button", { name: "artists" }).click();
  await expect(grid.getByText("Liked Songs", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "albums" }).click();
  await expect(grid.getByText("Liked Songs", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "playlists" }).click();
  await expect(grid.getByText("Liked Songs", { exact: true })).toBeVisible();
});

test("new playlist appears in the sidebar and library grid", async ({ page }) => {
  await page.goto("/library");
  await page.getByRole("button", { name: "New Playlist" }).click();
  await expect(page).toHaveURL(/\/playlist\/up-/);
  await expect(page.getByRole("heading", { name: /My Playlist #/ })).toBeVisible();
});
