import Link from "next/link";
import { progressRatio, type SetProgress } from "@/lib/collection/setProgress";
import styles from "./pokedex.module.css";

const LANG = { de: "DE", en: "EN", ja: "JA" } as Record<string, string>;

/** Sets with "Gefangen x / y" progress (Spec 2.3). */
export function SetList({ sets }: { sets: SetProgress[] }) {
  if (sets.length === 0) return <p>Noch keine Sets – fangt eure erste Karte!</p>;
  return (
    <ul className={styles.setList}>
      {sets.map((s) => (
        <li key={`${s.lang}-${s.setId}`}>
          <Link
            href={`/pokedex/sets/${s.lang}/${encodeURIComponent(s.setId)}`}
            transitionTypes={["nav-forward"]}
            className={styles.setLink}
          >
            <span className={styles.setName}>{s.setName}</span>
            <span
              className={styles.progress}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={s.official ?? undefined}
              aria-valuenow={s.caught}
              aria-label={`Gefangen ${s.caught} von ${s.official ?? "?"}`}
            >
              <span
                className={styles.progressFill}
                style={{ width: `${progressRatio(s) * 100}%` }}
              />
            </span>
            <span className={styles.setMeta}>
              <span>
                Gefangen {s.caught} / {s.official ?? "?"}
                {s.bonus > 0 && ` (+${s.bonus})`}
                {s.seen > 0 && ` · Gesehen ${s.seen}`}
              </span>
              <span>{LANG[s.lang] ?? s.lang}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
