import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditItemForm } from "@/components/collection/EditItemForm";
import { HoloCard } from "@/components/ui/HoloCard";
import { MemberBadge } from "@/components/ui/MemberBadge";
import { PixelText } from "@/components/ui/PixelText";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { CONDITION_LABELS, VARIANT_LABELS } from "@/lib/collection/schema";
import { getCollectionEntry, priceHistory } from "@/lib/collection/queries";
import { LineChart } from "@/components/ui/LineChart";
import { formatEur } from "@/lib/format";
import styles from "@/components/collection/collection.module.css";

export const metadata: Metadata = { title: "Karte · PokéScan" };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const entry = await getCollectionEntry(ctx.supabase, id);
  if (!entry) notFound();
  const history = await priceHistory(ctx.supabase, entry);
  const gain =
    entry.valueEur !== null && entry.purchasePriceEur !== null
      ? entry.valueEur - entry.purchasePriceEur
      : null;

  return (
    <div className={styles.detail}>
      {entry.card.imageUrl && (
        <HoloCard src={entry.card.imageUrl} alt={entry.card.name} className={styles.detailImage} />
      )}
      <div className={styles.detailBody}>
        <PixelText as="h1" size="xl" upper={false}>
          {entry.card.name}
        </PixelText>
        <dl className={styles.factsLight}>
          <dt>Set</dt>
          <dd>{entry.card.setName}</dd>
          <dt>Nummer</dt>
          <dd>{entry.card.number}</dd>
          {entry.card.rarity && (
            <>
              <dt>Seltenheit</dt>
              <dd>{entry.card.rarity}</dd>
            </>
          )}
          <dt>Exemplar</dt>
          <dd>
            {entry.quantity}× {VARIANT_LABELS[entry.variant]}, {CONDITION_LABELS[entry.condition]}
          </dd>
          <dt>Wert pro Stück</dt>
          <dd>{formatEur(entry.valueEur)}</dd>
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
                {entry.addedBy.name}
              </dd>
            </>
          )}
        </dl>
        <LineChart points={history} label="Preis pro Stück" />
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
          />
        </div>
      </div>
    </div>
  );
}

export default function CardDetailPage(props: PageProps<"/pokedex/[id]">) {
  return (
    <Screen title="Karte" backHref="/pokedex" variant="party">
      <Suspense fallback={<p className={styles.loading}>Karte wird geladen …</p>}>
        <Detail params={props.params} />
      </Suspense>
    </Screen>
  );
}
