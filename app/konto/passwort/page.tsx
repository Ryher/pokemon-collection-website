import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { PasswordForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Passwort ändern · PokéScan" };

export default function PasswordPage() {
  return (
    <AuthScreen
      title="Passwort"
      icon="optionen"
      intro="Setze ein neues Passwort."
      backHref="/optionen"
    >
      <PasswordForm />
    </AuthScreen>
  );
}
