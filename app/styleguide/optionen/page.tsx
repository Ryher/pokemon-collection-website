import type { Metadata } from "next";
import styles from "@/app/optionen/optionen.module.css";
import {
  DeviceSettingsForm,
  TeamNameForm,
  TricountLinkForm,
} from "@/components/options/OptionsForms";
import { Screen } from "@/components/ui/Screen";

export const metadata: Metadata = { title: "Optionen (Vorschau) · PokéScan" };

/** Dev-only preview of the options rows and fields. */
export default function OptionsPreview() {
  return (
    <Screen title="Optionen" backHref="/styleguide" variant="options">
      <div className={styles.page}>
        <section className={styles.section}>
          <h2 className={styles.title}>Dieses Gerät</h2>
          <DeviceSettingsForm />
        </section>
        <section className={styles.section}>
          <h2 className={styles.title}>Team</h2>
          <TeamNameForm initial="Team Beispiel" />
        </section>
        <section className={styles.section}>
          <h2 className={styles.title}>Tricount</h2>
          <TricountLinkForm />
        </section>
      </div>
    </Screen>
  );
}
