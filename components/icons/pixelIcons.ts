/**
 * Self-made pixel art (Spec 3.1: no game assets): one character = one pixel, "." is transparent,
 * "x" takes the color of the icon. Menu icons are tilted single-color line drawings on a 32×32 grid.
 */

export const ICON_SIZE = 32;

export const PIXEL_ICONS = {
  /** Tilted camera – the scanner. */
  scanner: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................xx..............",
    "............xxxx..x.............",
    ".........xxx.......x......xxx...",
    ".........x..........x..xxx.xx...",
    ".........x...........xx....xxx..",
    "........x...................xx..",
    "........x...................xx..",
    "......xxx....xxxxxxx....xxx.xx..",
    "..xxxx......xxxxxxxxxx..xx..xxx.",
    "..x........xxx.....xxxx......xx.",
    "...x......xxx..xxx..xxx......xx.",
    "...x...x..xx..xx.xx..xx......xx.",
    "...x.xx...xx..x...xx.xxx.....xxx",
    "...x......xx..x....x..xx......xx",
    "....x.....xx..x...xx.xxx......xx",
    "....x.....xx..xxxxx..xx.......xx",
    "....x.....xxx...xx..xxx.......xx",
    "....x......xxx.....xxx.........x",
    ".....x......xxxxxxxxxx.......xxx",
    ".....x.......xxxxxxx.....xxxxxxx",
    ".....x...............xxxxxxxx...",
    ".....x...........xxxxxxxx.......",
    "......x......xxxxxxxx...........",
    "......x..xxxxxxxx...............",
    "......xxxxxxx...................",
    "......xxx.......................",
    "................................",
    "................................",
  ],
  /** Handheld device with screen and pad – the collection. */
  pokedex: [
    "................................",
    "............xx..................",
    "............x.xxx...............",
    "...........x.....xxx............",
    "...........x........xxxx........",
    "...........x..xx........xxx.....",
    "..........x...x.xxx........xxx..",
    "..........x...x....xxxx.....xx..",
    "..........x..x.x.......xx..xx...",
    ".........x...x..xx......x..xx...",
    ".........x...x....xx...x...xx...",
    ".........x...x.........x..xx....",
    "........x...x..........x..xx....",
    "........x...x.........x...xx....",
    "........x...xx........x..xx.....",
    "........xx....xxx.....x..xx.....",
    ".......x..xxx....xxx.x...xx.....",
    ".......x.....xxx....xx..xx......",
    ".......x........xxx.....xx......",
    "......x...xxx......xxx..xx......",
    "......x..xx.xx........xxxx......",
    "......x.xx...xx........xx.......",
    ".....x..x....xx........xx.......",
    ".....x...x...x...xxxx..xx.......",
    ".....x...xxxxx...xxx..xx........",
    "....x.................xx........",
    "....xxx.......xxxx....xx........",
    "....xxxxxx....xxx....xx.........",
    "......xxxxxxx........xx.........",
    ".........xxxxxxxx....xx.........",
    "............xxxxxxxxxx..........",
    "................xxxxxx..........",
  ],
  /** Trophy – the hall of fame. */
  showroom: [
    "................................",
    "................................",
    "................................",
    "............xxx.................",
    "............x..xxxx.............",
    "......xxxxxxx......xxxx.........",
    "......x.....x.x........xxxx.....",
    "......x.....x.x..........xx.....",
    "......x....x..x.........xxx.....",
    "......x....x..x.........xx.xx...",
    "......x....x..x.........xx...xxx",
    "......xx...x..x........xx....xx.",
    "........xx.x..x........xx....xx.",
    "..........xxx.........xx....xx..",
    "............x.........xx....xx..",
    ".............x.......xxxxxxxx...",
    ".............x......xx.....x....",
    "..............x....xx...........",
    "..............xxxxxx............",
    "...............x..x.............",
    "..............x..x..............",
    "..............x..x..............",
    ".......xxx....x..x..............",
    ".......x..xxxx..x...............",
    ".......x.....xxxxxx.............",
    "......x............xxxx.........",
    "......x..............xx.........",
    "......xxxx...........xx.........",
    "......xxxxxxxx......xx..........",
    ".........xxxxxxxxxx.xx..........",
    ".............xxxxxxxxx..........",
    "..................xxx...........",
  ],
  /** ID card with a portrait – the team pass. */
  trainer: [
    "................................",
    "................................",
    "................................",
    "................................",
    ".........................xxx....",
    ".....................xxxx.xx....",
    ".................xxxx.....xxx...",
    "..............xxx..........xx...",
    "..........xxxx.......xxxx..xx...",
    "......xxxx.......xxxx...x..xx...",
    "..xxxx.......xx..x..xxxx.x.xxx..",
    "xx........xxx.....x.x..x.x..xx..",
    "x.....xxxx........x.x..x.x..xx..",
    ".x..xx............x.xxxx.x..xxx.",
    ".x.............xx.x.......x..xx.",
    ".x.........xxxx....x......x..xx.",
    ".x.....xxxx........x...xxxx..xx.",
    "..x..xx............xxxx......xxx",
    "..x...........................xx",
    "..x..........xx...........xx..xx",
    "...x.....xxxx.........xxxx....xx",
    "...x..xxx.........xxxx........xx",
    "...x..........xxxx...........xxx",
    "....x.....xxxx...........xxxxxxx",
    "....x..xxx...........xxxxxxxx...",
    "....x...........xxxxxxxxx.......",
    "....x.......xxxxxxxxx...........",
    ".....x..xxxxxxxx................",
    ".....xxxxxxx....................",
    ".....xxx........................",
    "................................",
    "................................",
  ],
  /** Purse with a clasp – the shared budget. */
  kasse: [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    ".....................xxx........",
    ".................xxxx...xx......",
    "............xxxxx.........xx....",
    "........xxxx..............xxxx..",
    ".....xxx..............xxxx..xx..",
    "....x.............xxxx......xx..",
    "....x........xxxxx..........xxx.",
    "...x.....xxxx..............xxxx.",
    "...x.xxxx..............xxxx..xx.",
    "..xxx...............xxx......xx.",
    "..x......xx.........x..xxx...xx.",
    "..x...xxx...........x..xxx...xxx",
    "...x.................x.xxx....xx",
    "...x.................x......xxxx",
    "...x.................x..xxxx..xx",
    "...x.................xxx......xx",
    "....x.........................xx",
    "....x..........................x",
    "....x...........xxx..........xxx",
    "....x......xxxxx........xxxxxxxx",
    "....x...xxx........xxxxxxxxxx...",
    ".....x.......xxxxxxxxxxx........",
    ".....x..xxxxxxxxxxx.............",
    ".....xxxxxxxx...................",
    ".....xxx........................",
    "................................",
    "................................",
  ],
  /** Panel with three sliders – the options. */
  optionen: [
    "................................",
    "................................",
    "..........xx....................",
    "..........x.xxxx................",
    ".........x......xxxx............",
    ".........x..........xxxx........",
    ".........x..............xxxx....",
    "........x..xx...............xxx.",
    "........x....xxx....xxx......xx.",
    "........x.......xx..xxx.....xx..",
    "........x...........xxx.....xx..",
    ".......x...........xxx..xx..xx..",
    ".......x...........xxx.....xx...",
    ".......x.....xx............xx...",
    "......x..x...xxx...........xx...",
    "......x......xxx...........xx...",
    "......x.....xxx.xx........xx....",
    ".....x......xxx...xxxx....xx....",
    ".....x................xx..xx....",
    ".....x...................xx.....",
    ".....x...................xx.....",
    "....x..xxx.......x.......xx.....",
    "....x.....xxxx...xx.....xx......",
    "....x...........xxx.....xx......",
    "...x............xxx.x...xx......",
    "...xxx.........xxx...x..xx......",
    "...xxxxxxx.......x.....xx.......",
    ".....xxxxxxxxx.........xx.......",
    ".........xxxxxxxxx.....xx.......",
    ".............xxxxxxxxxxx........",
    ".................xxxxxxx........",
    ".....................xx.........",
  ],
} as const satisfies Record<string, readonly string[]>;

