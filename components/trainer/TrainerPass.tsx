"use client";

import Link from "next/link";
import { useState } from "react";
import { PixelAvatar } from "@/components/icons/PixelAvatar";
import { HoloCard } from "@/components/ui/HoloCard";
import { formatEur, formatPercent } from "@/lib/format";
import { TYPE_LABELS, type FavoriteCard, type TrainerProfile } from "@/lib/trainer/profile";
import { mood } from "@/lib/trainer/stats";
import { PassArt, passStyle } from "./PassArt";
import styles from "./trainer.module.css";

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" });

/**
 * Trainer pass of one member (Spec 2.6): numbers on the front, the three favorite cards on the
 * back. Color and pattern are chosen by the member. `back`/`onFlip` let the editor turn it.
 */
export function TrainerPass({
  profile: p,
  change7d,
  own = false,
  preview = false,
  back: controlled,
  onFlip,
}: {
  profile: TrainerProfile;
  /** Value change of the shared collection in 7 days, for the mood */
  change7d: number | null;
  own?: boolean;
  /** Inside the editor: no links that would leave the form */
  preview?: boolean;
  back?: boolean;
  onFlip?: (back: boolean) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const back = controlled ?? flipped;
  const m = mood(change7d);
  const flip = () => {
    setFlipped(!back);
    onFlip?.(!back);
  };

  return (
    <div className={styles.passWrap}>
      <div
        className={`${styles.pass} ${styles[p.color]} ${styles[p.pattern] ?? ""} ${p.frame === "classic" ? styles.glossy : ""} ${back ? styles.flipped : ""}`}
        style={passStyle(p)}
      >
        <section
          className={styles.front}
          aria-label={`Pass von ${p.name}`}
          aria-hidden={back}
          inert={back || undefined}
        >
          <PassArt pattern={p.pattern} frame={p.frame} />
          <header className={styles.passHeader}>
            <span className={styles.passTitle}>Trainerpass</span>
          </header>
          <div className={styles.passBody}>
            <dl className={styles.rows}>
              <dt>Name</dt>
              <dd>{p.name}</dd>
              <dt>Seit</dt>
              <dd className={styles.nowrap}>{p.since ? date(p.since) : "—"}</dd>
              <dt>Karten</dt>
              <dd>{p.cards}</dd>
              <dt>Wert</dt>
              <dd className={styles.nowrap}>{formatEur(p.valueEur)}</dd>
              <dt>Typ</dt>
              <dd>{p.favoriteType ? TYPE_LABELS[p.favoriteType] : "—"}</dd>
            </dl>
            <div className={styles.portrait}>
              <PixelAvatar color={p.avatar} size={100} />
            </div>
          </div>
          <p className={styles.line}>
            Bester Zug:{" "}
            {!p.best ? (
              "noch keiner"
            ) : preview ? (
              <span className={styles.whole}>{p.best.name}</span>
            ) : (
              <Link
                href={`/pokedex/${p.best.itemId}`}
                transitionTypes={["nav-forward"]}
                className={styles.whole}
              >
                {p.best.name}
              </Link>
            )}
            {p.best && " "}
            {p.best && <span className={styles.nowrap}>({formatEur(p.best.valueEur)})</span>}
          </p>
          <p className={`${styles.mood} ${m.level === "happy" ? styles.happy : ""}`}>
            Meine Stimmung ist <strong>{m.word}</strong>
            {change7d !== null && (
              <>
                {" "}
                <span className={styles.whole}>(Sammlung {formatPercent(change7d)}</span>{" "}
                <span className={styles.whole}>in 7 Tagen)</span>
              </>
            )}
          </p>
        </section>

        <section
          className={styles.backSide}
          aria-label={`Lieblingskarten von ${p.name}`}
          aria-hidden={!back}
          inert={!back || undefined}
        >
          <PassArt pattern={p.pattern} frame={p.frame} />
          <header className={styles.passHeader}>
            <span className={styles.passTitle}>Lieblingskarten</span>
          </header>
          <ol className={styles.showcase}>
            {p.favorites.map((card, i) => (
              <li key={i}>
                <Favorite card={card} own={own && !preview} preview={preview} />
              </li>
            ))}
          </ol>
          <p className={styles.motto}>
            <PixelAvatar color={p.avatar} size={44} />
            <span>{p.motto ? `„${p.motto}“` : "…"}</span>
          </p>
        </section>
      </div>
      <button
        type="button"
        className={styles.flip}
        onClick={flip}
        aria-label={back ? "Vorderseite zeigen" : "Lieblingskarten zeigen"}
      >
        <span className={styles.flipArrow} aria-hidden="true" />
      </button>
    </div>
  );
}

function Favorite({
  card,
  own,
  preview,
}: {
  card: FavoriteCard | null;
  own: boolean;
  preview: boolean;
}) {
  if (!card) {
    return own ? (
      <Link
        href="/trainer/bearbeiten"
        transitionTypes={["nav-forward"]}
        className={styles.emptySlot}
        aria-label="Lieblingskarte auswählen"
      >
        +
      </Link>
    ) : (
      <span className={styles.emptySlot}>
        <span className="visually-hidden">Noch keine Karte</span>
      </span>
    );
  }
  const picture = card.imageUrl ? (
    <HoloCard src={card.imageUrl} alt={card.name} style={{ width: "100%" }} />
  ) : (
    <span className={styles.nameCard}>{card.name}</span>
  );
  if (preview) return picture;
  return (
    <Link
      href={`/pokedex/${card.itemId}`}
      transitionTypes={["nav-forward"]}
      className={styles.favorite}
      aria-label={`${card.name}, ${card.setName} ${card.number}`}
    >
      {picture}
    </Link>
  );
}
