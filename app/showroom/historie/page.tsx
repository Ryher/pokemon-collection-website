/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Screen } from "@/components/ui/Screen";
import { getMemberContext } from "@/lib/auth/member";
import { formatEur } from "@/lib/format";
import { listHallOfFame } from "@/lib/showroom/hallOfFame";
import styles from "@/components/showroom/page.module.css";

export const metadata: Metadata = { title: "Ruhmeshalle · PokéScan" };

async function History() {
  const ctx = await getMemberContext();
  if (!ctx) return null;
  const records = await listHallOfFame(ctx.supabase);
  if (records.length === 0) return <p className={styles.loading}>Noch keine Einträge.</p>;
  return (
    <ol className={styles.history}>
      {records.map((r, i) => (
        <li key={r.id}>
          <Link
            href={`/showroom/historie/${r.id}`}
            transitionTypes={["nav-forward"]}
            className={styles.record}
          >
            <span className={styles.recordTitle}>
              Eintrag Nr. {records.length - i} ·{" "}
              {new Date(r.created_at).toLocaleDateString("de-DE")}
            </span>
            <span className={styles.recordCards}>
              {r.entries
                .slice(0, 5)
                .map((e) =>
                  e.imageUrl ? (
                    <img key={e.cardId + e.variant} src={e.imageUrl} alt="" loading="lazy" />
                  ) : null,
                )}
            </span>
            <span className={styles.recordValue}>
              Gesamtwert {formatEur(Number(r.total_value))}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default function HistoryPage() {
  return (
    <Screen title="Historie" backHref="/showroom" variant="party">
      <Suspense fallback={<p className={styles.loading}>Wird geladen …</p>}>
        <History />
      </Suspense>
    </Screen>
  );
}
