import type { CSSProperties } from "react";
import { waterfallCoordinates, type WaterfallStep } from "@/lib/waterfall";
import styles from "./waterfall.module.css";

type WaterfallProps = {
  caption: string;
  steps: readonly WaterfallStep[];
  format: (amount: number) => string;
};

export default function Waterfall({ caption, steps, format }: WaterfallProps) {
  const { bars, zero } = waterfallCoordinates(steps);
  const lastTotal = steps.findLastIndex(({ kind }) => kind === "total");
  const rows = steps.map(({ label, value, kind }, index) => {
    const { start, end } = bars[index];
    const tone = kind === "total" ? (index === lastTotal ? "primary" : "reference")
      : value < 0 ? "loss" : value > 0 ? "gain" : "neutral";

    return {
      label,
      number: `${kind === "change" && value > 0 ? "+" : ""}${format(value || 0)}`,
      tone,
      kind,
      connects: index + 1 < steps.length && (steps[index + 1].kind === "change" || bars[index + 1].end === end),
      style: { "--bar-start": `${Math.min(start, end)}%`, "--bar-end": `${Math.max(start, end)}%`, "--step-end": `${end}%` } as CSSProperties,
    };
  });

  return (
    <figure className={styles.figure} data-length={steps.length > 7 ? "long" : steps.length > 5 ? "medium" : "short"}
      style={{ "--zero": `${zero}%` } as CSSProperties}>
      <figcaption>{caption}</figcaption>
      <div className={styles.legend} aria-hidden="true">
        <span data-tone="reference">Total</span>
        <span data-tone="primary">Result</span>
        <span data-tone="gain">+ Addition</span>
        <span data-tone="loss">− Subtraction</span>
      </div>
      <div className={styles.columns} aria-hidden="true">
        {rows.map(({ label, number, tone, connects, style }, index) => (
          <div key={index} className={styles.column} data-tone={tone}>
            <div className={styles.track} data-connects={connects} style={style}>
              <span className={styles.mark} />
              <span className={styles.value}>{number}</span>
            </div>
            <span className={styles.label}>{label}</span>
          </div>
        ))}
      </div>
      <table className={styles.numbers}>
        <caption className="visually-hidden">{caption} values</caption>
        <thead>
          <tr><th scope="col">Line</th><th scope="col">Amount</th></tr>
        </thead>
        <tbody>
          {rows.map(({ label, number, tone, kind, style }, index) => (
            <tr key={index} data-tone={tone}>
              <th scope="row">
                {label}<span className="visually-hidden"> ({kind})</span>
                <span className={styles.compactTrack} aria-hidden="true" style={style}><span /></span>
              </th>
              <td>{number}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
