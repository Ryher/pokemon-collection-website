import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { snapshotDate, snapshotRow } = await import("./snapshot");

describe("snapshotDate", () => {
  it("uses the Berlin calendar day", () => {
    // 23:30 UTC on Dec 31 is already Jan 1 in Berlin
    expect(snapshotDate(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(snapshotDate(new Date("2026-12-21T10:00:00Z"))).toBe("2026-12-21");
  });
});

describe("snapshotRow", () => {
  it("keeps positive prices and turns missing/zero ones into null", () => {
    const row = snapshotRow(
      "de",
      {
        id: "sv04.5-110",
        pricing: { cardmarket: { trend: 12.6, "trend-holo": 0, avg30: 13, low: null } },
      } as never,
      "2026-12-21",
    );
    expect(row).toEqual({
      card_lang: "de",
      card_id: "sv04.5-110",
      date: "2026-12-21",
      trend: 12.6,
      trend_holo: null,
      avg30: 13,
      avg30_holo: null,
      low: null,
    });
  });
});
