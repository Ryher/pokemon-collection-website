import type { ReactNode } from "react";
import { PixelIcon } from "@/components/icons/PixelIcon";
import type { PixelIconName } from "@/components/icons/pixelIcons";
import { LegalNote } from "@/components/ui/LegalNote";
import { PixelText } from "@/components/ui/PixelText";
import { Screen } from "@/components/ui/Screen";
import styles from "./auth.module.css";

/** Title screen for login, password and profile: big ball at the left, save-game panel in front. */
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
    <Screen variant="title" title={backHref ? title : undefined} backHref={backHref}>
      <div className={styles.stage}>
        <span className={styles.ball} aria-hidden="true" />
        <div className={styles.panel}>
          <div className={styles.card}>
            <div className={styles.heading}>
              <PixelIcon name={icon} size={64} />
              <div>
                <PixelText as="h1" size="l">
                  {title}
                </PixelText>
                {intro && <p className={styles.intro}>{intro}</p>}
              </div>
            </div>
            <div className={styles.body}>{children}</div>
          </div>
          <LegalNote />
        </div>
      </div>
    </Screen>
  );
}
