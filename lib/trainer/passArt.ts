/**
 * Backgrounds and frames of the trainer passes, in the manner of the PC box wallpapers of the games:
 * a motif tone on tone with the pass color, some with a landscape at the bottom, and a frame with its
 * own character. Everything here is drawn by ourselves (CLAUDE.md, design rules).
 */
import type { PassFrame, PassPattern } from "./profile";
import { PixelCanvas, type PixelMap } from "./pixelCanvas";

/** Tones of a pattern: both darker than the pass color, so every text color stays readable. */
export const PATTERN_TONES = { d: "var(--pass-dark)", k: "var(--pass-deep)" } as const;

export interface PatternArt {
  /** Repeated over the whole pass */
  tile?: PixelMap;
  /** Landscape along the lower edge, repeated sideways */
  bottom?: PixelMap;
  /** Along the upper edge */
  top?: PixelMap;
}

/** Always the same "random" numbers, so server and browser draw the same picture. */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const TAU = Math.PI * 2;

function star(
  c: PixelCanvas,
  x: number,
  y: number,
  r: number,
  tone: string,
  points = 5,
  inner = 0.45,
) {
  const corners = Array.from({ length: points * 2 }, (_, i): [number, number] => {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const l = i % 2 ? r * inner : r;
    return [x + Math.cos(a) * l, y + Math.sin(a) * l];
  });
  c.polygon(corners, tone);
}

const SPARKLE = ["...d...", "...d...", "..ddd..", "ddddddd", "..ddd..", "...d...", "...d..."];
const SMALL_SPARKLE = ["..k..", "..k..", "kkkkk", "..k..", "..k.."];

function flower(c: PixelCanvas, x: number, y: number, r: number, petal: string, eye: string) {
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 5;
    c.disc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, petal);
  }
  c.disc(x, y, r * 0.45, eye);
}

const flowers = () => {
  const c = new PixelCanvas(44, 44);
  flower(c, 11.5, 11.5, 5, "d", "k");
  flower(c, 33.5, 33.5, 5, "d", "k");
  flower(c, 33.5, 9.5, 2.8, "k", "d");
  flower(c, 10.5, 33.5, 2.8, "k", "d");
  return c.rows();
};

const HEART = [
  ".ddd...ddd.",
  "ddddd.ddddd",
  "ddddddddddd",
  "ddddddddddd",
  "ddddddddddd",
  ".ddddddddd.",
  "..ddddddd..",
  "...ddddd...",
  "....ddd....",
  ".....d.....",
];
const SMALL_HEART = [".kk.kk.", "kkkkkkk", "kkkkkkk", ".kkkkk.", "..kkk..", "...k..."];
const hearts = () =>
  new PixelCanvas(36, 32)
    .stamp(HEART, 3, 3)
    .stamp(HEART, 21, 19)
    .stamp(SMALL_HEART, 23, 5)
    .stamp(SMALL_HEART, 5, 21)
    .rows();

const stars = () => {
  const c = new PixelCanvas(44, 40);
  star(c, 11.5, 11, 8, "d");
  star(c, 33.5, 31, 8, "d");
  c.stamp(SMALL_SPARKLE, 31, 7).stamp(SMALL_SPARKLE, 9, 27);
  return c.rows();
};

const checks = () =>
  new PixelCanvas(28, 28).rect(0, 0, 14, 14, "d").rect(14, 14, 14, 14, "d").rows();

const BOLT = [
  "....dddddd",
  "....ddddd.",
  "...ddddd..",
  "...dddd...",
  "..dddd....",
  "..ddddddd.",
  ".ddddddd..",
  "....ddd...",
  "...ddd....",
  "...dd.....",
  "..dd......",
  "..d.......",
];
const bolts = () =>
  new PixelCanvas(32, 34)
    .stamp(BOLT, 3, 3)
    .stamp(BOLT, 19, 20)
    .stamp(
      BOLT.map((r) => r.replaceAll("d", "k")).filter((_, y) => y % 2 === 0),
      20,
      5,
    )
    .rows();

