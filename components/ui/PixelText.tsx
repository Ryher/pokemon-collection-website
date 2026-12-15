import type { ElementType, ReactNode } from "react";
import styles from "./PixelText.module.css";

interface PixelTextProps {
  children: ReactNode;
  as?: ElementType;
  size?: "s" | "m" | "l" | "xl";
  /** "light": white with hard shadow (on dark/colored ground); "dark": for light ground */
  tone?: "light" | "dark";
  upper?: boolean;
  className?: string;
}

/** Pixel font text with the hard 2px drop shadow of the B/W menus. */
export function PixelText({
  children,
  as: Tag = "span",
  size = "m",
  tone = "light",
  upper = true,
  className,
}: PixelTextProps) {
  const cls = [styles.text, styles[size], styles[tone], upper && styles.upper, className]
    .filter(Boolean)
    .join(" ");
  return <Tag className={cls}>{children}</Tag>;
}
