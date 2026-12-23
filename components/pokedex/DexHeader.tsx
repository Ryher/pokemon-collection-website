import type { ReactNode } from "react";
import styles from "./DexHeader.module.css";

/** Head of the Pokédex screens: black strip with a yellow step line, counters on light grey. */
export function DexHeader({
  title,
  stats,
}: {
  title: string;
  stats: { label: string; value: ReactNode }[];
}) {
  return (
    <header className={styles.header}>
      <div className={styles.edge}>
        <div className={styles.strip}>
          <h2 className={styles.title}>{title}</h2>
        </div>
      </div>
      <dl className={styles.stats}>
        {stats.map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