const balls = () => {
  const c = new PixelCanvas(44, 44);
  for (const [x, y] of [
    [11, 11],
    [33, 33],
  ]) {
    c.disc(x, y, 8.5, "k").disc(x, y, 7.3, "d");
    c.rect(x - 8, y - 1, 16, 2, "k")
      .disc(x, y, 3.2, "k")
      .disc(x, y, 1.6, "d");
  }
  c.disc(33, 11, 1.6, "k").disc(11, 33, 1.6, "k");
  return c.rows();
};

function paw(c: PixelCanvas, x: number, y: number, tone: string) {
  c.shape(x, y + 3, 5, tone, (dx, dy) => (dx / 4.6) ** 2 + (dy / 3.6) ** 2 <= 1);
  for (const [dx, dy] of [
    [-5.2, -1.4],
    [-2, -4.4],
    [2, -4.4],
    [5.2, -1.4],
  ])
    c.shape(x + dx, y + dy, 2.4, tone, (ax, ay) => (ax / 1.6) ** 2 + (ay / 2.1) ** 2 <= 1);
}
const paws = () => {
  const c = new PixelCanvas(40, 40);
  paw(c, 10, 11, "d");
  paw(c, 30, 31, "d");
  return c.disc(30, 10, 1.4, "k").disc(10, 30, 1.4, "k").rows();
};

const diamonds = () => {
  const c = new PixelCanvas(24, 32);
  c.shape(12, 16, 16, "d", (x, y) => Math.abs(x) / 12 + Math.abs(y) / 16 <= 1);
  c.shape(12, 16, 16, "k", (x, y) => Math.abs(x) / 12 + Math.abs(y) / 16 <= 0.3);
  return c.rows();
};

/** Conductor tracks with solder points */
const tech = () => {
  const c = new PixelCanvas(48, 48);
  const line = (points: [number, number][]) => {
    for (let i = 1; i < points.length; i++) {
      let [x, y] = points[i - 1];
      const [tx, ty] = points[i];
      while (x !== tx || y !== ty) {
        c.rect(x, y, 2, 2, "d");
        x += Math.sign(tx - x);
        y += Math.sign(ty - y);
      }
      c.rect(tx, ty, 2, 2, "d");
    }
    for (const [x, y] of [points[0], points[points.length - 1]])
      c.disc(x + 1, y + 1, 3, "d").disc(x + 1, y + 1, 1.5, "k");
  };
  line([
    [4, 6],
    [18, 6],
    [26, 14],
    [26, 24],
  ]);
  line([
    [36, 4],
    [36, 20],
    [44, 28],
    [44, 38],
  ]);
  line([
    [6, 16],
    [6, 28],
    [14, 36],
    [32, 36],
  ]);
  c.stamp(SMALL_SPARKLE, 14, 20).stamp(SMALL_SPARKLE, 21, 43);
  return c.rows();
};

