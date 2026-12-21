import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SetGrid } from "@/components/pokedex/SetGrid";
import { PixelText } from "@/components/ui/PixelText";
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
      <PixelText as="h1" size="l" upper={false}>
        {set.name}
      </PixelText>
      <p className={styles.summary}>
        Gefangen {set.caught} / {set.official}
        {set.bonus > 0 && ` (+${set.bonus} Bonus)`}
        {set.missing > 0 ? ` · Dir fehlen noch ${set.missing} Karten` : " · Komplett!"}
      </p>
      <p className={styles.legend}>
        <span className={styles.legendCaught}>Gefangen</span>
        <span className={styles.legendSeen}>Gesehen</span>
        <span className={styles.legendMissing}>Fehlt</span>
      </p>
      <SetGrid lang={set.lang} cards={set.cards} />
    </>
  );
}

export default function SetPage(props: PageProps<"/pokedex/sets/[lang]/[setId]">) {
  return (
    <Screen title="Set" backHref="/pokedex/sets" variant="party">
      <div className={styles.page}>
        <Suspense fallback={<p className={styles.empty}>Set wird geladen …</p>}>
          <Detail params={props.params} />
        </Suspense>
      </div>
    </Screen>
  );
}
