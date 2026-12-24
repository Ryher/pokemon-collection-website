"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import { useState } from "react";
import { PixelButton, PixelInput } from "@/components/ui/forms";
import type { FavoriteCard } from "@/lib/trainer/profile";
import { normalizeText } from "@/lib/scan/match";
import styles from "./trainer.module.css";

const PAGE = 24;

/** Choose one card of the shared collection. */
export function FavoritePicker({
  cards,
  onPick,
}: {
  cards: FavoriteCard[];
  onPick: (card: FavoriteCard) => void;
}) {
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const words = query.split(/\s+/).map(normalizeText).filter(Boolean);
  const hits = cards.filter((c) => {
    const text = normalizeText(`${c.name} ${c.setName} ${c.number}`);
    return words.every((w) => text.includes(w));
  });
  return (
    <div className={styles.picker}>
      <PixelInput
        label="Suchen"
        type="search"
        placeholder="Name, Set oder Nummer"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setShown(PAGE);
        }}
      />
      {hits.length === 0 && (
        <p>{cards.length === 0 ? "Eure Sammlung ist noch leer." : "Keine Karte gefunden."}</p>
      )}
      <ul className={styles.pickerGrid}>
        {hits.slice(0, shown).map((c) => (
          <li key={c.itemId}>
            <button type="button" onClick={() => onPick(c)}>
              {c.thumbUrl ? (
                <img src={c.thumbUrl} alt="" width={90} height={126} loading="lazy" />
              ) : (
                <span className={styles.emptySlot} aria-hidden="true" />
              )}
              <span>{c.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {hits.length > shown && (
        <PixelButton onClick={() => setShown(shown + PAGE)}>
          Mehr zeigen ({hits.length - shown})
        </PixelButton>
      )}
    </div>
  );
}
