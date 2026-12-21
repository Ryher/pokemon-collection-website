import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PokedexView } from "@/components/pokedex/PokedexView";
import { Screen } from "@/components/ui/Screen";
import { TextBox } from "@/components/ui/TextBox";
import { getMemberContext } from "@/lib/auth/member";
import { listCollection } from "@/lib/collection/queries";
import styles from "@/components/pokedex/pokedex.module.css";

export const metadata: Metadata = { title: "Pokédex · PokéScan" };

async function Collection() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const entries = await listCollection(ctx.supabase);
  if (entries.length === 0) {
    return (
      <div className={styles.page}>
        <TextBox pages="Noch keine Karten gefangen. Füge über den Scanner eure erste Karte hinzu!" />
        <Link href="/scanner" transitionTypes={["nav-forward"]} className={styles.setsLink}>
          Zum Scanner
        </Link>
      </div>
    );
  }
  return <PokedexView entries={entries} />;
}

export default function PokedexPage() {
  return (
    <Screen title="Pokédex" backHref="/" variant="party">
      <Suspense fallback={<p className={styles.empty}>Sammlung wird geladen …</p>}>
        <Collection />
      </Suspense>
    </Screen>
  );
}
