/* eslint-disable @next/next/no-img-element -- card images come from TCGdex, sized by CSS */
import { PixelGlyph } from "@/components/icons/PixelIcon";
import { formatEur, formatPercent, trendBar } from "@/lib/format";
import styles from "./PartySlot.module.css";

interface PartySlotProps {
  name: string;
  /** Card number as printed, e.g. "110/091" */
  number: string;
  imageUrl?: string;
  /** Marker of the print: star = holo, diamond = reverse holo */
  rarity?: "star" | "diamond";
  rarityLabel?: string;
  valueEur: number | null;
  /** 30-day price change in percent (drives the "HP bar") */
  trendPct?: number | null;
  /** Small avatar/initial of who added the card */
  addedBy?: string;
  selected?: boolean;
}

/**
 * One card in the collection list, styled like a row of the B/W Pokédex (Spec 2.3): black slanted
 * bar with a yellow bracket, brown with yellow text when selected.
 */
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
      <span className={styles.bracket} aria-hidden="true" />
      <div className={styles.thumb}>
        {imageUrl ? (
          <img src={imageUrl} alt="" loading="lazy" width={40} height={56} />
        ) : (
          <span className={styles.noImage} aria-hidden="true" />
        )}
      </div>

      <div className={styles.body}>
        <h3 className={styles.name}>
          <span className={styles.nameText}>{name}</span>
          {rarity && (
            <span className={styles.rarity} title={rarityLabel} role="img" aria-label={rarityLabel}>
              <PixelGlyph name={rarity} size={rarity === "star" ? 15 : 13} />
            </span>
          )}
        </h3>
        <div className={styles.meta}>
          <span className={styles.number}>{number}</span>
          <span className={styles.hpTrack} title={trendText}>
            <span
              className={`${styles.hpFill} ${styles[bar.level]}`}
              style={{ width: `${bar.fill * 100}%` }}
            />
          </span>
          <span className="visually-hidden">{trendText}</span>
        </div>
      </div>

      <div className={styles.side}>
        <span className={styles.value}>{formatEur(valueEur)}</span>
        {addedBy && (
          <span className={styles.addedBy} title={`Hinzugefügt von ${addedBy}`}>
            {addedBy}
          </span>
        )}
      </div>
    </article>
  );
}
