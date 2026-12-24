import { warpQuad, type Quad, type Raster } from "./geometry";
import { CARD_ASPECT, type Region } from "./regions";

/**
 * Lines of text on a straightened card. Tesseract reads single lines far better than areas with
 * badges and artwork, so each place where a line can stand is cut out on its own. The rows overlap
 * because a card is never straightened perfectly and the sets differ a little.
 */
export const NAME_LINES: Region[] = [
  { x: 0.18, y: 0.036, w: 0.54, h: 0.054 },
  { x: 0.18, y: 0.042, w: 0.54, h: 0.054 },
  // trainer and energy cards: the name stands below the type
  { x: 0.04, y: 0.078, w: 0.7, h: 0.054 },
];
/** Collector number at the left since Sun & Moon … */
export const NUMBER_LINES_LEFT: Region[] = [0.942, 0.952, 0.932].map((y) => ({
  x: 0.03,
  y,
  w: 0.33,
  h: 0.028,
}));
/** … and at the right before that. */
export const NUMBER_LINES_RIGHT: Region[] = [0.932, 0.942, 0.952].map((y) => ({
  x: 0.62,
  y,
  w: 0.34,
  h: 0.028,
}));

/**
 * Second try when the first reading did not lead to a card: rows a little higher and lower, the
 * lower name row of old trainer cards, and short pieces without the busy background behind a name.
 */
export const NAME_LINES_MORE: Region[] = [
  { x: 0.18, y: 0.024, w: 0.54, h: 0.05 },
  { x: 0.18, y: 0.032, w: 0.3, h: 0.054 },
  { x: 0.18, y: 0.044, w: 0.3, h: 0.054 },
  { x: 0.04, y: 0.068, w: 0.4, h: 0.052 },
  { x: 0.04, y: 0.09, w: 0.62, h: 0.052 },
  { x: 0.2, y: 0.09, w: 0.76, h: 0.052 },
];
export const NUMBER_LINES_MORE: Region[] = [
  { x: 0.12, y: 0.922, w: 0.24, h: 0.028 },
  { x: 0.12, y: 0.937, w: 0.24, h: 0.026 },
  { x: 0.12, y: 0.947, w: 0.24, h: 0.026 },
  { x: 0.12, y: 0.962, w: 0.24, h: 0.026 },
  { x: 0.74, y: 0.922, w: 0.22, h: 0.028 },
  { x: 0.74, y: 0.937, w: 0.22, h: 0.026 },
  { x: 0.74, y: 0.947, w: 0.22, h: 0.026 },
];

/** Width in pixels the whole card would have: gives letters the size Tesseract likes. */
const NAME_SCALE = 1000;
const NUMBER_SCALE = 1800;

/** Contrast below this is camera noise on a plain area and must not be amplified. */
const MIN_SPREAD = 30;

/**
 * Grayscale with even lighting: every pixel is compared with its surroundings, so shadows, glare
 * and colored artwork behind the text lose most of their influence.
 */
export function evenGray(img: Raster, radius: number): Raster {
  const { width: w, height: h, data } = img;
  const gray = new Float32Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4)
    gray[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];

  // integral image → local mean and spread in constant time
  const sum = new Float64Array((w + 1) * (h + 1));
  const sq = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let s = 0;
    let q = 0;
    for (let x = 0; x < w; x++) {
      const v = gray[y * w + x];
      s += v;
      q += v * v;
      const o = (y + 1) * (w + 1) + x + 1;
      sum[o] = sum[o - w - 1] + s;
      sq[o] = sq[o - w - 1] + q;
    }
  }
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h, y + radius + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w, x + radius + 1);
      const n = (y1 - y0) * (x1 - x0);
      const a = y1 * (w + 1);
      const b = y0 * (w + 1);
      const mean = (sum[a + x1] - sum[a + x0] - sum[b + x1] + sum[b + x0]) / n;
      const spread = Math.sqrt(
        Math.max(0, (sq[a + x1] - sq[a + x0] - sq[b + x1] + sq[b + x0]) / n - mean * mean),
      );
      const v = 150 + ((gray[y * w + x] - mean) / Math.max(MIN_SPREAD, spread)) * 62;
      const o = (y * w + x) * 4;
      out[o] = out[o + 1] = out[o + 2] = v;
      out[o + 3] = 255;
    }
  }
  return { width: w, height: h, data: out };
}

/** One line of a straightened card, enlarged and evenly lit: ready for the OCR. */
export function textLine(card: Raster, r: Region, kind: "name" | "number"): Raster {
  const scale = kind === "name" ? NAME_SCALE : NUMBER_SCALE;
  const width = Math.round(scale * r.w);
  const height = Math.round((scale / CARD_ASPECT) * r.h);
  const [x0, x1] = [r.x * card.width, (r.x + r.w) * card.width];
  const [y0, y1] = [r.y * card.height, (r.y + r.h) * card.height];
  const corners: Quad = [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ];
  return evenGray(warpQuad(card, corners, width, height), Math.round(height * 0.6));
}

/** A complete collector number was read, no need to look elsewhere. */
export const hasNumber = (line: string) => /\d{1,3}\s*\/\s*\d{2,3}/.test(line);
