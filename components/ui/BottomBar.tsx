"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import styles from "./BottomBar.module.css";

interface BottomBarProps {
  title?: string;
  backHref?: string;
  actions?: ReactNode;
}

/** Bottom bar like the DS touch screen: back button left, title, actions right. Escape = back. */
export function BottomBar({ title, backHref, actions }: BottomBarProps) {
  const router = useRouter();

  useEffect(() => {
    if (!backHref) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, dialog")) return;
      router.push(backHref!, { transitionTypes: ["nav-back"] });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [backHref, router]);

  return (
    <footer className={styles.bar}>
      {backHref ? (
        <Link
          href={backHref}
          transitionTypes={["nav-back"]}
          className={styles.back}
          aria-keyshortcuts="Escape"
        >
          <span className={styles.arrow} aria-hidden="true" />
          Zurück
        </Link>
      ) : (
        <span className={styles.brand}>PokéScan</span>
      )}
      {title && <h1 className={styles.title}>{title}</h1>}
      <div className={styles.actions}>{actions}</div>
    </footer>
  );
}
