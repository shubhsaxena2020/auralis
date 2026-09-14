import { test, expect } from "@playwright/test";

test("home loads with no console errors and no horizontal overflow", async ({ page, isMobile }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const [scrollWidth, clientWidth] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1);

  if (isMobile) {
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Main navigation" })).toBeHidden();
  } else {
    await expect(page.getByRole("complementary", { name: "Main navigation" })).toBeVisible();
  }

  expect(errors, `console/page errors: ${errors.join("\n")}`).toEqual([]);
});

test("home shelves are populated and navigable", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Made for You" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Popular Right Now" })).toBeVisible();
  await page.getByRole("link", { name: "Marlow Vance Indie Folk" }).click();
  await expect(page).toHaveURL(/\/artist\/ar1/);
});
