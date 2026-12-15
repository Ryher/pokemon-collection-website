import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { LoginForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Login · PokéScan" };

export default function LoginPage() {
  return (
    <AuthScreen title="Login" icon="trainer" intro="Willkommen zurück, Trainer! Melde dich an.">
      {/* useSearchParams needs a Suspense boundary */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthScreen>
  );
}
