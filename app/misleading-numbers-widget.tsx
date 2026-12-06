import { useId } from "react";
import { indianCorporateTaxBenchmark } from "@/lib/accounting/cast";
import { getSunResearch, getTrentLease, sunResearchSource, sunResearchYears, swiggySharePay, taxBenchmarkPercent, taxLabels, taxRows, trentLeaseSource } from "@/lib/accounting/misleading-cast";
import { getKiranLease, getKiranResearch, getKiranSharePay, getKiranTax } from "@/lib/accounting/misleading-maths";
import { moneyInCrore, moneyInRupees } from "@/lib/accounting/margin-scenario";
import { leaseExplanation, leaseRows, payExplanation, researchCroreAmount, researchExplanation, researchRows, taxExplanation, type CompareRow } from "@/lib/accounting/misleading-scenario";

import { kiranBakes } from "@/lib/kiran-bakes";
import type { MisleadingNumbersWidget, WidgetInputs } from "@/lib/lesson-engine";
import { ExactRange, WidgetResult, WidgetSelect, type ComparisonWidth } from "./accounting-widget-parts";
import { CompanyComparer, ComparisonHeading, RatioFormula, ReportPages } from "./ratio-widget-parts";
import styles from "./misleading-numbers-widget.module.css";

type Props = {
  widget: MisleadingNumbersWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
  comparisonWidth?: ComparisonWidth;
};

function BeforeAfter({ rows, before, after, active, caption }: {
  rows: readonly CompareRow[];
  before: string;
  after: string;
  active?: "before" | "after";
  caption: string;
}) {
  return (
    <table className={`accounting-table ${styles.comparison}`}>
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Measure</th>
          <th scope="col" data-active={active === "before"}>{before}{active === "before" && <span>Selected</span>}</th>
          <th scope="col" data-active={active === "after"}>{after}{active === "after" && <span>Selected</span>}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ label, before, after }) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td data-active={active === "before"}>{before}</td>
            <td data-active={active === "after"}>{after}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BenchmarkSources() {
  return (
    <div className="present-value-explanation">
      <p><strong>{taxBenchmarkPercent} · {indianCorporateTaxBenchmark.label}</strong></p>
      {indianCorporateTaxBenchmark.sources.map(({ url, page, note }) => (
        <p key={url}>{note} <a href={`${url}#page=${page}`}>PDF p. {page}</a>.</p>
      ))}
      {indianCorporateTaxBenchmark.corroboratingSources.map(({ url, page, note }) => (
        <p key={url}>{note} <a href={`${url}#page=${page}`}>PDF p. {page}</a>.</p>
      ))}
    </div>
  );
}

