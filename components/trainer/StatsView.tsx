import { LineChart } from "@/components/ui/LineChart";
import { formatEur, formatPercent } from "@/lib/format";
import { BadgeList } from "./BadgeList";
import styles from "./trainer.module.css";

export interface StatsData {
  history: { date: string; value: number }[];
  byType: { label: string; valueEur: number; copies: number }[];
  bySet: { label: string; valueEur: number; copies: number }[];
  byRarity: { label: string; valueEur: number; copies: number }[];
  winners: { name: string; changePct: number }[];
  losers: { name: string; changePct: number }[];
  /** badge key -> unlock date */
  unlocked: Record<string, string>;
}

function Bars({ title, groups }: { title: string; groups: StatsData["byType"] }) {
  const max = Math.max(...groups.map((g) => g.valueEur), 0.01);
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {groups.length === 0 ? (
        <p>Noch keine Daten.</p>
      ) : (
        <ul className={styles.bars}>
          {groups.map((g) => (
            <li key={g.label}>
              <span className={styles.barLabel} title={g.label}>
                {g.label}
              </span>
              <span className={styles.barTrack}>
                <span className={styles.bar} style={{ width: `${(g.valueEur / max) * 100}%` }} />
              </span>
              <span className={styles.barValue}>
                {formatEur(g.valueEur)} · {g.copies}×
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Movers({ title, list, up }: { title: string; list: StatsData["winners"]; up: boolean }) {
  return (
    <div className={styles.section}>
      <h3 className={styles.sectionTitle}>{title}</h3>
      <ol className={styles.moverList}>
        {list.length === 0 && <li>Noch keine Preisänderungen.</li>}
        {list.map((m) => (
          <li key={m.name}>
            <span>{m.name}</span>
            <span className={up ? styles.up : styles.down}>{formatPercent(m.changePct)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Statistics page body (Spec 2.6): value over time, distributions, movers of the week. */
export function StatsView({ data }: { data: StatsData }) {
  return (
    <div className={styles.page}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Sammlungswert</h2>
        <LineChart points={data.history} label="Wert der Sammlung (90 Tage)" />
      </section>
      <div className={styles.movers}>
        <Movers title="Gewinner der Woche" list={data.winners} up />
        <Movers title="Verlierer der Woche" list={data.losers} up={false} />
      </div>
      <Bars title="Nach Typ" groups={data.byType} />
      <Bars title="Nach Set" groups={data.bySet} />
      <Bars title="Nach Seltenheit" groups={data.byRarity} />
      <BadgeList unlocked={data.unlocked} />
    </div>
  );
}
