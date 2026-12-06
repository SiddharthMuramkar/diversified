import { useId } from "react";
import { marginCast } from "@/lib/accounting/margin-cast";
import { getKiranMargin, moneyInCrore, moneyInRupees, rupeesPerCrore } from "@/lib/accounting/margin-scenario";
import type { RatioComparisonRow, RatioLabels } from "@/lib/accounting/ratios";
import { kiranBakes } from "@/lib/kiran-bakes";
import type { RatioBuilderWidget, WidgetInputs } from "@/lib/lesson-engine";
import { ExactRange, WidgetResult, WidgetSelect, type ComparisonWidth } from "./accounting-widget-parts";
import { CompanyComparer, ComparisonHeading, RatioFormula, ReportPages } from "./ratio-widget-parts";
import styles from "./ratio-builder-widget.module.css";

const periodChoices = [
  { id: "current", label: `FY ${kiranBakes.financialYear}` },
  { id: "prior", label: `FY ${kiranBakes.extras.previousYear.financialYear}` },
];
const basisChoices = [
  { id: "rupees", label: "Rupees" },
  { id: "per-hundred", label: "Per ₹100 of sales" },
];

function MarginControls({ widget, inputs, onChange, disabled }: {
  widget: RatioBuilderWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
}) {
  if (widget.variant === "ratio") return (
    <div className={styles.controls}>
      <WidgetSelect label="Financial year" options={periodChoices} value={String(inputs.period)} disabled={disabled}
        onChange={(period) => onChange({ ...inputs, period })} />
      <WidgetSelect label="Compare by" options={basisChoices} value={String(inputs.basis)} disabled={disabled}
        onChange={(basis) => onChange({ ...inputs, basis })} />
    </div>
  );
  const control = widget.variant === "gross" ? { key: "flour", label: "Flour used", range: widget.flour }
    : widget.variant === "operating" ? { key: "sales", label: "Sales", range: widget.sales }
      : { key: "loan", label: "Bank loan", range: widget.loan };
  return (
    <ExactRange label={control.label} exactLabel={`${control.label} (₹)`} range={control.range}
      value={Number(inputs[control.key])} onChange={(value) => onChange({ [control.key]: value })}
      format={moneyInRupees} disabled={disabled} />
  );
}

export default function RatioBuilder({ widget, inputs, onChange, disabled, comparisonWidth }: {
  widget: RatioBuilderWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
  comparisonWidth?: ComparisonWidth;
}) {
  const id = useId();
  const bakery = getKiranMargin(widget.variant, inputs);
  const comparison = marginCast(widget.variant);
  const bakeryName = `Kiran Bakes · FY ${bakery.financialYear}`;
  const bakeryRow: RatioComparisonRow = {
    name: bakeryName,
    numerator: bakery.numerator / rupeesPerCrore,
    denominator: bakery.denominator / rupeesPerCrore,
    note: widget.variant === "ratio" ? "Recorded books" : "Current Widget example",
  };
  const bankLabels: RatioLabels = widget.variant === "operating"
    ? { numerator: "Profit before provisions", denominator: "Bank income", result: "Before provisions and tax" }
    : { numerator: "Net profit", denominator: "Bank income", result: "Net margin on bank income" };

  return (
    <>
      <p className="field-label">{bakeryName}</p>
      <MarginControls widget={widget} inputs={inputs} onChange={onChange} disabled={disabled} />
      {bakery.display === "amount" ? (
        <WidgetResult label={bakery.labels.numerator} result={moneyInRupees(bakery.numerator)}
          explanation={<p>{bakery.explanation}</p>}>
          <dl className="accounting-rows">
            <div data-tone="reference"><dt>Sales</dt><dd>{moneyInRupees(bakery.denominator)}</dd></div>
            {bakery.reference && <div data-tone="reference"><dt>Net profit · {bakery.reference.label}</dt><dd>{bakery.reference.value}</dd></div>}
          </dl>
        </WidgetResult>
      ) : (
        <RatioFormula operands={bakery} labels={bakery.labels} formatAmount={moneyInRupees}
          format="percent" reference={bakery.reference} explanation={<p>{bakery.explanation}</p>} />
      )}
      <section className="accounting-cast" aria-labelledby={id} id={comparisonWidth?.id}>
        <ComparisonHeading id={id} title={`The Cast · ${bakery.display === "amount" ? bakery.labels.numerator : bakery.labels.result}`}
          comparisonWidth={comparisonWidth} />
        <CompanyComparer rows={[bakeryRow, ...comparison.companies]} featuredName={bakeryName}
          caption={`Cast · ${comparison.scope}`}
          labels={bakery.labels} formatAmount={moneyInCrore} format="percent" display={bakery.display} />
        <p className="widget-footnote">{comparison.note}</p>
        {comparison.bank && (
          <CompanyComparer rows={[comparison.bank]} caption="Banking comparison · FY 2025–26 · consolidated"
            labels={bankLabels} formatAmount={moneyInCrore} format="percent" display={bakery.display} />
        )}
        <p className="widget-footnote">{comparison.bankNote}</p>
        {!comparison.bank && <ReportPages name="HDFC Bank" source={comparison.bankSource} />}
      </section>
    </>
  );
}
