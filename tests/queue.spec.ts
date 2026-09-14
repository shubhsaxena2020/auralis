import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("queue panel opens and shows upcoming context tracks", async ({ page, isMobile }) => {
  test.skip(isMobile, "opened via the desktop PlayerBar's Queue button; mobile access is covered in mobile.spec.ts");
  await page.getByRole("button", { name: "Play Focus" }).click();
  await page.getByRole("button", { name: "Queue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Next from queue" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Slow Static/ })).toBeVisible();
});

test("queue panel still shows upcoming tracks when shuffle is on (regression)", async ({ page, isMobile }) => {
  test.skip(isMobile, "shuffle is a desktop transport control — not exposed on mobile yet");
  await page.getByRole("button", { name: "Play Focus" }).click();
  await page.getByRole("button", { name: "Shuffle" }).click();
  await page.getByRole("button", { name: "Queue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Next from queue" })).toBeVisible();
  await expect(page.getByText("Queue is empty.")).toHaveCount(0);
});

test("manually queued track plays next, then playlist resumes after (regression)", async ({ page }) => {
  await page.getByRole("button", { name: "Play Focus" }).click();

  // Client-side navigation to another album, so playback (never persisted)
  // survives the route change the way it would for a real user.
  await page.getByRole("link", { name: "Search" }).click();
  await page.getByRole("searchbox").fill("Cascade Theory");
  await page.getByRole("link", { name: "Cascade Theory 2025" }).click();
  await expect(page).toHaveURL(/\/album\/al3/);

  const row = page.getByRole("button", { name: /Drift Cipher/ });
  await row.getByRole("button", { name: "More options" }).click();
  await page.getByRole("menuitem", { name: "Add to queue" }).click();

  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Drift Cipher").first()).toBeVisible();

  // Manual queue is now empty; Next should resume the original Focus
  // playlist from its bookmark (still "Low Water", the manual detour never
  // moved it) — the next context track is "Slow Static", not a dead stop.
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("button", { name: "Pause" }).first()).toBeVisible();
  await expect(page.getByTestId("now-playing-title")).toHaveText("Slow Static");
});
