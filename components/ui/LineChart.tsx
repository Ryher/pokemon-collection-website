"use client";

import { useId, useState } from "react";
import { formatEur } from "@/lib/format";
import { chartGeometry, nearestIndex, type Point } from "@/lib/prices/chart";
import styles from "./LineChart.module.css";

const W = 600;
const H = 200;
const PAD = { top: 12, right: 12, bottom: 12, left: 12 };

const day = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });

/**
 * Single-series line chart (dataviz rules: 2px line, no legend, recessive axes, crosshair
 * tooltip on hover/arrow keys, table view for screen readers and exact values).
 */
export function LineChart({
  points,
  label,
  emptyText = "Noch zu wenige Daten. Der Verlauf entsteht durch den täglichen Preisabruf.",
}: {
  points: Point[];
  label: string;
  emptyText?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const titleId = useId();
  if (points.length < 2) return <p className={styles.empty}>{emptyText}</p>;

  const g = chartGeometry(points, W, H, PAD);
  const first = points[0];
  const last = points[points.length - 1];
  const i = active ?? points.length - 1;
  const change = first.value > 0 ? ((last.value - first.value) / first.value) * 100 : 0;

  function onPointer(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setActive(nearestIndex(g.xs, ((e.clientX - r.left) / r.width) * W));
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowLeft") setActive(Math.max(0, i - 1));
    else if (e.key === "ArrowRight") setActive(Math.min(points.length - 1, i + 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(points.length - 1);
    else return;
    e.preventDefault();
  }

  const yOf = (v: number) =>
    PAD.top + (H - PAD.top - PAD.bottom) * (1 - (v - g.min) / (g.max - g.min));

  return (
    <figure className={styles.figure} aria-labelledby={titleId}>
      <figcaption id={titleId} className={styles.caption}>
        {label}: {formatEur(first.value)} → {formatEur(last.value)} ({change >= 0 ? "+" : "−"}
        {Math.abs(change).toFixed(1).replace(".", ",")} %)
      </figcaption>
      <div className={styles.plot}>
        <div className={styles.yAxis} aria-hidden="true">
          {g.ticks.map((t) => (
            <span key={t} style={{ top: `${(yOf(t) / H) * 100}%` }}>
              {formatEur(t)}
            </span>
          ))}
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className={styles.svg}
          role="img"
          aria-label={`${label}, Pfeiltasten zeigen einzelne Tage`}
          tabIndex={0}
          onPointerMove={onPointer}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          {g.ticks.map((t) => (
            <line key={t} x1={0} x2={W} y1={yOf(t)} y2={yOf(t)} className={styles.grid} />
          ))}
          <path d={g.area} className={styles.area} />
          <path d={g.path} className={styles.line} vectorEffect="non-scaling-stroke" />
          <line x1={g.xs[i]} x2={g.xs[i]} y1={0} y2={H} className={styles.crosshair} />
        </svg>
        {/* marker in HTML so it stays round with the stretched SVG */}
        <span
          className={styles.dot}
          style={{ left: `${(g.xs[i] / W) * 100}%`, top: `${(g.ys[i] / H) * 100}%` }}
          aria-hidden="true"
        />
        <span
          className={styles.tooltip}
          style={{ left: `${Math.min(80, Math.max(20, (g.xs[i] / W) * 100))}%` }}
          role="status"
        >
          {day(points[i].date)} · {formatEur(points[i].value)}
        </span>
      </div>
      <div className={styles.xAxis} aria-hidden="true">
        <span>{day(first.date)}</span>
        <span>{day(last.date)}</span>
      </div>
      <details className={styles.table}>
        <summary>Als Tabelle</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Tag</th>
              <th scope="col">Wert</th>
            </tr>
          </thead>
          <tbody>
            {[...points].reverse().map((p) => (
              <tr key={p.date}>
                <td>{day(p.date)}</td>
                <td>{formatEur(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
