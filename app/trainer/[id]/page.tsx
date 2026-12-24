import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TrainerPass } from "@/components/trainer/TrainerPass";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { loadProfiles } from "@/lib/trainer/profileServer";
import { valueHistory } from "@/lib/trainer/server";
import { historyChange } from "@/lib/trainer/stats";
import styles from "@/components/trainer/trainer.module.css";

export const metadata: Metadata = { title: "Trainerpass · PokéScan" };

async function Pass({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const [{ profiles }, history] = await Promise.all([
    loadProfiles(ctx.supabase),
    valueHistory(ctx.supabase, 7),
  ]);
  const profile = profiles.find((p) => p.id === id);
  if (!profile) notFound();
  const own = profile.id === ctx.userId;
  return (
    <>
      <TrainerPass profile={profile} change7d={historyChange(history)} own={own} />
      {own && (
        <div className={styles.links}>
          <Link
            href="/trainer/bearbeiten"
            transitionTypes={["nav-forward"]}
            className={styles.statLink}
          >
            Profil bearbeiten
          </Link>
        </div>
      )}
    </>
  );
}

/** Trainer pass of one member: everybody can open everybody's (Spec 2.6). */
export default function ProfilePage(props: PageProps<"/trainer/[id]">) {
  return (
    <Screen title="Trainerpass" backHref="/trainer" variant="pass">
      <div className={styles.page}>
        <Suspense fallback={<p>Trainerpass wird geladen …</p>}>
          <Pass params={props.params} />
        </Suspense>
      </div>
    </Screen>
  );
}
