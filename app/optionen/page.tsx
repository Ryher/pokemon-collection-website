import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/auth-actions";
import { PixelButton } from "@/components/ui/forms";
import { MemberBadge } from "@/components/ui/MemberBadge";
import { PixelText } from "@/components/ui/PixelText";
import { Screen } from "@/components/ui/Screen";
import { TextBox } from "@/components/ui/TextBox";
import { getMemberContext } from "@/lib/auth/member";
import styles from "./optionen.module.css";

export const metadata: Metadata = { title: "Optionen · PokéScan" };

async function Account() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  return (
    <div className={styles.account}>
      <MemberBadge name={ctx.member.display_name} avatar={ctx.member.avatar} size="m" />
      <PixelText size="m" tone="dark" upper={false}>
        {ctx.member.display_name ?? "Ohne Namen"}
      </PixelText>
    </div>
  );
}

export default function OptionsPage() {
  return (
    <Screen title="Optionen" backHref="/">
      <div className={styles.page}>
        <section className={styles.section}>
          <PixelText as="h2" size="l" tone="dark">
            Konto
          </PixelText>
          <Suspense>
            <Account />
          </Suspense>
          <div className={styles.actions}>
            <Link
              href="/willkommen?next=/optionen"
              transitionTypes={["nav-forward"]}
              className={styles.linkButton}
            >
              Name & Farbe
            </Link>
            <Link
              href="/konto/passwort"
              transitionTypes={["nav-forward"]}
              className={styles.linkButton}
            >
              Passwort ändern
            </Link>
            <form action={signOut}>
              <PixelButton type="submit" variant="danger">
                Abmelden
              </PixelButton>
            </form>
          </div>
        </section>
        <TextBox pages="Weitere Einstellungen (Tricount, Textgeschwindigkeit, Export) folgen in den nächsten Phasen." />
      </div>
    </Screen>
  );
}
