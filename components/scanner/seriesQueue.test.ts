import { describe, expect, it } from "vitest";
import type { ScanOutcome } from "@/lib/scan/types";
import {
  deserializeQueue,
  queueCounts,
  serializeQueue,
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