function ResearchHistory({ research, labels, money, unit }: {
  research: ReturnType<typeof getKiranResearch>;
  labels: readonly string[];
  money: (amount: number) => string;
  unit?: string;
}) {
  return (
    <table className={`accounting-table ${styles.history}`}>
      <caption>Five spending cohorts · charge this year and value remaining{unit && ` · ${unit}`}</caption>
      <thead><tr>
        <th scope="col">FY</th><th scope="col">Spent</th><th scope="col">Charge</th><th scope="col">Asset</th>
      </tr></thead>
      <tbody>{research.cohorts.map(({ spending, amortisation, closingAsset }, i) => (
        <tr key={labels[i]}>
          <th scope="row">{labels[i]}</th><td>{money(spending)}</td><td>{money(amortisation)}</td><td>{money(closingAsset)}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

function CastSection({ title, comparisonWidth, children }: { title: string; comparisonWidth?: ComparisonWidth; children: React.ReactNode }) {
  const id = useId();
  return (
    <section className="accounting-cast" aria-labelledby={id} id={comparisonWidth?.id}>
      <ComparisonHeading id={id} title={title} comparisonWidth={comparisonWidth} />
      {children}
    </section>
  );
}

function TaxWidget({ widget, inputs, onChange, disabled, comparisonWidth }: Props & { widget: Extract<MisleadingNumbersWidget, { variant: "tax" }> }) {
  const scenario = getKiranTax(Number(inputs.tax));
  return (
    <>
      <ExactRange label="Tax expense" exactLabel="Tax expense (₹)" range={widget.tax} value={scenario.taxExpense} format={moneyInRupees} disabled={disabled}
        onChange={(tax) => onChange({ ...inputs, tax })} />
      <RatioFormula operands={{ numerator: scenario.taxExpense, denominator: scenario.profitBeforeTax }}
        labels={taxLabels} format="percent" formatAmount={moneyInRupees}
        reference={{ label: "Historical domestic-company benchmark", value: taxBenchmarkPercent }}
        explanation={<p>{taxExplanation(scenario)}</p>} />
      <CastSection title="The Cast · tax expense relative to profit" comparisonWidth={comparisonWidth}>
        <CompanyComparer rows={taxRows} caption="FY 2025–26 · consolidated · reported values"
          labels={taxLabels} format="percent" formatAmount={moneyInCrore} benchmark={{ value: indianCorporateTaxBenchmark.rate, label: taxBenchmarkPercent }}
          unavailableLabel="Not comparable" />
        <BenchmarkSources />
        <p className="widget-footnote">The ratio uses accounting tax expense, not tax paid in cash. An eligible domestic-company rate is not a universal consolidated liability rate.</p>
      </CastSection>
    </>
  );
}

function PayWidget({ widget, inputs, onChange, disabled, comparisonWidth }: Props & { widget: Extract<MisleadingNumbersWidget, { variant: "pay" }> }) {
  const treatment = inputs.treatment === "add-back" ? "add-back" : "expense";
  const share = Number(inputs.share);
  const pay = getKiranSharePay(share, treatment);
  return (
    <>
      <ExactRange label="Share of pay in shares" exactLabel="Pay in shares (%)" range={widget.share} value={share} format={(n) => `${n}%`} disabled={disabled}
        onChange={(share) => onChange({ ...inputs, share })} />
      <WidgetSelect label="Profit calculation" value={treatment} disabled={disabled}
        options={[{ id: "expense", label: "Keep full expense" }, { id: "add-back", label: "Add back share pay" }]}
        onChange={(treatment) => onChange({ ...inputs, treatment })} />
      <WidgetResult label={treatment === "expense" ? "Operating profit" : "Illustrative adjusted operating profit"}
        result={moneyInRupees(pay.displayedOperatingProfit)} explanation={<p>{payExplanation(pay, treatment)}</p>}>
        <dl className="accounting-rows">
          <div><dt>Total baker compensation</dt><dd data-tone="reference">{moneyInRupees(pay.totalPay)}</dd></div>
          <div><dt>Cash pay</dt><dd>{moneyInRupees(pay.cashPay)}</dd></div>
          <div><dt>Share pay</dt><dd>{moneyInRupees(pay.sharePay)}</dd></div>
          <div><dt>Reported operating profit</dt><dd data-tone="reference">{moneyInRupees(pay.operatingProfit)}</dd></div>
          <div><dt>Analytical add-back</dt><dd data-tone="primary">{moneyInRupees(pay.addBack)}</dd></div>
        </dl>
      </WidgetResult>
      <CastSection title="The Cast · Swiggy" comparisonWidth={comparisonWidth}>
        <dl className="accounting-rows">
          <div><dt>Share-based pay</dt><dd>{moneyInCrore(swiggySharePay.sharePay)}</dd></div>
          <div><dt>Reported net loss</dt><dd>{moneyInCrore(swiggySharePay.netProfit)}</dd></div>
          <div><dt>{swiggySharePay.adjustedLabel}</dt><dd>{moneyInCrore(swiggySharePay.adjustedProfit)}</dd></div>
        </dl>
        <p className="widget-footnote">FY 2025–26 · consolidated · simplified. {swiggySharePay.note}</p>
        <ReportPages name={swiggySharePay.name} source={swiggySharePay.source} />
      </CastSection>
    </>
  );
}

function LeaseWidget({ inputs, onChange, disabled, comparisonWidth }: Props) {
  const basis = inputs.basis === "excluded" ? "excluded" : "included";
  const included = getKiranLease("included"), excluded = getKiranLease("excluded");
  const lease = basis === "included" ? included : excluded;
  const trentIncluded = getTrentLease("included"), trentExcluded = getTrentLease("excluded");
  return (
    <>
      <WidgetSelect label="Debt classification" value={basis} disabled={disabled}
        options={[{ id: "included", label: "Include lease debt" }, { id: "excluded", label: "Exclude lease debt" }]}
        onChange={(basis) => onChange({ ...inputs, basis })} />
      <WidgetResult label="Debt counted in measures" result={moneyInRupees(lease.debt)}
        explanation={<p>{leaseExplanation(lease, basis)}</p>}>
        <BeforeAfter rows={leaseRows(excluded, included, moneyInRupees)} before="Without lease" after="With lease"
          active={basis === "excluded" ? "before" : "after"} caption="Same recorded books, different debt classification" />
      </WidgetResult>
      <CastSection title="The Cast · Trent" comparisonWidth={comparisonWidth}>
        <p className="widget-footnote">Borrowings {moneyInCrore(trentIncluded.borrowings)} plus lease debt {moneyInCrore(trentIncluded.leaseDebt)} at year-end.</p>
        <BeforeAfter rows={leaseRows(trentExcluded, trentIncluded, moneyInCrore)} before="Without leases" after="With leases" caption="FY 2025–26 · consolidated · simplified" />
        <p className="widget-footnote">The same recorded amounts underlie both columns. The classification moves leverage, not the contractual payments, interest, cash or short-term cushion.</p>
        <ReportPages name="Trent" source={trentLeaseSource} />
      </CastSection>
    </>
  );
}

function ResearchWidget({ widget, inputs, onChange, disabled, comparisonWidth }: Props & { widget: Extract<MisleadingNumbersWidget, { variant: "research" }> }) {
  const years = Number(inputs.years);
  const research = getKiranResearch(years), baseline = getKiranResearch(1);
  const sunBefore = getSunResearch(1), sunAfter = getSunResearch(years);
  return (
    <>
      <ExactRange label="Assumed useful life" exactLabel="Useful life (years)" range={widget.years} value={years}
        format={(n) => `${n} ${n === 1 ? "year" : "years"}`} disabled={disabled} onChange={(years) => onChange({ ...inputs, years })} />
      <WidgetResult label="Operating profit on selected basis" result={moneyInRupees(research.operatingProfit)}
        explanation={<p>{researchExplanation(research, years, moneyInRupees)}</p>}>
        <BeforeAfter rows={researchRows(baseline, research, moneyInRupees)} before="Expensed" after={`${years}-yr life`} active="after"
          caption="Reported versus illustrative research treatment" />
        <ResearchHistory research={research} labels={kiranBakes.extras.recipeDevelopmentHistory.map(({ financialYear }) => financialYear)}
          money={moneyInRupees} />
      </WidgetResult>
      <CastSection title="The Cast · Sun Pharma" comparisonWidth={comparisonWidth}>
        <ResearchHistory research={sunAfter} labels={sunResearchYears} money={researchCroreAmount} unit="₹ crore" />
        <BeforeAfter rows={researchRows(sunBefore, sunAfter, researchCroreAmount)} before="Reported" after={`${years}-yr life`} active="after" caption="FY 2025–26 · consolidated · amounts in ₹ crore · same useful-life assumption" />
        <p className="widget-footnote">{researchExplanation(sunAfter, years, (amount) => `₹${researchCroreAmount(amount)} cr`)} Only revenue R&D expense excluding depreciation is spread, not the already-capitalised spending. The adjustment is illustrative, not Sun Pharma’s reported accounts.</p>
        <ReportPages name="Sun Pharma" source={sunResearchSource} />
      </CastSection>
    </>
  );
}

export default function MisleadingNumbers(props: Props) {
  const { widget } = props;
  return (
    <>
      <p className="field-label">Kiran Bakes · FY {kiranBakes.financialYear} books and what-if</p>
      {widget.variant === "tax" && <TaxWidget {...props} widget={widget} />}
      {widget.variant === "pay" && <PayWidget {...props} widget={widget} />}
      {widget.variant === "lease" && <LeaseWidget {...props} />}
      {widget.variant === "research" && <ResearchWidget {...props} widget={widget} />}
    </>
  );
}
