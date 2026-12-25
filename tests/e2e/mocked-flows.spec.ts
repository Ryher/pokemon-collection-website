import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { trackErrors } from "./helpers";

/**
 * Whole UI flows on the dev previews with mocked API answers: what happens after the server
 * replied (or did not). No database, no AI, no Tricount involved.
 */
const candidate = (id: string, name: string, variants: string[]) => ({
  lang: "ja",
  id,
  name,
  localId: id.split("-")[1],
  setId: "SV2a",
  setName: "151",
  setTotal: 165,
  releaseDate: null,
  imageUrl: null,
  variants,
  score: 16,
});

const none = { avg30: null, avg7: null, avg1: null, trend: null, low: null };

async function mockScanner(page: Page) {
  await page.route("**/api/status", (r) => r.fulfill({ status: 401, json: {} }));
  await page.route("**/api/kasse/expenses", (r) => r.fulfill({ json: { expenses: [] } }));
  const holo = candidate("SV2a-201", "Holo-Karte", ["holo"]);
  const normal = candidate("SV2a-001", "Normale Karte", ["normal", "reverse"]);
  const answers = [{ hits: [holo] }, { hits: [] }, { hits: [normal] }];
  await page.route("**/api/cards/ja/**", (r) =>
    r.fulfill({
      json: {
        card: {
          ...(r.request().url().includes(holo.id) ? holo : normal),
          owned: 0,
          wishlisted: false,
          prices: { standard: none, reverse: none, updated: null },
        },
      },
    }),
  );
  let n = 0;
  await page.route("**/api/scan/vision", (r) =>
    r.fulfill({ json: { stage: "vision", ...answers[n++ % answers.length] } }),
  );
}

/** Japanese cards go straight to the (mocked) AI, so no OCR download is needed. */
async function scanSeries(page: Page) {
  const buffer = await sharp({
    create: { width: 63, height: 88, channels: 3, background: "#4080c0" },
  })
    .png()
    .toBuffer();
  await page.goto("/styleguide/scanner");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Sprache").selectOption("ja");
  await page.getByRole("radio", { name: "Serie" }).click();
  for (let i = 1; i <= 3; i++) {
    await page
      .locator('input[type="file"]')
      .setInputFiles({ name: "k.png", mimeType: "image/png", buffer });
    await expect(page.getByText(new RegExp(`^${i} gescannt`))).toBeVisible();
  }
  await expect(page.getByText("3 gescannt · 2 bereit")).toBeVisible();
  await page.getByRole("button", { name: "Fertig" }).click();
}

test("series: saved cards leave the list, unrecognized ones stay, closing adds nothing twice", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await mockScanner(page);
  const sent: { items: { cardId: string; variant: string }[] }[] = [];
  await page.route("**/api/collection/batch", (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill({ status: 201, json: { added: 2, totalValueEur: 12.5, badges: [] } });
  });
  await scanSeries(page);
  await page.getByRole("button", { name: "Alle hinzufügen (2)" }).click();
  await expect(page.getByText(/1 weitere Karte ist noch in der/)).toBeVisible();
  // a holo-only card must not be stored as "normal"
  expect(sent[0].items.map((i) => [i.cardId, i.variant])).toEqual([
    ["SV2a-201", "holo"],
    ["SV2a-001", "normal"],
  ]);

  await page.getByRole("button", { name: "Schließen" }).click();
  await expect(page.getByText("1 gescannt · 0 bereit")).toBeVisible();
  await page.getByRole("button", { name: "Fertig" }).click();
  await expect(page.getByRole("button", { name: "Alle hinzufügen (0)" })).toBeDisabled();
  expect(sent).toHaveLength(1);
  expect(errors).toEqual([]);
});

test("series: without connection nothing is lost and the button works again", async ({ page }) => {
  await mockScanner(page);
  await page.route("**/api/collection/batch", (r) => r.abort());
  await scanSeries(page);
  const add = page.getByRole("button", { name: "Alle hinzufügen (2)" });
  await add.click();
  await expect(page.getByText(/Keine Verbindung/)).toBeVisible();
  await expect(add).toBeEnabled();
});

