import { describe, expect, it } from "vitest";
import { ICON_PALETTE, ICON_SIZE, PIXEL_ICONS, toRuns } from "./pixelIcons";

describe("PIXEL_ICONS", () => {
  for (const [name, rows] of Object.entries(PIXEL_ICONS)) {
    it(`${name} is ${ICON_SIZE}×${ICON_SIZE} and uses only palette colors`, () => {
      expect(rows).toHaveLength(ICON_SIZE);
      rows.forEach((row, y) => {
        expect(row.length, `${name} row ${y}: "${row}"`).toBe(ICON_SIZE);
        for (const ch of row) {
          if (ch !== ".") expect(ICON_PALETTE, `${name} row ${y} char "${ch}"`).toHaveProperty(ch);
        }
      });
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
