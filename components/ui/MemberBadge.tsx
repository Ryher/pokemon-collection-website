import { PixelAvatar } from "@/components/icons/PixelAvatar";
import styles from "./MemberBadge.module.css";

const PX = { s: 22, m: 36, l: 64 } as const;

/** Member's pixel avatar (who added a card, team pass). Name as tooltip/label. */
export function MemberBadge({
  name,
  avatar,
  size = "m",
}: {
  name: string | null | undefined;
  avatar: string | null | undefined;
  size?: "s" | "m" | "l";
}) {
  const label = name?.trim() || "?";
  return (
    <span className={`${styles.badge} ${styles[size]}`} title={label} aria-label={label} role="img">
      <PixelAvatar color={avatar} size={PX[size] - 4} />
    </span>
  );
}
