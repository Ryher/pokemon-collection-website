"use client";

import { useLayoutEffect, useState } from "react";
import { DEX_INTRO_KEY } from "@/lib/nav";
import styles from "./DexIntro.module.css";

/**
 * Opening animation of the Pokédex: the big ball splits along its diagonal band and slides away.
 * Plays only when coming from the main menu (the tile leaves a note), not on every way back.
 * Pure CSS on top of the page, never blocks input; hidden with reduced motion.
 */
export function DexIntro() {
  const [run, setRun] = useState(0);

  useLayoutEffect(() => {
    if (!sessionStorage.getItem(DEX_INTRO_KEY)) return;
    sessionStorage.removeItem(DEX_INTRO_KEY);
    // Before the first paint, so the list does not flash up in front of the ball.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads client-only storage
    setRun((n) => n + 1);
  }, []);

  if (run === 0) return null;
  return (
    <div key={run} className={styles.intro} aria-hidden="true">
      <span className={`${styles.half} ${styles.upper}`} />
      <span className={`${styles.half} ${styles.lower}`} />
    </div>
  );
}
