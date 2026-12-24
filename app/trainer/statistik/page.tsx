import type { Metadata } from "next";
import { Suspense } from "react";
import { StatsView } from "@/components/trainer/StatsView";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { fetchAll } from "@/lib/supabase/fetchAll";
import { movers } from "@/lib/trainer/movers";
import { loadStats } from "@/lib/trainer/server";
import { distribution } from "@/lib/trainer/stats";

export const metadata: Metadata = { title: "Statistik · PokéScan" };

async function Stats() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const [team, trends] = await Promise.all([
    loadStats(ctx.supabase),
    fetchAll<{ item_id: string; change_pct: string | null }>((from, to) =>
      ctx.supabase.rpc("price_trends", { days: 7 }).order("item_id").range(from, to),
    ),
  ]);
  const names = new Map(team.entries.map((e) => [e.id, e.card.name]));
  const week = movers(trends, names);
  return (
    <StatsView
      data={{
        history: team.history,
        byType: distribution(team.entries, (e) => e.card.types ?? []),
        bySet: distribution(team.entries, (e) => [e.card.setName]),
        byRarity: distribution(team.entries, (e) => (e.card.rarity ? [e.card.rarity] : [])),
        ...week,
        unlocked: Object.fromEntries(team.unlocked),
      }}
    />
  );
}

export default function StatisticsPage() {
  return (
    <Screen title="Statistik" backHref="/trainer" variant="pass">
      <Suspense fallback={<p style={{ padding: 24, color: "white" }}>Statistik wird geladen …</p>}>
        <Stats />
      </Suspense>
    </Screen>
  );
}
