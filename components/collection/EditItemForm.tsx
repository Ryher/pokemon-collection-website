"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PixelButton } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { api } from "@/lib/apiClient";
import { variantOptions } from "@/lib/collection/schema";
import type { Condition, Variant } from "@/lib/domain";
import type { PrintPrices } from "@/lib/tcgdex/pricing";
import { CopyFields, parsePrice, type CopyValues } from "./CopyFields";
import styles from "./collection.module.css";

/** Edit or delete one collection entry (Phase 2: "bearbeiten und löschen"). */
export function EditItemForm({
  id,
  initial,
  cardVariants,
  prices,
}: {
  id: string;
  initial: {
    quantity: number;
    condition: Condition;
    variant: Variant;
    purchasePriceEur: number | null;
    notes: string | null;
  };
  cardVariants: { normal?: boolean; holo?: boolean; reverse?: boolean } | null | undefined;
  prices: { standard: PrintPrices; reverse: PrintPrices };
}) {
  const router = useRouter();
  const [values, setValues] = useState<CopyValues>({
    quantity: initial.quantity,
    condition: initial.condition,
    variant: initial.variant,
    price:
      initial.purchasePriceEur === null ? "" : String(initial.purchasePriceEur).replace(".", ","),
    notes: initial.notes ?? "",
  });
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const variants = Array.from(new Set([...variantOptions(cardVariants), initial.variant]));

  async function save() {
    const price = parsePrice(values.price);
    if (Number.isNaN(price)) {
      setMessage({ tone: "error", text: "Der Kaufpreis ist keine gültige Zahl." });
      return;
    }
    setBusy(true);
    const res = await api(`/api/collection/${id}`, {
      method: "PATCH",
      body: {
        quantity: values.quantity,
        condition: values.condition,
        variant: values.variant,
        purchasePriceEur: price,
        notes: values.notes || null,
      },
    });
    setBusy(false);
    if (res.ok) {
      setMessage({ tone: "success", text: "Gespeichert." });
      router.refresh();
    } else {
      setMessage({ tone: "error", text: res.error });
    }
  }

  async function remove() {
    setBusy(true);
    const res = await api(`/api/collection/${id}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      router.push("/pokedex", { transitionTypes: ["nav-back"] });
      router.refresh();
    } else {
      setMessage({ tone: "error", text: res.error });
    }
  }

  return (
    <div className={styles.edit}>
      <CopyFields values={values} onChange={setValues} variants={variants} prices={prices} />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <div className={styles.buttons}>
        <PixelButton variant="primary" onClick={save} disabled={busy}>
          Speichern
        </PixelButton>
        {confirmDelete ? (
          <>
            <PixelButton variant="danger" onClick={remove} disabled={busy}>
              Wirklich löschen
            </PixelButton>
            <PixelButton onClick={() => setConfirmDelete(false)}>Abbrechen</PixelButton>
          </>
        ) : (
          <PixelButton variant="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
            Löschen
          </PixelButton>
        )}
      </div>
    </div>
  );
}