/** Overlapping wave scales */
const sea = () => {
  const c = new PixelCanvas(32, 16, "strip");
  // from back to front: every row covers the one above
  for (const [x, y] of [
    [16, 8],
    [0, 16],
    [16, 24],
  ])
    for (const [r, tone] of [
      [16, "d"],
      [13.4, "."],
      [10.4, "d"],
      [7.8, "."],
      [4.6, "k"],
      [2.2, "."],
    ] as const)
      for (let py = y - 16; py < y; py++)
        for (let px = x - 16; px < x + 16; px++)
          if ((px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2 <= r * r) c.set(px, py, tone);
  return c.rows();
};

function fir(c: PixelCanvas, x: number, base: number, h: number, tone: string) {
  const w = h * 0.3;
  for (const [from, to, half] of [
    [0, 0.42, 0.55],
    [0.24, 0.68, 0.8],
    [0.48, 0.92, 1],
  ])
    c.polygon(
      [
        [x, base - h + h * from],
        [x + w * half, base - h + h * to],
        [x - w * half, base - h + h * to],
      ],
      tone,
    );
  c.rect(Math.round(x - 1), Math.round(base - h * 0.1), 2, Math.ceil(h * 0.1), tone);
}
const LEAF = ["....dd", "..dddd", ".ddkd.", ".dkdd.", "dkdd..", "k....."];
const forest = (): PatternArt => {
  const bottom = new PixelCanvas(96, 44, "strip");
  for (const [x, h] of [
    [6, 34],
    [24, 40],
    [41, 32],
    [58, 38],
    [76, 34],
    [90, 41],
  ])
    fir(bottom, x, 44, h, "d");
  for (const [x, h] of [
    [15, 25],
    [33, 21],
    [50, 27],
    [67, 22],
    [84, 26],
  ])
    fir(bottom, x, 44, h, "k");
  bottom.rect(0, 42, 96, 2, "k");
  const tile = new PixelCanvas(48, 44)
    .stamp(LEAF, 6, 6)
    .stamp(
      LEAF.map((r) => [...r].reverse().join("")),
      30,
      14,
    )
    .stamp(LEAF, 18, 31);
  return { tile: tile.rows(), bottom: bottom.rows() };
};

const city = (): PatternArt => {
  const c = new PixelCanvas(120, 48, "strip");
  const back = [
    [0, 26, 12],
    [16, 38, 10],
    [30, 30, 14],
    [48, 44, 9],
    [61, 28, 13],
    [78, 36, 11],
    [93, 41, 10],
    [107, 30, 11],
  ];
  for (const [x, h, w] of back) c.rect(x, 48 - h, w, h, "d");
  c.rect(20, 5, 2, 5, "d").rect(52, 0, 1, 4, "d").rect(97, 2, 2, 5, "d");
  const front = [
    [6, 17, 14],
    [24, 24, 11],
    [38, 14, 15],
    [56, 21, 11],
    [70, 27, 11],
    [84, 15, 15],
    [102, 22, 12],
  ];
  for (const [x, h, w] of front) {
    c.rect(x, 48 - h, w, h, "k");
    for (let y = 48 - h + 3; y < 45; y += 5)
      for (let wx = x + 2; wx + 2 < x + w; wx += 4)
        if ((wx * 7 + y * 3) % 5 !== 0) c.rect(wx, y, 2, 2, "d");
  }
  c.rect(0, 46, 120, 2, "k");
  return { tile: nightSky(), bottom: c.rows() };
};

/** Loose small stars */
function nightSky() {
  const c = new PixelCanvas(56, 48);
  const r = dice(11);
  for (let i = 0; i < 12; i++) {
    const [x, y] = [Math.floor(r() * 56), Math.floor(r() * 48)];
    if (i % 3) c.rect(x, y, 1 + (i % 2), 1 + (i % 2), "d");
    else c.stamp(SMALL_SPARKLE, x, y);
  }
  return c.rows();
}

const CACTUS = [
  "....kkk......",
  "....kkk......",
  "....kkk..kk..",
  "kk..kkk..kk..",
  "kk..kkk..kk..",
  "kk..kkk..kk..",
  "kk..kkkkkkk..",
  "kkkkkkkkkk...",
  ".kkkkkk......",
  "....kkk......",
  "....kkk......",
  "....kkk......",
  "....kkk......",
];
const desert = (): PatternArt => {
  const c = new PixelCanvas(112, 40, "strip");
  const wave = (n: number, shift: number) => (x: number) =>
    Math.sin(((x + shift) / 112) * TAU * n) + 0.35 * Math.sin(((x + shift) / 112) * TAU * (n + 1));
  const back = wave(1, 10);
  const front = wave(2, 40);
  c.ground((x) => 15 + 6 * back(x), "d");
  c.ground((x) => 28 + 4 * front(x), "k");
  // ripples in the sand
  for (let x = 0; x < 112; x++) if (x % 14 < 9) c.set(x, Math.round(21 + 6 * back(x)), ".");
  c.stamp(CACTUS, 74, Math.round(28 + 4 * front(80)) - 12);
  c.stamp(
    CACTUS.slice(3).map((r) => [...r].reverse().join("")),
    18,
    Math.round(28 + 4 * front(24)) - 9,
  );
  const tile = new PixelCanvas(56, 40);
  for (const [x, y, n] of [
    [4, 6, 14],
    [10, 8, 9],
    [32, 22, 16],
    [38, 24, 8],
    [12, 34, 10],
  ])
    tile.rect(x, y, n, 1, "d");
  return { tile: tile.rows(), bottom: c.rows() };
};

/** Mountain, optionally with a jagged snow cap where the lighter pass color shows through */
function mountain(c: PixelCanvas, x: number, h: number, half: number, tone: string, cap: boolean) {
  c.polygon(
    [
      [x, c.h - h],
      [x + half, c.h],
      [x - half, c.h],
    ],
    tone,
  );
  if (!cap) return;
  const drop = h * 0.3;
  const slope = half / h;
  for (let dy = 0; dy < drop + 3; dy++)
    // two pixels of rock stay as outline, otherwise the peak would vanish in the sky
    for (let dx = -Math.floor(dy * slope) + 2; dx <= dy * slope - 3; dx++)
      if (dy < drop + [2, 0, -2, 0][((Math.round(dx) % 4) + 4) % 4])
        c.set(Math.floor(x) + dx, c.h - Math.round(h) + dy, ".");
}
const CLOUD = [
  "......dddd..........",
  "....dddddddd..ddd...",
  "...dddddddddddddddd.",
  ".ddddddddddddddddddd",
  "dddddddddddddddddddd",
  ".dddddddddddddddddd.",
];
const mountains = (): PatternArt => {
  const c = new PixelCanvas(112, 46, "strip");
  mountain(c, 22, 40, 34, "d", true);
  mountain(c, 80, 44, 38, "d", true);
  mountain(c, 52, 24, 24, "k", false);
  mountain(c, 108, 28, 28, "k", false);
  c.rect(0, 43, 112, 3, "k");
  const tile = new PixelCanvas(64, 48).stamp(CLOUD, 4, 8).stamp(CLOUD, 36, 32);
  return { tile: tile.rows(), bottom: c.rows() };
};

const volcano = (): PatternArt => {
  const c = new PixelCanvas(112, 46, "strip");
  c.polygon(
    [
      [46, 12],
      [66, 12],
      [98, 46],
      [14, 46],
    ],
    "k",
  );
  // crater rim and lava running down
  c.rect(46, 12, 20, 2, "d").rect(50, 14, 3, 13, "d").rect(56, 14, 2, 20, "d");
  c.rect(61, 14, 3, 9, "d").rect(52, 25, 2, 7, "d").rect(63, 21, 2, 8, "d");
  // smoke
  c.disc(56, 8, 4, "d").disc(62, 4, 4.5, "d").disc(52, 3, 3, "d");
  c.ground((x) => 41 + 2 * Math.sin((x / 112) * TAU * 3), "k");
  const tile = new PixelCanvas(48, 44);
  const r = dice(5);
  for (let i = 0; i < 13; i++) {
    const [x, y] = [Math.floor(r() * 48), Math.floor(r() * 44)];
    const s = 1 + (i % 3);
    tile.shape(x, y, s, i % 4 ? "d" : "k", (dx, dy) => Math.abs(dx) + Math.abs(dy) <= s);
  }
  return { tile: tile.rows(), bottom: c.rows() };
};

/** Six arms with side branches */
function snowflake(c: PixelCanvas, x: number, y: number, r: number, tone: string) {
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + TAU / 12;
    for (let l = 0; l <= r; l += 0.5)
      c.set(Math.floor(x + Math.cos(a) * l), Math.floor(y + Math.sin(a) * l), tone);
    for (const side of [-1, 1])
      for (let l = 0; l <= r * 0.36; l += 0.5) {
        const b = a + side * (TAU / 6);
        const [px, py] = [x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55];
        c.set(Math.floor(px + Math.cos(b) * l), Math.floor(py + Math.sin(b) * l), tone);
      }
  }
}
const snow = (): PatternArt => {
  const tile = new PixelCanvas(48, 48);
  snowflake(tile, 12.5, 12.5, 9, "d");
  snowflake(tile, 36.5, 36.5, 9, "d");
  snowflake(tile, 36.5, 11.5, 5, "k");
  tile.disc(12, 36, 1.6, "k").disc(24, 24, 1.1, "d").disc(2, 24, 1.1, "d");
  const bottom = new PixelCanvas(112, 26, "strip");
  bottom.ground((x) => 9 + 5 * Math.sin((x / 112) * TAU), "d");
  bottom.ground((x) => 17 + 4 * Math.sin((x / 112) * TAU * 2 + 2), "k");
  return { tile: tile.rows(), bottom: bottom.rows() };
};

