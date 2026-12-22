import { describe, expect, it } from "vitest";
import {
  countCaught,
  groupSetProgress,
  localNumber,
  progressRatio,
  setCardStates,
  type OwnedRow,
} from "./setProgress";

const row = (setId: string, localId: string, kind: OwnedRow["kind"] = "caught"): OwnedRow => ({
  lang: "de",
  setId,
  setName: setId === "sv04.5" ? "Paldeas Schicksale" : "Entwicklungen in Paldea",
  setTotal: setId === "sv04.5" ? 91 : 193,
  localId,
  kind,
});

describe("groupSetProgress", () => {
  it("counts unique caught cards and only-seen wishes per set", () => {
    const sets = groupSetProgress([
      row("sv04.5", "010"),
      row("sv04.5", "010"), // second copy/variant: still one card
      row("sv04.5", "011"),
      row("sv04.5", "224"),
      row("sv04.5", "224", "seen"), // wished and caught
      row("sv04.5", "232", "seen"),
      row("sv02", "001"),
    ]);
    expect(sets[0]).toMatchObject({ setId: "sv04.5", caught: 2, bonus: 1, seen: 1, official: 91 });
    expect(sets[1]).toMatchObject({ setId: "sv02", caught: 1, seen: 0 });
  });

  it("secret rares never complete a set", () => {
    const rares = Array.from({ length: 91 }, (_, i) => row("sv04.5", String(100 + i)));
    expect(groupSetProgress(rares)[0]).toMatchObject({ caught: 0, bonus: 91 });
  });

  it("counts everything when a set has no usable numbers", () => {
    expect(countCaught(["XY29", "XY17"], 211)).toEqual({ regular: 2, bonus: 0 });
    expect(countCaught(["1", "2"], null)).toEqual({ regular: 2, bonus: 0 });
  });

  it("ratio is capped at 1 and 0 without total", () => {
    expect(progressRatio({ caught: 100, official: 91 })).toBe(1);
    expect(progressRatio({ caught: 3, official: null })).toBe(0);
  });
});

describe("setCardStates", () => {
  const cards = [
    { id: "s-001", localId: "001", name: "A" },
    { id: "s-002", localId: "002", name: "B" },
    { id: "s-003", localId: "003", name: "C" },
    { id: "s-004", localId: "004", name: "Secret" },
    { id: "s-TG01", localId: "TG01", name: "Gallery" },
  ];

  it("marks caught/seen/missing and counts gaps in the regular numbers only", () => {
    const r = setCardStates(cards, new Set(["s-001", "s-004"]), new Set(["s-002"]), 3);
    expect(r.cards.map((c) => c.state)).toEqual(["caught", "seen", "missing", "caught", "missing"]);
    expect(r.caught).toBe(1);
    expect(r.missing).toBe(2);
    expect(r.bonus).toBe(1);
  });

  it("parses local numbers", () => {
    expect(localNumber("007")).toBe(7);
    expect(localNumber("TG07")).toBeNull();
  });
});
