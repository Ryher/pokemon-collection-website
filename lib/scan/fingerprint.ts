import type { Raster } from "./geometry";

/**
 * Compares the scanned card with an official card image.
 *
 * Both are reduced to a small grid of colors and compared tile by tile, each tile relative to its
 * own brightness and contrast. That makes shadows, a yellow lamp and glare on one corner harmless,
 * while different artworks of the same Pokémon stay clearly apart.
 */
const COLS = 40;
const ROWS = 56;
const TILES_X = 5;
const TILES_Y = 7;
const TILE = 8;
/** The straightened card may sit a little off: try small shifts (in grid cells) */
const SHIFT = 1;

export type Fingerprint = Float32Array[];

/** Averages the picture into a COLS × ROWS grid with one brightness and two color planes. */
export function fingerprint(img: Raster): Fingerprint {
  const { width, height, data } = img;
  const planes = [0, 1, 2].map(() => new Float32Array(COLS * ROWS));
  const count = new Float32Array(COLS * ROWS);
  for (let y = 0; y < height; y++) {
    const row = Math.min(ROWS - 1, Math.floor((y * ROWS) / height)) * COLS;
    for (let x = 0; x < width; x++) {
      const cell = row + Math.min(COLS - 1, Math.floor((x * COLS) / width));
      const p = (y * width + x) * 4;
      const [r, g, b] = [data[p], data[p + 1], data[p + 2]];
      planes[0][cell] += 0.299 * r + 0.587 * g + 0.114 * b;
      planes[1][cell] += r - g;
      planes[2][cell] += b - (r + g) / 2;
      count[cell]++;
    }
  }
  for (const plane of planes) for (let i = 0; i < plane.length; i++) plane[i] /= count[i] || 1;
  return planes;
}

/** Correlation (−1..1) of one tile; `noise` keeps nearly flat tiles from counting as a match. */
function tile(a: Float32Array, b: Float32Array, tx: number, ty: number, dx: number, dy: number) {
  let n = 0;
  let sa = 0;
  let sb = 0;
  let saa = 0;
  let sbb = 0;
  let sab = 0;
  for (let y = ty * TILE; y < (ty + 1) * TILE; y++) {
    const by = y + dy;
    if (by < 0 || by >= ROWS) continue;
    for (let x = tx * TILE; x < (tx + 1) * TILE; x++) {
      const bx = x + dx;
      if (bx < 0 || bx >= COLS) continue;
      const u = a[y * COLS + x];
      const v = b[by * COLS + bx];
      n++;
      sa += u;
      sb += v;
      saa += u * u;
      sbb += v * v;
      sab += u * v;
    }
  }
  const noise = 9 * n;
  const va = saa - (sa * sa) / n;
  const vb = sbb - (sb * sb) / n;
  return { cov: sab - (sa * sb) / n, norm: Math.sqrt((va + noise) * (vb + noise)) };
}

/** How alike are two cards? 1 = same print, around 0.3 = same frame, different artwork. */
export function similarity(photo: Fingerprint, official: Fingerprint): number {
  const scores: number[] = [];
  for (let ty = 0; ty < TILES_Y; ty++)
    for (let tx = 0; tx < TILES_X; tx++) {
      let best = -1;
      for (let dy = -SHIFT; dy <= SHIFT; dy++)
        for (let dx = -SHIFT; dx <= SHIFT; dx++) {
          let cov = 0;
          let norm = 0;
          for (let c = 0; c < 3; c++) {
            const t = tile(photo[c], official[c], tx, ty, dx, dy);
            cov += t.cov;
            norm += t.norm;
          }
          best = Math.max(best, cov / norm);
        }
      scores.push(best);
    }
  // glare and fingers ruin single tiles: the worst fifth does not count
  scores.sort((x, y) => y - x);
  const used = scores.slice(0, Math.round(scores.length * 0.8));
  return used.reduce((s, v) => s + v, 0) / used.length;
}