const cave = (): PatternArt => {
  const spikes = (list: number[][], h: number, tone: string, c: PixelCanvas) => {
    for (const [x, l, w] of list)
      c.polygon(
        [
          [x - w, 0],
          [x + w, 0],
          [x + 0.5, l],
        ],
        tone,
      );
    return c.rect(0, 0, c.w, h, tone);
  };
  const back = [
    [8, 26, 6],
    [28, 34, 7],
    [49, 22, 6],
    [68, 36, 7],
    [87, 25, 6],
  ];
  const front = [
    [18, 16, 6],
    [38, 21, 6],
    [58, 14, 6],
    [78, 20, 6],
    [94, 15, 5],
  ];
  const c = new PixelCanvas(96, 40, "strip");
  spikes(back, 4, "d", c);
  spikes(front, 3, "k", c);
  const top = c.rows();
  const low = (list: number[][]) => list.map(([x, l, w]) => [96 - x, l * 0.55, w]);
  const ground = new PixelCanvas(96, 22, "strip");
  spikes(low(back), 4, "d", ground);
  spikes(low(front), 3, "k", ground);
  // crystals
  const tile = new PixelCanvas(48, 48);
  for (const [x, y, s] of [
    [12, 14, 6],
    [36, 36, 6],
    [34, 10, 3.5],
    [10, 38, 3.5],
  ]) {
    tile.shape(x, y, s * 1.5, "d", (dx, dy) => Math.abs(dx) / s + Math.abs(dy) / (s * 1.5) <= 1);
    tile.shape(
      x,
      y,
      s * 1.5,
      "k",
      (dx, dy) => dx > 0 && Math.abs(dx) / s + Math.abs(dy) / (s * 1.5) <= 0.8,
    );
  }
  return { tile: tile.rows(), top, bottom: ground.rows().reverse() };
};

