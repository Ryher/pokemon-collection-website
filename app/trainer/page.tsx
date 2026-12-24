import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProfileList } from "@/components/trainer/ProfileList";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { loadProfiles } from "@/lib/trainer/profileServer";
import styles from "@/components/trainer/trainer.module.css";

export const metadata: Metadata = { title: "Trainer · PokéScan" };

async function Profiles() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const { teamName, profiles } = await loadProfiles(ctx.supabase);
  return <ProfileList teamName={teamName} profiles={profiles} ownId={ctx.userId} />;
}

export default function TrainerPage() {
  return (
    <Screen title="Trainer" backHref="/" variant="pass">
      <div className={styles.page}>
        <Suspense fallback={<p>Trainer werden geladen …</p>}>
          <Profiles />
        </Suspense>
        <div className={styles.links}>
          <Link
            href="/trainer/statistik"
            transitionTypes={["nav-forward"]}
            className={styles.statLink}
          >
            Statistik & Orden
          </Link>
        </div>
      </div>
    </Screen>
  );
}
