import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HallOfFame } from "@/components/showroom/HallOfFame";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { currentTopTen, hallOfFameCount } from "@/lib/showroom/hallOfFame";
import styles from "@/components/showroom/page.module.css";

export const metadata: Metadata = { title: "Showroom · PokéScan" };

async function Current() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const [top, count] = await Promise.all([
    currentTopTen(ctx.supabase),
    hallOfFameCount(ctx.supabase),
  ]);
  return (
    <HallOfFame
      entries={top}
      number={Math.max(1, count)}
      date={new Date().toLocaleDateString("de-DE")}
    />
  );
}

export default function ShowroomPage() {
  return (
    <Screen
      title="Showroom"
      backHref="/"
      variant="party"
      actions={
        <Link href="/showroom/historie" transitionTypes={["nav-forward"]} className={styles.action}>
          Historie
        </Link>
      }
    >
      <Suspense fallback={<p className={styles.loading}>Die Ruhmeshalle öffnet …</p>}>
        <Current />
      </Suspense>
    </Screen>
  );
}