const beach = (): PatternArt => {
  const c = new PixelCanvas(96, 38, "strip");
  const crest = (x: number, n: number, s: number) =>
    Math.abs(Math.sin(((x + s) / 96) * Math.PI * n));
  c.ground((x) => 12 - 6 * crest(x, 4, 0), "d");
  c.ground((x) => 20 - 5 * crest(x, 4, 12), ".");
  c.ground((x) => 23 - 5 * crest(x, 4, 12), "d");
  c.ground((x) => 31 - 4 * crest(x, 6, 5), "k");
  // shells and starfish
  const tile = new PixelCanvas(52, 48);
  star(tile, 12.5, 12, 7, "d", 5, 0.5);
  star(tile, 38.5, 36, 7, "d", 5, 0.5);
  for (const [x, y] of [
    [38, 13],
    [12, 37],
  ]) {
    tile.shape(x, y, 6, "d", (dx, dy) => dy <= 1 && dx * dx + dy * dy <= 30);
    tile.rect(x - 2, y + 1, 4, 2, "d");
    for (const s of [-3, 0, 3]) tile.rect(x + s, y - 4 + Math.abs(s) / 3, 1, 5, "k");
  }
  return { tile: tile.rows(), bottom: c.rows() };
};

const sky = (): PatternArt => {
  const big = [
    ".......ddddd...............",
    ".....ddddddddd....dddd.....",
    "....dddddddddddddddddddd...",
    "....ddddddddddddddddddddd..",
    "..ddddddddddddddddddddddddd",
    ".dddddddddddddddddddddddddd",
    "ddddddddddddddddddddddddddd",
  ];
  return {
    tile: new PixelCanvas(72, 56)
      .stamp(big, 4, 6)
      .stamp(big, 40, 34)
      .stamp(CLOUD, 45, 12)
      .stamp(CLOUD, 8, 40)
      .rows(),
  };
};

