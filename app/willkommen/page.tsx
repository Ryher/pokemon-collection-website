import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ProfileForm } from "@/components/auth/forms";
import { getMemberContext } from "@/lib/auth/member";
import { safeNextPath } from "@/lib/auth/paths";

export const metadata: Metadata = { title: "Willkommen · PokéScan" };

async function Profile({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const ctx = await getMemberContext();
  if (!ctx) redirect("/kein-zugriff");
  const { next } = await searchParams;
  return (
    <ProfileForm
      initialName={ctx.member.display_name ?? ""}
      initialAvatar={ctx.member.avatar ?? ""}
      next={safeNextPath(next)}
    />
  );
}

export default function WelcomePage(props: PageProps<"/willkommen">) {
  return (
    <AuthScreen
      title="Wer bist du?"
      icon="trainer"
      intro="Wähle einen Namen und deinen Avatar. So sehen die anderen, wer welche Karte hinzugefügt hat."
    >
      <Suspense>
        <Profile searchParams={props.searchParams as Promise<{ next?: string }>} />
      </Suspense>
    </AuthScreen>
  );
}
