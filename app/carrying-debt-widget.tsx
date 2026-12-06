import { useId } from "react";
import { bankDebtScope, castDebtExplanations, debtMarketExample, getCastDebtRows } from "@/lib/accounting/debt-cast";
import { debtFormat, debtLabels, getKiranDebt } from "@/lib/accounting/debt-scenario";
import { moneyInCrore, moneyInRupees } from "@/lib/accounting/margin-scenario";
import { formatRatio } from "@/lib/accounting/ratios";
import { kiranBakes } from "@/lib/kiran-bakes";
import type { CarryingDebtWidget, WidgetInputs } from "@/lib/lesson-engine";
import { ExactRange, WidgetSelect, type ComparisonWidth } from "./accounting-widget-parts";
import { CompanyComparer, ComparisonHeading, RatioFormula, ReportPages } from "./ratio-widget-parts";

const leverageOptions = [
  { id: "gross", label: "Gross debt" },
  { id: "net", label: "Net debt" },
];
const liquidityOptions = [
  { id: "current", label: "Current ratio" },
  { id: "quick", label: "Quick ratio (without stock)" },
];

type Props = {
  widget: CarryingDebtWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
  comparisonWidth?: ComparisonWidth;
};

function DebtControls({ widget, inputs, onChange, disabled }: Props) {
  const control = { disabled, format: moneyInRupees };

  switch (widget.variant) {
    case "capital":
      return (
        <>
          <ExactRange {...control} label="Bank loan" exactLabel="Bank loan (₹)" range={widget.loan} value={Number(inputs.loan)}
            onChange={(loan) => onChange({ ...inputs, loan })} />
          <ExactRange {...control} label="Cash held" exactLabel="Cash held (₹)" range={widget.cash} value={Number(inputs.cash)}
            onChange={(cash) => onChange({ ...inputs, cash })} />
          <WidgetSelect label="Debt basis" options={leverageOptions} value={String(inputs.basis)} disabled={disabled}
            onChange={(basis) => onChange({ ...inputs, basis })} />
        </>
      );
    case "earnings":
      return <ExactRange {...control} label="Bank loan" exactLabel="Bank loan (₹)" range={widget.loan} value={Number(inputs.loan)}
        onChange={(loan) => onChange({ ...inputs, loan })} />;
    case "cover":
      return <ExactRange {...control} label="Operating profit" exactLabel="Operating profit (₹)" range={widget.profit} value={Number(inputs.profit)}
        onChange={(profit) => onChange({ ...inputs, profit })} />;
    case "liquidity":
      return (
        <>
          <ExactRange {...control} label="Flour in stock" exactLabel="Flour in stock (₹)" range={widget.inventory} value={Number(inputs.inventory)}
            onChange={(inventory) => onChange({ ...inputs, inventory })} />
          <WidgetSelect label="Short-term measure" options={liquidityOptions} value={String(inputs.basis)} disabled={disabled}
            onChange={(basis) => onChange({ ...inputs, basis })} />
        </>
      );
  }
}

function MarketDebtExample() {
  if (!debtMarketExample) return null;
  const { name, debt, equity, marketValue, bookRatio, marketRatio, source } = debtMarketExample;
  return (
    <div className="present-value-explanation">
      <p><strong>{name} · book and market equity</strong></p>
      <dl className="accounting-rows">
        <div><dt>Book debt, including leases</dt><dd>{moneyInCrore(debt)}</dd></div>
        <div data-tone="reference"><dt>Book equity ({moneyInCrore(equity)})</dt><dd>{formatRatio(bookRatio, "percent")}</dd></div>
        <div><dt>Market equity ({moneyInCrore(marketValue)})</dt><dd>{formatRatio(marketRatio, "percent")}</dd></div>
      </dl>
      <p>The market view uses the listed parent’s market capitalisation as an approximate equity value and keeps book debt. Book equity is the reported group total. A different equity amount changes the debt share even when the amount owed is the same.</p>
      <ReportPages name={name} source={source} />
    </div>
  );
}

export default function CarryingDebt(props: Props) {
  const { widget, inputs, comparisonWidth } = props;
  const id = useId();
  const { variant } = widget;
  const basis = String(inputs.basis);
  const scenario = getKiranDebt(variant, inputs);
  const format = debtFormat(variant);
  const labels = debtLabels(variant, basis);

  return (
    <>
      <p className="field-label">Kiran Bakes · FY {kiranBakes.financialYear} books and what-if</p>
      <DebtControls {...props} />
      <RatioFormula operands={scenario} labels={labels} format={format} formatAmount={moneyInRupees}
        reference={scenario.reference} tone={scenario.tone} explanation={<p>{scenario.explanation}</p>} />
      <section className="accounting-cast" aria-labelledby={id} id={comparisonWidth?.id}>
        <ComparisonHeading id={id} title={`The Cast · ${labels.result}`} comparisonWidth={comparisonWidth} />
        <CompanyComparer rows={getCastDebtRows(variant, basis)}
          labels={labels} format={format} formatAmount={moneyInCrore} caption="FY 2025–26 · consolidated · simplified" />
        {variant === "capital" && <MarketDebtExample />}
        <p className="widget-footnote">{castDebtExplanations[variant]}</p>
        <p className="widget-footnote">{bankDebtScope}</p>
      </section>
    </>
  );
}