const space = (): PatternArt => {
  const c = new PixelCanvas(80, 72);
  const r = dice(23);
  for (let i = 0; i < 26; i++)
    c.rect(Math.floor(r() * 80), Math.floor(r() * 72), 1, 1, i % 2 ? "d" : "k");
  // ringed planet
  c.disc(22, 22, 9, "d");
  c.shape(22, 22, 9, "k", (x, y) => x * x + y * y <= 81 && (x + 4) ** 2 + (y + 4) ** 2 > 90);
  c.shape(22, 22, 17, "k", (x, y) => {
    const [u, v] = [x * 0.94 + y * -0.34, x * 0.34 + y * 0.94];
    const e = (u / 16) ** 2 + (v / 4.6) ** 2;
    return e <= 1 && e >= 0.62 && !(v < 0 && x * x + y * y <= 81);
  });
  // moon
  c.disc(60, 52, 7, "d").disc(58, 50, 1.6, "k").disc(63, 54, 2, "k").disc(61, 48, 1, "k");
  c.stamp(SPARKLE, 54, 14).stamp(SPARKLE, 14, 54).stamp(SMALL_SPARKLE, 40, 34);
  return { tile: c.rows() };
};

/** The first five are CSS gradients in trainer.module.css. */
export const PATTERN_ART: Record<PassPattern, PatternArt> = {
  plain: {},
  rings: {},
  stripes: {},
  dots: {},
  zigzag: {},
  rays: {},
  checks: { tile: checks() },
  diamonds: { tile: diamonds() },
  flowers: { tile: flowers() },
  hearts: { tile: hearts() },
  stars: { tile: stars() },
  bolts: { tile: bolts() },
  paws: { tile: paws() },
  balls: { tile: balls() },
  tech: { tile: tech() },
  forest: forest(),
  city: city(),
  desert: desert(),
  mountains: mountains(),
  volcano: volcano(),
  snow: snow(),
  cave: cave(),
  beach: beach(),
  sea: { tile: sea() },
  sky: sky(),
  space: space(),
};

export interface FrameArt {
  /** Upper edge; the other three are turned copies */
  edge: PixelMap;
  /** Upper left corner, square */
  corner: PixelMap;
  /** Color of every tone */
  tones: Record<string, string>;
}

const GOLD = { g: "var(--frame-gold)", o: "var(--frame-gold-dark)", b: "var(--frame-gold-deep)" };

const goldFrame = (): FrameArt => {
  const edge = ["bbbb", "gggg", "oooo", "bbbb", "bggb", "bgob", "bbbb", "gggg", "bbbb"];
  const c = new PixelCanvas(15, 15, "none").rect(0, 0, 15, 15, "b").rect(1, 1, 13, 13, "g");
  c.rect(2, 2, 11, 11, "b");
  c.shape(7.5, 7.5, 5, "o", (x, y) => Math.abs(x) + Math.abs(y) <= 5);
  c.shape(7.5, 7.5, 5, "g", (x, y) => Math.abs(x) + Math.abs(y) <= 3);
  for (const [x, y] of [
    [3, 3],
    [10, 3],
    [3, 10],
    [10, 10],
  ])
    c.rect(x, y, 2, 2, "g");
  return { edge, corner: c.rows(), tones: GOLD };
};

