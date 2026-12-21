import { Suspense } from "react";
import { PokedexView } from "@/components/pokedex/PokedexView";
import { SetGrid } from "@/components/pokedex/SetGrid";
import { SetList } from "@/components/pokedex/SetList";
import { HoloCard } from "@/components/ui/HoloCard";
import { LineChart } from "@/components/ui/LineChart";
import { Screen } from "@/components/ui/Screen";
import { FIXTURE_ENTRIES, FIXTURE_SETS } from "@/lib/fixtures";
import styles from "@/components/pokedex/pokedex.module.css";

/** Dev preview of the Pokédex with invented data (public only under `next dev`). */
export default function PokedexPreview() {
  const setCards = Array.from({ length: 18 }, (_, i) => {
    const n = String(i + 1).padStart(3, "0");
    return {
      id: `sv04.5-${n}`,
      localId: n,
      name: `Karte ${n}`,
      image: `https://assets.tcgdex.net/de/sv/sv04.5/${n}/low.webp`,
      state: (i % 3 === 0 ? "caught" : i % 5 === 0 ? "seen" : "missing") as
        "caught" | "seen" | "missing",
    };
  });
  return (
    <Screen title="Pokédex" backHref="/styleguide" variant="party">
      <Suspense>
        <PokedexView entries={FIXTURE_ENTRIES} />
      </Suspense>
      <div className={styles.page}>
        <section id="sets">
          <SetList sets={FIXTURE_SETS} />
        </section>
        <section id="setgrid">
          <SetGrid lang="de" cards={setCards} />
        </section>
        <section id="chart">
          <LineChart
            label="Preis pro Stück"
            points={Array.from({ length: 60 }, (_, i) => ({
              date: new Date(Date.UTC(2026, 9, 23 + i)).toISOString().slice(0, 10),
              value: Math.round((40 + 6 * Math.sin(i / 6) + i * 0.15) * 100) / 100,
            }))}
          />
          <LineChart label="Wenig Daten" points={[{ date: "2026-12-21", value: 3 }]} />
        </section>
        <section id="holo" style={{ display: "grid", placeItems: "center", padding: 24 }}>
          <HoloCard src={FIXTURE_ENTRIES[0].card.imageUrl!} alt="Mew-ex" width={260} />
        </section>
      </div>
    </Screen>
  );
}
