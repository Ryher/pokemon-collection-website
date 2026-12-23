import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DexHeader } from "@/components/pokedex/DexHeader";
import { SetGrid } from "@/components/pokedex/SetGrid";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { getSetDetail } from "@/lib/collection/sets";
import { CARD_LANGS, type CardLang } from "@/lib/domain";
import styles from "@/components/pokedex/pokedex.module.css";

export const metadata: Metadata = { title: "Set · PokéScan" };

async function Detail({ params }: { params: Promise<{ lang: string; setId: string }> }) {
  const { lang, setId } = await params;
  if (!CARD_LANGS.includes(lang as CardLang)) notFound();
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const set = await getSetDetail(ctx.supabase, lang as CardLang, decodeURIComponent(setId));
  if (!set) notFound();
  return (
    <>
      <DexHeader
        title={set.name}
        stats={[
          {
            label: "Gefangen",
            value: `${set.caught} / ${set.official}${set.bonus > 0 ? ` (+${set.bonus})` : ""}`,
          },
          { label: "Fehlen", value: set.missing > 0 ? set.missing : "Komplett!" },
        ]}
      />
      <div className={styles.page}>
        <p className={styles.legend}>
          <span className={styles.legendCaught}>Gefangen</span>
          <span className={styles.legendSeen}>Gesehen</span>
          <span className={styles.legendMissing}>Fehlt</span>
        </p>
        <SetGrid lang={set.lang} cards={set.cards} />
      </div>
    </>
  );
}

export default function SetPage(props: PageProps<"/pokedex/sets/[lang]/[setId]">) {
  return (
    <Screen title="Set" backHref="/pokedex/sets" variant="dex">
      <Suspense fallback={<p className={styles.empty}>Set wird geladen …</p>}>
        <Detail params={props.params} />
      </Suspense>
    </Screen>
  );
}
