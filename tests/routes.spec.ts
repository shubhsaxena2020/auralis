import { test, expect } from "@playwright/test";

for (const path of ["/album/al1", "/artist/ar1", "/playlist/pl1", "/collection/tracks", "/collection/songs", "/settings"]) {
  test(`direct navigation and hard refresh both work for ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));

    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(400);
    await page.reload();
    expect(errors, `page errors on ${path}: ${errors.join("\n")}`).toEqual([]);
  });
}

test("unknown entity ids render a graceful fallback instead of crashing", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/album/not-a-real-id");
  await expect(page.getByText(/isn.t available/)).toBeVisible();
  expect(errors).toEqual([]);
});
