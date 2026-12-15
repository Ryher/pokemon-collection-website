import Link from "next/link";
import type { Ref } from "react";
import { PixelIcon } from "@/components/icons/PixelIcon";
import type { PixelIconName } from "@/components/icons/pixelIcons";
import styles from "./MenuTile.module.css";

interface MenuTileProps {
  href: string;
  label: string;
  icon: PixelIconName;
  selected?: boolean;
  tabIndex?: number;
  onFocus?: () => void;
  onMouseEnter?: () => void;
  ref?: Ref<HTMLAnchorElement>;
}

/** Dark menu tile with a folder-tab corner; cyan when selected (Spec 3.3). */
export function MenuTile({
  href,
  label,
  icon,
  selected = false,
  tabIndex,
  onFocus,
  onMouseEnter,
  ref,
}: MenuTileProps) {
  return (
    <Link
      ref={ref}
      href={href}
      transitionTypes={["nav-forward"]}
      className={`${styles.tile} ${selected ? styles.selected : ""}`}
      aria-current={selected ? "true" : undefined}
      tabIndex={tabIndex}
      onFocus={onFocus}
      onMouseEnter={onMouseEnter}
    >
      <span className={styles.outline}>
        <span className={styles.inner}>
          <PixelIcon name={icon} size={48} className={styles.icon} />
          <span className={styles.label}>{label}</span>
        </span>
      </span>
    </Link>
  );
}
