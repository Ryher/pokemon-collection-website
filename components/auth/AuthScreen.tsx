import type { ReactNode } from "react";
import { PixelIcon } from "@/components/icons/PixelIcon";
import type { PixelIconName } from "@/components/icons/pixelIcons";
import { LegalNote } from "@/components/ui/LegalNote";
import { PixelText } from "@/components/ui/PixelText";
import { Screen } from "@/components/ui/Screen";
import styles from "./auth.module.css";

/** Centered card on the grid for login, password and profile screens. */
export function AuthScreen({
  title,
  icon,
  intro,
  backHref,
  children,
}: {
  title: string;
  icon: PixelIconName;
  intro?: ReactNode;
  backHref?: string;
  children: ReactNode;
}) {
  return (
    <Screen title={backHref ? title : undefined} backHref={backHref}>
      <div className={styles.panel}>
        <div className={styles.card}>
          <div className={styles.heading}>
            <PixelIcon name={icon} size={48} />
            <PixelText as="h1" size="l" tone="dark">
              {title}
            </PixelText>
          </div>
          {intro && <p style={{ margin: 0 }}>{intro}</p>}
          {children}
        </div>
        <LegalNote />
      </div>
    </Screen>
  );
}