/** Scalloped lace with a hole in every scallop */
const laceFrame = (): FrameArt => {
  const e = new PixelCanvas(10, 9, "strip");
  for (let y = 0; y < 9; y++)
    for (let x = 0; x < 10; x++) {
      const [dx, dy] = [x + 0.5 - 5, y + 0.5 - 4];
      if (y < 4 || dx * dx + dy * dy <= 22) e.set(x, y, "w");
      if (dx * dx + (dy - 0.5) ** 2 <= 2.4) e.set(x, y, "p");
    }
  e.rect(0, 1, 10, 1, "p");
  const c = new PixelCanvas(11, 11, "none");
  c.rect(0, 0, 11, 4, "w").rect(0, 0, 4, 11, "w").disc(5.5, 5.5, 5.4, "w");
  c.rect(1, 1, 10, 1, "p").rect(1, 1, 1, 10, "p").disc(6, 6, 2.2, "p").disc(6, 6, 0.9, "w");
  return {
    edge: e.rows(),
    corner: c.rows(),
    tones: { w: "var(--select-line)", p: "var(--pass-light)" },
  };
};

const filmFrame = (): FrameArt => ({
  edge: [
    "bbbbbbbb",
    "bbbbbbbb",
    "bbwwwwbb",
    "bbwwwwbb",
    "bbwwwwbb",
    "bbwwwwbb",
    "bbbbbbbb",
    "bbbbbbbb",
    "gggggggg",
  ],
  corner: new PixelCanvas(9, 9, "none").rect(0, 0, 9, 9, "b").rect(8, 8, 1, 1, "g").rows(),
  tones: { b: "var(--bar-black)", w: "var(--select-line)", g: "var(--frame-steel)" },
});

const chessFrame = (): FrameArt => {
  const c = new PixelCanvas(10, 10, "none").rect(0, 0, 10, 10, "b");
  c.shape(5, 5, 4, "w", (x, y) => Math.abs(x) + Math.abs(y) <= 4);
  return {
    edge: [
      ...Array<string>(4).fill("wwwwbbbb"),
      ...Array<string>(4).fill("bbbbwwww"),
      "bbbbbbbb",
      "bbbbbbbb",
    ],
    corner: c.rows(),
    tones: { b: "var(--bar-black)", w: "var(--select-line)" },
  };
};

const jagsFrame = (): FrameArt => {
  const e = new PixelCanvas(12, 9, "strip");
  for (let x = 0; x < 12; x++) {
    const depth = 2 + (x < 6 ? x : 11 - x);
    e.rect(x, 0, 1, depth + 2, "k").rect(x, 0, 1, depth, "s");
  }
  const c = new PixelCanvas(9, 9, "none");
  c.shape(0, 0, 14, "k", (x, y) => x + y <= 13).shape(0, 0, 12, "s", (x, y) => x + y <= 10);
  c.shape(0, 0, 7, "k", (x, y) => x + y <= 6);
  return {
    edge: e.rows(),
    corner: c.rows(),
    tones: { s: "var(--pass-shine)", k: "var(--pass-deep)" },
  };
};

const techFrame = (): FrameArt => {
  const e = new PixelCanvas(24, 9, "strip")
    .rect(0, 0, 24, 9, "b")
    .rect(0, 2, 24, 2, "c")
    .rect(0, 6, 24, 1, "t");
  e.rect(9, 5, 6, 3, "t").rect(11, 6, 2, 1, "c");
  const c = new PixelCanvas(20, 20, "none").rect(0, 0, 20, 9, "b").rect(0, 0, 9, 20, "b");
  c.shape(0, 0, 24, "b", (x, y) => x > 0 && y > 0 && x + y <= 24);
  c.rect(9, 2, 11, 2, "c").rect(2, 9, 2, 11, "c");
  for (let i = 0; i < 8; i++) c.rect(9 - i, 2 + i, 2, 2, "c");
  c.rect(15, 6, 5, 1, "t").rect(6, 15, 1, 5, "t");
  for (let i = 0; i < 9; i++) c.rect(15 - i, 6 + i, 1, 1, "t");
  c.rect(9, 9, 3, 3, "c");
  return {
    edge: e.rows(),
    corner: c.rows(),
    tones: { b: "var(--frame-tech-deep)", c: "var(--frame-tech)", t: "var(--frame-tech-dark)" },
  };
};

