import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./apiClient";

afterEach(() => vi.unstubAllGlobals());
const stub = (f: () => Promise<Response>) => vi.stubGlobal("fetch", vi.fn(f));

describe("api", () => {
  it("returns data on success", async () => {
    stub(() => Promise.resolve(Response.json({ hits: [1] })));
    expect(await api("/x")).toMatchObject({
      ok: true,
      status: 200,
      data: { hits: [1] },
      error: "",
    });
  });

  it("never throws: offline, expired session, server message, empty body", async () => {
    stub(() => Promise.reject(new TypeError("Failed to fetch")));
    expect(await api("/x")).toMatchObject({ ok: false, status: 0 });
    stub(() => Promise.resolve(Response.json({ error: "Nicht angemeldet" }, { status: 401 })));
    expect((await api("/x")).error).toMatch(/nicht mehr angemeldet/);
    stub(() => Promise.resolve(Response.json({ error: "Karte nicht gefunden" }, { status: 404 })));
    expect((await api("/x")).error).toBe("Karte nicht gefunden");
    stub(() => Promise.resolve(new Response(null, { status: 204 })));
    expect((await api("/x", { method: "DELETE" })).ok).toBe(true);
  });
});
