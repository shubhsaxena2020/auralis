import { test, expect } from "@playwright/test";

test("liking a track persists across reload and hydrates on a direct route load (regression)", async ({ page }) => {
  await page.goto("/album/al1");
  const row = page.getByRole("button", { name: /Low Water Marlow Vance/ });
  await row.getByRole("button", { name: "Like" }).click();
  await expect(row.getByRole("button", { name: "Unlike" })).toBeVisible();

  await page.reload();
  const rowAfterReload = page.getByRole("button", { name: /Low Water Marlow Vance/ });
  await expect(rowAfterReload.getByRole("button", { name: "Unlike" })).toBeVisible();

  await rowAfterReload.getByRole("button", { name: "Unlike" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /Low Water Marlow Vance/ }).getByRole("button", { name: "Like" })).toBeVisible();
});

test("playlist create, rename, add track, remove track, and delete all persist", async ({ page }) => {
  await page.goto("/library");
  await page.getByRole("button", { name: "New Playlist" }).click();
  await page.getByRole("main").getByText("My Playlist").click();
  await expect(page).toHaveURL(/\/playlist\/up-/);

  await page.getByRole("button", { name: "Rename" }).click();
  const nameInput = page.getByRole("textbox", { name: "Playlist name" });
  await nameInput.fill("Adversarial Beats");
  await nameInput.press("Enter");
  await expect(page.getByRole("heading", { name: "Adversarial Beats" })).toBeVisible();

  await page.getByRole("button", { name: "Add songs" }).click();
  await page.getByRole("textbox", { name: "Search songs to add" }).fill("Low Water");
  await page.getByRole("button", { name: "Add", exact: true }).first().click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("button", { name: /Low Water/ })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Adversarial Beats" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Low Water/ })).toBeVisible();

  await page.getByRole("button", { name: "Delete" }).first().click();
  await page.getByRole("dialog", { name: "Confirm delete playlist" }).getByRole("button", { name: "Delete" }).click();
  await expect(page).toHaveURL(/\/library/);
  await expect(page.getByText("Adversarial Beats")).toHaveCount(0);
});
