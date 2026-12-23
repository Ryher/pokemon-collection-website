import { describe, expect, it } from "vitest";
import { AVATARS } from "@/lib/avatars";
import { AVATAR_BASE, AVATAR_COLORS, AVATAR_MAP, AVATAR_SIZE } from "./avatars";

describe("avatar pixel map", () => {
  it("is a square and uses only known colors", () => {
    expect(AVATAR_MAP).toHaveLength(AVATAR_SIZE);
    const known = new Set([".", ...Object.keys(AVATAR_BASE), "c", "C"]);
    AVATAR_MAP.forEach((row, y) => {
      expect(row.length, `row ${y}`).toBe(AVATAR_SIZE);
      for (const ch of row) expect(known.has(ch), `row ${y} "${ch}"`).toBe(true);
    });
  });

  it("has a cap color for every selectable avatar", () => {
    for (const a of AVATARS) expect(AVATAR_COLORS).toHaveProperty(a.key);
  });
});
