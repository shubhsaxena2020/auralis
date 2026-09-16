import { test, expect } from "@playwright/test";

test("all songs is a first-class catalog surface and the reference snapshot is not advertised", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "Reference Liked Songs" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Quick Access" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Jump Back In" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recently Added" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Auralis Originals" })).toBeVisible();

  if (page.viewportSize()?.width && page.viewportSize()!.width < 768) await page.getByRole("link", { name: "Library" }).click();
  await expect(page.getByRole("link", { name: "All Songs" })).toBeVisible();

  await page.getByRole("link", { name: "All Songs" }).click();
  await expect(page).toHaveURL(/\/collection\/songs/);
  await expect(page.getByRole("heading", { name: "All Songs" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Sunburn/ })).toBeVisible();
});

test("the archived reference snapshot remains directly reachable but redirects to Liked Songs", async ({ page }) => {
  await page.goto("/playlist/reference-liked-songs");
  await expect(page).toHaveURL(/\/collection\/tracks/);
  await expect(page.getByRole("heading", { name: "Liked Songs" })).toBeVisible();
});

test("search history records completed queries, not debounced keystrokes", async ({ page }) => {
  await page.goto("/search");
  const box = page.getByRole("searchbox");
  await box.fill("Marlow");
  await page.waitForTimeout(400);

  const historyAfterTyping = await page.evaluate(() => {
    const raw = localStorage.getItem("auralis-library");
    return raw ? JSON.parse(raw).state?.searchHistory : undefined;
  });
  expect(historyAfterTyping ?? []).toEqual([]);

  await box.press("Enter");
  await expect.poll(async () => {
    const raw = await page.evaluate(() => localStorage.getItem("auralis-library"));
    return raw ? JSON.parse(raw).state?.searchHistory ?? [] : [];
  }).toContain("Marlow");
});

test("Unicode search matches the catalog title without changing scripts", async ({ page }) => {
  await page.goto("/search");
  const box = page.getByRole("searchbox");
  await box.fill("Базовый минимум");
  await expect(page.getByText("Базовый минимум", { exact: true }).first()).toBeVisible();
});

test("ASCII transliteration search matches the Cyrillic catalog title", async ({ page }) => {
  await page.goto("/search");
  const box = page.getByRole("searchbox");
  await box.fill("Bazovyi minimum");
  await expect(page.getByText("Базовый минимум", { exact: true }).first()).toBeVisible();
});

test("versioned liked seeds are deduplicated and do not restore a later unlike", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "auralis-library",
      JSON.stringify({
        state: { catalogSeedVersion: 0, likedSeedVersion: 0, likedTrackIds: ["rt1", "rt1"], recentlyPlayed: [], searchHistory: [] },
        version: 0,
      })
    );
  });
  await page.goto("/collection/tracks");
  await expect(page.getByRole("button", { name: /Sunburn/ }).getByRole("button", { name: "Unlike" })).toBeVisible();

  await expect.poll(async () => {
    const raw = await page.evaluate(() => localStorage.getItem("auralis-library"));
    return raw ? JSON.parse(raw).state?.catalogSeedVersion ?? 0 : 0;
  }).toBe(1);
  const seededState = await page.evaluate(() => JSON.parse(localStorage.getItem("auralis-library") ?? "{}").state);
  expect(seededState.catalogSeedVersion).toBe(1);
  expect(seededState.likedSeedVersion).toBe(1);
  expect(new Set(seededState.likedTrackIds).size).toBe(seededState.likedTrackIds.length);

  await page.getByRole("button", { name: /Sunburn/ }).getByRole("button", { name: "Unlike" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /Sunburn/ }).getByRole("button", { name: "Like" })).toBeVisible();
});


test("new playlist opens immediately and its track menu can add to a user playlist", async ({ page }) => {
  await page.goto("/library");
  await page.getByRole("button", { name: "New Playlist" }).click();
  await expect(page).toHaveURL(/\/playlist\/up-/);
  await expect(page.getByRole("heading", { name: /My Playlist #/ })).toBeVisible();

  await page.getByRole("link", { name: "Search" }).click();
  await page.getByRole("searchbox").fill("Low Water");
  const row = page.getByRole("button", { name: /Low Water/ }).first();
  await row.getByRole("button", { name: "More options" }).click();
  await page.getByRole("menuitem", { name: "Add to playlist" }).click();
  await expect(page.getByRole("dialog", { name: "Add to playlist" })).toBeVisible();
  await page.getByRole("dialog", { name: "Add to playlist" }).getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("dialog", { name: "Add to playlist" }).getByText("Already in this playlist")).toBeVisible();
});

test("editable playlists reorder tracks with native drag and drop", async ({ page }) => {
  await page.goto("/library");
  await page.getByRole("button", { name: "New Playlist" }).click();
  await page.getByRole("button", { name: "Add songs" }).click();
  const picker = page.getByRole("dialog", { name: "Add songs to playlist" });
  await picker.getByRole("textbox", { name: "Search songs to add" }).fill("Low Water");
  await picker.getByRole("button", { name: "Add", exact: true }).click();
  await picker.getByRole("textbox", { name: "Search songs to add" }).fill("Ferry Line");
  await picker.getByRole("button", { name: "Add", exact: true }).click();
  await picker.getByRole("button", { name: "Close" }).click();

  const lowWater = page.getByRole("button", { name: /Low Water/ }).first();
  const ferryLine = page.getByRole("button", { name: /Ferry Line/ }).first();
  await lowWater.dragTo(ferryLine);
  await expect.poll(async () => {
    const raw = await page.evaluate(() => localStorage.getItem("auralis-library"));
    const state = raw ? JSON.parse(raw).state : undefined;
    return state?.userPlaylists?.[0]?.trackIds ?? [];
  }).toEqual(["al1-t2", "al1-t1"]);
});
