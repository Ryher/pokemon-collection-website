import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CardDetailView } from "@/components/collection/CardDetailView";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { getCollectionEntry, priceHistory } from "@/lib/collection/queries";
import styles from "@/components/collection/collection.module.css";

export const metadata: Metadata = { title: "Karte · PokéScan" };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const entry = await getCollectionEntry(ctx.supabase, id);
  if (!entry) notFound();
  const history = await priceHistory(ctx.supabase, entry);
  return <CardDetailView entry={entry} history={history} />;
}

export default function CardDetailPage(props: PageProps<"/pokedex/[id]">) {
  return (
    <Screen title="Karte" backHref="/pokedex" variant="info">
      <Suspense fallback={<p className={styles.loading}>Karte wird geladen …</p>}>
        <Detail params={props.params} />
      </Suspense>
    </Screen>
  );
}