const steelFrame = (): FrameArt => {
  const e = new PixelCanvas(28, 10, "strip").rect(0, 0, 28, 10, "m");
  e.rect(0, 0, 28, 1, "l").rect(0, 8, 28, 1, "d").rect(0, 9, 28, 1, "k");
  e.rect(13, 1, 1, 8, "k").rect(14, 1, 1, 7, "l");
  for (const x of [8, 18]) e.rect(x, 4, 2, 2, "k").rect(x, 3, 2, 1, "l");
  const c = new PixelCanvas(16, 16, "none").rect(0, 0, 16, 16, "k").rect(0, 0, 15, 15, "d");
  c.rect(0, 0, 14, 14, "m").rect(0, 0, 14, 1, "l").rect(0, 0, 1, 14, "l");
  c.disc(7.5, 7.5, 4.6, "k").disc(7.5, 7.5, 3.6, "l");
  for (let i = -2; i <= 2; i++) c.set(7 + i, 7 + i, "k").set(7 - i, 7 + i, "k");
  return {
    edge: e.rows(),
    corner: c.rows(),
    tones: {
      l: "var(--frame-steel-light)",
      m: "var(--frame-steel)",
      d: "var(--frame-steel-dark)",
      k: "var(--frame-steel-deep)",
    },
  };
};

/** Round corners with a white double line, like the plain storage box */
const boxFrame = (): FrameArt => {
  const c = new PixelCanvas(14, 14, "none");
  for (let y = 0; y < 14; y++)
    for (let x = 0; x < 14; x++) {
      const r = Math.hypot(14 - (x + 0.5), 14 - (y + 0.5));
      if (r > 13) c.set(x, y, "k");
      else if (r > 9.6) c.set(x, y, "w");
      else if (r > 7.6) c.set(x, y, "g");
      else if (r > 6.5) c.set(x, y, "k");
    }
  return {
    edge: ["k", "w", "w", "w", "g", "g", "g", "k"].map((t) => t.repeat(4)),
    corner: c.rows(),
    tones: {
      w: "var(--select-line)",
      g: "var(--frame-steel)",
      k: "var(--frame-steel-deep)",
    },
  };
};

const vinesFrame = (): FrameArt => {
  const W = 28;
  const e = new PixelCanvas(W, 11, "strip").rect(0, 0, W, 9, "k").rect(0, 9, W, 1, "d");
  const leaf = (x: number, y: number, dir: 1 | -1, cv = e) =>
    cv.shape(x, y, 4, "l", (dx, dy) => {
      const [u, v] = [(dx + dir * dy) * 0.7071, (dx - dir * dy) * 0.7071];
      return (u / 3.6) ** 2 + (v / 1.8) ** 2 <= 1;
    });
  leaf(5, 2.6, -1);
  leaf(12, 6.4, 1);
  leaf(19, 2.6, -1);
  leaf(26, 6.4, 1);
  for (let x = 0; x < W; x++)
    e.set(x, Math.round(4 + 1.6 * Math.sin((x / W) * TAU * 2)), "g").set(
      x,
      Math.round(5 + 1.6 * Math.sin((x / W) * TAU * 2)),
      "g",
    );
  const c = new PixelCanvas(17, 17, "none").rect(0, 0, 17, 9, "k").rect(0, 0, 9, 17, "k");
  c.disc(8, 8, 8, "k");
  leaf(13.5, 4, 1, c);
  leaf(4, 13.5, 1, c);
  flower(c, 7.5, 7.5, 3.6, "f", "y");
  return {
    edge: e.rows(),
    corner: c.rows(),
    tones: {
      k: "var(--frame-leaf-deep)",
      d: "var(--frame-leaf-dark)",
      g: "var(--frame-leaf-dark)",
      l: "var(--frame-leaf)",
      f: "var(--frame-blossom)",
      y: "var(--accent-yellow)",
    },
  };
};

/** `classic` is the rim of the original pass (CSS only). */
export const FRAME_ART: Record<PassFrame, FrameArt | null> = {
  classic: null,
  box: boxFrame(),
  gold: goldFrame(),
  lace: laceFrame(),
  vines: vinesFrame(),
  jags: jagsFrame(),
  chess: chessFrame(),
  film: filmFrame(),
  steel: steelFrame(),
  tech: techFrame(),
};
