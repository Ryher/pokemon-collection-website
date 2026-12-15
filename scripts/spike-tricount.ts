/**
 * Phase 0 spike: does the unofficial Tricount API work with our tricount? (Spec 4.4)
 * Needs TRICOUNT_SHARE_LINK in .env.local.
 *
 * Run:  npm run spike:tricount                 -> READ ONLY (session, tricount, members, entries)
 *       npm run spike:tricount -- --write-test -> additionally creates ONE 0.01 € test expense
 *                                                 in the real tricount and deletes it again
 *
 * The installation (app id + RSA keys) is kept in scripts/out/ (gitignored) so repeated runs
 * reuse it. Prints no tokens or keys.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import {
  createInstallation,
  entriesOf,
  membersOf,
  shareTokenFromLink,
  TricountClient,
  type TricountInstallation,
} from "../lib/tricount/client";

const INSTALLATION_FILE = "scripts/out/tricount-installation.json";

async function loadInstallation(): Promise<TricountInstallation> {
  try {
    return JSON.parse(await readFile(INSTALLATION_FILE, "utf8"));
  } catch {
    const inst = createInstallation();
    await mkdir("scripts/out", { recursive: true });
    await writeFile(INSTALLATION_FILE, JSON.stringify(inst));
    console.log("Neue Installation erzeugt (scripts/out/, gitignored)");
    return inst;
  }
}

async function main() {
  const link = process.env.TRICOUNT_SHARE_LINK;
  if (!link) throw new Error("TRICOUNT_SHARE_LINK missing in .env.local");
  const writeTest = process.argv.includes("--write-test");

  const client = new TricountClient(
    await loadInstallation(),
    process.env.TRICOUNT_USER_AGENT || undefined,
  );

  let t = performance.now();
  await client.connect();
  console.log(`Session:        ok (${Math.round(performance.now() - t)} ms)`);

  t = performance.now();
  const registry = await client.getRegistryByShareToken(shareTokenFromLink(link));
  console.log(
    `Tricount:       "${registry.title}" (${registry.currency}), status ${registry.status}`,
  );
  console.log(`Laden:          ${Math.round(performance.now() - t)} ms`);

  const members = membersOf(registry);
  console.log(`Mitglieder:     ${members.length}`);
  for (const m of members) console.log(`  - ${m.alias?.display_name ?? "?"} (${m.status})`);

  const entries = entriesOf(registry);
  const expenses = entries.filter((e) => e.type_transaction === "NORMAL");
  const total = expenses.reduce((sum, e) => sum + Math.abs(Number(e.amount.value)), 0);
  const last = entries
    .map((e) => e.date)
    .sort()
    .at(-1);
  console.log(
    `Einträge:       ${entries.length} (davon ${expenses.length} Ausgaben, Summe ${total.toFixed(2)} ${registry.currency})`,
  );
  console.log(`Letzter:        ${last ?? "—"}`);
  const sample = entries[0];
  if (sample) {
    console.log(
      `Struktur:       allocations=${sample.allocations?.length ?? 0}, ` +
        `owner=${sample.membership_owned ? Object.keys(sample.membership_owned).join(",") : "?"}`,
    );
  }

  if (!writeTest) {
    console.log("\nNur gelesen. Schreibtest mit: npm run spike:tricount -- --write-test");
    return;
  }

  // --- WRITE TEST: one 0.01 € expense paid by and allocated to the first member, then delete ---
  await client.joinByShareToken(shareTokenFromLink(link));
  const joined = await client.getRegistryByShareToken(shareTokenFromLink(link));
  console.log(
    `\nBeigetreten:          ok (Mitglieder danach: ${membersOf(joined).length}, Registry-ID ${joined.id === registry.id ? "gleich" : "anders"})`,
  );
  const payer = members[0];
  if (!payer) throw new Error("No members found");
  const description = "PokéScan Test – wird sofort gelöscht";
  const entryId = await client.createExpense(registry.id, {
    description,
    amountEur: 0.01,
    payerUuid: payer.uuid,
    allocations: [{ membershipUuid: payer.uuid, amountEur: 0.01 }],
  });
  console.log(`\nTestausgabe angelegt: id ${entryId}`);

  const after = entriesOf(await client.getRegistryByShareToken(shareTokenFromLink(link)));
  console.log(`Im Tricount sichtbar: ${after.some((e) => e.id === entryId) ? "ja ✓" : "nein ✗"}`);

  await client.deleteEntry(registry.id, entryId);
  const final = entriesOf(await client.getRegistryByShareToken(shareTokenFromLink(link)));
  const still = final.find((e) => e.id === entryId);
  console.log(
    `Wieder gelöscht:      ${!still || still.status === "DELETED" ? "ja ✓" : `nein ✗ (status ${still.status}) – bitte manuell löschen!`}`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
