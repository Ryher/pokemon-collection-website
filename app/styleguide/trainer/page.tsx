import { ProfileEditor } from "@/components/trainer/ProfileEditor";
import { ProfileList } from "@/components/trainer/ProfileList";
import { StatsView } from "@/components/trainer/StatsView";
import { TrainerPass } from "@/components/trainer/TrainerPass";
import { Screen } from "@/components/ui/Screen";
import { FIXTURE_ENTRIES, FIXTURE_PROFILES } from "@/lib/fixtures";
import { toFavorite } from "@/lib/trainer/profile";
import { distribution } from "@/lib/trainer/stats";
import styles from "@/components/trainer/trainer.module.css";

/** Dev preview of profiles and statistics with invented data (public only under `next dev`). */
export default function TrainerPreview() {
  const history = Array.from({ length: 40 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 10, 12 + i)).toISOString().slice(0, 10),
    value: Math.round((55 + i * 0.6 + 4 * Math.sin(i / 4)) * 100) / 100,
  }));
  return (
    <Screen title="Trainer" backHref="/styleguide" variant="pass">
      <div className={styles.page}>
        <section id="list" className={styles.section}>
          <ProfileList
            teamName="Team Rakete"
            profiles={FIXTURE_PROFILES}
            ownId={FIXTURE_PROFILES[1].id}
            hrefFor={() => "/styleguide/trainer#pass"}
          />
        </section>
        <section id="pass" data-testid="friend">
          <TrainerPass profile={FIXTURE_PROFILES[0]} change7d={12.4} />
        </section>
        <section id="editor" className={styles.section}>
          <ProfileEditor
            initial={FIXTURE_PROFILES[1]}
            change7d={12.4}
            cards={FIXTURE_ENTRIES.map(toFavorite)}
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
            unlocked: { "first-card": "2026-12-15T10:00:00Z", "card-20": "2026-12-18T10:00:00Z" },
          }}
        />
      </section>
    </Screen>
  );
}
