/**
 * Self-drawn trainer avatar (16×16): one head with a cap, recolored per member (Spec 2.6).
 * c = cap/shirt, C = cap brim (darker), s = skin, h = hair, r = mouth, w = cap logo, k = outline.
 */
export const AVATAR_MAP = [
  "................",
  ".....kkkkkk.....",
  "....kccccccck...",
  "...kcccwwcccck..",
  "...kccccccccck..",
  "...kCCCCCCCCCCCk",
  "...khhsssssssk..",
  "...khssksskssk..",
  "...khssssssssk..",
  "...ksssrrssssk..",
  "....ksssssssk...",
  ".....kkkkkkk....",
  "....kcccccccck..",
  "...kcccccccccck.",
  "..kcccccccccccck",
  "..kkkkkkkkkkkkkk",
] as const;

/** Cap colors per avatar key (keys match lib/avatars.ts). */
export const AVATAR_COLORS: Record<string, { c: string; C: string }> = {
  red: { c: "var(--icon-red)", C: "var(--icon-red-dark)" },
  blue: { c: "var(--icon-blue)", C: "var(--icon-blue-dark)" },
  green: { c: "var(--icon-green)", C: "var(--icon-green-dark)" },
  gold: { c: "var(--icon-gold)", C: "var(--icon-gold-dark)" },
  purple: { c: "var(--icon-purple)", C: "var(--icon-purple-dark)" },
  orange: { c: "var(--icon-orange)", C: "var(--icon-orange-dark)" },
};

export const AVATAR_BASE: Record<string, string> = {
  k: "var(--icon-outline)",
  w: "var(--icon-white)",
  s: "var(--icon-skin)",
  h: "var(--icon-hair)",
  r: "var(--icon-red-dark)",
};
