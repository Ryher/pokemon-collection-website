import type { Metadata } from "next";
import { CardSearch } from "@/components/collection/CardSearch";
import { Screen } from "@/components/ui/Screen";
import { TextBox } from "@/components/ui/TextBox";
import styles from "@/components/collection/collection.module.css";

export const metadata: Metadata = { title: "Scanner · PokéScan" };

/** Phase 2: manual search. The camera scanner follows in Phase 3. */
export default function ScannerPage() {
  return (
    <Screen title="Scanner" backHref="/">
      <div className={styles.page}>
        <TextBox
          pages="Die Kamera kommt in Phase 3. Bis dahin findest du Karten über die Suche."
          speed="fast"
        />
        <CardSearch />
      </div>
    </Screen>
  );
}
