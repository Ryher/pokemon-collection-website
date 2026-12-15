/**
 * Phase 0 spike: accuracy and cost of the Claude Vision fallback (Spec 4.2, stage 2).
 * Input: images in data/ (gitignored). Needs ANTHROPIC_API_KEY in .env.local.
 * Run:   npm run spike:vision            (default model from VISION_MODEL or claude-haiku-5-5)
 *        npm run spike:vision -- claude-sonnet-5-5
 * Costs real money (fractions of a cent per image with Haiku).
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { candidateSets, nameScore, verdictFor } from "../lib/scan/match";
import { DEFAULT_VISION_MODEL, readCardWithVision } from "../lib/scan/vision";
import { findInSet, type SetIndexEntry } from "../lib/tcgdex";

/** USD per 1M tokens (input, output) – Spec 4.2 table. */
const PRICES: Record<string, [number, number]> = {
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-sonnet-5-5": [2, 10],
  "claude-opus-5-5": [4, 20],
};

async function main() {
  const model = process.argv[2] ?? process.env.VISION_MODEL ?? DEFAULT_VISION_MODEL;
  const index: SetIndexEntry[] = JSON.parse(await readFile("scripts/out/sets-de.json", "utf8"));
  const files = (await readdir("data")).filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  console.log(`Model: ${model}, ${files.length} images\n`);

  let totalIn = 0;
  let totalOut = 0;
  const results = [];
  for (const [i, file] of files.entries()) {
    // Same as the client will do: long edge <= 1024 px, JPEG.
    const data = await sharp(path.join("data", file))
      .resize({ width: 1024, height: 1024, fit: "inside" })
      .jpeg({ quality: 85 })
      .toBuffer();
    const start = performance.now();
    const { card, usage, stopReason } = await readCardWithVision(
      { data, mediaType: "image/jpeg" },
      { model },
    );
    const ms = Math.round(performance.now() - start);
    totalIn += usage.inputTokens;
    totalOut += usage.outputTokens;

    let match = "—";
    let verdict = "fallback";
    if (card) {
      const info = {
        setCode: card.setCode ?? undefined,
        number: card.number,
        total: card.total ?? undefined,
      };
      for (const cand of candidateSets(info, index)) {
        const found = await findInSet("de", cand.setId, card.number);
        if (!found) continue;
        const score = nameScore(card.name, found.name);
        match = `${found.id} ${found.name} via ${cand.path} (${score.toFixed(2)})`;
        verdict = verdictFor(cand.path, score);
        break;
      }
    }
    results.push({ file, card, usage, stopReason, match, verdict, ms });
    console.log(
      `${String(i).padEnd(2)} ${verdict.padEnd(8)} ${JSON.stringify(card)} -> ${match} ` +
        `[${usage.inputTokens}+${usage.outputTokens} tok, ${ms}ms]`,
    );
  }

  const [pin, pout] = PRICES[model] ?? [NaN, NaN];
  const cost = (totalIn * pin + totalOut * pout) / 1e6;
  console.log(
    `\nsicher: ${results.filter((r) => r.verdict === "sure").length}/${results.length}` +
      ` | Tokens: ${totalIn} in, ${totalOut} out | Kosten: $${cost.toFixed(5)}` +
      ` (≈ $${(cost / results.length).toFixed(5)} pro Scan)`,
  );
  await writeFile(`scripts/out/vision-results-${model}.json`, JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
