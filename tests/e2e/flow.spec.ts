import { expect, test } from "@playwright/test";

/**
 * Full flow with a real member account and database (plan.md Phase 9):
 * login → search → add → Pokédex → edit → delete → showroom.
 * Set E2E_EMAIL and E2E_PASSWORD (never commit them); skipped otherwise.
 */
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.skip(!email || !password, "E2E_EMAIL / E2E_PASSWORD not set");

test("add, edit and delete a card", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-Mail").fill(email!);
  await page.getByLabel("Passwort").fill(password!);
  await page.getByRole("button", { name: /los/i }).click();
  await expect(page).toHaveURL(/\/($|willkommen)/);

  await page.goto("/scanner");
  await page.getByRole("button", { name: "Suchen" }).click();
  await page.getByLabel("Karte suchen").fill("PAF 110");
  await page
    .getByRole("button", { name: /Glutexo/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Hinzufügen" }).click();
  await expect(page.getByText(/hinzugefügt|Anzahl wurde erhöht|habt ihr schon/)).toBeVisible({
    timeout: 20_000,
  });

  await page.goto("/pokedex?q=glutexo");
  await page.locator("article").first().click();
  await page.getByLabel("Notiz").fill("E2E-Test");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText("Gespeichert.")).toBeVisible();
  await page.getByRole("button", { name: "Löschen" }).click();
  await page.getByRole("button", { name: "Wirklich löschen" }).click();
  await expect(page).toHaveURL(/\/pokedex/);

  await page.goto("/showroom");
  await expect(page.getByRole("button", { name: /Pause|Abspielen/ })).toBeVisible();
});
