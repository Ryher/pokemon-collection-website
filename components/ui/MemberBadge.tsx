import { avatarColor } from "@/lib/avatars";
import styles from "./MemberBadge.module.css";

/** Square pixel badge with the member's initial (who added a card, team pass). */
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
    <span
      className={`${styles.badge} ${styles[size]}`}
      style={{ background: avatarColor(avatar) }}
      title={label}
      aria-label={label}
      role="img"
    >
      {label.slice(0, 1)}
    </span>
  );
}
