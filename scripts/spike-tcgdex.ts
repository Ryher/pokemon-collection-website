/**
 * Phase 0 spike: can TCGdex identify cards the way Spec 4.2 assumes?
 * Run: npm run spike:tcgdex
 * Writes the DE set index to scripts/out/sets-de.json (gitignored).
 */
import { mkdir, writeFile } from "node:fs/promises";
import {
  buildSetIndex,
  cardmarketValue,
  findInSet,
  getPocketSetIds,
  searchByName,
} from "../lib/tcgdex";

function line(label: string, value: unknown) {
  console.log(`${label.padEnd(34)} ${typeof value === "string" ? value : JSON.stringify(value)}`);
}

async function timed<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const start = performance.now();
  const result = await fn();
  line(`${label} (ms)`, Math.round(performance.now() - start));
  return result;
}

async function main() {
  console.log("== 1. Set index (DE) ==");
  const index = await timed("buildSetIndex(de)", () => buildSetIndex("de"));
  const map = new Map(index.flatMap((s) => (s.code ? [[s.code, s.id] as const] : [])));
  line("physical sets", index.length);
  line("sets with printed code", map.size);
  for (const code of ["PAL", "PAF", "MEW", "SVI", "OBF", "PRE", "SSP", "SCR"]) {
    line(`  ${code}`, map.get(code) ?? "— not found");
  }
  await mkdir("scripts/out", { recursive: true });
  await writeFile("scripts/out/sets-de.json", JSON.stringify(index, null, 2));
  const totals = new Map<number, number>();
  for (const s of index) totals.set(s.official, (totals.get(s.official) ?? 0) + 1);
  const unique = [...totals.values()].filter((n) => n === 1).length;
  line("sets with a unique total", `${unique} of ${index.length}`);

  console.log("\n== 2. Lookup by printed code + number (data/ screenshots) ==");
  for (const [code, number] of [
    ["PAF", "110"],
    ["PAF", "224"],
  ] as const) {
    const setId = map.get(code);
    if (!setId) {
      line(`${code} ${number}`, "set code unknown");
      continue;
    }
    const card = await timed(`findInSet(${setId}, ${number})`, () =>
      findInSet("de", setId, number),
    );
    line(`  -> card`, card ? `${card.id} ${card.name} (${card.rarity})` : "not found");
    if (card) {
      line(`  -> value normal / holo (EUR)`, [
        cardmarketValue(card, "normal"),
        cardmarketValue(card, "holo"),
      ]);
      line(`  -> variants`, card.variants);
    }
  }

  console.log("\n== 3. Name search (TCG Pocket filtered) ==");
  const pocket = await getPocketSetIds("de");
  line("pocket set ids", pocket.size);
  const hits = await timed("searchByName(de, Glurak-ex)", () =>
    searchByName("de", "Glurak-ex", pocket),
  );
  line(
    "  hits (physical only)",
    hits.map((h) => h.id),
  );

  console.log("\n== 4. Japanese: set id = printed code ==");
  const ja = await timed("findInSet(ja, S9, 001)", () => findInSet("ja", "S9", "001"));
  line("  -> card", ja ? `${ja.id} ${ja.name}` : "not found");
  line("  -> value normal (EUR)", ja ? cardmarketValue(ja, "normal") : null);

  console.log("\n== 5. English ==");
  const en = await timed("findInSet(en, sv02, 1)", () => findInSet("en", "sv02", "1"));
  line("  -> card", en ? `${en.id} ${en.name}` : "not found");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
