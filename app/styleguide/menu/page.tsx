import type { Metadata } from "next";
import { MainMenu } from "@/components/ui/MainMenu";
import { Screen } from "@/components/ui/Screen";

export const metadata: Metadata = { title: "Menü (Vorschau) · PokéScan" };

/** Dev-only preview of the main menu without login. */
export default function MenuPreview() {
  return (
    <Screen>
      <h1 className="visually-hidden">Menü-Vorschau</h1>
      <MainMenu />
    </Screen>
  );
}
