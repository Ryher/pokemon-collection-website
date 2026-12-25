/** Trainer profiles (Spec 2.6): what can be customized. Client-safe. */
import { z } from "zod";
import { AVATARS } from "@/lib/avatars";
import type { CardLang } from "@/lib/domain";
import { HALL_KINDS, type HallKind } from "@/lib/showroom/hallKind";

/** Colors of the pass, see `--pass-*` in styles/tokens.css. */
export const PASS_COLORS = {
  blue: "Blau",
  red: "Rot",
  green: "Grün",
  gold: "Gold",
  violet: "Violett",
  black: "Schwarz",
} as const;
export type PassColor = keyof typeof PASS_COLORS;

/** Self-drawn backgrounds (lib/trainer/passArt.ts, the first ones in trainer.module.css). */
export const PASS_PATTERNS = {
  rings: "Ringe",
  stripes: "Streifen",
  dots: "Punkte",
  zigzag: "Zickzack",
  rays: "Strahlen",
  checks: "Karo",
  diamonds: "Rauten",
  flowers: "Blumen",
  hearts: "Herzen",
  stars: "Sterne",
  bolts: "Blitze",
  paws: "Pfoten",
  balls: "Bälle",
  tech: "Technik",
  forest: "Wald",
  city: "Stadt",
  desert: "Wüste",
  mountains: "Gebirge",
  volcano: "Vulkan",
  snow: "Schnee",
  cave: "Höhle",
  beach: "Strand",
  sea: "Meer",
  sky: "Himmel",
  space: "Weltraum",
  plain: "Schlicht",
} as const;
export type PassPattern = keyof typeof PASS_PATTERNS;

/** Self-drawn frames (lib/trainer/passArt.ts). */
export const PASS_FRAMES = {
  classic: "Klassisch",
  box: "Lagerbox",
  gold: "Goldperlen",
  lace: "Spitze",
  vines: "Ranken",
  jags: "Zacken",
  chess: "Schachbrett",
  film: "Filmstreifen",
  steel: "Stahlplatten",
  tech: "Hightech",
} as const;
export type PassFrame = keyof typeof PASS_FRAMES;

/** Text colors, see `--pass-text-*` in styles/tokens.css (a test checks the contrast). */
export const PASS_TEXTS = {
  white: "Weiß",
  yellow: "Gelb",
  orange: "Orange",
  pink: "Rosa",
  lavender: "Flieder",
  sky: "Himmelblau",
  aqua: "Türkis",
  mint: "Mint",
} as const;
export type PassText = keyof typeof PASS_TEXTS;

export const TYPE_LABELS: Record<HallKind, string> = {
  grass: "Pflanze",
  fire: "Feuer",
  water: "Wasser",
  lightning: "Elektro",
  psychic: "Psycho",
  fighting: "Kampf",
  darkness: "Unlicht",
  metal: "Metall",
  dragon: "Drache",
  fairy: "Fee",
  colorless: "Farblos",
};

export const FAVORITE_SLOTS = 3;
export const NAME_MAX = 20;
export const MOTTO_MAX = 60;

const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as [T, ...T[]];

/** Body of PUT /api/profile. */
export const ProfileSchema = z.object({
  name: z.string().trim().min(1).max(NAME_MAX),
  avatar: z.enum(AVATARS.map((a) => a.key)),
  motto: z.string().trim().max(MOTTO_MAX),
  favoriteType: z.enum(HALL_KINDS).nullable(),
  color: z.enum(keys(PASS_COLORS)),
  pattern: z.enum(keys(PASS_PATTERNS)),
  frame: z.enum(keys(PASS_FRAMES)),
  text: z.enum(keys(PASS_TEXTS)),
  /** Collection items by slot, null = empty slot */
  favorites: z
    .array(z.uuid().nullable())
    .length(FAVORITE_SLOTS)
    .refine((ids) => {
      const set = ids.filter(Boolean);
      return new Set(set).size === set.length;
    }, "Jede Karte nur einmal"),
});
export type ProfileInput = z.infer<typeof ProfileSchema>;

export interface FavoriteCard {
  /** Collection item, links to /pokedex/[id] */
  itemId: string;
  name: string;
  setName: string;
  number: string;
  lang: CardLang;
  thumbUrl: string | null;
  imageUrl: string | null;
}

/** Everything a trainer pass shows. */
export interface TrainerProfile {
  id: string;
  name: string;
  avatar: string | null;
  since: string | null;
  motto: string;
  favoriteType: HallKind | null;
  color: PassColor;
  pattern: PassPattern;
  frame: PassFrame;
  text: PassText;
  /** Copies this member added to the shared collection, and what they are worth */
  cards: number;
  valueEur: number;
  best: { itemId: string; name: string; valueEur: number } | null;
  favorites: (FavoriteCard | null)[];
}

/** Row of `members` with the profile columns. */
export interface ProfileRow {
  user_id: string;
  display_name: string | null;
  avatar: string | null;
  created_at: string;
  motto: string | null;
  favorite_type: string | null;
  pass_color: string | null;
  pass_pattern: string | null;
  pass_frame: string | null;
  pass_text: string | null;
}

/** Fields of a collection entry that profiles need. */
export interface ProfileEntry {
  id: string;
  quantity: number;
  valueEur: number | null;
  addedBy: { id: string } | null;
  card: {
    name: string;
    setName: string;
    number: string;
    lang: string;
    thumbUrl: string | null;
    imageUrl: string | null;
  };
}

const known = <T extends string>(o: Record<T, unknown>, value: string | null, fallback: T): T =>
  value !== null && Object.hasOwn(o, value) ? (value as T) : fallback;

export const toFavorite = (e: ProfileEntry): FavoriteCard => ({
  itemId: e.id,
  name: e.card.name,
  setName: e.card.setName,
  number: e.card.number,
  lang: e.card.lang as CardLang,
  thumbUrl: e.card.thumbUrl,
  imageUrl: e.card.imageUrl,
});

/** Builds the passes of all members (pure, unit tested). */
export function buildProfiles(
  members: ProfileRow[],
  entries: ProfileEntry[],
  favorites: { user_id: string; slot: number; item_id: string }[],
): TrainerProfile[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  return members.map((m) => {
    const mine = entries.filter((e) => e.addedBy?.id === m.user_id);
    let best: ProfileEntry | null = null;
    for (const e of mine) if (e.valueEur !== null && e.valueEur > (best?.valueEur ?? 0)) best = e;
    return {
      id: m.user_id,
      name: m.display_name ?? "Ohne Namen",
      avatar: m.avatar,
      since: m.created_at,
      motto: m.motto ?? "",
      favoriteType: HALL_KINDS.find((k) => k === m.favorite_type) ?? null,
      color: known(PASS_COLORS, m.pass_color, "blue"),
      pattern: known(PASS_PATTERNS, m.pass_pattern, "rings"),
      frame: known(PASS_FRAMES, m.pass_frame, "classic"),
      text: known(PASS_TEXTS, m.pass_text, "white"),
      cards: mine.reduce((n, e) => n + e.quantity, 0),
      valueEur:
        Math.round(mine.reduce((s, e) => s + (e.valueEur ?? 0) * e.quantity, 0) * 100) / 100,
      best: best && { itemId: best.id, name: best.card.name, valueEur: best.valueEur! },
      favorites: Array.from({ length: FAVORITE_SLOTS }, (_, i) => {
        const slot = favorites.find((f) => f.user_id === m.user_id && f.slot === i + 1);
        const entry = slot && byId.get(slot.item_id);
        return entry ? toFavorite(entry) : null;
      }),
    };
  });
}
