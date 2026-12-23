import { progressSteps, type ScanProgress } from "@/lib/scan/progress";
import styles from "./scanner.module.css";

/** Which stage is running, and whether OCR was enough or Claude was asked (Spec 2.2). */
export function ScanStatus({ progress }: { progress: ScanProgress }) {
  return (
    <ul className={styles.steps} aria-label="Status der Erkennung">
      {progressSteps(progress).map((s) => (
        <li key={s.key} className={styles.step}>
          <span className={`${styles.stepLamp} ${styles[`lamp-${s.tone}`]}`} aria-hidden="true" />
          <span className={styles.stepLabel}>{s.label}</span>
          <span>{s.text}</span>
        </li>
      ))}
    </ul>
  );
}
