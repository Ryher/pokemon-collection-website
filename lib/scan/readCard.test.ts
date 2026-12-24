import { describe, expect, it, vi } from "vitest";
import { detectCard } from "./detectCard";
import { fingerprint, similarity } from "./fingerprint";
import { createRaster, homography, warpQuad, type Quad, type Raster } from "./geometry";
import { CARD_HEIGHT, CARD_WIDTH, readCard, readCardAgain, straightenCard } from "./readCard";
import { cardFrame } from "./regions";
import { hasNumber, NAME_LINES, NUMBER_LINES_LEFT, textLine } from "./textLines";

/** An invented card: yellow border, colored field with blobs that depend on the seed. */
function drawCard(seed: number, w = 315, h = 440): Raster {
  const r = createRaster(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const border = x < 14 || y < 14 || x >= w - 14 || y >= h - 14;
      const v = Math.sin((x * seed) / 37) * Math.cos((y * (seed + 2)) / 53);
      const o = (y * w + x) * 4;
      r.data.set(border ? [240, 205, 60, 255] : [110 + 90 * v, 90 - 60 * v, 150, 255], o);
    }
  return r;
}

/** Lays the card on a table so that its corners are at `quad`. */
function photograph(card: Raster, quad: Quad, w: number, h: number): Raster {
  const photo = createRaster(w, h);
  const m = homography(quad, [
    { x: 0, y: 0 },
    { x: card.width, y: 0 },
    { x: card.width, y: card.height },
    { x: 0, y: card.height },
  ]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = m[6] * x + m[7] * y + 1;
      const cx = Math.floor((m[0] * x + m[1] * y + m[2]) / k);
      const cy = Math.floor((m[3] * x + m[4] * y + m[5]) / k);
      const inside = cx >= 0 && cy >= 0 && cx < card.width && cy < card.height;
      const from = (cy * card.width + cx) * 4;
      photo.data.set(
        inside ? card.data.subarray(from, from + 4) : [52, 48, 60, 255],
        (y * w + x) * 4,
      );
    }
  return photo;
}

const TILTED: Quad = [
  { x: 78, y: 118 },
  { x: 462, y: 92 },
  { x: 488, y: 628 },
  { x: 96, y: 652 },
];

describe("finding the card in the photo", () => {
  it("finds the corners of a tilted card", () => {
    const found = detectCard(photograph(drawCard(3), TILTED, 560, 760), cardFrame(560, 760))!;
    expect(found).not.toBeNull();
    found.forEach((p, i) => {
      expect(Math.hypot(p.x - TILTED[i].x, p.y - TILTED[i].y)).toBeLessThan(12);
    });
  });

  it("straightens it, so it matches its official picture and no other", () => {
    const flat = straightenCard(photograph(drawCard(3), TILTED, 560, 760), cardFrame(560, 760));
    expect([flat.width, flat.height]).toEqual([CARD_WIDTH, CARD_HEIGHT]);
    const own = fingerprint(flat);
    expect(similarity(own, fingerprint(drawCard(3)))).toBeGreaterThan(0.85);
    expect(similarity(own, fingerprint(drawCard(8)))).toBeLessThan(0.6);
  });

  it("takes an upload that already is just the card as it is", () => {
    const card = drawCard(5);
    const flat = straightenCard(card);
    expect(similarity(fingerprint(flat), fingerprint(card))).toBeGreaterThan(0.95);
  });

  it("falls back to the frame when there is nothing to see", () => {
    const empty = createRaster(300, 500);
    expect(straightenCard(empty, cardFrame(300, 500)).width).toBe(CARD_WIDTH);
    expect(straightenCard(empty).height).toBe(CARD_HEIGHT);
  });
});

describe("warpQuad", () => {
  it("cuts out a straight rectangle unchanged", () => {
    const src = drawCard(2, 40, 60);
    const all: Quad = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 40, y: 60 },
      { x: 0, y: 60 },
    ];
    const out = warpQuad(src, all, 40, 60);
    const at = (30 * 40 + 20) * 4;
    expect(Math.abs(out.data[at] - src.data[at])).toBeLessThan(12);
  });
});

describe("reading", () => {
  const card = createRaster(100, 140);

  it("stops looking for the number at the right when it stands at the left", async () => {
    const number = vi.fn(async () => "PAL 015/193");
    const texts = await readCard(card, { name: async () => " Maskagato ", number });
    expect(number).toHaveBeenCalledTimes(NUMBER_LINES_LEFT.length);
    expect(texts.names).toEqual(NAME_LINES.map(() => "Maskagato"));
  });

  it("the second reading adds texts to the first", async () => {
    const first = { names: ["Pi"], numbers: ["1"] };
    const again = await readCardAgain(
      card,
      { name: async () => "Pii", number: async () => "" },
      first,
    );
    expect(again.names[0]).toBe("Pi");
    expect(again.names).toContain("Pii");
    expect(again.numbers).toEqual(["1"]);
  });

  it("evens out shadows: plain areas become plain gray", () => {
    const line = textLine(drawCard(0), NAME_LINES[0], "name");
    expect(line.width).toBeGreaterThan(500);
    expect(line.data[3]).toBe(255);
  });

  it("knows a complete number", () => {
    expect(hasNumber("G PAF DE 110/091")).toBe(true);
    expect(hasNumber("1917167")).toBe(false);
  });
});
