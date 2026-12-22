"use client";

import { useEffect, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { useSettings } from "@/lib/settings";
import styles from "./TextBox.module.css";

export type TextSpeed = "slow" | "normal" | "fast" | "instant";

const MS_PER_CHAR: Record<TextSpeed, number> = { slow: 55, normal: 30, fast: 12, instant: 0 };

interface TextBoxProps {
  /** One string per page; the user advances with click, Enter or Space. */
  pages: string | string[];
  speed?: TextSpeed;
  onDone?: () => void;
  className?: string;
}

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Dialog box of the B/W games: typewriter text, blinking ▼ to continue (Spec 3.3). */
export function TextBox(props: TextBoxProps) {
  const list = Array.isArray(props.pages) ? props.pages : [props.pages];
  // Reset all typing state when the text changes.
  return <TextBoxInner key={list.join("\u0000")} {...props} pages={list} />;
}

function TextBoxInner({
  pages,
  speed: speedProp,
  onDone,
  className,
}: TextBoxProps & { pages: string[] }) {
  const settings = useSettings();
  const reduced = useReducedMotion() || settings.reduceMotion;
  // explicit speed wins (e.g. "instant" status texts), otherwise the device setting
  const speed = speedProp ?? settings.textSpeed;
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState(0);
  const text = pages[page] ?? "";
  const ms = reduced ? 0 : MS_PER_CHAR[speed];
  const visible = ms === 0 ? text.length : shown;
  const complete = visible >= text.length;
  const last = page >= pages.length - 1;

  useEffect(() => {
    if (ms === 0 || complete) return;
    const id = setInterval(() => setShown((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms, complete, page]);

  function advance() {
    if (!complete) {
      setShown(text.length);
      return;
    }
    if (!last) {
      setPage((p) => p + 1);
      setShown(0);
    } else {
      onDone?.();
    }
  }

  // A box with one page and nothing to continue is plain text, not a button.
  const interactive = pages.length > 1 || Boolean(onDone);

  return (
    <>
      <div
        className={`${styles.box} ${className ?? ""}`}
        onClick={advance}
        {...(interactive && {
          role: "button",
          tabIndex: 0,
          "aria-label": "Text weiterblättern",
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              advance();
            }
          },
        })}
      >
        <p className={styles.text} aria-hidden="true">
          {text.slice(0, visible)}
          <span className={styles.ghost}>{text.slice(visible)}</span>
        </p>
        {complete && (!last || onDone) && <span className={styles.arrow} aria-hidden="true" />}
      </div>
      {/* Outside the button: screen readers ignore the content of buttons. */}
      <p className="visually-hidden" aria-live="polite">
        {text}
      </p>
    </>
  );
}
