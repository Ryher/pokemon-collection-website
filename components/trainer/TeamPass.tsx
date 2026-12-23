"use client";

import { useState } from "react";
import { PixelAvatar } from "@/components/icons/PixelAvatar";
import { formatEur, formatPercent } from "@/lib/format";
import { BADGES, mood } from "@/lib/trainer/stats";
import styles from "./trainer.module.css";

export interface TeamPassData {
  teamName: string;
  since: string | null;
  totalValue: number;
  uniqueCards: number;
  change7d: number | null;
  members: {
    id: string;
    name: string;
    avatar: string | null;
    cards: number;
    best: { name: string; valueEur: number } | null;
  }[];
  /** badge key -> unlock date */
  unlocked: Record<string, string>;
}

const date = (iso: string) => new Date(iso).toLocaleDateString("de-DE");

/** Team pass like the B/W trainer card (Spec 2.6): front with numbers, back with badges. */
export function TeamPass({ data }: { data: TeamPassData }) {
  const [back, setBack] = useState(false);
  const m = mood(data.change7d);

  return (
    <div className={styles.passWrap}>
      <div className={`${styles.pass} ${back ? styles.flipped : ""}`}>
        <section className={styles.front} aria-hidden={back} inert={back || undefined}>
          <header className={styles.passHeader}>
            <span className={styles.passTitle}>Team-Pass</span>
          </header>
          <div className={styles.passBody}>
            <dl className={styles.rows}>
              <dt>Team</dt>
              <dd>{data.teamName}</dd>
              <dt>Seit</dt>
              <dd>{data.since ? date(data.since) : "—"}</dd>
              <dt>Pokédex</dt>
              <dd>{data.uniqueCards}</dd>
              <dt>Geld</dt>
              <dd>{formatEur(data.totalValue)}</dd>
            </dl>
            <ul className={styles.trainers}>
              {data.members.map((t) => (
                <li key={t.id}>
                  <PixelAvatar color={t.avatar} size={44} />
                  <span>{t.name}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className={`${styles.mood} ${m.level === "happy" ? styles.happy : ""}`}>
            Meine Stimmung ist <strong>{m.word}</strong>
            {data.change7d !== null && <span> ({formatPercent(data.change7d)} in 7 Tagen)</span>}
          </p>
          <ul className={styles.memberRows}>
            {data.members.map((t) => (
              <li key={t.id}>
                <span className={styles.memberName}>{t.name}</span>
                <span>{t.cards} Karten</span>
                <span>
                  {t.best
                    ? `Bester Zug: ${t.best.name} (${formatEur(t.best.valueEur)})`
                    : "Noch kein Zug"}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.backSide} aria-hidden={!back} inert={!back || undefined}>
          <header className={styles.passHeader}>
            <span className={styles.passTitle}>Orden</span>
            <span className={styles.badgeCount}>
              {Object.keys(data.unlocked).length} / {BADGES.length}
            </span>
          </header>
          <ul className={styles.badges}>
            {BADGES.map((b) => {
              const at = data.unlocked[b.key];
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
      </div>
      <button
        type="button"
        className={styles.flip}
        onClick={() => setBack((b) => !b)}
        aria-pressed={back}
        aria-label={back ? "Vorderseite zeigen" : "Orden zeigen"}
      >
        <span className={styles.flipArrow} aria-hidden="true" />
      </button>
    </div>
  );
}
