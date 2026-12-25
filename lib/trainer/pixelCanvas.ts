/** Small drawing board for the pixel art of the trainer passes. One character per pixel is a tone. */
export class PixelCanvas {
  private readonly cells: string[];

  constructor(
    readonly w: number,
    readonly h: number,
    /** Drawing over an edge goes on at the opposite one: both ways, sideways only, or not at all */
    private readonly wrap: "tile" | "strip" | "none" = "tile",
  ) {
    this.cells = Array<string>(w * h).fill(".");
  }

  set(x: number, y: number, tone: string) {
    if (this.wrap !== "tile" && (y < 0 || y >= this.h)) return this;
    if (this.wrap === "none" && (x < 0 || x >= this.w)) return this;
    const cx = ((x % this.w) + this.w) % this.w;
    const cy = ((y % this.h) + this.h) % this.h;
    this.cells[cy * this.w + cx] = tone;
    return this;
  }

  /** Paints every pixel whose center fulfils the condition (coordinates relative to x0, y0). */
  shape(
    x0: number,
    y0: number,
    reach: number,
    tone: string,
    inside: (dx: number, dy: number) => boolean,
  ) {
    const r = Math.ceil(reach) + 1;
    for (let y = Math.floor(y0) - r; y <= y0 + r; y++)
      for (let x = Math.floor(x0) - r; x <= x0 + r; x++)
        if (inside(x + 0.5 - x0, y + 0.5 - y0)) this.set(x, y, tone);
    return this;
  }

  disc(x0: number, y0: number, r: number, tone: string) {
    return this.shape(x0, y0, r, tone, (dx, dy) => dx * dx + dy * dy <= r * r);
  }

  rect(x: number, y: number, w: number, h: number, tone: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, tone);
    return this;
  }

  polygon(points: [number, number][], tone: string) {
    const ys = points.map((p) => p[1]);
    const xs = points.map((p) => p[0]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++)
      for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x++) {
        let odd = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i];
          const [xj, yj] = points[j];
          if (yi > y + 0.5 !== yj > y + 0.5)
            if (x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) odd = !odd;
        }
        if (odd) this.set(x, y, tone);
      }
    return this;
  }

  /** Copies a drawn map; "." stays transparent. */
  stamp(rows: readonly string[], x0: number, y0: number) {
    rows.forEach((row, y) =>
      [...row].forEach((tone, x) => tone !== "." && this.set(x0 + x, y0 + y, tone)),
    );
    return this;
  }

  /** Fills everything below a height line (y per column, from the top). */
  ground(top: (x: number) => number, tone: string) {
    for (let x = 0; x < this.w; x++)
      for (let y = Math.max(0, Math.round(top(x))); y < this.h; y++) this.set(x, y, tone);
    return this;
  }

  rows(): string[] {
    return Array.from({ length: this.h }, (_, y) =>
      this.cells.slice(y * this.w, (y + 1) * this.w).join(""),
    );
  }
}

export type PixelMap = readonly string[];

export const flipX = (m: PixelMap): PixelMap => m.map((r) => [...r].reverse().join(""));
export const flipY = (m: PixelMap): PixelMap => [...m].reverse();
/** Swaps x and y: turns a top edge into a left edge. */
export const transpose = (m: PixelMap): PixelMap =>
  Array.from({ length: m[0].length }, (_, x) => m.map((r) => r[x]).join(""));

/** All pixels of one tone as rectangles (as few as easily possible), for an SVG path. */
export function tonePath(map: PixelMap, tone: string): string {
  const done = new Set<number>();
  const w = map[0].length;
  let d = "";
  for (let y = 0; y < map.length; y++)
    for (let x = 0; x < w; x++) {
      if (map[y][x] !== tone || done.has(y * w + x)) continue;
      let n = 1;
      while (x + n < w && map[y][x + n] === tone && !done.has(y * w + x + n)) n++;
      let k = 1;
      const same = (row: number) => {
        for (let i = 0; i < n; i++)
          if (map[row][x + i] !== tone || done.has(row * w + x + i)) return false;
        return true;
      };
      while (y + k < map.length && same(y + k)) k++;
      for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) done.add((y + j) * w + x + i);
      d += `M${x} ${y}h${n}v${k}h-${n}z`;
    }
  return d;
}

/** One tone of a map as CSS image. It is used as a mask, so the color comes from a token. */
export function toneMask(map: PixelMap, tone: string): string {
  const size = `${map[0].length} ${map.length}`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${size}' preserveAspectRatio='none' shape-rendering='crispEdges'><path d='${tonePath(map, tone)}'/></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
}
