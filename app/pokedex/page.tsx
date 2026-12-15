import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PartySlot } from "@/components/ui/PartySlot";
import { Screen } from "@/components/ui/Screen";
import { TextBox } from "@/components/ui/TextBox";
import { getMemberContext } from "@/lib/auth/member";
import { listCollection } from "@/lib/collection/queries";
import { formatEur } from "@/lib/format";
import styles from "@/components/collection/collection.module.css";

export const metadata: Metadata = { title: "Pokédex · PokéScan" };

async function CollectionList() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const entries = await listCollection(ctx.supabase);
  if (entries.length === 0) {
    return (
      <div className={styles.page}>
        <TextBox pages="Noch keine Karten gefangen. Füge über den Scanner eure erste Karte hinzu!" />
        <Link href="/scanner" transitionTypes={["nav-forward"]} className={styles.textLinkLight}>
          Zum Scanner
        </Link>
      </div>
    );
  }
  const total = entries.reduce((sum, e) => sum + (e.valueEur ?? 0) * e.quantity, 0);
  const count = entries.reduce((sum, e) => sum + e.quantity, 0);
  return (
    <div className={styles.page}>
      <p className={styles.summary}>
        {count} Karten · Wert {formatEur(total)}
      </p>
      <ul className={styles.slots}>
        {entries.map((e) => (
          <li key={e.id}>
            <Link
              href={`/pokedex/${e.id}`}
              transitionTypes={["nav-forward"]}
              className={styles.slotLink}
            >
              <PartySlot
                name={e.quantity > 1 ? `${e.card.name} ×${e.quantity}` : e.card.name}
                number={e.card.number}
                imageUrl={e.card.thumbUrl ?? undefined}
                rarity={e.variant === "normal" ? undefined : "★"}
                rarityLabel={e.card.rarity ?? undefined}
                valueEur={e.valueEur}
                trendPct={null}
                addedBy={e.addedBy?.name ?? undefined}
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PokedexPage() {
  return (
    <Screen title="Pokédex" backHref="/" variant="party">
      <Suspense fallback={<p className={styles.loading}>Sammlung wird geladen …</p>}>
        <CollectionList />
      </Suspense>
    </Screen>
  );
}
