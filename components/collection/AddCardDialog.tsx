"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import Link from "next/link";
import { useEffect, useState } from "react";
import { PixelButton } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { TextBox } from "@/components/ui/TextBox";
import { printedNumber, type CardDetails } from "@/lib/cards/types";
import { VARIANT_LABELS } from "@/lib/collection/schema";
import type { CardLang, ScanStage } from "@/lib/domain";
import { formatEur } from "@/lib/format";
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
  onAdded,
}: {
  lang: CardLang;
  cardId: string;
  scanStage?: ScanStage;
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
  const [wish, setWish] = useState<"idle" | "busy">("idle");

  async function toggleWish() {
    if (!card) return;
    setWish("busy");
    const res = await fetch("/api/wishlist", {
      method: card.wishlisted ? "DELETE" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cardLang: lang, cardId }),
    });
    if (res.ok) setCard({ ...card, wishlisted: !card.wishlisted });
    setWish("idle");
  }

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/cards/${lang}/${encodeURIComponent(cardId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).error ?? "Fehler");
        return (await res.json()).card as CardDetails;
      })
      .then((c) => {
        if (cancelled) return;
        setCard(c);
        setValues((v) => ({
          ...v,
          variant: c.variants.includes("normal") ? "normal" : c.variants[0],
        }));
        setPhase({ kind: "form" });
      })
      .catch((e: Error) => !cancelled && setPhase({ kind: "error", message: e.message }));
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
    const res = await fetch("/api/collection", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        cardLang: lang,
        cardId,
        quantity: values.quantity,
        condition: values.condition,
        variant: values.variant,
        purchasePriceEur: price,
        notes: values.notes || null,
        scanStage,
        onDuplicate,
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.status === 409) {
      setPhase({ kind: "duplicate", quantity: body.existing?.quantity ?? 1 });
    } else if (res.ok) {
      setPhase({
        kind: "done",
        incremented: body.status === "incremented",
        badges: body.badges ?? [],
      });
      onAdded?.();
    } else {
      setPhase({ kind: "form" });
      setFormError(body.error ?? "Speichern hat nicht geklappt.");
    }
  }

  if (phase.kind === "loading") return <p>Karte wird geladen …</p>;
  if (phase.kind === "error" || !card) {
    return (
      <Notice tone="error">{phase.kind === "error" ? phase.message : "Unbekannter Fehler"}</Notice>
    );
  }

  const value = card.prices[values.variant === "reverse" ? "reverse" : "normal"];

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
        {card.imageUrl && (
          <img
            src={card.imageUrl}
            alt={card.name}
            className={styles.cardImage}
            width={180}
            height={251}
          />
        )}
        <dl className={styles.facts}>
          <dt>Set</dt>
          <dd>{card.setName}</dd>
          <dt>Nummer</dt>
          <dd>{printedNumber(card.localId, card.setTotal)}</dd>
          {card.rarity && (
            <>
              <dt>Seltenheit</dt>
              <dd>{card.rarity}</dd>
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
          <dd>{formatEur(card.prices.avg30)}</dd>
          <dt>Ab</dt>
          <dd>{formatEur(card.prices.low)}</dd>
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
