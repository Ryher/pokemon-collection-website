import { BADGES } from "@/lib/trainer/stats";
import styles from "./trainer.module.css";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" });

/** The shared badges of the collection (Spec 2.6), on the statistics page. */
export function BadgeList({ unlocked }: { unlocked: Record<string, string> }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>
        Orden {Object.keys(unlocked).length} / {BADGES.length}
      </h2>
      <ul className={styles.badges}>
        {BADGES.map((b) => {
          const at = unlocked[b.key];
          return (
            <li key={b.key} className={at ? styles.badgeOn : undefined}>
              <span className={styles.medal} aria-hidden="true" />
              <span className={styles.badgeTitle}>{at ? b.title : "???"}</span>
              <span className={styles.badgeDesc}>{b.description}</span>
              {at && <span className={styles.badgeDate}>{date(at)}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
