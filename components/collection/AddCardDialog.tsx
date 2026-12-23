"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CardImage } from "@/components/ui/CardImage";
import { PixelButton } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { TextBox } from "@/components/ui/TextBox";
import { api } from "@/lib/apiClient";
import { saveCardPhoto } from "@/lib/cards/savePhoto";
import { printedNumber, type CardDetails } from "@/lib/cards/types";
import { VARIANT_LABELS } from "@/lib/collection/schema";
import type { CardLang, ScanStage } from "@/lib/domain";
import { formatEur } from "@/lib/format";
import { STAGE_LABELS } from "@/lib/scan/progress";
import { CopyFields, parsePrice, type CopyValues } from "./CopyFields";
import styles from "./collection.module.css";

type Phase =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "form" }
  | { kind: "saving" }
  | { kind: "duplicate"; quantity: number }
  | { kind: "done"; incremented: boolean; badges: { key: string; title: string }[] };

/** Confirm dialog of Spec 2.2 step 5/6: card, prices, copy fields, duplicate check, catch animation. */
export function AddCardDialog({
  lang,
  cardId,
  scanStage = "manual",
  photo,
  onChanged,
  onAdded,
}: {
  lang: CardLang;
  cardId: string;
  scanStage?: ScanStage;
  /** Photo just taken: shown, and stored on adding, only when there is no official image */
  photo?: string;
  /** Card was added or (un)wished, e.g. to refresh the set view behind the dialog */
  onChanged?: () => void;
  /** Only when the card was added to the collection */
  onAdded?: () => void;
}) {
  const [card, setCard] = useState<CardDetails | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [values, setValues] = useState<CopyValues>({
    quantity: 1,
    condition: "NM",
    variant: "normal",
    price: "",
    notes: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const photoSaved = useRef(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [wish, setWish] = useState<"idle" | "busy">("idle");

  async function toggleWish() {
    if (!card) return;
    setWish("busy");
    const res = await api("/api/wishlist", {
      method: card.wishlisted ? "DELETE" : "POST",
      body: { cardLang: lang, cardId },
    });
    setWish("idle");
    setFormError(res.ok ? null : res.error);
    if (res.ok) {
      setCard({ ...card, wishlisted: !card.wishlisted });
      onChanged?.();
    }
  }

  useEffect(() => {
    let cancelled = false;
    void api<{ card: CardDetails }>(`/api/cards/${lang}/${encodeURIComponent(cardId)}`).then(
      (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setPhase({ kind: "error", message: res.error });
          return;
        }
        const c = res.data.card;
        setCard(c);
        setValues((v) => ({
          ...v,
          variant: c.variants.includes("normal") ? "normal" : c.variants[0],
        }));
        setPhase({ kind: "form" });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [lang, cardId]);

  async function submit(onDuplicate: "ask" | "increment") {
    const price = parsePrice(values.price);
    if (Number.isNaN(price)) {
      setFormError("Der Kaufpreis ist keine gültige Zahl.");
      return;
    }
    setFormError(null);
    setPhase({ kind: "saving" });
    // before the card, so a new hall-of-fame entry already finds the picture
    if (photo && !card?.imageUrl && !photoSaved.current) {
      photoSaved.current = await saveCardPhoto(lang, cardId, photo);
      setPhotoFailed(!photoSaved.current);
    }
    const res = await api<{
      status?: string;
      existing?: { quantity: number };
      badges?: { key: string; title: string }[];
    }>("/api/collection", {
      method: "POST",
      body: {
        cardLang: lang,
        cardId,
        quantity: values.quantity,
        condition: values.condition,
        variant: values.variant,
        purchasePriceEur: price,
        notes: values.notes || null,
        scanStage,
        onDuplicate,
      },
    });
    if (res.status === 409) {
      setPhase({ kind: "duplicate", quantity: res.data.existing?.quantity ?? 1 });
    } else if (res.ok) {
      setPhase({
        kind: "done",
        incremented: res.data.status === "incremented",
        badges: res.data.badges ?? [],
      });
      onChanged?.();
      onAdded?.();
    } else {
      setPhase({ kind: "form" });
      setFormError(res.error);
    }
  }

  if (phase.kind === "loading") return <p>Karte wird geladen …</p>;
  if (phase.kind === "error" || !card) {
    return (
      <Notice tone="error">{phase.kind === "error" ? phase.message : "Unbekannter Fehler"}</Notice>
    );
  }

  const reverse = values.variant === "reverse";
  const value = reverse ? card.prices.reverse : card.prices.normal;

  if (phase.kind === "done") {
    return (
      <div className={styles.done}>
        <div className={styles.catchBall} aria-hidden="true" />
        <TextBox
          pages={
            phase.incremented
              ? `Noch ein ${card.name.toUpperCase()}! Die Anzahl wurde erhöht.`
              : `Toll! ${card.name.toUpperCase()} wurde zur Sammlung hinzugefügt!`
          }
        />
        {photoFailed && (
          <Notice tone="error">Das Foto der Karte konnte nicht gespeichert werden.</Notice>
        )}
        {phase.badges.map((b) => (
          <Notice key={b.key} tone="success">
            Neuer Orden: {b.title}!
          </Notice>
        ))}
        <Link href="/pokedex" className={styles.textLink}>
          Zum Pokédex
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.add}>
      <TextBox
        pages={`Ein wildes ${card.name.toUpperCase()} erscheint! Zur Sammlung hinzufügen?`}
        speed="fast"
      />

      <div className={styles.cardInfo}>
        <CardImage
          src={card.imageUrl}
          photo={photo ?? card.photoUrl}
          lang={lang}
          alt={card.name}
          className={styles.cardImage}
          width={180}
          height={251}
        />
        <dl className={styles.sheet}>
          {scanStage !== "manual" && (
            <>
              <dt>Erkannt mit</dt>
              <dd>{STAGE_LABELS[scanStage]}</dd>
            </>
          )}
          <dt>Set</dt>
          <dd>{card.setName}</dd>
          <dt>Nummer</dt>
          <dd>{printedNumber(card.localId, card.setTotal)}</dd>
          {card.rarity && (
            <>
              <dt>Seltenheit</dt>
              <dd>
                <span className={styles.tag}>{card.rarity}</span>
              </dd>
            </>
          )}
          {card.hp && (
            <>
              <dt>KP</dt>
              <dd>{card.hp}</dd>
            </>
          )}
          <dt>Wert ({VARIANT_LABELS[values.variant]})</dt>
          <dd className={styles.price}>{formatEur(value)}</dd>
          <dt>30-Tage-Schnitt</dt>
          <dd>{formatEur(reverse ? card.prices.reverseAvg30 : card.prices.avg30)}</dd>
          <dt>Ab</dt>
          <dd>{formatEur(reverse ? card.prices.reverseLow : card.prices.low)}</dd>
          {card.owned > 0 && (
            <>
              <dt>Schon da</dt>
              <dd>{card.owned}×</dd>
            </>
          )}
        </dl>
      </div>

      {phase.kind === "duplicate" ? (
        <div className={styles.duplicate}>
          <Notice>
            Diese Karte habt ihr schon ({phase.quantity}×, gleiche Variante und gleicher Zustand).
            Anzahl um {values.quantity} erhöhen?
          </Notice>
          <div className={styles.buttons}>
            <PixelButton variant="primary" onClick={() => submit("increment")}>
              Ja, erhöhen
            </PixelButton>
            <PixelButton onClick={() => setPhase({ kind: "form" })}>Zurück</PixelButton>
          </div>
        </div>
      ) : (
        <>
          <CopyFields values={values} onChange={setValues} variants={card.variants} />
          {formError && <Notice tone="error">{formError}</Notice>}
          <PixelButton
            variant="primary"
            disabled={phase.kind === "saving"}
            onClick={() => submit("ask")}
          >
            {phase.kind === "saving" ? "Wird gefangen …" : "Hinzufügen"}
          </PixelButton>
          <PixelButton
            onClick={toggleWish}
            disabled={wish === "busy"}
            aria-pressed={card.wishlisted}
          >
            {card.wishlisted ? "Von Wunschliste nehmen" : "Auf Wunschliste (Gesehen)"}
          </PixelButton>
        </>
      )}
    </div>
  );
}
