/**
 * Finds the four edges of a card in a photo, so that the text sits where the OCR expects it.
 * Pure pixel code without a library: edge strength → long straight lines → best card-shaped quad.
 */
import type { Point, Quad, Raster } from "./geometry";
import { CARD_ASPECT } from "./regions";

const WORK_EDGE = 420; // long edge of the small picture we search in
const MAX_TILT = 0.21; // tan(12°)
const TILT_STEPS = 25;
const LINES = 16; // best lines kept per direction
/** The printed frame inside the card has nearly the same shape: how much the bigger one wins. */
const SIZE_WEIGHT = 2.4;

/** Small picture: average of the source pixels, three channels as floats. */
function shrink(src: Raster) {
  const scale = Math.min(1, WORK_EDGE / Math.max(src.width, src.height));
  const w = Math.round(src.width * scale);
  const h = Math.round(src.height * scale);
  const out = new Float32Array(w * h * 3);
  const step = Math.max(1, Math.floor(1 / scale / 3));
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y / scale);
    const y1 = Math.max(y0 + 1, Math.min(src.height, Math.floor((y + 1) / scale)));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x / scale);
      const x1 = Math.max(x0 + 1, Math.min(src.width, Math.floor((x + 1) / scale)));
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let sy = y0; sy < y1; sy += step) {
        for (let sx = x0; sx < x1; sx += step) {
          const i = (sy * src.width + sx) * 4;
          r += src.data[i];
          g += src.data[i + 1];
          b += src.data[i + 2];
          n++;
        }
      }
      const o = (y * w + x) * 3;
      out[o] = r / n;
      out[o + 1] = g / n;
      out[o + 2] = b / n;
    }
  }
  return { w, h, data: out, scale };
}

/** Edge strength 0..1 across the x axis (vertical edges) and across the y axis. */
function edges(img: { w: number; h: number; data: Float32Array }) {
  const { w, h, data } = img;
  const vert = new Float32Array(w * h);
  const horiz = new Float32Array(w * h);
  const at = (x: number, y: number, k: number) => data[(y * w + x) * 3 + k];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let gx = 0;
      let gy = 0;
      for (let k = 0; k < 3; k++) {
        const dx =
          at(x + 1, y - 1, k) +
          2 * at(x + 1, y, k) +
          at(x + 1, y + 1, k) -
          at(x - 1, y - 1, k) -
          2 * at(x - 1, y, k) -
          at(x - 1, y + 1, k);
        const dy =
          at(x - 1, y + 1, k) +
          2 * at(x, y + 1, k) +
          at(x + 1, y + 1, k) -
          at(x - 1, y - 1, k) -
          2 * at(x, y - 1, k) -
          at(x + 1, y - 1, k);
        gx = Math.max(gx, Math.abs(dx));
        gy = Math.max(gy, Math.abs(dy));
      }
      // saturating: a faint card edge counts almost as much as a hard print edge
      const i = y * w + x;
      if (gx > gy * 0.7) vert[i] = gx / (gx + 60);
      if (gy > gx * 0.7) horiz[i] = gy / (gy + 60);
    }
  }
  return { vert, horiz };
}

/** Line across the picture: `pos` at the middle, moving by `tilt` per pixel along it. */
interface Line {
  pos: number;
  tilt: number;
  score: number;
}

