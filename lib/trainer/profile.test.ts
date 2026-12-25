import { describe, expect, it } from "vitest";
import { buildProfiles, ProfileSchema, type ProfileEntry, type ProfileRow } from "./profile";

const row = (id: string, extra: Partial<ProfileRow> = {}): ProfileRow => ({
  user_id: id,
  display_name: id,
  avatar: "red",
  created_at: "2026-12-15T10:00:00Z",
  motto: null,
  favorite_type: null,
  pass_color: null,
  pass_pattern: null,
  pass_frame: null,
  pass_text: null,
  ...extra,
});
const entry = (
  id: string,
  by: string | null,
  value: number | null,
  quantity = 1,
): ProfileEntry => ({
  id,
  quantity,
  valueEur: value,
  addedBy: by ? { id: by } : null,
  card: {
    name: `Karte ${id}`,
    setName: "Set",
    number: "1",
    lang: "de",
    thumbUrl: null,
    imageUrl: null,
  },
});

describe("buildProfiles", () => {
  const entries = [entry("a", "Ash", 2.5, 2), entry("b", "Ash", 10), entry("c", "Misty", null)];

  it("counts the own cards, their value and the best one", () => {
    const [ash, misty, rocko] = buildProfiles(
      [row("Ash"), row("Misty"), row("Rocko")],
      entries,
      [],
    );
    expect(ash).toMatchObject({ cards: 3, valueEur: 15, best: { itemId: "b", valueEur: 10 } });
    expect(misty).toMatchObject({ cards: 1, valueEur: 0, best: null });
    expect(rocko).toMatchObject({ cards: 0, valueEur: 0, best: null });
  });

  it("puts favorites into their slots, also cards added by others, and skips missing ones", () => {
    const [ash, misty] = buildProfiles([row("Ash"), row("Misty")], entries, [
      { user_id: "Ash", slot: 3, item_id: "c" },
      { user_id: "Ash", slot: 1, item_id: "deleted" },
      { user_id: "Misty", slot: 2, item_id: "a" },
    ]);
    expect(ash.favorites.map((f) => f?.itemId ?? null)).toEqual([null, null, "c"]);
    expect(misty.favorites.map((f) => f?.itemId ?? null)).toEqual([null, "a", null]);
  });

  it("falls back to the blue pass for empty and unknown values", () => {
    const [ash, misty] = buildProfiles(
      [
        row("Ash", {
          pass_color: "toString",
          pass_pattern: "x",
          pass_frame: "constructor",
          favorite_type: "y",
        }),
        row("Misty", {
          pass_color: "gold",
          pass_pattern: "forest",
          pass_frame: "lace",
          pass_text: "aqua",
          favorite_type: "water",
        }),
      ],
      [],
      [],
    );
    expect(ash).toMatchObject({
      color: "blue",
      pattern: "rings",
      frame: "classic",
      text: "white",
      favoriteType: null,
    });
    expect(misty).toMatchObject({
      color: "gold",
      pattern: "forest",
      frame: "lace",
      text: "aqua",
      favoriteType: "water",
    });
  });
});

describe("ProfileSchema", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const valid = {
    name: " Ash ",
    avatar: "red",
    motto: "",
    favoriteType: null,
    color: "blue",
    pattern: "dots",
    frame: "gold",
    text: "mint",
    favorites: [id, null, null],
  };
  it("accepts a normal profile and trims the name", () => {
    expect(ProfileSchema.parse(valid).name).toBe("Ash");
  });
  it.each([
    ["empty name", { name: "  " }],
    ["long motto", { motto: "x".repeat(61) }],
    ["unknown color", { color: "pink" }],
    ["unknown frame", { frame: "url(x)" }],
    ["unknown text color", { text: "#fff" }],
    ["the same card twice", { favorites: [id, id, null] }],
    ["four cards", { favorites: [id, null, null, null] }],
  ])("rejects %s", (_, change) => {
    expect(ProfileSchema.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});
