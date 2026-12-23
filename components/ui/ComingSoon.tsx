import { PixelIcon } from "@/components/icons/PixelIcon";
import { menuItem } from "@/lib/nav";
import type { PixelIconName } from "@/components/icons/pixelIcons";
import { Screen } from "./Screen";
import { TextBox } from "./TextBox";
import styles from "./ComingSoon.module.css";

/** Placeholder screen for areas that later phases build. */
export function ComingSoon({ area }: { area: PixelIconName }) {
  const item = menuItem(area);
  return (
    <Screen title={item.label} backHref="/">
      <div className={styles.wrap}>
        <PixelIcon name={item.key} size={144} className={styles.icon} />
        <TextBox
          className={styles.box}
          pages={[item.intro, `Dieser Bereich entsteht in Phase ${item.phase}.`]}
        />
      </div>
    </Screen>
  );
}
