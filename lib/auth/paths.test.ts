import { describe, expect, it } from "vitest";
import { isPublicPath, safeNextPath } from "./paths";

describe("isPublicPath", () => {
  it("lets only login-related paths and the cron through", () => {
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/auth/callback")).toBe(true);
    expect(isPublicPath("/api/cron/prices")).toBe(true);
    expect(isPublicPath("/")).toBe(false);
    expect(isPublicPath("/pokedex")).toBe(false);
    expect(isPublicPath("/api/collection")).toBe(false);
    expect(isPublicPath("/loginx")).toBe(false);
  });

  it("opens the styleguide only in development", () => {
    expect(isPublicPath("/styleguide", false)).toBe(false);
    expect(isPublicPath("/styleguide", true)).toBe(true);
  });
});

describe("safeNextPath", () => {
  it("keeps internal paths", () => {
    expect(safeNextPath("/pokedex?set=sv02")).toBe("/pokedex?set=sv02");
  });
  it("blocks open redirects and loops", () => {
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath("/\t/evil.example")).toBe("/");
    expect(safeNextPath("/\n/evil.example")).toBe("/");
    expect(safeNextPath("/.//evil.example")).toBe("/");
    expect(safeNextPath("/login")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
  });
});
