import Link from "next/link";
import { HoloCard } from "@/components/ui/HoloCard";
import { LineChart } from "@/components/ui/LineChart";
import { MemberBadge } from "@/components/ui/MemberBadge";
import type { CollectionEntryDetail } from "@/lib/collection/queries";
import { CONDITION_LABELS, VARIANT_LABELS } from "@/lib/collection/schema";
import { formatEur } from "@/lib/format";
import { EditItemForm } from "./EditItemForm";
import { PriceRows } from "./PriceRows";
import styles from "./collection.module.css";

/** Card info screen (Spec 2.3): title strip, sheet with values, price history and edit form. */
export function CardDetailView({
  entry,
  history,
}: {
  entry: CollectionEntryDetail;
  history: { date: string; value: number }[];
}) {
  const gain =
    entry.valueEur !== null && entry.purchasePriceEur !== null
      ? entry.valueEur - entry.purchasePriceEur
      : null;

  return (
    <>
      <p className={styles.strip}>
        <span>Karten-Info</span>
        <span>{entry.card.number}</span>
      </p>
      <div className={styles.detail}>
        <h2 className={styles.plate}>{entry.card.name}</h2>
        {entry.card.imageUrl && (
          <HoloCard
            src={entry.card.imageUrl}
            alt={entry.card.name}
            className={styles.detailImage}
          />
        )}
        <div className={styles.detailBody}>
          <dl className={styles.sheet}>
            <dt>Set</dt>
            <dd>{entry.card.setName}</dd>
            <dt>Nummer</dt>
            <dd>{entry.card.number}</dd>
            {entry.card.rarity && (
              <>
                <dt>Seltenheit</dt>
                <dd>
                  <span className={styles.tag}>{entry.card.rarity}</span>
                </dd>
              </>
            )}
            <dt>Exemplar</dt>
            <dd>
              {entry.quantity}× {VARIANT_LABELS[entry.variant]}, {CONDITION_LABELS[entry.condition]}
            </dd>
            <dt>Kaufpreis</dt>
            <dd>{formatEur(entry.purchasePriceEur)}</dd>
            {gain !== null && (
              <>
                <dt>Gewinn/Verlust</dt>
                <dd className={gain >= 0 ? styles.gain : styles.loss}>
                  {gain >= 0 ? "+" : "−"}
                  {formatEur(Math.abs(gain))}
                </dd>
              </>
            )}
            {entry.addedBy && (
              <>
                <dt>Hinzugefügt von</dt>
                <dd className={styles.adder}>
                  <MemberBadge name={entry.addedBy.name} avatar={entry.addedBy.avatar} size="s" />
                  <Link href={`/trainer/${entry.addedBy.id}`} transitionTypes={["nav-forward"]}>
                    {entry.addedBy.name}
                  </Link>
                </dd>
              </>
            )}
            <PriceRows
              prices={entry.variant === "reverse" ? entry.prices.reverse : entry.prices.standard}
              condition={entry.condition}
              variant={entry.variant}
            />
          </dl>
          <LineChart points={history} label="Wert pro Stück" />
          <div className={styles.editPanel}>
            <EditItemForm
              id={entry.id}
              initial={{
                quantity: entry.quantity,
                condition: entry.condition,
                variant: entry.variant,
                purchasePriceEur: entry.purchasePriceEur,
                notes: entry.notes,
              }}
              cardVariants={entry.card.variants}
              prices={entry.prices}
            />
          </div>
        </div>
      </div>
    </>
  );
}
