import type { Metadata } from "next";
import { signOut } from "@/app/auth-actions";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { PixelButton } from "@/components/ui/forms";

export const metadata: Metadata = { title: "Kein Zugriff · PokéScan" };

/** Logged in, but not one of the three members (should not happen: sign-up is disabled). */
export default function NoAccessPage() {
  return (
    <AuthScreen
      title="Kein Zugriff"
      icon="trainer"
      intro="Dieses Konto gehört nicht zum Team. Melde dich mit einem anderen Konto an."
    >
      <form action={signOut}>
        <PixelButton type="submit" variant="primary">
          Abmelden
        </PixelButton>
      </form>
    </AuthScreen>
  );
}
