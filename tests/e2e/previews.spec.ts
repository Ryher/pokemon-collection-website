import { expect, test } from "@playwright/test";
import { expectAccessible, trackErrors } from "./helpers";

// Dev-only previews with invented data: the UI of every area without a database.
const PREVIEWS = [
  "/styleguide",
  "/styleguide/menu",
  "/styleguide/pokedex",
  "/styleguide/karte",
  "/styleguide/showroom",
  "/styleguide/trainer",
  "/styleguide/kasse",
  "/styleguide/optionen",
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

test("option rows change with click and arrow keys", async ({ page }) => {
  await page.goto("/styleguide/optionen");
  await page.waitForLoadState("networkidle");
  const speed = page.getByRole("radiogroup", { name: "Texttempo" });
  await speed.getByRole("radio", { name: "Schnell" }).click();
  await expect(speed.getByRole("radio", { name: "Schnell" })).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(speed.getByRole("radio", { name: "Sofort" })).toBeChecked();
  await expect(speed.getByRole("radio", { name: "Sofort" })).toBeFocused();
  // kept on this device
  await page.reload();
  await expect(speed.getByRole("radio", { name: "Sofort" })).toBeChecked();
});

test("the Pokédex opens with the ball only when coming from the menu", async ({ page }) => {
  await page.goto("/styleguide");
  await page.evaluate(() => sessionStorage.setItem("pokescan:dex-intro", "1"));
  await page.goto("/styleguide/pokedex");
  const ball = page.locator("[class*=DexIntro][class*=intro]");
  await expect(ball).toHaveCount(1);
  await expect(ball).toBeHidden(); // slid away
  await page.reload();
  await expect(page.locator("article").first()).toBeVisible();
  await expect(ball).toHaveCount(0);
});

for (const path of [...PREVIEWS, "/login"]) {
  test(`${path} does not scroll sideways`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 740 });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const extra = await page.evaluate(() => {
      const main = document.querySelector("main")!;
      return main.scrollWidth - main.clientWidth;
    });
    expect(extra).toBe(0);
  });
}