export type PixelIconName = keyof typeof PIXEL_ICONS;

/** One color per menu icon, like the main menu of the games. */
export const ICON_COLORS: Record<PixelIconName, string> = {
  scanner: "var(--icon-peach)",
  pokedex: "var(--icon-crimson)",
  showroom: "var(--icon-sky)",
  trainer: "var(--icon-lemon)",
  kasse: "var(--icon-violet)",
  optionen: "var(--icon-mint)",
};

/** Small symbols for the bars; "k" is the dark outline. */
export const PIXEL_GLYPHS = {
  /** Red cross: back to the main menu / close. */
  close: [
    ".kkk.....kkk.",
    "kxxxk...kxxxk",
    "kxxxxk.kxxxxk",
    ".kxxxxkxxxxk.",
    "..kxxxxxxxk..",
    "...kxxxxxk...",
    "...kxxxxxk...",
    "..kxxxxxxxk..",
    ".kxxxxkxxxxk.",
    "kxxxxk.kxxxxk",
    "kxxxk...kxxxk",
    ".kkk.....kkk.",
  ],
  /** Blue turn-around arrow: one step back. */
  back: [
    "...kk...kkkk.",
    "..kxxk..kxxxk",
    ".kxxxxk.kxxxk",
    "kxxxxxxkkxxxk",
    "kkkxxxkkkxxxk",
    "..kxxxk.kxxxk",
    "..kxxxk.kxxxk",
    "..kxxxkkkxxxk",
    "..kxxxxxxxxxk",
    "...kxxxxxxxk.",
    "....kxxxxxk..",
    ".....kkkkk...",
  ],
} as const satisfies Record<string, readonly string[]>;

export type PixelGlyphName = keyof typeof PIXEL_GLYPHS;

export const GLYPH_COLORS: Record<PixelGlyphName, string> = {
  close: "var(--glyph-close)",
  back: "var(--glyph-back)",
};

export interface PixelRun {
  x: number;
  y: number;
  width: number;
  color: string;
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
      runs.push({ x, y, width: end - x, color: ch });
      x = end;
    }
  });
  return runs;
}
