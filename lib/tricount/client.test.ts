import { describe, expect, it } from "vitest";
import {
  findSentEntry,
  formatTricountDate,
  shareTokenFromLink,
  type TricountEntry,
} from "./client";

describe("shareTokenFromLink", () => {
  it("extracts the token from share links", () => {
    expect(shareTokenFromLink("https://tricount.com/tAbC123xyz")).toBe("tAbC123xyz");
    expect(shareTokenFromLink("https://tricount.com/tAbC123xyz/ ")).toBe("tAbC123xyz");
    expect(shareTokenFromLink("tAbC123xyz")).toBe("tAbC123xyz");
  });
  it("rejects other links", () => {
    expect(() => shareTokenFromLink("https://tricount.com/de/hilfe")).toThrow();
  });
});

describe("formatTricountDate", () => {
  it("uses the API format YYYY-MM-DD HH:MM:SS.ffffff (UTC)", () => {
    expect(formatTricountDate(new Date("2026-12-15T22:30:05.123Z"))).toBe(
      "2026-12-15 22:30:05.123000",
    );
  });
});

describe("findSentEntry (no double booking on resend)", () => {
  const date = new Date("2026-12-20T18:00:00.123Z");
  const sent = { uuid: "our-uuid", date, description: "Display", amountCents: 15999 };
  const entry = (p: Partial<TricountEntry>): TricountEntry => ({
    id: 7,
    uuid: "other",
    date: "2026-12-20 18:00:00.123000",
    description: "Display",
    amount: { value: "-159.99", currency: "EUR" },
    ...p,
  });

  it("recognizes our uuid, or the same moment, title and amount", () => {
    expect(findSentEntry([entry({ uuid: "our-uuid", date: "x" })], sent)?.id).toBe(7);
    expect(findSentEntry([entry({})], sent)?.id).toBe(7);
  });

  it("does not mistake a similar purchase for it", () => {
    expect(findSentEntry([entry({ date: "2026-12-20 18:00:05.000000" })], sent)).toBeUndefined();
    expect(
      findSentEntry([entry({ amount: { value: "-160.00", currency: "EUR" } })], sent),
    ).toBeUndefined();
    expect(findSentEntry([], sent)).toBeUndefined();
  });
});
