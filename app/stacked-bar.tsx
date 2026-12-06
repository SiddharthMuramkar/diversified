import type { CSSProperties } from "react";
import styles from "./stacked-bar.module.css";

type StackSegment = {
  label: string;
  value: number;
  tone: "primary" | "reference" | "neutral" | "gain" | "loss" | "risk";
};

export type StackedBarRow = {
  label: string;
  segments: readonly StackSegment[];
};

type StackedBarProps = {
  caption: string;
  stacks: readonly StackedBarRow[];
  format: (value: number) => string;
  /** A floor for the positive end of the scale, to keep it steady across changes. */
  max?: number;
  showPercent?: boolean;
};

const percentLabel = new Intl.NumberFormat("en-IN", { style: "percent", maximumFractionDigits: 1 });
const percent = (value: number) => `${value * 100}%`;

function SegmentGroup({ segments, amount, extent, span, side }: {
  segments: readonly StackSegment[];
  amount: number;
  extent: number;
  span: number;
  side: "positive" | "negative";
}) {
  if (segments.length === 0) return null;

  const style = {
    "--group-width": percent(amount / span),
    "--group-extent": percent(extent / span),
    "--group-min": `${4 * segments.length + 3 * (segments.length - 1)}px`,
  } as CSSProperties;

  return (
    <div className={styles.segments} data-side={side} style={style}>
      {segments.map(({ label, tone, value }) => (
        <span key={label} data-tone={tone} style={{ flexGrow: Math.abs(value) }} />
      ))}
    </div>
  );
}

export default function StackedBar({ caption, stacks, format, max = 0, showPercent = false }: StackedBarProps) {
  const rows = stacks.map(({ label, segments }) => {
    const positive = segments.filter(({ value }) => value > 0);
    const negative = segments.filter(({ value }) => value < 0);
    const positiveTotal = positive.reduce((sum, { value }) => sum + value, 0);
    const negativeTotal = negative.reduce((sum, { value }) => sum - value, 0);
    return { label, segments, positive, negative, positiveTotal, negativeTotal, total: positiveTotal - negativeTotal };
  });

  const positiveExtent = Math.max(max, 0, ...rows.map(({ positiveTotal }) => positiveTotal));
  const negativeExtent = Math.max(0, ...rows.map(({ negativeTotal }) => negativeTotal));
  const span = positiveExtent + negativeExtent || 1;
  const style = { "--zero": percent(negativeExtent / span) } as CSSProperties;

  return (
    <figure className={styles.figure} data-signed={negativeExtent > 0} style={style}>
      <figcaption>{caption}</figcaption>
      <ul className={styles.stacks} role="list">
        {rows.map(({ label, segments, positive, negative, positiveTotal, negativeTotal, total }) => {
          const shares = showPercent && negativeTotal === 0 && total > 0;
          const showLegend = shares || segments.length > 1 || segments[0]?.label !== label || segments[0]?.tone === "gain";

          return (
            <li key={label} className={styles.stack}>
              <div className={styles.heading}>
                <span>{label}</span><strong>{format(total)}</strong>
              </div>
              <div className={styles.track} aria-hidden="true">
                <SegmentGroup segments={negative} amount={negativeTotal} extent={negativeExtent} span={span} side="negative" />
                <SegmentGroup segments={positive} amount={positiveTotal} extent={positiveExtent} span={span} side="positive" />
              </div>
              {showLegend && segments.length > 0 ? (
                <dl className={styles.legend}>
                  {segments.map(({ label, value, tone }) => (
                    <div key={label} data-tone={tone}>
                      <dt>{label}</dt>
                      <dd>{tone === "gain" && value > 0 ? "+" : ""}{format(value || 0)}</dd>
                      {shares ? <dd className={styles.share}>{percentLabel.format(value / total)}</dd> : null}
                    </div>
                  ))}
                </dl>
              ) : null}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
