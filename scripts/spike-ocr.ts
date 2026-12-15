/**
 * Phase 0 spike: how well does free OCR (tesseract.js) identify cards? (Spec 4.2, stage 1)
 * Input:  all images in data/ (gitignored). Each image should show one card, roughly cropped.
 * Run:    npm run spike:tcgdex   (once, builds scripts/out/sets-de.json)
 *         npm run spike:ocr
 * Output: table on stdout + scripts/out/ocr-results.json and debug crops (gitignored).
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { createWorker, PSM, type Worker } from "tesseract.js";
import {
  candidateSets,
  findSetCode,
  nameScore,
  textBeforeNumber,
  verdictFor,
} from "../lib/scan/match";
import { parseInfoLine } from "../lib/scan/parseInfoLine";
import { findInSet, type SetIndexEntry } from "../lib/tcgdex";

const DATA_DIR = "data";
const OUT_DIR = "scripts/out";

/** Regions as fractions of the card (x, y, width, height). */
const REGIONS = {
  // bottom-left info line without the illustrator line above it
  info: { x: 0.03, y: 0.931, w: 0.37, h: 0.038 },
  // top line: stage badge + name (+ HP, cut off)
  name: { x: 0.04, y: 0.035, w: 0.66, h: 0.06 },
} as const;

type Region = (typeof REGIONS)[keyof typeof REGIONS];

async function crop(file: string, r: Region, invert = false) {
  const img = sharp(file);
  const { width = 0, height = 0 } = await img.metadata();
  let pipeline = img
    .extract({
      left: Math.round(r.x * width),
      top: Math.round(r.y * height),
      width: Math.round(r.w * width),
      height: Math.round(r.h * height),
    })
    .resize({ width: Math.round(r.w * width * 3), kernel: "lanczos3" })
    .grayscale()
    .normalize();
  // The set code is printed white on a black box: invert so it becomes dark on light.
  if (invert) pipeline = pipeline.negate();
  return pipeline.png().toBuffer();
}

async function ocr(worker: Worker, image: Buffer) {
  const { data } = await worker.recognize(image);
  return data.text.replace(/\s+/g, " ").trim();
}

async function main() {
  const index: SetIndexEntry[] = JSON.parse(
    await readFile(path.join(OUT_DIR, "sets-de.json"), "utf8"),
  );
  const codes = index.flatMap((s) => (s.code ? [s.code] : []));
  const files = (await readdir(DATA_DIR)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  await mkdir(path.join(OUT_DIR, "crops"), { recursive: true });

  const cachePath = path.join(OUT_DIR, "tessdata");
  await mkdir(cachePath, { recursive: true });
  const infoWorker = await createWorker("eng", undefined, { cachePath });
  await infoWorker.setParameters({
    tessedit_pageseg_mode: PSM.SINGLE_LINE,
    tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/ ",
  });
  const nameWorker = await createWorker("deu", undefined, { cachePath });
  await nameWorker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });

  const results = [];
  for (const [i, file] of files.entries()) {
    const full = path.join(DATA_DIR, file);
    const start = performance.now();

    const infoBuf = await crop(full, REGIONS.info);
    const infoInvBuf = await crop(full, REGIONS.info, true);
    const nameBuf = await crop(full, REGIONS.name);
    await writeFile(path.join(OUT_DIR, "crops", `${i}-info.png`), infoBuf);
    await writeFile(path.join(OUT_DIR, "crops", `${i}-info-inv.png`), infoInvBuf);
    await writeFile(path.join(OUT_DIR, "crops", `${i}-name.png`), nameBuf);

    const infoText = await ocr(infoWorker, infoBuf);
    const infoInvText = await ocr(infoWorker, infoInvBuf);
    const nameText = await ocr(nameWorker, nameBuf);

    // Number/total from the normal pass, set code from either pass (dictionary match).
    const parsed = parseInfoLine(infoText) ?? parseInfoLine(infoInvText);
    const setCode = parsed
      ? findSetCode(
          `${textBeforeNumber(infoInvText, parsed.number)} ${textBeforeNumber(infoText, parsed.number)}`,
          codes,
        )
      : undefined;
    const info = parsed ? { ...parsed, setCode: setCode ?? undefined } : null;

    let best: { cardId: string; cardName: string; score: number; path: string } | null = null;
    let verdict = "fallback";
    if (info) {
      for (const cand of candidateSets(info, index)) {
        const card = await findInSet("de", cand.setId, info.number);
        if (!card) continue;
        const score = nameScore(nameText, card.name);
        // a code hit beats total hits unless its name clearly does not fit
        if (!best || score > best.score) {
          best = { cardId: card.id, cardName: card.name, score, path: cand.path };
          verdict = verdictFor(cand.path, score);
        }
      }
    }

    const ms = Math.round(performance.now() - start);
    results.push({ file, infoText, infoInvText, nameText, info, best, verdict, ms });
    console.log(
      `${String(i).padEnd(2)} ${verdict.padEnd(8)} ` +
        `info="${infoText}" inv="${infoInvText}" name="${nameText}" -> ` +
        (best
          ? `${best.cardId} ${best.cardName} via ${best.path} (${best.score.toFixed(2)})`
          : "—") +
        ` ${ms}ms`,
    );
  }

  await infoWorker.terminate();
  await nameWorker.terminate();
  await writeFile(path.join(OUT_DIR, "ocr-results.json"), JSON.stringify(results, null, 2));

  const sure = results.filter((r) => r.verdict === "sure").length;
  const unsure = results.filter((r) => r.verdict === "unsure").length;
  console.log(
    `\nsicher: ${sure}/${results.length}, unsicher: ${unsure}, ` +
      `fallback: ${results.length - sure - unsure}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
