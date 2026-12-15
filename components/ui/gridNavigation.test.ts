import { describe, expect, it } from "vitest";
import { moveIndex } from "./gridNavigation";

// 2×3 menu:  0 1
//            2 3
//            4 5
describe("moveIndex (2 columns, 6 items)", () => {
  const move = (i: number, key: string) => moveIndex(i, key, 6, 2);

  it("moves right/left within a row and wraps", () => {
    expect(move(0, "ArrowRight")).toBe(1);
    expect(move(1, "ArrowRight")).toBe(0);
    expect(move(2, "ArrowLeft")).toBe(3);
  });

  it("moves up/down within a column and wraps", () => {
    expect(move(0, "ArrowDown")).toBe(2);
    expect(move(4, "ArrowDown")).toBe(0);
    expect(move(1, "ArrowUp")).toBe(5);
  });

  it("supports Home/End and ignores other keys", () => {
    expect(move(3, "Home")).toBe(0);
    expect(move(0, "End")).toBe(5);
    expect(move(3, "a")).toBe(3);
  });
});

describe("moveIndex with an incomplete last row", () => {
  // 0 1
  // 2
  it("does not leave the grid", () => {
    expect(moveIndex(1, "ArrowDown", 3, 2)).toBe(2);
    expect(moveIndex(2, "ArrowRight", 3, 2)).toBe(2);
  });
});
