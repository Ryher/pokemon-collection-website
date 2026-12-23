/**
 * Self-drawn trainer avatar (20×20): head and shoulders from the front, recolored per member
 * (Spec 2.6). c = cap/jacket, C = brim and seams (darker), s = skin, S = skin in the shade,
 * h = hair, r = mouth, w = logo/collar, k = outline and eyes.
 */
export const AVATAR_SIZE = 20;

export const AVATAR_MAP = [
  "......kkkkkkkk......",
  "....kkcccccccckk....",
  "...kcccccccccccck...",
  "..kcccccwwwwccccck..",
  "..kccccccwwcccccck..",
  "..kcccccccccccccck..",
  ".kCCCCCCCCCCCCCCCCk.",
  ".kkCCCCCCCCCCCCCCkk.",
  ".khhSSSSSSSSSSSShhk.",
  ".khhsssssssssssshhk.",
  ".khhsskssssssksshhk.",
  ".khhsskssssssksshhk.",
  "..kSssssssssssssSk..",
  "...kssssrrrrssssk...",
  "....kksssssssskk....",
  "...kkkkSSSSSSkkkk...",
  "..kccckSSSSSSkccck..",
  ".kccccckwwwwkccccck.",
  ".kcCcccckcckccccCck.",
  "kccCccccckkcccccCcck",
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
  S: "var(--icon-skin-dark)",
  h: "var(--icon-hair)",
  r: "var(--icon-hair)",
};
