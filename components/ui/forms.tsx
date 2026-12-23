import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";
import { useId } from "react";
import styles from "./forms.module.css";

/** "slab": wide button of the title screen; the others are the hexagon YES / NO buttons. */
type ButtonVariant = "primary" | "neutral" | "danger" | "slab";

export function PixelButton({
  variant = "neutral",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type="button" {...rest} className={`${styles[variant]} ${className ?? ""}`} />;
}

interface FieldProps {
  label: string;
  hint?: ReactNode;
}

export function PixelInput({
  label,
  hint,
  id,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className={`${styles.field} ${className ?? ""}`}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <input id={inputId} {...rest} className={styles.input} />
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}

export function PixelSelect({
  label,
  hint,
  id,
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & FieldProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div className={`${styles.field} ${className ?? ""}`}>
      <label htmlFor={selectId} className={styles.label}>
        {label}
      </label>
      <div className={styles.selectWrap}>
        <select id={selectId} {...rest} className={styles.input}>
          {children}
        </select>
      </div>
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}
