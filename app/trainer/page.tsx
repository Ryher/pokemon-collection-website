import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TeamPass } from "@/components/trainer/TeamPass";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { loadTeam } from "@/lib/trainer/server";
import { historyChange, memberStats } from "@/lib/trainer/stats";
import styles from "@/components/trainer/trainer.module.css";

export const metadata: Metadata = { title: "Trainer · PokéScan" };

async function Pass() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const team = await loadTeam(ctx.supabase);
  const last7 = team.history.slice(-8);
  return (
    <TeamPass
      data={{
        teamName: team.teamName,
        since: team.since,
        totalValue: team.stats.totalValue,
        uniqueCards: team.stats.uniqueCards,
        change7d: historyChange(last7),
        members: memberStats(team.entries, team.members),
        unlocked: Object.fromEntries(team.unlocked),
      }}
    />
  );
}

export default function TrainerPage() {
  return (
    <Screen title="Trainer" backHref="/" variant="party">
      <div className={styles.page}>
        <Suspense fallback={<p>Team-Pass wird geladen …</p>}>
          <Pass />
        </Suspense>
        <div className={styles.links}>
          <Link
            href="/trainer/statistik"
            transitionTypes={["nav-forward"]}
            className={styles.statLink}
          >
            Statistik
          </Link>
        </div>
      </div>
    </Screen>
  );
}
