import { describe, expect, it } from "vitest";
import type { Variant } from "@/lib/domain";
import type { ScanOutcome } from "@/lib/scan/types";
import {
  choose,
  deserializeQueue,
  photosToSave,
  queueCounts,
  serializeQueue,
  toBatches,
  withResult,
  type QueueItem,
} from "./seriesQueue";

const base: QueueItem = {
  id: "1",
  status: "pending",
  thumb: "data:image/jpeg;base64,AAA",
  chosenIndex: null,
  variant: "normal",
};
const cand = {
  lang: "de",
  id: "sv04.5-110",
  name: "Glutexo",
  localId: "110",
  setId: "sv04.5",
  setName: "PAF",
  setTotal: 91,
  releaseDate: null,
  imageUrl: null,
  variants: ["normal", "reverse"] as Variant[],
  score: 1,
  path: "code",
} as const;
const outcome = (verdict: ScanOutcome["verdict"], n: number): ScanOutcome => ({
  lang: "de",
  stage: "ocr",
  verdict,
  candidates: Array.from({ length: n }, () => ({ ...cand })),
});

describe("withResult", () => {
  it("pre-selects sure matches and single unsure candidates", () => {
    expect(withResult(base, outcome("sure", 2)).chosenIndex).toBe(0);
    expect(withResult(base, outcome("unsure", 1)).chosenIndex).toBe(0);
    expect(withResult(base, outcome("unsure", 3)).chosenIndex).toBeNull();
    expect(withResult(base, outcome("none", 0)).chosenIndex).toBeNull();
  });
});

describe("variants", () => {
  it("never saves a holo-only card as normal", () => {
    const result = outcome("unsure", 2);
    result.candidates[1].variants = ["holo"];
    const item = withResult(base, result);
    expect(choose(item, 1).variant).toBe("holo");
    expect(choose(choose(item, 1), 0).variant).toBe("normal");
  });
});

describe("toBatches", () => {
  it("splits a big series and its price without losing cards", () => {
    const b = toBatches(
      Array.from({ length: 120 }, (_, i) => i),
      240,
    );
    expect(b.map((x) => x.items.length)).toEqual([50, 50, 20]);
    expect(b.map((x) => x.totalPriceEur)).toEqual([100, 100, 40]);
    expect(toBatches([1], null)).toEqual([{ items: [1], totalPriceEur: null }]);
  });
});

describe("queue persistence", () => {
  it("drops photos and pending scans", () => {
    const done = withResult({ ...base, id: "2" }, outcome("sure", 1));
    const restored = deserializeQueue(serializeQueue([base, done]));
    expect(restored).toHaveLength(1);
    expect(restored[0].id).toBe("2");
    expect(restored[0].thumb).toBeUndefined();
  });

  it("survives garbage", () => {
    expect(deserializeQueue("{nope")).toEqual([]);
    expect(deserializeQueue(null)).toEqual([]);
  });

  it("counts", () => {
    expect(queueCounts([base, withResult({ ...base, id: "2" }, outcome("sure", 1))])).toEqual({
      total: 2,
      pending: 1,
      ready: 1,
    });
  });
});

describe("photosToSave", () => {
  const done = (imageUrl: string | null, photo?: string) =>
    withResult({ ...base, photo }, { ...outcome("sure", 1), candidates: [{ ...cand, imageUrl }] });

  it("takes only cards without official image, each card once", () => {
    expect(photosToSave([done(null, "a"), done(null, "b"), done("https://x", "c")])).toEqual([
      { lang: "de", id: "sv04.5-110", photo: "b" },
    ]);
    expect(photosToSave([done(null), { ...done(null, "a"), chosenIndex: null }])).toEqual([]);
  });

  it("never writes photos to localStorage", () => {
    expect(serializeQueue([done(null, "data:image/jpeg;base64,PHOTO")])).not.toContain("PHOTO");
  });
});
