"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import styles from "./StatusBar.module.css";

export type LampState = "on" | "off" | "error";

interface StatusBarProps {
  /** Service lamps (Spec 2.1): wired to real health checks in later phases. */
  lamps?: { tcg: LampState; sync: LampState; tricount: LampState };
  /** 0..1 set progress for the battery icon; undefined/null = empty outline */
  battery?: number | null;
}

function subscribeMinute(callback: () => void) {
  const id = setInterval(callback, 15_000);
  return () => clearInterval(id);
}

function currentTime() {
  return new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

/** Clock is client-only to avoid hydration mismatches and prerender timestamps. */
function useClock() {
  return useSyncExternalStore(subscribeMinute, currentTime, () => "--:--");
}

const LAMP_LABELS = { tcg: "TCG", sync: "SYNC", tricount: "TRICOUNT" } as const;

export function StatusBar(props: StatusBarProps) {
  const [live, setLive] = useState<StatusBarProps>({});
  useEffect(() => {
    if (props.lamps) return;
    let stop = false;
    async function poll() {
      const res = await fetch("/api/status").catch(() => null);
      if (!stop && res?.ok) setLive(await res.json());
    }
    void poll();
    const id = setInterval(poll, 5 * 60_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [props.lamps]);
  const lamps = props.lamps ?? live.lamps ?? { tcg: "off", sync: "off", tricount: "off" };
  const battery = props.battery ?? live.battery ?? undefined;
  const time = useClock();
  const level = battery == null ? 0 : Math.max(0, Math.min(1, battery));
  const bars = Math.round(level * 3);

  return (
    <header className={styles.bar}>
      <time className={styles.clock} suppressHydrationWarning>
        {time.split(":").map((part, i) => (
          <span key={i}>
            {i > 0 && <span className={styles.colon}>:</span>}
            {part}
          </span>
        ))}
      </time>

      <ul className={styles.lamps} aria-label="Dienststatus">
        {(Object.keys(LAMP_LABELS) as (keyof typeof LAMP_LABELS)[]).map((key) => (
          <li key={key} className={`${styles.lamp} ${styles[lamps[key]]}`}>
            <span className={styles.dot} aria-hidden="true" />
            {LAMP_LABELS[key]}
            <span className="visually-hidden">
              {lamps[key] === "on" ? " verbunden" : lamps[key] === "error" ? " Fehler" : " aus"}
            </span>
          </li>
        ))}
      </ul>

      <span
        className={styles.battery}
        role="img"
        aria-label={
          battery == null
            ? "Set-Fortschritt unbekannt"
            : `Set-Fortschritt ${Math.round(level * 100)} %`
        }
      >
        {[0, 1, 2].map((i) => (
          <span key={i} className={`${styles.cell} ${i < bars ? styles.full : ""}`} />
        ))}
      </span>
    </header>
  );
}
