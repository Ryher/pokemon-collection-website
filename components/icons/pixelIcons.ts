/**
 * Self-made pixel icons on a 16×16 grid (Spec 3.1: no game assets).
 * One character = one pixel; "." is transparent. Colors map to tokens in styles/tokens.css.
 */

export const ICON_SIZE = 16;

export const ICON_PALETTE = {
  k: "var(--icon-outline)",
  w: "var(--icon-white)",
  r: "var(--icon-red)",
  R: "var(--icon-red-dark)",
  o: "var(--icon-orange)",
  O: "var(--icon-orange-dark)",
  g: "var(--icon-green)",
  G: "var(--icon-green-dark)",
  d: "var(--icon-green-dark)",
  y: "var(--icon-gold)",
  Y: "var(--icon-gold-dark)",
  h: "var(--icon-gold-light)",
  b: "var(--icon-blue)",
  l: "var(--icon-blue-light)",
  s: "var(--icon-screen)",
  n: "var(--icon-brown)",
  p: "var(--icon-purple)",
} as const;

export type IconColor = keyof typeof ICON_PALETTE;

export const PIXEL_ICONS = {
  /** Camera with a red/white body – the scanner. */
  scanner: [
    "................",
    "................",
    "....kkkkk.......",
    "...krrrrrk......",
    ".kkkkkkkkkkkkkk.",
    ".krrrrrrrrrrwwk.",
    ".krrrrkkkkrrrrk.",
    ".krrrkbbbbkrrrk.",
    ".kwwkbbllbbkwwk.",
    ".kwwkbblbbbkwwk.",
    ".kwwkbbbbbbkwwk.",
    ".kwwwkbbbbkwwwk.",
    ".kwwwwkkkkwwwwk.",
    ".kwwwwwwwwwwwwk.",
    ".kkkkkkkkkkkkkk.",
    "................",
  ],
  /** Red handheld device with a screen – the collection. */
  pokedex: [
    "................",
    "...kkkkkkkkkk...",
    "..krrrrrrrrrrk..",
    "..krbbrrrrrrrk..",
    "..krbbrrrrRRrk..",
    "..krrrrrrrrrrk..",
    "..krkkkkkkkkrk..",
    "..krksssssskrk..",
    "..krksssssskrk..",
    "..krksssssskrk..",
    "..krkkkkkkkkrk..",
    "..krrrrrrrrrrk..",
    "..krrkkrrrwwrk..",
    "..kRRRRRRRRRRk..",
    "...kkkkkkkkkk...",
    "................",
  ],
  /** Golden trophy – the hall of fame. */
  showroom: [
    "................",
    "...kkkkkkkkkk...",
    "kkkkhyyyyyyYkkkk",
    "k..khyyyyyyYk..k",
    "k..khyyyyyyYk..k",
    ".k.khyyyyyyYk.k.",
    "..kkhyyyyyyYkk..",
    "....khyyyyYk....",
    ".....khyyYk.....",
    "......kyYk......",
    "......kyYk......",
    ".....kyyyYk.....",
    "....kkkkkkkk....",
    "....knnnnnnk....",
    "....kkkkkkkk....",
    "................",
  ],
  /** Orange ID card – the team pass. */
  trainer: [
    "................",
    "................",
    "................",
    "kkkkkkkkkkkkkkkk",
    "kooooooooooooOOk",
    "kowwwwookkkkoOOk",
    "koooooooknnkoOOk",
    "kowwwwwwknnkoOOk",
    "koooooooklwkoOOk",
    "kowwwwookkkkoOOk",
    "kooooooooooooOOk",
    "kOOOOOOOOOOOOOOk",
    "kkkkkkkkkkkkkkkk",
    "................",
    "................",
    "................",
  ],
  /** Green wallet with a gold clasp – the shared budget. */
  kasse: [
    "................",
    "................",
    "................",
    "...kkkkkkkkk....",
    "..kgggggggggk...",
    ".kkkkkkkkkkkkkk.",
    ".kgggggggggggGk.",
    ".kggggggggkkkkkk",
    ".kggggggggkyyyhk",
    ".kggggggggkkkkkk",
    ".kgggggggggggGk.",
    ".kgggggggggggGk.",
    ".kGGGGGGGGGGGGk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  /** Green panel with three sliders – the options. */
  optionen: [
    "................",
    "................",
    ".kkkkkkkkkkkkkk.",
    ".kggggggggggggk.",
    ".kgggwwgggggggk.",
    ".kgddwwddddddgk.",
    ".kgggwwgggggggk.",
    ".kggggggggggggk.",
    ".kggggggggwwggk.",
    ".kgdddddddwwdgk.",
    ".kggggggggwwggk.",
    ".kggggggggggggk.",
    ".kggwwggggggggk.",
    ".kgdwwdddddddgk.",
    ".kggwwggggggggk.",
    ".kkkkkkkkkkkkkk.",
  ],
} as const satisfies Record<string, readonly string[]>;

export type PixelIconName = keyof typeof PIXEL_ICONS;

export interface PixelRun {
  x: number;
  y: number;
  width: number;
  color: IconColor;
}

/** Merges horizontal runs of the same color into one rect (fewer SVG nodes). */
export function toRuns(rows: readonly string[]): PixelRun[] {
  const runs: PixelRun[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      runs.push({ x, y, width: end - x, color: ch as IconColor });
      x = end;
    }
  });
  return runs;
}
