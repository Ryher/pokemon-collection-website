import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/auth-actions";
import {
  DeviceSettingsForm,
  TeamNameForm,
  TricountLinkForm,
} from "@/components/options/OptionsForms";
import { PixelButton } from "@/components/ui/forms";
import { LegalNote } from "@/components/ui/LegalNote";
import { MemberBadge } from "@/components/ui/MemberBadge";
import { PixelText } from "@/components/ui/PixelText";
import { Screen } from "@/components/ui/Screen";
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

async function Team() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const { data } = await ctx.supabase.from("team").select("name").eq("id", 1).maybeSingle();
  return <TeamNameForm initial={(data?.name as string | undefined) ?? "Team PokéScan"} />;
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
              Name & Avatar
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

        <section className={styles.section}>
          <PixelText as="h2" size="l" tone="dark">
            Dieses Gerät
          </PixelText>
          <DeviceSettingsForm />
        </section>

        <section className={styles.section}>
          <PixelText as="h2" size="l" tone="dark">
            Team
          </PixelText>
          <Suspense>
            <Team />
          </Suspense>
        </section>

        <section className={styles.section}>
          <PixelText as="h2" size="l" tone="dark">
            Tricount
          </PixelText>
          <TricountLinkForm />
        </section>

        <section className={styles.section}>
          <PixelText as="h2" size="l" tone="dark">
            Daten
          </PixelText>
          <p className={styles.text}>Lade die ganze Sammlung als JSON-Datei herunter (Backup).</p>
          <a href="/api/export" className={styles.linkButton} download>
            JSON-Export
          </a>
        </section>

        <LegalNote />
      </div>
    </Screen>
  );
}
