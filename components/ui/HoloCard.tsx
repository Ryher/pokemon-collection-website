"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import { useRef, type CSSProperties } from "react";
import styles from "./HoloCard.module.css";

/**
 * Card image with a holo shine that follows the pointer (Spec 2.3 / 3.4).
 * Pure CSS gradients + blend mode; static under prefers-reduced-motion.
 */
export function HoloCard({
  src,
  alt,
  width = 300,
  className,
  style,
}: {
  src: string;
  alt: string;
  width?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function move(clientX: number, clientY: number) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (clientX - r.left) / r.width;
    const y = (clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 18}deg`);
    el.style.setProperty("--shine", "1");
  }

  function reset() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--shine", "0.35");
  }

  return (
    <div
      ref={ref}
      className={`${styles.holo} ${className ?? ""}`}
      style={{ width, ...style }}
      onPointerMove={(e) => move(e.clientX, e.clientY)}
      onPointerLeave={reset}
    >
      <img src={src} alt={alt} width={width} height={Math.round((width * 88) / 63)} />
      <span className={styles.shine} aria-hidden="true" />
    </div>
  );
}
