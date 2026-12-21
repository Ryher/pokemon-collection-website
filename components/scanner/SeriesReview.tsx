"use client";

/* eslint-disable @next/next/no-img-element -- local thumbnails and TCGdex images */
import { useEffect, useState } from "react";
import { PixelButton, PixelInput, PixelSelect } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { TextBox } from "@/components/ui/TextBox";
import { printedNumber } from "@/lib/cards/types";
import { CONDITION_LABELS, VARIANT_LABELS } from "@/lib/collection/schema";
import { CONDITIONS, VARIANTS, type Condition, type Variant } from "@/lib/domain";
import { formatEur } from "@/lib/format";
import { parsePrice } from "@/components/collection/CopyFields";
import type { QueueItem } from "./seriesQueue";
import styles from "./scanner.module.css";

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
  onDone,
}: {
  items: QueueItem[];
  onChange: (id: string, patch: Partial<QueueItem>) => void;
  onRemove: (id: string) => void;
  onDone: () => void;
}) {
  const [condition, setCondition] = useState<Condition>("NM");
  const [price, setPrice] = useState("");
  const [expenseId, setExpenseId] = useState("");
  const [expenses, setExpenses] = useState<{ id: string; title: string; amount_eur: string }[]>([]);

  useEffect(() => {
    fetch("/api/kasse/expenses")
      .then((r) => (r.ok ? r.json() : { expenses: [] }))
      .then((b) => setExpenses(b.expenses ?? []))
      .catch(() => {});
  }, []);
  const [state, setState] = useState<
    | { kind: "edit"; error?: string }
    | { kind: "saving" }
    | { kind: "done"; added: number; value: number; badges: { key: string; title: string }[] }
  >({ kind: "edit" });

  const ready = items.filter((i) => i.chosenIndex !== null && i.result?.candidates[i.chosenIndex]);
  const pending = items.some((i) => i.status === "pending");

  async function addAll() {
    const total = parsePrice(price);
    if (Number.isNaN(total))
      return setState({ kind: "edit", error: "Der Kaufpreis ist keine gültige Zahl." });
    setState({ kind: "saving" });
    const res = await fetch("/api/collection/batch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        condition,
        scanStage: ready.some((i) => i.result?.stage === "vision") ? "vision" : "ocr",
        totalPriceEur: total,
        expenseId: expenseId || null,
        items: ready.map((i) => {
          const c = i.result!.candidates[i.chosenIndex!];
          return { cardLang: c.lang, cardId: c.id, variant: i.variant, quantity: 1 };
        }),
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok)
      return setState({ kind: "edit", error: body.error ?? "Hinzufügen hat nicht geklappt." });
    setState({
      kind: "done",
      added: body.added,
      value: body.totalValueEur ?? 0,
      badges: body.badges ?? [],
    });
  }

  if (state.kind === "done") {
    return (
      <div className={styles.review}>
        <TextBox
          pages={`${state.added} Karten gefangen! Gesamtwert des Packs: ${formatEur(state.value)}.`}
        />
        {state.badges.map((b) => (
          <Notice key={b.key} tone="success">
            Neuer Orden: {b.title}!
          </Notice>
        ))}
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
          const chosen = item.chosenIndex !== null ? cands[item.chosenIndex] : undefined;
          return (
            <li key={item.id} className={`${styles.reviewRow} ${styles[item.status]}`}>
              {item.thumb ? (
                <img
                  src={item.thumb}
                  alt=""
                  width={48}
                  height={67}
                  className={styles.reviewThumb}
                />
              ) : (
                <span className={styles.reviewThumb} />
              )}
              <div className={styles.reviewBody}>
                <span className={styles.reviewStatus}>{STATUS_LABEL[item.status]}</span>
                {cands.length > 0 ? (
                  <PixelSelect
                    label="Karte"
                    value={item.chosenIndex ?? ""}
                    onChange={(e) =>
                      onChange(item.id, {
                        chosenIndex: e.target.value === "" ? null : Number(e.target.value),
                      })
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
                      Nicht erkannt – über die Suche hinzufügen.
                    </span>
                  )
                )}
                {chosen && (
                  <PixelSelect
                    label="Variante"
                    value={item.variant}
                    onChange={(e) => onChange(item.id, { variant: e.target.value as Variant })}
                  >
                    {VARIANTS.map((v) => (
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
                ×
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
