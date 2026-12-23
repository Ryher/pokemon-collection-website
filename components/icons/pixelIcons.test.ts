import { describe, expect, it } from "vitest";
import { ICON_COLORS, ICON_SIZE, PIXEL_GLYPHS, PIXEL_ICONS, toRuns } from "./pixelIcons";

describe("PIXEL_ICONS", () => {
  for (const [name, rows] of Object.entries(PIXEL_ICONS)) {
    it(`${name} is ${ICON_SIZE}×${ICON_SIZE}, uses only known tones and has a color`, () => {
      expect(rows).toHaveLength(ICON_SIZE);
      for (const row of rows) expect(row).toMatch(new RegExp(`^[.xok]{${ICON_SIZE}}$`));
      expect(ICON_COLORS).toHaveProperty(name);
    });
  }
});

describe("PIXEL_GLYPHS", () => {
  for (const [name, rows] of Object.entries(PIXEL_GLYPHS)) {
    it(`${name} is a rectangle of known pixels`, () => {
      for (const row of rows) {
        expect(row).toMatch(/^[.xk]+$/);
        expect(row).toHaveLength(rows[0].length);
      }
    });
  }
});

describe("toRuns", () => {
  it("merges horizontal runs and skips transparency", () => {
    expect(toRuns([".kkw"])).toEqual([
      { x: 1, y: 0, width: 2, color: "k" },
      { x: 3, y: 0, width: 1, color: "w" },
    ]);
  });
});
