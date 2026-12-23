"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PixelGlyph } from "@/components/icons/PixelIcon";
import { PixelButton } from "@/components/ui/forms";
import { HoloCard } from "@/components/ui/HoloCard";
import { TextBox } from "@/components/ui/TextBox";
import { formatEur } from "@/lib/format";
import { hallKind } from "@/lib/showroom/hallKind";
import { showOrder, totalValue, type FameEntry } from "@/lib/showroom/ranking";
import { HallBackdrop } from "./HallBackdrop";
import styles from "./showroom.module.css";

const STEP_MS = 4000;
const CHAMP_MS = 6500;

type OrientationPermission = { requestPermission?: () => Promise<"granted" | "denied"> };

/**
 * Hall of fame sequence (Spec 2.4): place 10 → 2 in front of blue shapes of its type, the
 * champ with confetti, then the group photo. Auto-play, arrows/swipe, pause; tilt on phones.
 */
export function HallOfFame({
  entries,
  number,
  date,
}: {
  entries: FameEntry[];
  /** "Ruhmeshallen-Eintrag Nr. X" */
  number: number;
  date: string;
}) {
  const order = useMemo(() => showOrder(entries), [entries]);
  const last = order.length; // index of the group photo
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [gyro, setGyro] = useState<"off" | "on" | "ask">("off");
  const swipeX = useRef<number | null>(null);

  const go = useCallback((s: number) => setStep(Math.max(0, Math.min(last, s))), [last]);

  // at the group photo "Abspielen" starts the show again
  const togglePlay = useCallback(() => {
    if (step >= last) {
      setStep(0);
      setPlaying(true);
    } else setPlaying((p) => !p);
  }, [step, last]);

  // auto-play; stops at the group photo
  useEffect(() => {
    if (!playing || step >= last) return;
    const champ = order[step]?.rank === 1;
    const id = setTimeout(() => setStep((s) => s + 1), champ ? CHAMP_MS : STEP_MS);
    return () => clearTimeout(id);
  }, [playing, step, last, order]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, select, textarea, dialog")) return;
      // Space on a focused button presses that button
      if (e.key === " " && target?.closest("button, a, [role=button]")) return;
      if (e.key === "ArrowRight") go(step + 1);
      else if (e.key === "ArrowLeft") go(step - 1);
      else if (e.key === "Home") go(0);
      else if (e.key === " ") togglePlay();
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, step, togglePlay]);

  // iOS needs a user gesture to allow motion sensors; others just work
  useEffect(() => {
    const DOE = (globalThis as { DeviceOrientationEvent?: OrientationPermission })
      .DeviceOrientationEvent;
    const touch = typeof window !== "undefined" && "ontouchstart" in window;
    if (!touch) return; // desktop: the mouse drives the shine
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection on the client
    setGyro(DOE?.requestPermission ? "ask" : "on");
  }, []);

  async function allowTilt() {
    const DOE = (globalThis as { DeviceOrientationEvent?: OrientationPermission })
      .DeviceOrientationEvent;
    const result = await DOE?.requestPermission?.().catch(() => "denied" as const);
    setGyro(result === "granted" ? "on" : "off");
  }

  if (order.length === 0) {
    return (
      <div className={styles.stage}>
        <HallBackdrop kind="dragon" />
        <div className={styles.banner}>
          <span>Die Ruhmeshalle!</span>
        </div>
        <div className={styles.emptyBox}>
          <TextBox pages="Die Ruhmeshalle ist noch leer. Sobald eure Karten Preise haben, ziehen die wertvollsten hier ein!" />
        </div>
      </div>
    );
  }

  const current = order[step];
  const isGroup = step >= last;
  const isChamp = current?.rank === 1;

  return (
    <div
      className={styles.stage}
      onPointerDown={(e) => (swipeX.current = e.clientX)}
      onPointerUp={(e) => {
        if (swipeX.current === null) return;
        const dx = e.clientX - swipeX.current;
        swipeX.current = null;
        if (Math.abs(dx) > 40) go(step + (dx < 0 ? 1 : -1));
      }}
    >
      {/* the group photo keeps the picture of the champ */}
      <HallBackdrop key={`hall-${step}`} kind={hallKind((current ?? order[last - 1]).types)} />
      <div className={styles.banner}>
        <span>Die Ruhmeshalle!</span>
      </div>

      {isGroup ? (
        <div key="group" className={styles.group}>
          <p className={styles.groupTitle}>Ruhmeshallen-Eintrag Nr. {number}</p>
          <ol className={styles.groupCards}>
            {[...order].reverse().map((e) => (
              <li
                key={`${e.cardId}-${e.variant}`}
                className={e.rank === 1 ? styles.groupChamp : undefined}
              >
                {e.imageUrl ? (
                  <img src={e.imageUrl} alt={e.name} loading="lazy" />
                ) : (
                  <span>{e.name}</span>
                )}
                <span className={styles.groupRank}>{e.rank === 1 ? "Champ" : e.rank}</span>
              </li>
            ))}
          </ol>
          <p className={styles.groupMeta}>
            {date} · Gesamtwert {formatEur(totalValue(entries))}
          </p>
        </div>
      ) : (
        <div key={step} className={styles.showcase}>
          <p className={`${styles.rank} ${isChamp ? styles.rankChamp : ""}`}>
            {isChamp ? "Champ!" : `Platz ${current.rank}`}
          </p>
          <div className={`${styles.cardWrap} ${isChamp ? styles.champFrame : ""}`}>
            {current.imageUrl ? (
              <HoloCard
                src={current.imageUrl}
                alt={current.name}
                width={240}
                gyro={gyro === "on"}
              />
            ) : (
              <div className={styles.noImage}>{current.name}</div>
            )}
          </div>
          {isChamp && (
            <div className={styles.confetti} aria-hidden="true">
              {Array.from({ length: 28 }, (_, i) => (
                <span key={i} style={{ "--i": i } as React.CSSProperties} />
              ))}
            </div>
          )}
          <div className={styles.caption}>
            <span className={styles.captionName}>{current.name}</span>
            <span className={styles.captionValue}>{formatEur(current.valueEur)}</span>
            <span className={styles.captionSet}>
              {current.setName} · {current.number}
            </span>
          </div>
        </div>
      )}

      <div className={styles.controls}>
        <PixelButton onClick={() => go(step - 1)} disabled={step === 0} aria-label="Zurück">
          <PixelGlyph name="prev" size={18} />
        </PixelButton>
        <PixelButton onClick={togglePlay}>
          {playing && !isGroup ? "Pause" : "Abspielen"}
        </PixelButton>
        <PixelButton onClick={() => go(0)} aria-label="Von vorn">
          <PixelGlyph name="restart" size={18} />
        </PixelButton>
        <PixelButton onClick={() => go(step + 1)} disabled={isGroup} aria-label="Weiter">
          <PixelGlyph name="next" size={18} />
        </PixelButton>
        {gyro === "ask" && <PixelButton onClick={allowTilt}>Neigen</PixelButton>}
      </div>
      <ol className={styles.dots} aria-label="Fortschritt">
        {[...order, null].map((e, i) => (
          <li
            key={i}
            className={i === step ? styles.dotActive : undefined}
            aria-current={i === step ? "step" : undefined}
          >
            <span className="visually-hidden">{e ? `Platz ${e.rank}` : "Gruppenbild"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
