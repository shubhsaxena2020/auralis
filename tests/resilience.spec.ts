import { test, expect } from "@playwright/test";

test("malformed persisted state does not crash the app (regression for a real production incident)", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.addInitScript(() => {
    localStorage.setItem(
      "auralis-library",
      JSON.stringify({
        state: {
          likedTrackIds: null,
          userPlaylists: "broken_string",
          recentlyPlayed: null,
          searchHistory: null,
          savedAlbumIds: null,
          followedArtistIds: null,
          catalogSeedVersion: "broken",
          likedSeedVersion: null,
          catalogTrackIds: "broken",
          recentlyPlayedAt: null,
        },
        version: 0,
      })
    );
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "Your Library" })).toBeVisible();

  expect(errors, `page errors: ${errors.join("\n")}`).toEqual([]);
});

test("a partially-formed playlist record (missing title/coverSeed) does not crash the library page (regression)", async ({ page }) => {
  // Codex C4's final review reproduced a crash here: a playlist entry with
  // only id/trackIds (no title/description/coverSeed) reached cover.ts's
  // hash(), which dereferences `seed.length` on the missing coverSeed.
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.addInitScript(() => {
    localStorage.setItem(
      "auralis-library",
      JSON.stringify({
        state: {
          likedTrackIds: [],
          savedAlbumIds: [],
          followedArtistIds: [],
          userPlaylists: [{ id: "up-bad", trackIds: [], editable: true }],
          recentlyPlayed: [],
          searchHistory: [],
        },
        version: 0,
      })
    );
  });

  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "Your Library" })).toBeVisible();
  await expect(page.getByRole("main").getByText("Untitled playlist")).toBeVisible();
  expect(errors, `page errors: ${errors.join("\n")}`).toEqual([]);
});

test("invalid JSON in localStorage does not crash the app", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.addInitScript(() => {
    localStorage.setItem("auralis-library", "INVALID_JSON{{{");
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});
