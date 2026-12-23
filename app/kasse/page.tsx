import type { Metadata } from "next";
import { KasseView } from "@/components/kasse/KasseView";
import { Screen } from "@/components/ui/Screen";

export const metadata: Metadata = { title: "Kasse · PokéScan" };

export default function KassePage() {
  return (
    <Screen title="Kasse" backHref="/" variant="bag">
      <KasseView />
    </Screen>
  );
}
