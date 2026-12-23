"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { PixelGlyph } from "@/components/icons/PixelIcon";
import styles from "./BottomBar.module.css";

interface BottomBarProps {
  title?: string;
  backHref?: string;
  actions?: ReactNode;
}

/**
 * Bottom bar like the DS touch screen: title left; at the right the red cross (main menu) and the
 * blue arrow (one step back). Escape = back.
 */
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
      {title ? (
        <h1 className={styles.title}>{title}</h1>
      ) : (
        <span className={styles.brand}>PokéScan</span>
      )}
      <div className={styles.actions}>
        {actions}
        {/* one step back already is the main menu on first-level screens */}
        {backHref && backHref !== "/" && (
          <Link
            href="/"
            transitionTypes={["nav-back"]}
            className={styles.symbol}
            aria-label="Hauptmenü"
            title="Hauptmenü"
          >
            <PixelGlyph name="close" />
          </Link>
        )}
        {backHref && (
          <Link
            href={backHref}
            transitionTypes={["nav-back"]}
            className={styles.symbol}
            aria-label="Zurück"
            aria-keyshortcuts="Escape"
            title="Zurück"
          >
            <PixelGlyph name="back" />
          </Link>
        )}
      </div>
    </footer>
  );
}