/** Strongest straight lines; `along` is the length of the line, `across` the search direction. */
function findLines(
  read: (along: number, across: number) => number,
  along: number,
  across: number,
): Line[] {
  const all: Line[] = [];
  const mid = along / 2;
  for (let t = 0; t < TILT_STEPS; t++) {
    const tilt = -MAX_TILT + (2 * MAX_TILT * t) / (TILT_STEPS - 1);
    for (let pos = 1; pos < across - 1; pos++) {
      let sum = 0;
      for (let a = 0; a < along; a += 2) {
        const c = Math.round(pos + (a - mid) * tilt);
        if (c > 0 && c < across - 1) sum += read(a, c);
      }
      all.push({ pos, tilt, score: sum });
    }
  }
  all.sort((a, b) => b.score - a.score);
  const kept: Line[] = [];
  for (const l of all) {
    if (kept.length >= LINES) break;
    // the same edge again, one pixel or one degree further
    if (kept.some((k) => Math.abs(k.pos - l.pos) < 5 && Math.abs(k.tilt - l.tilt) < 0.05)) continue;
    kept.push(l);
  }
  return kept;
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * The card in the picture, or null when nothing card-shaped stands out. `expected` is the
 * rectangle of the camera overlay: people hold the card roughly there.
 */
export function detectCard(
  src: Raster,
  expected?: { x: number; y: number; w: number; h: number },
): Quad | null {
  const img = shrink(src);
  const { w, h, scale } = img;
  const { vert, horiz } = edges(img);
  const columns = findLines((y, x) => vert[y * w + x], h, w);
  const rows = findLines((x, y) => horiz[y * w + x], w, h);

  // column: x = pos + (y - h/2) * tilt, row: y = pos + (x - w/2) * tilt
  const cross = (c: Line, r: Line): Point => {
    const x = (c.pos + (r.pos - (w / 2) * r.tilt - h / 2) * c.tilt) / (1 - r.tilt * c.tilt);
    return { x, y: r.pos + (x - w / 2) * r.tilt };
  };
  /** Share of a side that really lies on an edge (looks one pixel to both sides) */
  const support = (a: Point, b: Point, map: Float32Array, vertical: boolean) => {
    let sum = 0;
    const n = 32;
    for (let i = 0; i < n; i++) {
      // the corners are round: skip the ends
      const k = 0.06 + (0.88 * i) / (n - 1);
      const x = Math.round(a.x + (b.x - a.x) * k);
      const y = Math.round(a.y + (b.y - a.y) * k);
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
      const p = y * w + x;
      const s = vertical ? 1 : w;
      sum += Math.max(map[p], map[p - s], map[p + s]);
    }
    return sum / n;
  };

  let best: Quad | null = null;
  let bestScore = 0;
  for (const left of columns) {
    for (const right of columns) {
      if (right.pos - left.pos < w * 0.28 || Math.abs(right.tilt - left.tilt) > 0.09) continue;
      for (const top of rows) {
        for (const bottom of rows) {
          if (bottom.pos - top.pos < h * 0.28 || Math.abs(bottom.tilt - top.tilt) > 0.09) continue;
          // sides must be about perpendicular
          if (Math.abs((left.tilt + right.tilt) / 2 + (top.tilt + bottom.tilt) / 2) > 0.07)
            continue;
          const quad: Quad = [
            cross(left, top),
            cross(right, top),
            cross(right, bottom),
            cross(left, bottom),
          ];
          const width = (dist(quad[0], quad[1]) + dist(quad[3], quad[2])) / 2;
          const height = (dist(quad[0], quad[3]) + dist(quad[1], quad[2])) / 2;
          const aspect = width / height / CARD_ASPECT;
          if (aspect < 0.88 || aspect > 1.13) continue;
          const sides = [
            support(quad[0], quad[3], vert, true),
            support(quad[1], quad[2], vert, true),
            support(quad[0], quad[1], horiz, false),
            support(quad[3], quad[2], horiz, false),
          ];
          const weakest = Math.min(...sides);
          if (weakest < 0.18) continue;
          const mean = sides.reduce((s, v) => s + v, 0) / 4;
          let score = 0.6 * mean + 0.4 * weakest - 1.2 * Math.abs(aspect - 1);
          score += SIZE_WEIGHT * Math.sqrt((width * height) / (w * h));
          if (expected) {
            const cx = (quad[0].x + quad[1].x + quad[2].x + quad[3].x) / 4 / scale;
            const cy = (quad[0].y + quad[1].y + quad[2].y + quad[3].y) / 4 / scale;
            const off =
              Math.abs(cx - expected.x - expected.w / 2) / expected.w +
              Math.abs(cy - expected.y - expected.h / 2) / expected.h +
              Math.abs(width / scale / expected.w - 1);
            score -= 0.25 * off;
          }
          if (score > bestScore) {
            bestScore = score;
            best = quad;
          }
        }
      }
    }
  }
  return best && (best.map((p) => ({ x: p.x / scale, y: p.y / scale })) as Quad);
}
