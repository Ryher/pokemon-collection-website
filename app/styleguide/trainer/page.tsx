import { StatsView } from "@/components/trainer/StatsView";
import { TeamPass } from "@/components/trainer/TeamPass";
import { Screen } from "@/components/ui/Screen";
import { FIXTURE_ENTRIES } from "@/lib/fixtures";
import { distribution, memberStats } from "@/lib/trainer/stats";
import styles from "@/components/trainer/trainer.module.css";

/** Dev preview of the team pass and statistics with invented data (public only under `next dev`). */
export default function TrainerPreview() {
  const members = [
    { userId: "member-0", name: "Ash", avatar: "red" },
    { userId: "member-1", name: "Misty", avatar: "blue" },
    { userId: "member-2", name: "Rocko", avatar: "green" },
  ];
  const history = Array.from({ length: 40 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 10, 12 + i)).toISOString().slice(0, 10),
    value: Math.round((55 + i * 0.6 + 4 * Math.sin(i / 4)) * 100) / 100,
  }));
  return (
    <Screen title="Trainer" backHref="/styleguide" variant="party">
      <div className={styles.page}>
        <section id="pass">
          <TeamPass
            data={{
              teamName: "Team Rakete",
              since: "2026-12-15T10:00:00Z",
              totalValue: 79.87,
              uniqueCards: 8,
              change7d: 12.4,
              members: memberStats(FIXTURE_ENTRIES, members),
              unlocked: { "first-card": "2026-12-15T10:00:00Z", "card-20": "2026-12-18T10:00:00Z" },
            }}
          />
        </section>
      </div>
      <section id="stats">
        <StatsView
          data={{
            history,
            byType: distribution(FIXTURE_ENTRIES, (e) => e.card.types ?? []),
            bySet: distribution(FIXTURE_ENTRIES, (e) => [e.card.setName]),
            byRarity: distribution(FIXTURE_ENTRIES, (e) => (e.card.rarity ? [e.card.rarity] : [])),
            winners: [
              { name: "Raichu", changePct: 20 },
              { name: "Mew-ex", changePct: 12.5 },
            ],
            losers: [{ name: "UHaFnir-ex", changePct: -6.2 }],
          }}
        />
      </section>
    </Screen>
  );
}
