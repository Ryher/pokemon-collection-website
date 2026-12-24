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

/** Answer of GET /api/cards/…, prices of a 10 € card */
const none = { avg30: null, avg7: null, avg1: null, trend: null, low: null };
const prices = {
  standard: { ...none, avg30: 10, trend: 12, low: 4 },
  reverse: none,
  updated: null,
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
      json: { stage: "vision", hits: [{ ...card, score: 16 }] },
    });
  });
  await page.route("**/api/cards/ja/**", (r) =>
    r.fulfill({
      json: {
        card: { ...card, rarity: null, hp: null, owned: 0, wishlisted: false, prices },
      },
    }),
  );
  const photos: { url: string; image: string }[] = [];
  await page.route("**/api/card-photos/**", (r) => {
    photos.push({ url: r.request().url(), image: r.request().postDataJSON().image });
    return r.fulfill({ status: 201, json: { saved: true } });
  });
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
  await expect(dialog.getByText("Eigenes Foto")).toBeVisible();
  await expect(dialog.getByRole("img", { name: "Testkarte" })).toHaveAttribute("src", /^data:/);

  // not added: the photo and the result stay; added: back to the live camera
  await dialog.getByRole("button", { name: "Schließen" }).click();
  await expect(photo).toBeVisible();
  expect(photos).toHaveLength(0);
  await expect(steps).toContainText("hat die Karte erkannt");
  await expect(page.getByText("Erkannt mit Claude KI")).toBeVisible();
  await page.getByRole("button", { name: /Testkarte/ }).click();
  await dialog.getByRole("button", { name: "Hinzufügen", exact: true }).click();
  await expect(dialog.getByRole("link", { name: "Zum Pokédex" })).toBeVisible();
  // no official image: the photo is stored once, only when the card is added
  expect(photos).toHaveLength(1);
  expect(photos[0].url).toContain("/api/card-photos/ja/SV2a-001");
  expect(photos[0].image).toMatch(/^data:image\/jpeg;base64,/);
  await dialog.getByRole("button", { name: "Schließen" }).click();
  await expect(photo).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Karte scannen" })).toBeEnabled();
  expect(errors).toEqual([]);
});

test("'Neues Foto' goes back to the camera, the light button only changes its color", async ({
  page,
}) => {
  await page.route("**/api/scan/vision", (r) => r.fulfill({ json: { stage: "vision", hits: [] } }));
  await page.getByLabel("Sprache").selectOption("ja");
  await page.getByRole("button", { name: "Karte scannen" }).click();
  await expect(page.getByText("hat nichts erkannt")).toBeVisible();
  await page.getByRole("button", { name: "Neues Foto" }).click();
  await expect(page.getByRole("button", { name: "Karte scannen" })).toBeEnabled();

  const light = page.getByRole("button", { name: "Licht", exact: true });
  // the hexagon is painted on ::after
  const look = () => light.evaluate((el) => getComputedStyle(el, "::after").backgroundColor);
  await expect(light).toHaveAttribute("aria-pressed", "false");
  const off = await look();
  await light.click();
  await expect(light).toHaveAttribute("aria-pressed", "true");
  expect(await look()).not.toBe(off);
  await light.click();
  await expect(light).toHaveAttribute("aria-pressed", "false");
  await page.mouse.move(0, 0);
  expect(await look()).toBe(off);
});

test("a card with an official image never stores the photo", async ({ page }) => {
  const imageUrl = "https://assets.tcgdex.net/ja/sv/SV2a/001/high.webp";
  const pixel = Buffer.from("R0lGODlhAQABAAAAACwAAAAAAQABAAA=", "base64");
  await page.route("https://assets.tcgdex.net/**", (r) =>
    r.fulfill({ contentType: "image/gif", body: pixel }),
  );
  await page.route("**/api/scan/vision", (r) =>
    r.fulfill({
      json: {
        stage: "vision",
        hits: [{ ...card, imageUrl, score: 16 }],
      },
    }),
  );
  await page.route("**/api/cards/ja/**", (r) =>
    r.fulfill({
      json: { card: { ...card, imageUrl, owned: 0, wishlisted: false, prices } },
    }),
  );
  let stored = 0;
  await page.route("**/api/card-photos/**", (r) => {
    stored++;
    return r.fulfill({ json: {} });
  });
  await page.route("**/api/collection", (r) => r.fulfill({ status: 201, json: {} }));
  await page.getByLabel("Sprache").selectOption("ja");
  await page.getByRole("button", { name: "Karte scannen" }).click();
  const dialog = page.getByRole("dialog", { name: "Karte hinzufügen" });
  await dialog.getByRole("button", { name: "Hinzufügen", exact: true }).click();
  await expect(dialog.getByRole("link", { name: "Zum Pokédex" })).toBeVisible();
  expect(stored).toBe(0);
});

test("the value follows the condition, all market prices are listed", async ({ page }) => {
  await page.route("**/api/scan/vision", (r) =>
    r.fulfill({ json: { stage: "vision", hits: [{ ...card, score: 16 }] } }),
  );
  await page.route("**/api/cards/ja/**", (r) =>
    r.fulfill({ json: { card: { ...card, owned: 0, wishlisted: false, prices } } }),
  );
  let sent: { condition?: string } = {};
  await page.route("**/api/collection", (r) => {
    sent = r.request().postDataJSON();
    return r.fulfill({ status: 201, json: { status: "added", badges: [] } });
  });
  await page.getByLabel("Sprache").selectOption("ja");
  await page.getByRole("button", { name: "Karte scannen" }).click();
  const dialog = page.getByRole("dialog", { name: "Karte hinzufügen" });
  // 30-day average, not the trend
  await expect(dialog.getByText(/^€\s10,00$/).first()).toBeVisible();
  await expect(dialog.getByText(/^€\s12,00$/)).toBeVisible();
  await dialog.getByLabel("Zustand").selectOption("PL");
  // in the price list and above the "Hinzufügen" button
  await expect(dialog.getByText(/^€\s3,50$/)).toHaveCount(2);
  await expectAccessible(page);
  await dialog.getByRole("button", { name: "Hinzufügen", exact: true }).click();
  await expect(dialog.getByRole("link", { name: "Zum Pokédex" })).toBeVisible();
  expect(sent.condition).toBe("PL");
});
