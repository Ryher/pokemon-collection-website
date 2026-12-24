/** Plain RGBA pixels: works with canvas ImageData in the browser and with sharp in tests. */
export interface Raster {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface Point {
  x: number;
  y: number;
}

/** Corners clockwise from the top left. */
export type Quad = [Point, Point, Point, Point];

export function createRaster(width: number, height: number): Raster {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}

/** 3×3 projective matrix (row by row, last entry 1) that maps each `from` corner to its `to` corner. */
export function homography(from: Quad, to: Quad): number[] {
  const rows: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = from[i];
    const { x: u, y: v } = to[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    rows.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  // Gauss-Jordan with pivoting
  for (let c = 0; c < 8; c++) {
    let pivot = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[pivot][c])) pivot = r;
    [rows[c], rows[pivot]] = [rows[pivot], rows[c]];
    const p = rows[c][c] || 1e-12;
    for (let k = c; k < 9; k++) rows[c][k] /= p;
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = rows[r][c];
      if (f) for (let k = c; k < 9; k++) rows[r][k] -= f * rows[c][k];
    }
  }
  return [...rows.map((r) => r[8]), 1];
}

/** Cuts the quad out of the picture and flattens it to width × height (bilinear). */
export function warpQuad(src: Raster, quad: Quad, width: number, height: number): Raster {
  const out = createRaster(width, height);
  const m = homography(
    [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: width, y: height },
      { x: 0, y: height },
    ],
    quad,
  );
  const { data: s, width: sw, height: sh } = src;
  let o = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++, o += 4) {
      const px = x + 0.5;
      const py = y + 0.5;
      const w = m[6] * px + m[7] * py + 1;
      const sx = Math.min(sw - 1.001, Math.max(0, (m[0] * px + m[1] * py + m[2]) / w - 0.5));
      const sy = Math.min(sh - 1.001, Math.max(0, (m[3] * px + m[4] * py + m[5]) / w - 0.5));
      const x0 = sx | 0;
      const y0 = sy | 0;
      const fx = sx - x0;
      const fy = sy - y0;
      const i = (y0 * sw + x0) * 4;
      const j = i + sw * 4;
      for (let k = 0; k < 3; k++) {
        out.data[o + k] =
          (s[i + k] * (1 - fx) + s[i + 4 + k] * fx) * (1 - fy) +
          (s[j + k] * (1 - fx) + s[j + 4 + k] * fx) * fy;
      }
      out.data[o + 3] = 255;
    }
  }
  return out;
}
