import type { Metadata } from "next";
import { Suspense } from "react";
import { SetList } from "@/components/pokedex/SetList";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { listSetProgress } from "@/lib/collection/sets";
import styles from "@/components/pokedex/pokedex.module.css";

export const metadata: Metadata = { title: "Sets · PokéScan" };

async function Sets() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  return <SetList sets={await listSetProgress(ctx.supabase)} />;
}

export default function SetsPage() {
  return (
    <Screen title="Sets" backHref="/pokedex" variant="party">
      <div className={styles.page}>
        <Suspense fallback={<p className={styles.empty}>Sets werden geladen …</p>}>
          <Sets />
        </Suspense>
      </div>
    </Screen>
  );
}
