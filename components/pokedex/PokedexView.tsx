"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { PartySlot } from "@/components/ui/PartySlot";
import {
  collectionTotals,
  filterAndSort,
  filterOptions,
  parseCollectionQuery,
} from "@/lib/collection/filter";
import type { CollectionEntry } from "@/lib/collection/queries";
import { formatEur } from "@/lib/format";
import { FilterBar } from "./FilterBar";
import styles from "./pokedex.module.css";

/** Collection list/grid with filters in the URL (Spec 2.3). Data comes from the server. */
export function PokedexView({ entries }: { entries: CollectionEntry[] }) {
  const params = useSearchParams();
  const query = useMemo(() => parseCollectionQuery(Object.fromEntries(params.entries())), [params]);
  const visible = useMemo(() => filterAndSort(entries, query), [entries, query]);
  const options = useMemo(() => filterOptions(entries), [entries]);
  const all = collectionTotals(entries);
  const shown = collectionTotals(visible);
  const filtered = visible.length !== entries.length;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <p className={styles.summary}>
          {all.copies} Karten · {all.unique} verschiedene · Wert {formatEur(all.valueEur)}
        </p>
        <Link href="/pokedex/sets" transitionTypes={["nav-forward"]} className={styles.setsLink}>
          Sets
        </Link>
      </div>

      <FilterBar query={query} options={options} />

      {filtered && (
        <p className={styles.filtered} aria-live="polite">
          {visible.length} Treffer · {formatEur(shown.valueEur)}
        </p>
      )}

      {visible.length === 0 ? (
        <p className={styles.empty}>Keine Karte passt zu diesen Filtern.</p>
      ) : query.view === "grid" ? (
        <ul className={styles.grid}>
          {visible.map((e) => (
            <li key={e.id} className={styles.gridItem}>
              <Link
                href={`/pokedex/${e.id}`}
                transitionTypes={["nav-forward"]}
                className={styles.gridLink}
              >
                {e.card.thumbUrl ? (
                  <img
                    src={e.card.thumbUrl}
                    alt={e.card.name}
                    loading="lazy"
                    width={150}
                    height={209}
                  />
                ) : (
                  <span className={styles.noImage}>{e.card.name}</span>
                )}
                {e.quantity > 1 && <span className={styles.qty}>×{e.quantity}</span>}
                <span className={styles.gridValue}>{formatEur(e.valueEur)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className={styles.slots}>
          {visible.map((e) => (
            <li key={e.id} className={styles.slotItem}>
              <Link
                href={`/pokedex/${e.id}`}
                transitionTypes={["nav-forward"]}
                className={styles.slotLink}
              >
                <PartySlot
                  name={e.quantity > 1 ? `${e.card.name} ×${e.quantity}` : e.card.name}
                  number={e.card.number}
                  imageUrl={e.card.thumbUrl ?? undefined}
                  rarity={e.variant === "normal" ? undefined : e.variant === "reverse" ? "◆" : "★"}
                  rarityLabel={[e.card.rarity, e.variant !== "normal" ? e.variant : null]
                    .filter(Boolean)
                    .join(" · ")}
                  valueEur={e.valueEur}
                  trendPct={e.trendPct}
                  addedBy={e.addedBy?.name ?? undefined}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
