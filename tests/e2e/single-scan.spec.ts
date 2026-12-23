import { expect, test, type Page } from "@playwright/test";
import { expectAccessible, trackErrors } from "./helpers";

/** Single scan with a fake camera and mocked API answers (no database, no AI). */
async function fakeCamera(page: Page) {
  await page.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 960;
    const ctx = canvas.getContext("2d")!;
    let n = 0;
    setInterval(() => {
      ctx.fillStyle = `hsl(${(n += 7) % 360} 60% 45%)`;
      ctx.fillRect(0, 0, 720, 960);
    }, 50);
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = canvas.captureStream(20);
      const track = stream.getVideoTracks()[0];
      track.getCapabilities = () => ({ torch: true }) as MediaTrackCapabilities;
      track.applyConstraints = async () => {};
      return stream;
    };
  });
}

const card = {
  lang: "ja",
  id: "SV2a-001",
  name: "Testkarte",
  localId: "001",
  setId: "SV2a",
  setName: "151",
  setTotal: 165,
  releaseDate: null,
  imageUrl: null,
  variants: ["normal"],
};

test.beforeEach(async ({ page }) => {
  await fakeCamera(page);
  await page.route("**/api/status", (r) => r.fulfill({ status: 401, json: {} }));
  await page.goto("/styleguide/scanner");
  await page.waitForLoadState("networkidle");
});

test("the photo stays while it is recognized, with status and own photo as card image", async ({
  page,
}) => {
  const errors = trackErrors(page);
  let answer = () => {};
  const wait = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/scan/vision", async (r) => {
    await wait;
    await r.fulfill({
      json: { stage: "vision", verdict: "sure", candidates: [{ ...card, score: 1, path: "code" }] },
    });
  });
  await page.route("**/api/cards/ja/**", (r) =>
    r.fulfill({
      json: {
        card: { ...card, rarity: null, hp: null, owned: 0, wishlisted: false, prices: {} },
      },
    }),
  );
  await page.route("**/api/collection", (r) =>
    r.fulfill({ status: 201, json: { status: "added", badges: [] } }),
  );

  await page.getByLabel("Sprache").selectOption("ja");
  await page.getByRole("button", { name: "Karte scannen" }).click();
  const photo = page.getByRole("img", { name: "Aufgenommenes Foto" });
  await expect(photo).toBeVisible();
  await expect(page.getByRole("button", { name: "Karte scannen" })).toHaveCount(0);
  const steps = page.getByRole("list", { name: "Status der Erkennung" });
  await expect(steps).toContainText("Claude KI" + "wird gefragt …");
  await expect(steps).toContainText("übersprungen");
  await expectAccessible(page);

  answer();
  const dialog = page.getByRole("dialog", { name: "Karte hinzufügen" });
  await expect(dialog.getByText("Erkannt mit")).toBeVisible();
  await expect(dialog.getByText("Claude KI")).toBeVisible();
  await expect(dialog.getByText("Dein Foto")).toBeVisible();
  await expect(dialog.getByRole("img", { name: "Testkarte" })).toHaveAttribute("src", /^data:/);

  // not added: the photo and the result stay; added: back to the live camera
  await dialog.getByRole("button", { name: "Schließen" }).click();
  await expect(photo).toBeVisible();
  await expect(steps).toContainText("hat die Karte erkannt");
  await expect(page.getByText("Erkannt mit Claude KI")).toBeVisible();
  await page.getByRole("button", { name: /Testkarte/ }).click();
  await dialog.getByRole("button", { name: "Hinzufügen", exact: true }).click();
  await expect(dialog.getByRole("link", { name: "Zum Pokédex" })).toBeVisible();
  await dialog.getByRole("button", { name: "Schließen" }).click();
  await expect(photo).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Karte scannen" })).toBeEnabled();
  expect(errors).toEqual([]);
});

test("'Neues Foto' goes back to the camera, the light button only changes its color", async ({
  page,
}) => {
  await page.route("**/api/scan/vision", (r) =>
    r.fulfill({ json: { stage: "vision", verdict: "none", candidates: [] } }),
  );
  await page.getByLabel("Sprache").selectOption("ja");
  await page.getByRole("button", { name: "Karte scannen" }).click();
  await expect(page.getByText("hat nichts erkannt")).toBeVisible();
  await page.getByRole("button", { name: "Neues Foto" }).click();
  await expect(page.getByRole("button", { name: "Karte scannen" })).toBeEnabled();

  const light = page.getByRole("button", { name: "Licht", exact: true });
  const look = () => light.evaluate((el) => getComputedStyle(el).backgroundImage);
  await expect(light).toHaveAttribute("aria-pressed", "false");
  const off = await look();
  await light.click();
  await expect(light).toHaveAttribute("aria-pressed", "true");
  expect(await look()).not.toBe(off);
  await light.click();
  await expect(light).toHaveAttribute("aria-pressed", "false");
});
