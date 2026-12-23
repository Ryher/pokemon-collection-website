import { ViewTransition, type ReactNode } from "react";
import { BottomBar } from "./BottomBar";
import styles from "./Screen.module.css";

/**
 * Backgrounds of the reference screens: grey grid (main menu), title-screen stripes, red grid
 * (Pokédex), dark tech grid (card info), black (hall of fame), dark grid (team pass), blue star
 * pattern (purse), black with green plus signs (options).
 */
export type ScreenVariant = "menu" | "title" | "dex" | "info" | "hall" | "pass" | "bag" | "options";

interface ScreenProps {
  children: ReactNode;
  variant?: ScreenVariant;
  /** Screen title in the bottom bar; omitted on the main menu. */
  title?: string;
  /** Where the back button leads; none on the main menu. */
  backHref?: string;
  /** Extra actions on the right side of the bottom bar. */
  actions?: ReactNode;
}

const SLIDE = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" } as const;

/**
 * One app screen: scrollable content + bottom bar. Must be used in each page.tsx (not a layout)
 * so the horizontal slide transition runs on navigation (Spec 3.4).
 */
export function Screen({ children, variant = "menu", title, backHref, actions }: ScreenProps) {
  return (
    <ViewTransition enter={SLIDE} exit={SLIDE} default="none">
      <div className={styles.screen}>
        <main className={`${styles.content} ${styles[variant]}`}>{children}</main>
        <BottomBar title={title} backHref={backHref} actions={actions} />
      </div>
    </ViewTransition>
  );
}
