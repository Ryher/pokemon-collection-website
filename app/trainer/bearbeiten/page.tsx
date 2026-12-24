import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileEditor } from "@/components/trainer/ProfileEditor";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { toFavorite } from "@/lib/trainer/profile";
import { loadProfiles } from "@/lib/trainer/profileServer";
import { valueHistory } from "@/lib/trainer/server";
import { historyChange } from "@/lib/trainer/stats";
import styles from "@/components/trainer/trainer.module.css";

export const metadata: Metadata = { title: "Profil bearbeiten · PokéScan" };

async function Editor() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const [{ profiles, entries }, history] = await Promise.all([
    loadProfiles(ctx.supabase),
    valueHistory(ctx.supabase, 7),
  ]);
  const own = profiles.find((p) => p.id === ctx.userId);
  if (!own) return null;
  return (
    <ProfileEditor
      initial={own}
      change7d={historyChange(history)}
      cards={entries.map(toFavorite)}
    />
  );
}

/** Edit the own trainer pass (Spec 2.6). */
export default function EditProfilePage() {
  return (
    <Screen title="Profil" backHref="/trainer" variant="pass">
      <div className={styles.page}>
        <Suspense fallback={<p>Profil wird geladen …</p>}>
          <Editor />
        </Suspense>
      </div>
    </Screen>
  );
}
