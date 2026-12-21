import { expect, test } from "@playwright/test";
import { expectAccessible, trackErrors } from "./helpers";

// Dev-only previews with invented data: the UI of every area without a database.
const PREVIEWS = [
  "/styleguide",
  "/styleguide/pokedex",
  "/styleguide/showroom",
  "/styleguide/trainer",
  "/styleguide/kasse",
];

for (const path of PREVIEWS) {
  test(`${path} renders without errors and is accessible`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectAccessible(page);
    expect(errors).toEqual([]);
  });
}

test("Pokédex filters live in the URL", async ({ page }) => {
  await page.goto("/styleguide/pokedex");
  await page.getByLabel("Suchen").fill("glu");
  await expect(page).toHaveURL(/q=glu/);
  await expect(page.locator("article h3")).toHaveCount(2);
});

test("showroom steps with the keyboard to the champ", async ({ page }) => {
  await page.goto("/styleguide/showroom");
  await page.waitForLoadState("networkidle");
  // pausing proves hydration and stops auto-play, so only the keys move the show
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Abspielen" })).toBeVisible();
  await page.getByRole("button", { name: "Von vorn" }).click();
  await expect(page.locator("p", { hasText: /^Platz 7$/ })).toBeVisible();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
  await expect(page.locator("p", { hasText: /^Champ!$/ })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText(/Ruhmeshallen-Eintrag Nr\. 3/)).toBeVisible();
});

test("team pass flips to the badges", async ({ page }) => {
  await page.goto("/styleguide/trainer");
  await page.getByRole("button", { name: "Orden zeigen" }).click();
  await expect(page.getByText("Erster Fang")).toBeVisible();
});
