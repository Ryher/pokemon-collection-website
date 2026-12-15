import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ResetForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Passwort vergessen · PokéScan" };

export default function ResetPage() {
  return (
    <AuthScreen
      title="Passwort vergessen"
      icon="optionen"
      intro="Gib deine E-Mail-Adresse ein. Du bekommst einen Link, mit dem du ein neues Passwort setzt."
    >
      <ResetForm />
    </AuthScreen>
  );
}
