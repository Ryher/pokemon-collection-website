"use client";

/* eslint-disable @next/next/no-img-element -- TCGdex card images */
import { useEffect, useRef, type CSSProperties } from "react";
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
  gyro = false,
}: {
  src: string;
  alt: string;
  width?: number;
  className?: string;
  style?: CSSProperties;
  /** Follow the phone's tilt (needs permission on iOS, asked by the parent) */
  gyro?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!gyro) return;
    function onTilt(e: DeviceOrientationEvent) {
      const el = ref.current;
      if (!el || e.gamma === null || e.beta === null) return;
      // gamma: left/right −90..90, beta: front/back; phones are usually held at ~45°
      const x = Math.min(1, Math.max(0, 0.5 + e.gamma / 60));
      const y = Math.min(1, Math.max(0, 0.5 + (e.beta - 45) / 60));
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
      el.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
      el.style.setProperty("--ry", `${(x - 0.5) * 18}deg`);
      el.style.setProperty("--shine", "1");
    }
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, [gyro]);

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
