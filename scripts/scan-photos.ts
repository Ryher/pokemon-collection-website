/**
 * Makes test photos for the card recognition: official card pictures, laid on a table and
 * "photographed" by hand with tilt, perspective, shadow, glare, foil shimmer, blur, noise and a
 * thumb on the edge. The right answer is known, so `scan:check` can count hits.
 * Run:    npm run scan:photos -- <seed> <count>      (default 1 80)
 * Output: scripts/out/photos-<seed>/ (gitignored, the pictures belong to the publisher)
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { homography, type Quad } from "../lib/scan/geometry";
import { CARD_ASPECT, cardFrame } from "../lib/scan/regions";
import { listCards } from "../lib/tcgdex";

const [W, H] = [1080, 1920];
const [CW, CH] = [1200, 1676];
const TABLES = [
  [222, 218, 210],
  [120, 78, 48],
  [38, 40, 46],
  [60, 98, 70],
  [168, 160, 150],
];
/** Share of the series, roughly like a collection started recently */
const SERIES: Record<string, number> = { sv: 38, me: 15, swsh: 20, sm: 11, xy: 7, bw: 5, hgss: 4 };

function random(seed: number) {
  let s = seed >>> 0;
  const next = () => ((s = (s * 1664525 + 1013904223) >>> 0), s / 2 ** 32);
  for (let i = 0; i < 8; i++) next();
  const between = (a: number, b: number) => a + next() * (b - a);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return { next, between, gauss };
}

async function cached(file: string, url: string): Promise<Buffer> {
  try {
    return await readFile(file);
  } catch {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    const data = Buffer.from(await res.arrayBuffer());
    await writeFile(file, data);
    return data;
  }
}

