/**
 * Runs the free card recognition (same code as in the browser, Spec 4.2 stage 1) over a folder.
 * Run:    npm run scan:check -- <folder> [--camera]     (default data/)
 *         `--camera`: the pictures are camera frames, the card lies about in the scanner frame
 * With an answers.json (see scan-photos.ts) right and wrong results are counted.
 * Output: table on stdout + <folder name>.json in scripts/out/ (gitignored).
 */
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createWorker, PSM, type Worker } from "tesseract.js";
import { buildCatalog, rankCatalog, type CardTexts } from "../lib/scan/catalog";
import { decide } from "../lib/scan/decide";
import { fingerprint, similarity } from "../lib/scan/fingerprint";
import type { Raster } from "../lib/scan/geometry";
import { readCard, readCardAgain, straightenCard } from "../lib/scan/readCard";
import { cardFrame } from "../lib/scan/regions";
import { buildSetIndex, listCards, setIdOfCard } from "../lib/tcgdex";

const OUT = "scripts/out";
const DAY = 24 * 3600 * 1000;

/** Result of `make`, kept on disk for a week (the card lists rarely change). */
async function stored<T>(name: string, make: () => Promise<T>): Promise<T> {
  const file = path.join(OUT, name);
  const age = await stat(file).then(
    (s) => Date.now() - s.mtimeMs,
    () => Infinity,
  );
  if (age < 7 * DAY) return JSON.parse(await readFile(file, "utf8"));
  const value = await make();
  await writeFile(file, JSON.stringify(value));
  return value;
}

async function raster(input: string | Buffer): Promise<Raster> {
  const { data, info } = await sharp(input)
    .rotate()
    .resize({ width: 2200, height: 2200, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "white" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
}

async function ocrEngine(lang: string, params: Parameters<Worker["setParameters"]>[0]) {
  const worker = await createWorker(lang, undefined, { cachePath: path.join(OUT, "tessdata") });
  await worker.setParameters({
    tessedit_pageseg_mode: PSM.SINGLE_LINE,
    user_defined_dpi: "300",
    ...params,
  });
  const read = async (line: Raster) => {
    const raw = { width: line.width, height: line.height, channels: 4 as const };
    const png = await sharp(Buffer.from(line.data), { raw }).png().toBuffer();
    return (await worker.recognize(png)).data.text;
  };
  return { read, stop: () => worker.terminate() };
}

async function main() {
  const args = process.argv.slice(2);
  const dir = args.find((a) => !a.startsWith("--")) ?? "data";
  const camera = args.includes("--camera");
  await mkdir(path.join(OUT, "tessdata"), { recursive: true });
  await mkdir(path.join(OUT, "thumbs"), { recursive: true });

  const [index, de, en] = await Promise.all([
    stored("sets-de.json", () => buildSetIndex("de")),
    stored("cards-de.json", () => listCards("de")),
    stored("cards-en.json", () => listCards("en")),
  ]);
  const english = new Map(en.map((c) => [c.id, c.image]));
  const catalog = buildCatalog(
    de.map((c) => ({ ...c, setId: setIdOfCard(c.id), image: c.image ?? english.get(c.id) })),
    index,
  );
  const look = async (own: ReturnType<typeof fingerprint>, id: string, image?: string) => {
    if (!image) return null;
    const file = path.join(OUT, "thumbs", `${id.replace(/[^\w.-]/g, "_")}.webp`);
    let data = await readFile(file).catch(() => null);
    if (!data) {
      const res = await fetch(`${image}/low.webp`);
      if (!res.ok) return null;
      data = Buffer.from(await res.arrayBuffer());
      await writeFile(file, data);
    }
    return similarity(own, fingerprint(await raster(data)));
  };

  const answers: Record<string, string> | null = await readFile(
    path.join(dir, "answers.json"),
    "utf8",
  ).then(JSON.parse, () => null);
  const files = (await readdir(dir)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  const queue = [...files];
  const results: { file: string; verdict: string; line: string; ms: number; tries: number }[] = [];

  const lane = async () => {
    const [name, number] = await Promise.all([
      ocrEngine("deu", {}),
      ocrEngine("eng", { tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/ " }),
    ]);
    for (let file = queue.shift(); file; file = queue.shift()) {
      const photo = await raster(path.join(dir, file));
      const start = performance.now();
      const frame = camera ? cardFrame(photo.width, photo.height) : undefined;
      const card = straightenCard(photo, frame);
      const engines = { name: name.read, number: number.read };
      const own = fingerprint(card);
      const judge = async (texts: CardTexts) => {
        const matches = rankCatalog(catalog, texts, 150);
        return decide(
          await Promise.all(
            matches
              .filter((m) => m.score >= matches[0].score - 6)
              .map(async (m) => ({
                id: m.card.id,
                name: m.card.name,
                score: m.score,
                look: await look(own, m.card.id, m.card.image),
              })),
          ),
        );
      };
      let texts = await readCard(card, engines);
      let result = await judge(texts);
      let tries = 1;
      if (result.verdict === "none") {
        tries = 2;
        texts = await readCardAgain(card, engines, texts);
        result = await judge(texts);
      }
      const ms = performance.now() - start;
      const { verdict, ranked } = result;
      const expected = answers?.[file];
      const place = expected ? ranked.findIndex((r) => r.id === expected) : -1;
      const grade = !answers ? "" : place === 0 ? " right" : place > 0 ? " in list" : " missing";
      const shown = ranked
        .slice(0, 3)
        .map((r) => `${r.id} ${r.name} (${r.score.toFixed(1)}, ${r.look?.toFixed(2) ?? "–"})`);
      results.push({
        file,
        verdict: verdict + grade,
        ms,
        tries,
        line:
          `${file.slice(0, 24).padEnd(24)} ${(verdict + grade).padEnd(14)} ${expected ?? ""} -> ` +
          `${shown.join(" | ") || "—"}` +
          (verdict === "sure" ? "" : `   ${JSON.stringify(texts)}`),
      });
    }
    await Promise.all([name.stop(), number.stop()]);
  };
  await Promise.all([lane(), lane(), lane(), lane()]);

  results.sort((a, b) => a.file.localeCompare(b.file));
  for (const r of results) if (!answers || r.verdict !== "sure right") console.log(r.line);
  const counts: Record<string, number> = {};
  for (const r of results) counts[r.verdict] = (counts[r.verdict] ?? 0) + 1;
  const second = results.filter((r) => r.tries === 2 && r.verdict.startsWith("sure")).length;
  const mean = results.reduce((s, r) => s + r.ms, 0) / Math.max(1, results.length);
  console.log(
    `\n${results.length} pictures, ${Math.round(mean)} ms each, ${second} saved by reading again:`,
    counts,
  );
  await writeFile(
    path.join(OUT, `scan-check-${path.basename(dir)}.json`),
    JSON.stringify(results, null, 1),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
