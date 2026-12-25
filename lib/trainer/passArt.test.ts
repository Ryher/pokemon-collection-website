import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FRAME_ART, PATTERN_ART, PATTERN_TONES } from "./passArt";
import { flipX, flipY, PixelCanvas, tonePath, transpose, type PixelMap } from "./pixelCanvas";
import { PASS_COLORS, PASS_TEXTS } from "./profile";

const css = readFileSync("styles/tokens.css", "utf8");
function token(name: string): string {
  const value = css.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6});`))?.[1];
  if (!value) throw new Error(`no token ${name}`);
  return value;
}
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const checkMap = (map: PixelMap, tones: Record<string, string>) => {
  expect(new Set(map.map((r) => r.length)).size).toBe(1);
  const used = new Set(map.join(""));
  for (const tone of used) expect(tone === "." || tone in tones, `tone ${tone}`).toBe(true);
  expect(used.size).toBeGreaterThan(1);
};

describe("pass art", () => {
  it("only uses known tones in rectangular maps", () => {
    for (const art of Object.values(PATTERN_ART))
      for (const map of [art.tile, art.bottom, art.top]) if (map) checkMap(map, PATTERN_TONES);
    for (const art of Object.values(FRAME_ART)) {
      if (!art) continue;
      checkMap(art.edge, art.tones);
      checkMap(art.corner, art.tones);
      expect(art.corner.length).toBe(art.corner[0].length);
      expect(art.corner.length).toBeGreaterThanOrEqual(art.edge.length);
    }
  });

  it("uses only colors that exist as tokens", () => {
    const names = Object.values(FRAME_ART).flatMap((a) => (a ? Object.values(a.tones) : []));
    for (const name of names) expect(name).toMatch(/^var\(--[a-z-]+\)$/);
    for (const name of names.filter((n) => !n.includes("--pass-")))
      expect(css).toContain(`${name.slice(4, -1)}:`);
  });
});

describe("text colors", () => {
  // texts of the pass are at least 24 px: WCAG AA asks for 3:1
  const key = (color: string) => (color === "blue" ? "--card-blue" : `--pass-${color}`);
  it.each(Object.keys(PASS_TEXTS))("%s is readable on every pass", (text) => {
    for (const color of Object.keys(PASS_COLORS)) {
      const base = key(color);
      const on = [base, `${base}-dark`, `${base}-deep`];
      if (text === "white") on.push(`${base}-light`);
      for (const bg of on)
        expect(contrast(token(`--pass-text-${text}`), token(bg)), bg).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("pixel canvas", () => {
  it("wraps tiles, but not fixed drawings", () => {
    expect(new PixelCanvas(3, 2).set(-1, 2, "d").rows()).toEqual(["..d", "..."]);
    expect(new PixelCanvas(3, 2, "strip").set(-1, 2, "d").set(3, 1, "k").rows()).toEqual([
      "...",
      "k..",
    ]);
    expect(new PixelCanvas(3, 2, "none").set(-1, 0, "d").rows()).toEqual(["...", "..."]);
  });
  it("turns maps and joins pixels to rectangles", () => {
    const map = ["dd.", "dd.", "..k"];
    expect(tonePath(map, "d")).toBe("M0 0h2v2h-2z");
    expect(tonePath(map, "k")).toBe("M2 2h1v1h-1z");
    expect(flipX(map)[0]).toBe(".dd");
    expect(flipY(map)[0]).toBe("..k");
    expect(transpose(["dk.", "..."])).toEqual(["d.", "k.", ".."]);
  });
});
