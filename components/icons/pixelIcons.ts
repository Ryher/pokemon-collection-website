/**
 * Self-made pixel art (Spec 3.1: no game assets): one character = one pixel, "." is transparent.
 * Menu icons are tilted line drawings on a 36×36 grid: "x" bright line, "o" half tone in the
 * corners of the steps, "k" dark body and rim. The right and bottom sides are thick (depth).
 */

export const ICON_SIZE = 36;

export const PIXEL_ICONS = {
  /** Camera – the scanner. */
  scanner: [
    "....................................",
    "....................................",
    "....................................",
    "....................................",
    "..............kkkkkk................",
    "...........kkkoxxxxok...............",
    "..........kxxxxokkoxok.kkkkk........",
    "..........kxokkkkkkoxokoxxxok.......",
    ".........koxkkkkkkkkoxxxooxxxk......",
    "....kkkkkkxokkkkkkkkkkkkkkoxxk......",
    "...kxxxxooxkkkkkkkkkkkkkoxkxxok.....",
    "...kxxxxxxxkkoxxxxxokkkkxxkxxxk.....",
    "..koxxxxxokoxxokkkoxxokkkkkxxxk.....",
    ".kxxxokkkkoxokkkkkkkoxokkkkoxxk.....",
    ".kxokkkkkkxokoxxxxxokoxkkkkkxxk.....",
    ".koxkkkkkoxkoxxxoxxxokxokkkkxxok....",
    "..kxkkkkkxokxxokkkoxxkoxkkkkxxxk....",
    "..kxkkkkkxkkxxkkkkkxxkkxkkkkoxxk....",
    "..kxokkkkxkkxokkkkkoxkkxkkkkkxxk....",
    "..koxkkkkxkkxxkkkkkxxkkxkkkkkxxk....",
    "...kxkkkkxokxxokkkoxxkoxkkkkkxxk....",
    "...kxkkkkoxkoxxxoxxxokxokkkkkoxok...",
    "...kxokkkkxokoxxxxxokoxkkkkkkoxxk...",
    "...koxkkkkoxokkkkkkkoxokkkkkoxxxk...",
    "....kxkkkkkoxxokkkoxxokkoxxxxxxxk...",
    "....kxkkkkkkkoxxxxxooxxxxxxxxokk....",
    "....kxokkkkkkkkkoxxxxxxxxokkkk......",
    "....koxkkkkkoxxxxxxxxokkkk..........",
    ".....kxooxxxxxxxxokkkk..............",
    ".....kxxxxxxxokkkk..................",
    ".....kxxxokkkk......................",
    "......kkkk..........................",
    "....................................",
    "....................................",
    "....................................",
    "....................................",
  ],
  /** Handheld scanner with screen and lens – the collection. */
  pokedex: [
    "....................................",
    ".............kk.....................",
    "............kxokk...................",
    "...........koxxxokk.................",
    "...........kxokoxxokk...............",
    "...........kxkkkkoxxokk.............",
    "..........koxkkxxokoxxokk...........",
    "..........kxokoxoxxokoxxokk.........",
    "..........kxkkxokkoxxokoxxokk.......",
    ".........koxkoxkkkkkoxxokoxxok......",
    ".........kxokxokkkkkkkoxxkoxxxk.....",
    ".........kxkoxkkkkkkkkkoxkxxxxk.....",
    "........koxkxokkkkkkkkkxokxxxok.....",
    "........kxokxxokkkkkkkoxkoxxxk......",
    "........kxokkoxxokkkkkxokxxxxk......",
    ".......koxxxokkoxxokkoxkkxxxok......",
    ".......kxokoxxokkoxxoxokoxxxk.......",
    ".......kxkkkkoxxokkoxxkkxxxok.......",
    "......koxkkoxxxoxxokkkkkxxxk........",
    "......kxokoxokoxooxxokkoxxxk........",
    "......kxkkxokkkoxkkoxxoxxxok........",
    ".....koxkkxkkxkkxkkkkoxxxxk.........",
    ".....kxokkxokkkoxkkxxkoxxxk.........",
    ".....kxokkoxokoxokkxxkxxxok.........",
    ".....kxxxokoxxxokkkkkkxxxk..........",
    ".....kxxxxxokkkkkkkkkoxxxk..........",
    "......koxxxxxokkkkxxkxxxok..........",
    ".......kkoxxxxxokkxxkxxxk...........",
    ".........kkoxxxxxokkoxxok...........",
    "...........kkoxxxxxoxxxk............",
    ".............kkoxxxxxxxk............",
    "...............kkoxxxxok............",
    ".................kkoxxk.............",
    "...................kkk..............",
    "....................................",
    "....................................",
  ],
  /** Trophy – the hall of fame. */
  showroom: [
    "....................................",
    ".............kkk....................",
    "............kxxokkkk................",
    "......kkkkkkoxoxxxxokkkk............",
    ".....koxxxxxxxokkkoxxxxokkkk........",
    ".....kxxokkoxxxokkkkkoxxxxxokk......",
    ".....kxok..kxooxxxxokkkkkoxxxxk.....",
    ".....kxk...kxkkkkkoxxxokkkoxxxok....",
    ".....kxk...kxkkkkkkkkoxxxxoxxxxokk..",
    ".....kxok..kxkkkkkkkkkkkkoxxxooxxok.",
    ".....kxxok.kxkkkkkkkkkkkkkxxxkkoxxok",
    ".....koxxokkxkkkkkkkkkkkkoxxxk.koxxk",
    "......koxxokxkkkkkkkkkkkkxxxxk..koxk",
    ".......koxxoxkkkkkkkkkkkoxxxok..koxk",
    "........koxxxokkkkkkkkkkxxxxk..koxok",
    ".........kkoxxkkkkkkkkkoxxxok.koxxk.",
    "...........kxxkkkkkkkkoxxxxkkkoxxok.",
    "...........koxokkkkkkkxxxxooxxxokk..",
    "............kxxokkkkkoxxxxxxxokk....",
    "............koxxokkoxxxxokkkkk......",
    ".............koxxxxxxxxok...........",
    "..............kxxxxxxxok............",
    ".............koxooxokkk.............",
    "............koxokkxk................",
    "............kxokkkxk................",
    ".........kkkoxkkkkxok...............",
    "........kxxxxokkkkoxk...............",
    "........kxoxxokkkkkxk...............",
    ".......koxkkoxxxxooxokkk............",
    ".......kxokkkkkkoxxxxxxok...........",
    ".......kxxxokkkkkkkkkoxxxk..........",
    ".......kxxxxxxxokkkkkoxxxk..........",
    "........kkoxxxxxxxxooxxxok..........",
    "..........kkkkoxxxxxxxxxk...........",
    "..............kkkkkoxxxok...........",
    "...................kkkkk............",
  ],
  /** ID card with a portrait – the team pass. */
  trainer: [
    "....................................",
    "....................................",
    "....................................",
    "....................................",
    "....................................",
    "....................................",
    "........................kkkk........",
    "....................kkkkoxxok.......",
    "................kkkkoxxxxoxxk.......",
    "............kkkkoxxxxokoxxoxok......",
    "........kkkkoxxxxokkoxxxoxkxxk......",
    "....kkkkoxxxxokkkoxxxokkkxoxxk......",
    "..kkoxxxxokkkkkkxxokkkkkkoxxxk......",
    ".kxxxokkkkkkkkkkxokkxxxkkkxoxok.....",
    ".kxokkkkkkkoxxkkxokkxoxkkkxkxxk.....",
    ".koxkkkoxxxxokkkoxkkxxxkkkxkxxk.....",
    "..kxkxxxokkkkkkkkxkkkkkkkkxoxxk.....",
    "..kxkkkkkkoxxkkkkxkkkkoxxkoxoxok....",
    "..kxokkoxxxokkkkkxokxxxokkoxkxxk....",
    "..koxkxxokkkkkkkkoxkkkkkoxxxkxxk....",
    "...kxkkkkkkkkoxxkkxooxxxxokkkxxk....",
    "...kxkkkkoxxxxokkkxxxokkkoxxkoxok...",
    "...kxokxxxokkkkkkkkkkoxxxxokkoxxk...",
    "...koxkkkkkkkkkkkoxxxxokkkkkoxxxk...",
    "....kxkkkkkkkoxxxxokkkkkoxxxxxxxk...",
    "....kxkkkoxxxxokkkkkoxxxxxxxxokk....",
    "....kxokxxokkkkkoxxxxxxxxokkkk......",
    "....koxkkkkkoxxxxxxxxokkkk..........",
    ".....kxooxxxxxxxxokkkk..............",
    ".....kxxxxxxxokkkk..................",
    ".....kxxxokkkk......................",
    "......kkkk..........................",
    "....................................",
    "....................................",
    "....................................",
    "....................................",
  ],
  /** Wallet with bank notes – the shared budget. */
  kasse: [
    "....................................",
    "....................................",
    "....................................",
    "....................................",
    "................kkk.................",
    "...............kxxokkkk.............",
    "..........kkkkkoxoxxxxokkkk.........",
    ".........kxxxooxokkkkoxxxxokk.......",
    "........koxooxxxxokkkkkkkoxxxk......",
    "......kkkxokkkkkoxxxxxokkkkoxk......",
    ".....kxxoxokkkkkkkkkkoxxxkkoxk......",
    ".....kxoxxxxokkkkkkkkkkoxkkxok......",
    "....koxkkkkoxxxxokkkkkkxokkxk.......",
    "....kxxokkkkkkkoxxxxokoxkkkxk.......",
    "....kxoxxxxokkkkkkkoxxxxokoxk.......",
    "....kxkkkkoxxxxokkkkkkkoxxxxokkk....",
    "...koxkkkkkkkkoxxxxokkkkkkkoxxxok...",
    "...kxokkkkkkkkkkkkoxxxxokkkkkoxxk...",
    "...kxkkkkkkkkkkkkkkkkkoxxxxokoxxk...",
    "...kxkkkkkkkkkkkkkkkkkkkkkoxxxxxk...",
    "..koxkkkkkkkkkkkkkkkkkkkkkkkoxxok...",
    "..kxokkkkkkkkkkkkkkkoxxxxokkoxxk....",
    "..kxkkkkkkkkkkkkkkkoxokkoxxxxxxk....",
    "..kxkkkkkkkkkkkkkkkxokkkkkkoxxxk....",
    ".koxkkkkkkkkkkkkkkkxokkxxkkkxxok....",
    ".kxokkkkkkkkkkkkkkkoxokxxkkoxxk.....",
    ".kxxokkkkkkkkkkkkkkkxxokkkkxxxk.....",
    ".kxxxxxxokkkkkkkkkkkkoxxxxoxxxk.....",
    ".kxxxxxxxxxxokkkkkkkkkkkkoxxxok.....",
    "..kkoxxxxxxxxxxxokkkkkkkkkoxxk......",
    "....kkkkoxxxxxxxxxxxokkkkkoxxk......",
    "........kkkkoxxxxxxxxxxxooxxxk......",
    "............kkkkoxxxxxxxxxxxok......",
    "................kkkkoxxxxxxxk.......",
    "....................kkkkoxxxk.......",
    "........................kkkk........",
  ],
  /** Open clamshell handheld – the options. */
  optionen: [
    "....................................",
    "..............kk....................",
    ".............kxokk..................",
    "............koxxxokk................",
    "............kxokoxxokk..............",
    "............kxkkkkoxxokk............",
    "...........koxkkxokkoxxokk..........",
    "...........kxokkxxxokkoxxokk........",
    "...........kxkkoxooxxokkoxxokk......",
    "..........koxkkxokkkoxxokkoxxokk....",
    "..........kxokkxkkkkkkoxxokkoxxok...",
    "..........kxkkkxkkkkkkkkoxxkkoxxk...",
    ".........koxkkoxkkkkkkkkkoxkkxxxk...",
    ".........kxokkxokkkkkkkkkxokkxxok...",
    ".........kxkkkxokkkkkkkkkxkkoxxk....",
    "........koxkkkoxxokkkkkkoxkkxxxk....",
    "........kxokkkkkoxxokkkkxokkxxxk....",
    ".......koxokkkkkkkoxxokoxkkoxxok....",
    "......koxoxxokkkkkkkoxxxokkxxxk.....",
    ".....koxokkoxxokkkkkkkoxkkkxxxk.....",
    ".....kxokkkkkoxxokkkkkkkkkoxxok.....",
    "....koxkkkkoxokoxxokkkkkkkxxxk......",
    "...koxokkkoxoxxokoxxokkkkkxxxk......",
    "..koxokkkoxokkoxxokoxxokkoxxxk......",
    "..kxokkkoxokkkkkoxxokoxxoxxxok......",
    "..kxxxooxxokkkkkkkoxkkkoxxxxk.......",
    "..kxxxxxooxxokkkkoxokkkoxxxok.......",
    "..koxxxxxxooxxxooxokkkoxxxxk........",
    "...kkoxxxxxxokoxxokkkkxxxxok........",
    ".....kkoxxxxxxokkkkkkoxxxok.........",
    ".......kkoxxxxxxokkkoxxxok..........",
    ".........koxxxxxxxooxxxxk...........",
    "..........kkoxxxxxxxxxxok...........",
    "............kkoxxxxxxxok............",
    "..............kkoxxxxok.............",
    "................kkoxok..............",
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

/** Small symbols for bars and buttons; "k" is the dark outline. */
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
  /** Previous step. */
  prev: [
    ".......kk",
    ".....kkxk",
    "...kkxxxk",
    ".kkxxxxxk",
    "kxxxxxxxk",
    ".kkxxxxxk",
    "...kkxxxk",
    ".....kkxk",
    ".......kk",
  ],
  /** Next step. */
  next: [
    "kk.......",
    "kxkk.....",
    "kxxxkk...",
    "kxxxxxkk.",
    "kxxxxxxxk",
    "kxxxxxkk.",
    "kxxxkk...",
    "kxkk.....",
    "kk.......",
  ],
  /** From the start. */
  restart: [
    "kkkk.......kk",
    "kxxk.....kkxk",
    "kxxk...kkxxxk",
    "kxxk.kkxxxxxk",
    "kxxkkxxxxxxxk",
    "kxxk.kkxxxxxk",
    "kxxk...kkxxxk",
    "kxxk.....kkxk",
    "kkkk.......kk",
  ],
  /** Holo print. */
  star: [
    ".....x.....",
    ".....x.....",
    "....xxx....",
    "....xxx....",
    "xxxxxxxxxxx",
    ".xxxxxxxxx.",
    "..xxxxxxx..",
    "..xxxxxxx..",
    ".xxxx.xxxx.",
    ".xx.....xx.",
  ],
  /** Reverse holo print. */
  diamond: [
    "....x....",
    "...xxx...",
    "..xxxxx..",
    ".xxxxxxx.",
    "xxxxxxxxx",
    ".xxxxxxx.",
    "..xxxxx..",
    "...xxx...",
    "....x....",
  ],
} as const satisfies Record<string, readonly string[]>;

export type PixelGlyphName = keyof typeof PIXEL_GLYPHS;

export const GLYPH_COLORS: Record<PixelGlyphName, string> = {
  close: "var(--glyph-close)",
  back: "var(--glyph-back)",
  prev: "currentColor",
  next: "currentColor",
  restart: "currentColor",
  star: "currentColor",
  diamond: "currentColor",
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
