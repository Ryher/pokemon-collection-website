import { describe, expect, it } from "vitest";
import { decide, MAX_SHOWN } from "./decide";

const c = (id: string, score: number, look: number | null) => ({ id, score, look });
const ids = (r: { ranked: { id: string }[] }) => r.ranked.map((x) => x.id);

describe("decide", () => {
  it("trusts the picture when the number was unreadable", () => {
    const r = decide([c("a", 9.3, 0.55), c("b", 9.3, 0.94), c("d", 9.3, 0.6)]);
    expect(r.verdict).toBe("sure");
    expect(r.ranked[0].id).toBe("b");
  });

  it("asks when two prints share the artwork and the number does not decide", () => {
    const r = decide([c("a", 9, 0.93), c("b", 9.4, 0.92), c("d", 9, 0.3)]);
    expect(r.verdict).toBe("unsure");
    expect(ids(r)).toEqual(["b", "a"]);
  });

  it("lets the read number decide between reprints", () => {
    const r = decide([c("a", 9, 0.95), c("b", 15, 0.92)]);
    expect([r.verdict, r.ranked[0].id]).toEqual(["sure", "b"]);
  });

  it("does not hide a well read card that has no official picture", () => {
    const r = decide([c("a", 15, null), c("b", 9, 0.8)]);
    expect(r.verdict).toBe("unsure");
    expect(ids(r)).toEqual(["a", "b"]);
  });

  it("without pictures only a complete reading is sure", () => {
    expect(decide([c("a", 15, null), c("b", 9, null)]).verdict).toBe("sure");
    expect(decide([c("a", 9, null), c("b", 5, null)]).verdict).toBe("unsure");
    expect(decide([c("a", 3, null)]).verdict).toBe("none");
  });

  it("a card that looks different is a misreading: next stage, or a question at the very end", () => {
    const hits = [c("a", 15, 0.3), c("b", 5, 0.2)];
    expect(decide(hits).verdict).toBe("none");
    expect(decide(hits, { last: true }).verdict).toBe("unsure");
  });

  it("never shows more than the picker can hold", () => {
    const many = Array.from({ length: 9 }, (_, i) => c(String(i), 9, 0.9));
    expect(decide(many).ranked).toHaveLength(MAX_SHOWN);
    expect(decide([])).toEqual({ verdict: "none", ranked: [] });
  });
});