test("purse: a queued expense clears the form, so it is not entered twice", async ({ page }) => {
  await page.route("**/api/kasse/expenses", (r) => r.fulfill({ status: 202, json: {} }));
  await page.route("**/api/kasse", (r) => r.abort());
  await page.goto("/styleguide/kasse");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Titel").fill("Display");
  await page.getByLabel("Betrag (€)").fill("159,99");
  await page.getByRole("button", { name: "In Tricount eintragen" }).click();
  await expect(page.getByLabel("Titel")).toHaveValue("");
  await expect(page.getByLabel("Betrag (€)")).toHaveValue("");
});

test("login explains an expired mail link", async ({ page }) => {
  await page.goto("/login?fehler=link");
  await expect(page.getByText(/Der Link aus der E-Mail ist abgelaufen/)).toBeVisible();
});

test("showroom: 'Abspielen' at the end starts again, Space presses the focused button", async ({
  page,
}) => {
  await page.goto("/styleguide/showroom");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Pause" }).click();
  const next = page.getByRole("button", { name: "Weiter", exact: true });
  while (await next.isEnabled()) await next.click();
  await expect(page.getByText(/Ruhmeshallen-Eintrag/)).toBeVisible();
  await page.getByRole("button", { name: "Abspielen" }).click();
  await expect(page.locator("p", { hasText: /^Platz 7$/ })).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await next.focus();
  await page.keyboard.press("Space");
  await expect(page.locator("p", { hasText: /^Platz 6$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Abspielen" })).toBeVisible();
});

test("profile editor: favorites, design and motto show on the pass and are saved", async ({
  page,
}) => {
  const errors = trackErrors(page);
  let sent: Record<string, unknown> = {};
  await page.route("**/api/profile", (r) => {
    sent = r.request().postDataJSON();
    return r.fulfill({ status: 409, json: { error: "Karte ist weg" } });
  });
  await page.goto("/styleguide/trainer");
  await page.waitForLoadState("networkidle");
  const editor = page.locator("#editor");
  await editor.getByRole("button", { name: "Platz 2: Karte wählen" }).click();
  const dialog = page.getByRole("dialog", { name: "Lieblingskarte" });
  await dialog.getByLabel("Suchen").fill("raichu");
  await dialog
    .getByRole("button", { name: /Raichu/ })
    .first()
    .click();
  await expect(dialog).toBeHidden();
  // the pass turned to its back and shows the new card
  const back = editor.getByRole("region", { name: "Lieblingskarten von Misty" });
  await expect(back.getByRole("img", { name: /Raichu/ })).toBeVisible();
  await editor.getByLabel("Spruch").fill("Wasser marsch!");
  await expect(back.getByText("„Wasser marsch!“")).toBeVisible();
  const choose = (group: RegExp, name: string) =>
    editor.getByRole("group", { name: group }).getByRole("radio", { name, exact: true }).check();
  await choose(/^Farbe/, "Violett");
  await choose(/^Muster/, "Wald");
  await choose(/^Rahmen/, "Goldperlen");
  await choose(/^Schriftfarbe/, "Mint");
  // the pass shows the choice at once: drawn layers and the text color of the token
  await expect(back.locator("[aria-hidden] > span[style*=mask]").first()).toBeAttached();
  const color = await back.evaluate((el) => getComputedStyle(el).color);
  expect(color).toBe("rgb(168, 245, 176)");
  await editor.getByRole("button", { name: "Speichern" }).click();
  await expect(editor.getByText("Karte ist weg")).toBeVisible();
  expect(sent).toMatchObject({ name: "Misty", color: "violet", motto: "Wasser marsch!" });
  expect(sent).toMatchObject({ pattern: "forest", frame: "gold", text: "mint" });
  expect((sent.favorites as unknown[]).map(Boolean)).toEqual([true, true, false]);
  expect(errors.filter((e) => !e.includes("409"))).toEqual([]);
});
