import { ViewTransition, type ReactNode } from "react";
import { BottomBar } from "./BottomBar";
import styles from "./Screen.module.css";

interface ScreenProps {
  children: ReactNode;
  /** Background: white grid (menus) or dark blue grid (party/collection screens). */
  variant?: "menu" | "party";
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
