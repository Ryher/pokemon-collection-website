import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { HallOfFame } from "@/components/showroom/HallOfFame";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { getHallOfFame } from "@/lib/showroom/hallOfFame";
import styles from "@/components/showroom/page.module.css";

export const metadata: Metadata = { title: "Ruhmeshalle · PokéScan" };

async function Entry({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const record = await getHallOfFame(ctx.supabase, id);
  if (!record) notFound();
  return (
    <HallOfFame
      entries={record.entries}
      number={record.number}
      date={new Date(record.created_at).toLocaleDateString("de-DE")}
    />
  );
}

export default function HallOfFameEntryPage(props: PageProps<"/showroom/historie/[id]">) {
  return (
    <Screen title="Eintrag" backHref="/showroom/historie" variant="party">
      <Suspense fallback={<p className={styles.loading}>Wird geladen …</p>}>
        <Entry params={props.params} />
      </Suspense>
    </Screen>
  );
}
