import { Suspense } from "react";
import { ProfileGate } from "@/components/auth/ProfileGate";
import { MainMenu } from "@/components/ui/MainMenu";
import { Screen } from "@/components/ui/Screen";

export default function Home() {
  return (
    <Screen>
      <h1 className="visually-hidden">PokéScan Hauptmenü</h1>
      <MainMenu />
      <Suspense>
        <ProfileGate />
      </Suspense>
    </Screen>
  );
}
