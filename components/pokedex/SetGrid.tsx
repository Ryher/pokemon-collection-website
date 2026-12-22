"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddCardDialog } from "@/components/collection/AddCardDialog";
import { Dialog } from "@/components/ui/Dialog";
import type { CardState } from "@/lib/collection/setProgress";
import type { CardLang } from "@/lib/domain";
import styles from "./pokedex.module.css";

const STATE_LABEL: Record<CardState, string> = {
  caught: "gefangen",
  seen: "gesehen",
  missing: "fehlt",
};

/** All cards of a set; tap one to add it or put it on the wishlist (Spec 2.3 gap view). */
export function SetGrid({
  lang,
  cards,
}: {
  lang: CardLang;
  cards: { id: string; localId: string; name: string; image?: string; state: CardState }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <ul className={styles.setCards}>
        {cards.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              className={`${styles.setCard} ${styles[c.state]}`}
              onClick={() => setOpen(c.id)}
              aria-label={`${c.name} ${c.localId}, ${STATE_LABEL[c.state]}`}
            >
              {c.image ? (
                <img src={c.image} alt="" loading="lazy" width={96} height={134} />
              ) : (
                <span className={styles.noImage}>{c.name}</span>
              )}
              <span className={styles.setCardLabel}>{c.localId}</span>
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={open !== null} onClose={() => setOpen(null)} title="Karte">
        {open && (
          <AddCardDialog key={open} lang={lang} cardId={open} onChanged={() => router.refresh()} />
        )}
      </Dialog>
    </>
  );
}
