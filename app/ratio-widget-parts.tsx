import { useId, type CSSProperties, type ReactNode } from "react";
import {
  formatRatio, ratioValue,
  type RatioComparisonRow, type RatioFormat, type RatioLabels, type RatioOperands, type RatioSource,
} from "@/lib/accounting/ratios";
import type { ComparisonWidth } from "./accounting-widget-parts";
import styles from "./ratio-widget-parts.module.css";

export function RatioFormula({ operands, labels, formatAmount, format, reference, explanation, tone }: {
  operands: RatioOperands;
  labels: RatioLabels;
  formatAmount: (amount: number) => string;
  format: RatioFormat;
  reference?: { label: string; value: string };
  explanation: ReactNode;
  tone?: "risk" | "loss";
}) {
  const id = useId();
  const { numerator, denominator } = operands;
  const result = formatRatio(ratioValue(numerator, denominator), format);
  return (
    <div className={styles.formulaPanel}>
      <div className={styles.formula}>
        <div className={styles.terms}>
          <div>
            <p>{labels.numerator}</p>
            <strong>{formatAmount(numerator)}</strong>
          </div>
          <span className={styles.operator} aria-hidden="true">÷</span>
          <span className="visually-hidden">divided by</span>
          <div>
            <p>{labels.denominator}</p>
            <strong>{formatAmount(denominator)}</strong>
          </div>
        </div>
        <div className={styles.answer}>
          <span className={styles.operator} aria-hidden="true">=</span>
          <div>
            <p id={id}>{labels.result}</p>
            <output aria-labelledby={id} className="key-number" data-tone={tone}>{result}</output>
          </div>
        </div>
      </div>
      {reference && <p className={styles.reference}>{reference.label} <strong>{reference.value}</strong></p>}
      <div className="present-value-explanation">{explanation}</div>
    </div>
  );
}

export function ReportPages({ name, source }: { name: string; source: RatioSource }) {
  return (
    <ul className={`accounting-cast-sources ${styles.sources}`} aria-label={`Annual report pages for ${name}`}>
      {source.pages.map((page) => (
        <li key={page}>
          <a href={`${source.url.split("#")[0]}#page=${page}`} aria-label={`${name} annual report, PDF page ${page}`}>
            PDF p. {page}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function ComparisonHeading({ id, title, comparisonWidth }: {
  id: string;
  title: string;
  comparisonWidth?: ComparisonWidth;
}) {
  return (
    <div className={styles.comparisonHeader}>
      <h4 id={id}>{title}</h4>
      {comparisonWidth && (
        <button type="button" className={`button quiet ${styles.resize}`}
          onClick={comparisonWidth.onToggle} aria-pressed={comparisonWidth.expanded}>Widen Workspace</button>
      )}
    </div>
  );
}

export function CompanyComparer({ rows, caption, labels, formatAmount, format, display = "ratio", featuredName, benchmark, unavailableLabel }: {
  rows: readonly RatioComparisonRow[];
  caption: string;
  labels: RatioLabels;
  formatAmount: (amount: number) => string;
  format: RatioFormat;
  display?: "amount" | "ratio";
  featuredName?: string;
  benchmark?: { value: number; label: string };
  unavailableLabel?: string;
}) {
  const values = rows.map((row) => ({
    ...row,
    value: display === "amount" ? row.numerator : ratioValue(row.numerator, row.denominator),
  }));
  const amounts = values.map(({ value }) => value ?? 0);
  const min = Math.min(0, ...amounts, benchmark?.value ?? 0);
  const max = Math.max(0, ...amounts, benchmark?.value ?? 0);
  const extent = max - min || 1;
  const zero = -100 * min / extent;

  return (
    <table className={`accounting-table ${styles.comparison}`} data-benchmark={benchmark !== undefined}>
      <caption>{caption}{benchmark && <span className={styles.benchmarkLegend}>Dashed marker: {benchmark.label}</span>}</caption>
      <thead>
        <tr>
          <th scope="col">Company</th>
          <th scope="col">{display === "amount" ? labels.numerator : labels.result}</th>
        </tr>
      </thead>
      <tbody>
        {values.map(({ name, numerator, denominator, value, source, note }) => (
          <tr key={name} data-featured={name === featuredName}>
            <th scope="row">
              {name}
              {display === "ratio" && (
                <span className={styles.detail}>
                  {labels.numerator} {formatAmount(numerator)} · {labels.denominator} {formatAmount(denominator)}
                </span>
              )}
              {note && <span className={styles.detail}>{note}</span>}
              {source && <ReportPages source={source} name={name} />}
            </th>
            <td data-negative={value !== null && value < 0}>
              {display === "amount" ? formatAmount(numerator) : (value === null && unavailableLabel ? unavailableLabel : formatRatio(value, format))}
              {value !== null && values.length > 1 && (
                <span className={styles.track} aria-hidden="true" style={{ "--bar-zero": `${zero}%` } as CSSProperties}>
                  <span style={{ insetInlineStart: `${100 * (Math.min(value, 0) - min) / extent}%`, inlineSize: `${100 * Math.abs(value) / extent}%` }} />
                  {benchmark && <span className={styles.benchmarkMarker} style={{ insetInlineStart: `${100 * (benchmark.value - min) / extent}%` }} />}
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
