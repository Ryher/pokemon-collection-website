import type { Condition, Variant } from "@/lib/domain";
import { VARIANT_LABELS } from "@/lib/collection/schema";
import { formatEur } from "@/lib/format";
import { copyValue, type PrintPrices } from "@/lib/tcgdex/pricing";
import styles from "./collection.module.css";

/**
 * Rows for a value sheet (<dl>): value of this copy in its condition, then all Cardmarket prices
 * the value is based on (Spec 4.3).
 */
export function PriceRows({
  prices,
  condition,
  variant,
}: {
  prices: PrintPrices;
  condition: Condition;
  variant: Variant;
}) {
  const others: [string, number | null][] = [
    ["30-Tage-Schnitt", prices.avg30],
    ["7-Tage-Schnitt", prices.avg7],
    ["1-Tages-Schnitt", prices.avg1],
    ["Trend", prices.trend],
    ["Günstigstes Angebot", prices.low],
  ];
  return (
    <>
      <dt>Wert ({condition})</dt>
      <dd>
        <span className={styles.price}>{formatEur(copyValue(prices, condition))}</span>
        {condition !== "NM" && <span className={styles.estimate}>geschätzt</span>}
      </dd>
      <dt className={styles.sheetHead}>Cardmarket ({VARIANT_LABELS[variant]})</dt>
      <dd className={styles.sheetHead} />
      {others.map(([label, value]) => (
        <PriceRow key={label} label={label} value={value} />
      ))}
    </>
  );
}

function PriceRow({ label, value }: { label: string; value: number | null }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{formatEur(value)}</dd>
    </>
  );
}
