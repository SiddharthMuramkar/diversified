import { useId, type CSSProperties } from "react";
import { getCashUsesCast } from "@/lib/accounting/cash-uses-cast";
import { formatCashUseRow, getKiranCashUses, payoutMethods } from "@/lib/accounting/cash-uses";
import { kiranBakes } from "@/lib/kiran-bakes";
import { formatRupees } from "@/lib/lesson";
import type { CashUsesWidget, WidgetInputs } from "@/lib/lesson-engine";
import { ExactRange, WidgetResult, WidgetSelect, type ComparisonWidth } from "./accounting-widget-parts";
import styles from "./cash-uses-widget.module.css";
import Waterfall from "./waterfall";

const rupees = (amount: number) => formatRupees(amount * 100);
const signed = (amount: number) => amount > 0 ? `+${rupees(amount)}` : rupees(amount);
const signedCrore = new Intl.NumberFormat("en-IN", { signDisplay: "exceptZero" });

type CashUsesProps = {
  widget: CashUsesWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
  comparisonWidth?: ComparisonWidth;
};

function CashUsesControls({ widget, inputs, onChange, disabled }: CashUsesProps) {
  switch (widget.variant) {
    case "reinvest":
    case "payout-capacity":
      return <ExactRange label="Second-shop fittings" exactLabel="Shop spend (₹)" range={widget.shop} value={Number(inputs.shop)}
        format={rupees} onChange={(shop) => onChange({ shop })} disabled={disabled} />;
    case "debt":
      return (
        <div className="accounting-control-grid">
          <ExactRange label="New bank borrowing" exactLabel="Borrowing (₹)" range={widget.borrowing} value={Number(inputs.borrowing)}
            format={rupees} onChange={(borrowing) => onChange({ ...inputs, borrowing })} disabled={disabled} />
          <ExactRange label="Bank principal repaid" exactLabel="Repayment (₹)" range={widget.repayment} value={Number(inputs.repayment)}
            format={rupees} onChange={(repayment) => onChange({ ...inputs, repayment })} disabled={disabled} />
        </div>
      );
    case "payout":
      return <WidgetSelect label="Payout method" options={payoutMethods} value={String(inputs.method)}
        onChange={(method) => onChange({ method })} disabled={disabled} />;
  }
}

type CastExamples = ReturnType<typeof getCashUsesCast>;
type CastExample = CastExamples["examples"][number];
type CashComparison = NonNullable<CastExamples["comparison"]>;

function CastCashUse({ companyName, financialYear, rows, caption, explanation, sources }: CastExample) {
  const id = useId();
  return (
    <section className="accounting-cast" aria-labelledby={id}>
      <h4 id={id}>The Cast · {companyName}</h4>
      <p className="widget-footnote">Simplified consolidated accounts · FY {financialYear} · whole ₹ crore</p>
      <figure className="accounting-period-figure">
        <figcaption className="accounting-period-caption">{caption}</figcaption>
        <dl className="accounting-rows">
          {rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{signed(value)}</dd></div>)}
        </dl>
      </figure>
      <p className="widget-footnote">{explanation}</p>
      <ul className="accounting-cast-sources" aria-label="Annual report pages">
        {sources.map(({ label, href }) => <li key={`${href}:${label}`}><a href={href}>{label}</a></li>)}
      </ul>
    </section>
  );
}

function CastComparison({ financialYear, rows, explanation, width }: CashComparison & { width?: ComparisonWidth }) {
  const id = useId();
  const largest = Math.max(...rows.flatMap(({ operating, investing, financing }) => (
    [Math.abs(operating), Math.abs(investing), Math.abs(financing)]
  )));

  return (
    <section className="accounting-cast" aria-labelledby={id} id={width?.id}>
      <div className={styles.comparisonHeader}>
        <h4 id={id}>The Cast · Cash flow groups</h4>
        {width && <button type="button" className={`button quiet ${styles.resize}`}
          aria-pressed={width.expanded} onClick={width.onToggle}>Widen Workspace</button>}
      </div>
      <table className={`accounting-table ${styles.comparison}`}>
        <caption>Simplified consolidated accounts · FY {financialYear} · whole ₹ crore</caption>
        <thead>
          <tr>
            <th scope="col">Company</th>
            <th scope="col">Operating</th>
            <th scope="col">Investing</th>
            <th scope="col">Financing</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ companyName, operating, investing, financing, sources }) => (
            <tr key={companyName}>
              <th scope="row">
                {companyName}
                <ul className="accounting-cast-sources" aria-label={`Report pages for ${companyName}`}>
                  {sources.map(({ label, href }) => (
                    <li key={`${href}:${label}`}><a href={href} aria-label={`${companyName} ${label}`}>{label.split(" · ").at(-1)}</a></li>
                  ))}
                </ul>
              </th>
              {[operating, investing, financing].map((amount, index) => (
                <td key={index} data-sign={Math.sign(amount)}>
                  {signedCrore.format(amount)}
                  <span aria-hidden="true" className={styles.track}
                    style={{ "--cash-bar": `${50 * Math.abs(amount) / largest}%` } as CSSProperties}>
                    <span />
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="widget-footnote">{explanation}</p>
    </section>
  );
}

export default function CashUses(props: CashUsesProps) {
  const { result, steps, rows, explanation } = getKiranCashUses(props.widget.variant, props.inputs);
  const { examples, comparison } = getCashUsesCast(props.widget.variant);
  return (
    <>
      <CashUsesControls {...props} />
      <WidgetResult label={result.label} result={rupees(result.value)} className="cash-bridge-result"
        explanation={<p>{explanation}</p>}>
        <Waterfall caption={`Kiran Bakes · FY ${kiranBakes.financialYear}`} steps={steps} format={rupees} />
        <dl className="accounting-rows">
          {rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{formatCashUseRow(row)}</dd></div>)}
        </dl>
      </WidgetResult>
      {examples.map((example) => <CastCashUse {...example} key={example.companyName} />)}
      {comparison && <CastComparison {...comparison} width={props.comparisonWidth} />}
    </>
  );
}
