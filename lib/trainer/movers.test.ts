import { describe, expect, it } from "vitest";
import { movers } from "./movers";

describe("movers", () => {
  it("splits into winners and losers, strongest first", () => {
    const names = new Map([
      ["a", "Mew-ex"],
      ["b", "Glutexo"],
      ["c", "Raichu"],
      ["d", "Evoli"],
    ]);
    const r = movers(
      [
        { item_id: "a", change_pct: "12.5" },
        { item_id: "b", change_pct: -4 },
        { item_id: "c", change_pct: 30 },
        { item_id: "d", change_pct: null },
        { item_id: "x", change_pct: 50 },
      ],
      names,
    );
    expect(r.winners).toEqual([
      { name: "Raichu", changePct: 30 },
      { name: "Mew-ex", changePct: 12.5 },
    ]);
    expect(r.losers).toEqual([{ name: "Glutexo", changePct: -4 }]);
  });
});
