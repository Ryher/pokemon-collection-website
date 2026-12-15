"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PixelButton } from "@/components/ui/forms";
import { Notice } from "@/components/ui/Notice";
import { variantOptions } from "@/lib/collection/schema";
import type { Condition, Variant } from "@/lib/domain";
import { CopyFields, parsePrice, type CopyValues } from "./CopyFields";
import styles from "./collection.module.css";

/** Edit or delete one collection entry (Phase 2: "bearbeiten und löschen"). */
export function EditItemForm({
  id,
  initial,
  cardVariants,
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
    const res = await fetch(`/api/collection/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        quantity: values.quantity,
        condition: values.condition,
        variant: values.variant,
        purchasePriceEur: price,
        notes: values.notes || null,
      }),
    });
    setBusy(false);
    if (res.ok) {
      setMessage({ tone: "success", text: "Gespeichert." });
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      setMessage({ tone: "error", text: body.error ?? "Speichern hat nicht geklappt." });
    }
  }

  async function remove() {
    setBusy(true);
    const res = await fetch(`/api/collection/${id}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      router.push("/pokedex", { transitionTypes: ["nav-back"] });
      router.refresh();
    } else {
      setMessage({ tone: "error", text: "Löschen hat nicht geklappt." });
    }
  }

  return (
    <div className={styles.edit}>
      <CopyFields values={values} onChange={setValues} variants={variants} />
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
