"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { PixelGlyph } from "@/components/icons/PixelIcon";
import styles from "./Dialog.module.css";

/** Modal on top of the screen (native <dialog>: focus trap and Escape for free). */
export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        // click on the backdrop closes
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.frame}>
        <header className={styles.header}>
          <h2 className={styles.title}>{title}</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Schließen">
            <PixelGlyph name="close" size={22} />
          </button>
        </header>
        <div className={styles.body}>{open && children}</div>
      </div>
    </dialog>
  );
}
