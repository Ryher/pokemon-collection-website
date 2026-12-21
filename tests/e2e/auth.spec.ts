import { expect, test } from "@playwright/test";
import { expectAccessible, trackErrors } from "./helpers";

test.describe("without login (Spec 4.7)", () => {
  test("every page leads to the login", async ({ page }) => {
    for (const path of [
      "/",
      "/pokedex",
      "/scanner",
      "/showroom",
      "/trainer",
      "/kasse",
      "/optionen",
    ]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("API routes answer 401", async ({ request }) => {
    for (const path of ["/api/collection", "/api/kasse", "/api/status", "/api/export"]) {
      const res =
        path === "/api/collection"
          ? await request.post(path, { data: {} })
          : await request.get(path);
      expect(res.status(), path).toBe(401);
    }
  });

  test("the cron needs its secret", async ({ request }) => {
    const res = await request.get("/api/cron/prices");
    expect([401, 503]).toContain(res.status());
  });

  test("login page is accessible and rejects wrong passwords", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/login");
    await expectAccessible(page);
    await page.getByLabel("E-Mail").fill("niemand@example.invalid");
    await page.getByLabel("Passwort").fill("falsches-passwort-123");
    await page.getByRole("button", { name: /los/i }).click();
    await expect(page.getByText(/stimmt nicht|Zu viele Versuche/)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel("E-Mail")).toHaveValue("niemand@example.invalid");
    expect(errors).toEqual([]);
  });
});