async function photograph(official: Buffer, seed: number, index: number): Promise<Buffer> {
  const { between: u, gauss } = random(seed);
  const card = await sharp(official)
    .resize(CW, CH, { kernel: "lanczos3", fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer();
  const img = new Float32Array(W * H * 3);
  const table = TABLES[index % TABLES.length];
  const wood = index % TABLES.length === 1;
  const [grain, phase] = [u(0.004, 0.02), u(0, 6)];

  // held by hand: moved, turned, tilted against the frame of the scanner
  const frame = cardFrame(W, H);
  const zoom = u(0.86, 1.05);
  const angle = (u(-5.5, 5.5) * Math.PI) / 180;
  const [ox, oy] = [u(-30, 30), u(-45, 45)];
  const corners = (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
  ).map(([sx, sy]) => {
    const px = (sx * frame.w * zoom) / 2 + u(-15, 15);
    const py = (sy * frame.h * zoom) / 2 + u(-15, 15);
    return {
      x: W / 2 + ox + px * Math.cos(angle) - py * Math.sin(angle),
      y: H / 2 + oy + px * Math.sin(angle) + py * Math.cos(angle),
    };
  }) as Quad;
  const m = homography(corners, [
    { x: 0, y: 0 },
    { x: CW, y: 0 },
    { x: CW, y: CH },
    { x: 0, y: CH },
  ]);

  const [shadeX, shadeY, light, warm] = [u(-0.22, 0.22), u(-0.22, 0.22), u(0.65, 1.1), u(-12, 18)];
  const glare = index % 3 === 0 ? u(60, 150) : 0;
  const [glareX, glareY, glareR] = [u(150, 930), u(300, 1600), u(80, 200)];
  const foil = index % 5 < 2 ? u(12, 34) : 0;
  const [foilA, foilB] = [u(0.004, 0.012), u(0.004, 0.012)];
  const thumb = index % 4 === 1;
  const [thumbX, thumbY] = [u(0, 1) < 0.5 ? -30 : CW + 30, u(700, 1200)];

  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 3;
      const pattern = wood
        ? 16 * Math.sin(y * 0.05 + 3 * Math.sin(x * grain + phase)) + 6 * Math.sin(y * 0.4)
        : 5 * Math.sin(x * 0.03 + phase) * Math.sin(y * 0.027);
      const w = m[6] * x + m[7] * y + 1;
      const cx = (m[0] * x + m[1] * y + m[2]) / w;
      const cy = (m[3] * x + m[4] * y + m[5]) / w;
      const inside = cx >= 0 && cy >= 0 && cx < CW - 1 && cy < CH - 1;
      const shadow = cx > -14 && cy > -8 && cx < CW + 18 && cy < CH + 20 ? 0.72 : 1;
      const shade = light * (1 + shadeX * (x / W - 0.5) * 2 + shadeY * (y / H - 0.5) * 2);
      const shine =
        glare * Math.exp(-((x - glareX) ** 2 + (y - glareY) ** 2) / (2 * glareR * glareR));
      const isThumb = thumb && ((cx - thumbX) / 95) ** 2 + ((cy - thumbY) / 150) ** 2 < 1;
      for (let k = 0; k < 3; k++) {
        let v = (table[k] + pattern) * shadow;
        if (inside) {
          const [x0, y0] = [cx | 0, cy | 0];
          const [fx, fy] = [cx - x0, cy - y0];
          const p = (y0 * CW + x0) * 4;
          const q = p + CW * 4;
          const alpha = card[p + 3] / 255;
          const c =
            (card[p + k] * (1 - fx) + card[p + 4 + k] * fx) * (1 - fy) +
            (card[q + k] * (1 - fx) + card[q + 4 + k] * fx) * fy;
          const shimmer = foil * Math.sin(cx * foilA + cy * foilB + k * 2.1 + phase);
          v = (c + shimmer) * alpha + v * (1 - alpha);
        }
        if (isThumb) v = [205, 150, 125][k];
        img[o + k] = v * shade + shine + (k === 0 ? warm : k === 2 ? -warm : 0);
      }
    }

  const flat = Buffer.alloc(img.length);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  for (let i = 0; i < img.length; i++) flat[i] = clamp(img[i]);
  const raw = { width: W, height: H, channels: 3 as const };
  const soft = await sharp(flat, { raw }).blur(u(0.6, 2)).raw().toBuffer();
  const noise = u(3, 11);
  for (let i = 0; i < soft.length; i++) soft[i] = clamp(soft[i] + noise * gauss());
  return sharp(soft, { raw }).jpeg({ quality: 85 }).toBuffer();
}

async function main() {
  const seed = Number(process.argv[2] ?? 1);
  const count = Number(process.argv[3] ?? 80);
  const dir = path.join("scripts/out", `photos-${seed}`);
  const pictures = "scripts/out/pictures";
  await mkdir(dir, { recursive: true });
  await mkdir(pictures, { recursive: true });
  const { next } = random(seed * 7919);

  const all = (await listCards("de")).filter((c) => c.image);
  const share = Object.values(SERIES).reduce((a, b) => a + b, 0);
  const chosen = Object.entries(SERIES).flatMap(([serie, n]) => {
    const pool = all.filter((c) => c.image!.includes(`/de/${serie}/`));
    return Array.from(
      { length: Math.round((n / share) * count) },
      () => pool[Math.floor(next() * pool.length)],
    );
  });
  const answers: Record<string, string> = {};
  const jobs = chosen.map((card, i) => ({ card, i, seed: Math.floor(next() * 2 ** 31) }));
  await Promise.all(
    [0, 1, 2, 3].map(async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { card, i } = job;
        const official = await cached(
          path.join(pictures, `${card.id}.webp`),
          `${card.image}/high.webp`,
        );
        const file = `${String(i).padStart(3, "0")}.jpg`;
        await writeFile(path.join(dir, file), await photograph(official, job.seed, i));
        answers[file] = card.id;
      }
    }),
  );
  await writeFile(path.join(dir, "answers.json"), JSON.stringify(answers, null, 1));
  console.log(`${chosen.length} photos in ${dir} (card aspect ${CARD_ASPECT.toFixed(3)})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
