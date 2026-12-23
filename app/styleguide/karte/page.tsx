import type { Metadata } from "next";
import { CardDetailView } from "@/components/collection/CardDetailView";
import { Screen } from "@/components/ui/Screen";
import { FIXTURE_ENTRIES } from "@/lib/fixtures";

export const metadata: Metadata = { title: "Karte (Vorschau) · PokéScan" };

/** Dev-only preview of the card info screen with invented data. */
export default function CardPreview() {
  return (
    <Screen title="Karte" backHref="/styleguide" variant="info">
      <CardDetailView
        entry={FIXTURE_ENTRIES[0]}
        history={Array.from({ length: 60 }, (_, i) => ({
          date: new Date(Date.UTC(2026, 9, 23 + i)).toISOString().slice(0, 10),
          value: Math.round((40 + 6 * Math.sin(i / 6) + i * 0.15) * 100) / 100,
        }))}
      />
    </Screen>
  );
}
