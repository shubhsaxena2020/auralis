import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("play starts audio and progress advances, pause halts it", async ({ page, isMobile }) => {
  await page.getByRole("button", { name: "Play Focus" }).click();
  await expect(page.getByRole("button", { name: "Pause" }).first()).toBeVisible();

  if (isMobile) {
    // The mobile mini player has no seek slider (a known, documented gap —
    // see README); confirm play/pause state instead of scrub position.
    await page.getByRole("button", { name: "Pause" }).first().click();
    await expect(page.getByRole("button", { name: "Play" }).first()).toBeVisible();
    return;
  }

  const seek = page.getByRole("slider", { name: "Seek" });
  await expect
    .poll(async () => Number(await seek.getAttribute("value")), { timeout: 5000 })
    .toBeGreaterThan(0);

  await page.getByRole("button", { name: "Pause" }).first().click();
  await expect(page.getByRole("button", { name: "Play" }).first()).toBeVisible();
  const pausedAt = Number(await seek.getAttribute("value"));
  await page.waitForTimeout(600);
  expect(Number(await seek.getAttribute("value"))).toBe(pausedAt);
});

test("next changes track", async ({ page }) => {
  await page.getByRole("button", { name: "Play Focus" }).click();
  const nowPlaying = page.locator("text=Marlow Vance").first();
  await expect(nowPlaying).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Slow Static").first()).toBeVisible();
});

test("previous steps back through history", async ({ page, isMobile }) => {
  test.skip(isMobile, "the mini player has no Previous control — full transport lives in the desktop bar");
  await page.getByRole("button", { name: "Play Focus" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Slow Static").first()).toBeVisible();

  await page.getByRole("button", { name: "Previous" }).click();
  // At <3s of progress, Previous steps back in history rather than restarting.
  await expect(page.getByText("Low Water").first()).toBeVisible();
});

test("shuffle does not break track progression (regression)", async ({ page, isMobile }) => {
  test.skip(isMobile, "shuffle is a desktop transport control — not exposed on mobile yet");
  await page.getByRole("button", { name: "Play Focus" }).click();
  await page.getByRole("button", { name: "Shuffle" }).click();
  await expect(page.getByRole("button", { name: "Shuffle" })).toHaveAttribute("aria-pressed", "true");

  const nowPlayingTitle = page.getByTestId("now-playing-title");
  const titles = new Set<string>([(await nowPlayingTitle.textContent()) ?? ""]);

  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("button", { name: "Pause" }).first()).toBeVisible();
    titles.add((await nowPlayingTitle.textContent()) ?? "");
  }

  // Five distinct Focus-playlist tracks: real progression should visit more
  // than just the starting track, proving next() didn't stall in place.
  expect(titles.size).toBeGreaterThan(1);
});

test("repeat cycles through off, context, and one", async ({ page, isMobile }) => {
  test.skip(isMobile, "repeat is a desktop transport control — not exposed on mobile yet");
  await page.getByRole("button", { name: "Play Focus" }).click();
  const repeat = page.getByRole("button", { name: /^Repeat:/ });
  await expect(repeat).toHaveAccessibleName("Repeat: off");
  await repeat.click();
  await expect(repeat).toHaveAccessibleName("Repeat: context");
  await repeat.click();
  await expect(repeat).toHaveAccessibleName("Repeat: one");
  await repeat.click();
  await expect(repeat).toHaveAccessibleName("Repeat: off");
});

test("mute and unmute from zero volume restores audible sound (regression)", async ({ page, isMobile }) => {
  test.skip(isMobile, "volume is a desktop transport control — not exposed on mobile yet");
  await page.getByRole("button", { name: "Play Focus" }).click();
  const volume = page.getByRole("slider", { name: "Volume" });
  await volume.fill("0");
  await expect(page.getByRole("button", { name: "Unmute" })).toBeVisible();
  await page.getByRole("button", { name: "Unmute" }).click();
  await expect(page.getByRole("button", { name: "Mute" })).toBeVisible();
  expect(Number(await volume.getAttribute("value"))).toBeGreaterThan(0);
});
