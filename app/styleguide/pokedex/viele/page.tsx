import type { Metadata } from "next";
import { Suspense } from "react";
import { PokedexView } from "@/components/pokedex/PokedexView";
import { Screen } from "@/components/ui/Screen";
import { manyEntries } from "@/lib/fixtures";

export const metadata: Metadata = { title: "600 Karten (Vorschau) · PokéScan" };

/** Dev preview: does the list stay smooth with 600 invented cards? (public only under `next dev`) */
export default function ManyCardsPreview() {
  return (
    <Screen title="Pokédex" backHref="/styleguide" variant="dex">
      <Suspense>
        <PokedexView entries={manyEntries(600)} />
      </Suspense>
    </Screen>
  );
}
