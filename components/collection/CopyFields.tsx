"use client";

import { PixelInput, PixelSelect } from "@/components/ui/forms";
import { CONDITION_LABELS, VARIANT_LABELS } from "@/lib/collection/schema";
import { CONDITIONS, type Condition, type Variant } from "@/lib/domain";
import { formatEur } from "@/lib/format";
import { CONDITION_FACTORS, copyValue, marketPrice, type PrintPrices } from "@/lib/tcgdex/pricing";
import styles from "./collection.module.css";

export interface CopyValues {
  quantity: number;
  condition: Condition;
  variant: Variant;
  /** Text as typed ("4,50"); parsed on submit */
  price: string;
  notes: string;
}

/** "4,50" / "4.5" / "" -> 4.5 / null; NaN for invalid input */
export function parsePrice(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : Number.NaN;
}

/** Shared fields for one physical copy (confirm dialog and edit form). */
export function CopyFields({
  values,
  onChange,
  variants,
  prices,
}: {
  values: CopyValues;
  onChange: (v: CopyValues) => void;
  variants: Variant[];
  /** Shows what the copy is worth with the chosen condition and variant */
  prices?: { standard: PrintPrices; reverse: PrintPrices };
}) {
  const set = <K extends keyof CopyValues>(key: K, value: CopyValues[K]) =>
    onChange({ ...values, [key]: value });

  const print = values.variant === "reverse" ? prices?.reverse : prices?.standard;
  const market = print ? marketPrice(print) : null;

  return (
    <div className={styles.fields}>
      <PixelInput
        label="Anzahl"
        type="number"
        inputMode="numeric"
        min={1}
        max={99}
        value={values.quantity}
        onChange={(e) => set("quantity", Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
      />
      <PixelSelect
        label="Zustand"
        value={values.condition}
        onChange={(e) => set("condition", e.target.value as Condition)}
      >
        {CONDITIONS.map((c) => (
          <option key={c} value={c}>
            {c} – {CONDITION_LABELS[c]}
          </option>
        ))}
      </PixelSelect>
      <PixelSelect
        label="Variante"
        value={values.variant}
        onChange={(e) => set("variant", e.target.value as Variant)}
      >
        {variants.map((v) => (
          <option key={v} value={v}>
            {VARIANT_LABELS[v]}
          </option>
        ))}
      </PixelSelect>
      {print && (
        <p className={styles.worth} aria-live="polite">
          <span>Wert im Zustand {values.condition}</span>
          <strong>{formatEur(copyValue(print, values.condition))}</strong>
          {market !== null && values.condition !== "NM" && (
            <span className={styles.worthNote}>
              geschätzt: {Math.round(CONDITION_FACTORS[values.condition] * 100)} % von{" "}
              {formatEur(market)}
            </span>
          )}
        </p>
      )}
      <PixelInput
        label="Kaufpreis (€)"
        inputMode="decimal"
        placeholder="optional"
        value={values.price}
        onChange={(e) => set("price", e.target.value)}
      />
      <PixelInput
        label="Notiz"
        className={styles.wide}
        placeholder="optional"
        maxLength={500}
        value={values.notes}
        onChange={(e) => set("notes", e.target.value)}
      />
    </div>
  );
}
