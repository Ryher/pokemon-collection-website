import { describe, expect, it } from "vitest";
import { formatTricountDate, shareTokenFromLink } from "./client";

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
