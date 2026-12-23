"use client";

/* eslint-disable @next/next/no-img-element -- local thumbnails and TCGdex images */
import { useEffect, useState } from "react";
import { PixelGlyph } from "@/components/icons/PixelIcon";
import { PixelButton, PixelInput, PixelSelect } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { TextBox } from "@/components/ui/TextBox";
import { api } from "@/lib/apiClient";
import { saveCardPhoto } from "@/lib/cards/savePhoto";
import { printedNumber } from "@/lib/cards/types";
import { CONDITION_LABELS, VARIANT_LABELS } from "@/lib/collection/schema";
import { CONDITIONS, type Condition, type Variant } from "@/lib/domain";
import { formatEur } from "@/lib/format";
import { STAGE_LABELS } from "@/lib/scan/progress";
import { parsePrice } from "@/components/collection/CopyFields";
import {
  chosenCandidate,
  choose,
  photosToSave,
  toBatches,
  variantsOf,
  type QueueItem,
} from "./seriesQueue";
import styles from "./scanner.module.css";

/** Photo uploads at the same time */
const PHOTO_UPLOADS = 4;

const STATUS_LABEL = {
  pending: "läuft …",
  sure: "sicher",
  unsure: "unsicher",
  none: "nicht erkannt",
};

/** Review list at the end of a series scan (Spec 2.2): fix, remove, add everything at once. */
export function SeriesReview({
  items,
  onChange,
  onRemove,
  onAdded,
  onDone,
}: {
  items: QueueItem[];
  onChange: (item: QueueItem) => void;
  onRemove: (id: string) => void;
  /** These cards are saved: take them out of the queue */
  onAdded: (ids: string[]) => void;
  onDone: () => void;
}) {
  const [condition, setCondition] = useState<Condition>("NM");
  const [price, setPrice] = useState("");
  const [expenseId, setExpenseId] = useState("");
  const [expenses, setExpenses] = useState<{ id: string; title: string; amount_eur: string }[]>([]);

  useEffect(() => {
    void api<{ expenses?: typeof expenses }>("/api/kasse/expenses").then((r) =>
      setExpenses(r.data.expenses ?? []),
    );
  }, []);
  const [state, setState] = useState<
    | { kind: "edit"; error?: string }
    | { kind: "saving" }
    | {
        kind: "done";
        added: number;
        value: number;
        badges: { key: string; title: string }[];
        photosFailed: number;
      }
  >({ kind: "edit" });

  const ready = items.filter((i) => chosenCandidate(i));
  const pending = items.some((i) => i.status === "pending");

  async function addAll() {
    const total = parsePrice(price);
    if (Number.isNaN(total))
      return setState({ kind: "edit", error: "Der Kaufpreis ist keine gültige Zahl." });
    setState({ kind: "saving" });

    const sum = {
      added: 0,
      value: 0,
      badges: [] as { key: string; title: string }[],
      photosFailed: 0,
    };
    for (const batch of toBatches(ready, total)) {
      const photos = photosToSave(batch.items);
      for (let i = 0; i < photos.length; i += PHOTO_UPLOADS) {
        const saved = await Promise.all(
          photos.slice(i, i + PHOTO_UPLOADS).map((p) => saveCardPhoto(p.lang, p.id, p.photo)),
        );
        sum.photosFailed += saved.filter((ok) => !ok).length;
      }
      const res = await api<{ added: number; totalValueEur: number; badges: typeof sum.badges }>(
        "/api/collection/batch",
        {
          method: "POST",
          body: {
            condition,
            scanStage: batch.items.some((i) => i.result?.stage === "vision") ? "vision" : "ocr",
            totalPriceEur: batch.totalPriceEur,
            expenseId: expenseId || null,
            items: batch.items.map((i) => {
              const c = chosenCandidate(i)!;
              return { cardLang: c.lang, cardId: c.id, variant: i.variant, quantity: 1 };
            }),
          },
        },
      );
      if (!res.ok) {
        const saved = sum.added > 0 ? `${sum.added} Karten sind schon gespeichert. ` : "";
        return setState({ kind: "edit", error: saved + res.error });
      }
      // Saved cards leave the queue right away: closing this dialog must not add them twice.
      onAdded(batch.items.map((i) => i.id));
      sum.added += res.data.added;
      sum.value += res.data.totalValueEur;
      sum.badges.push(...res.data.badges);
    }
    setState({ kind: "done", ...sum });
  }

  if (state.kind === "done") {
    return (
      <div className={styles.review}>
        <TextBox
          pages={`${state.added} ${state.added === 1 ? "Karte" : "Karten"} gefangen! Gesamtwert: ${formatEur(state.value)}.`}
        />
        {state.photosFailed > 0 && (
          <Notice tone="error">
            {state.photosFailed} {state.photosFailed === 1 ? "Foto konnte" : "Fotos konnten"} nicht
            gespeichert werden.
          </Notice>
        )}
        {state.badges.map((b) => (
          <Notice key={b.key} tone="success">
            Neuer Orden: {b.title}!
          </Notice>
        ))}
        {items.length > 0 && (
          <Notice>
            {items.length} weitere {items.length === 1 ? "Karte ist" : "Karten sind"} noch in der
            Liste (nicht erkannt oder nicht ausgewählt).
          </Notice>
        )}
        <PixelButton variant="primary" onClick={onDone}>
          Fertig
        </PixelButton>
      </div>
    );
  }

  return (
    <div className={styles.review}>
      {pending && <Notice>Einige Karten werden noch erkannt …</Notice>}
      <ul className={styles.reviewList}>
        {items.map((item) => {
          const cands = item.result?.candidates ?? [];
          const chosen = chosenCandidate(item);
          return (
            <li key={item.id} className={`${styles.reviewRow} ${styles[item.status]}`}>
              {(item.thumb ?? chosen?.imageUrl) ? (
                <img
                  src={item.thumb ?? chosen!.imageUrl!}
                  alt=""
                  width={48}
                  height={67}
                  className={styles.reviewThumb}
                />
              ) : (
                <span className={styles.reviewThumb} />
              )}
              <div className={styles.reviewBody}>
                <span className={styles.reviewStatus}>
                  {STATUS_LABEL[item.status]}
                  {item.result && ` · ${STAGE_LABELS[item.result.stage]}`}
                </span>
                {item.status === "pending" && item.running && (
                  <span className={styles.reviewHint}>{item.running}</span>
                )}
                {cands.length > 0 ? (
                  <PixelSelect
                    label="Karte"
                    value={item.chosenIndex ?? ""}
                    onChange={(e) =>
                      onChange(choose(item, e.target.value === "" ? null : Number(e.target.value)))
                    }
                  >
                    <option value="">– nicht hinzufügen –</option>
                    {cands.map((c, idx) => (
                      <option key={c.id} value={idx}>
                        {c.name} · {c.setName} {printedNumber(c.localId, c.setTotal)}
                      </option>
                    ))}
                  </PixelSelect>
                ) : (
                  item.status !== "pending" && (
                    <span className={styles.reviewHint}>
                      {item.result?.note ?? "Nicht erkannt – über die Suche hinzufügen."}
                    </span>
                  )
                )}
                {chosen && (
                  <PixelSelect
                    label="Variante"
                    value={item.variant}
                    onChange={(e) => onChange({ ...item, variant: e.target.value as Variant })}
                  >
                    {variantsOf(chosen).map((v) => (
                      <option key={v} value={v}>
                        {VARIANT_LABELS[v]}
                      </option>
                    ))}
                  </PixelSelect>
                )}
              </div>
              <button
                type="button"
                className={styles.remove}
                onClick={() => onRemove(item.id)}
                aria-label="Entfernen"
              >
                <PixelGlyph name="close" size={22} />
              </button>
            </li>
          );
        })}
      </ul>

      <div className={styles.reviewCommon}>
        <PixelSelect
          label="Zustand (alle)"
          value={condition}
          onChange={(e) => setCondition(e.target.value as Condition)}
        >
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {c} – {CONDITION_LABELS[c]}
            </option>
          ))}
        </PixelSelect>
        {expenses.length > 0 && (
          <PixelSelect
            label="Gehört zu Ausgabe"
            value={expenseId}
            onChange={(e) => {
              setExpenseId(e.target.value);
              const ex = expenses.find((x) => x.id === e.target.value);
              if (ex) setPrice(String(Number(ex.amount_eur)).replace(".", ","));
            }}
          >
            <option value="">– keine –</option>
            {expenses.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title} ({formatEur(Number(x.amount_eur))})
              </option>
            ))}
          </PixelSelect>
        )}
        <PixelInput
          label="Kaufpreis gesamt (€)"
          inputMode="decimal"
          placeholder="optional, wird aufgeteilt"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </div>
      {state.kind === "edit" && state.error && <Notice tone="error">{state.error}</Notice>}
      <PixelButton
        variant="primary"
        onClick={addAll}
        disabled={ready.length === 0 || state.kind === "saving"}
      >
        {state.kind === "saving" ? "Wird gefangen …" : `Alle hinzufügen (${ready.length})`}
      </PixelButton>
    </div>
  );
}
