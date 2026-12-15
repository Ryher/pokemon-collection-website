/* eslint-disable @next/next/no-img-element -- card images come from TCGdex, sized by CSS */
import { formatEur, formatPercent, trendBar } from "@/lib/format";
import styles from "./PartySlot.module.css";

interface PartySlotProps {
  name: string;
  /** Card number as printed, e.g. "110/091" */
  number: string;
  imageUrl?: string;
  /** Short rarity marker shown where the games show the gender symbol, e.g. "★", "◆" */
  rarity?: string;
  rarityLabel?: string;
  valueEur: number | null;
  /** 30-day price change in percent (drives the "HP bar") */
  trendPct?: number | null;
  /** Small avatar/initial of who added the card */
  addedBy?: string;
  selected?: boolean;
}

/** One card in the collection list, styled like a slot of the B/W party screen (Spec 2.3). */
export function PartySlot({
  name,
  number,
  imageUrl,
  rarity,
  rarityLabel,
  valueEur,
  trendPct,
  addedBy,
  selected = false,
}: PartySlotProps) {
  const bar = trendBar(trendPct);
  const trendText =
    trendPct === null || trendPct === undefined
      ? "Trend unbekannt"
      : `30 Tage ${formatPercent(trendPct)}`;

  return (
    <article className={`${styles.slot} ${selected ? styles.selected : ""}`}>
      <div className={styles.outline}>
        <div className={styles.inner}>
          <div className={styles.thumb}>
            {imageUrl ? (
              <img src={imageUrl} alt="" loading="lazy" width={44} height={61} />
            ) : (
              <span className={styles.noImage} aria-hidden="true" />
            )}
          </div>

          <div className={styles.body}>
            <h3 className={styles.name}>
              <span className={styles.nameText}>{name}</span>
              {rarity && (
                <span className={styles.rarity} title={rarityLabel} aria-label={rarityLabel}>
                  {rarity}
                </span>
              )}
            </h3>

            <div className={styles.hpRow} title={trendText}>
              <span className={styles.hpLabel} aria-hidden="true">
                HP
              </span>
              <span className={styles.hpTrack}>
                <span
                  className={`${styles.hpFill} ${styles[bar.level]}`}
                  style={{ width: `${bar.fill * 100}%` }}
                />
              </span>
              <span className="visually-hidden">{trendText}</span>
            </div>

            <div className={styles.meta}>
              <span className={styles.number}>
                <span className={styles.lv} aria-hidden="true">
                  Nr.
                </span>
                {number}
              </span>
              <span className={styles.value}>{formatEur(valueEur)}</span>
            </div>
          </div>

          {addedBy && (
            <span className={styles.addedBy} title={`Hinzugefügt von ${addedBy}`}>
              {addedBy.slice(0, 1)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
