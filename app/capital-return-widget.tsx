import { useId } from "react";
import { moneyInCrore, moneyInRupees } from "@/lib/accounting/margin-scenario";
import { formatRatio, type RatioComparisonRow, type RatioLabels } from "@/lib/accounting/ratios";
import { castCompanyReturns } from "@/lib/accounting/return-cast";
import {
  afterTaxOperatingProfit, capitalForAdditionalSales, capitalTurnover, illustrativeOperatingTaxRate, returnOnEquity,
} from "@/lib/accounting/return-maths";
import {
  kiranEquityYear, kiranIllustrativeBankRate, recordedKiranCapital, refinanceKiranBakes, returnYearOptions,
} from "@/lib/accounting/return-scenario";
import { kiranBakes } from "@/lib/kiran-bakes";
import type { CapitalReturnWidget, WidgetInputs } from "@/lib/lesson-engine";
import { ExactRange, WidgetResult, WidgetSelect, type ComparisonWidth } from "./accounting-widget-parts";
import { CompanyComparer, ComparisonHeading, RatioFormula } from "./ratio-widget-parts";

const { income, financialYear } = kiranBakes;
const tax = illustrativeOperatingTaxRate;
const equityLabels = { numerator: "Net profit", denominator: "Closing book equity", result: "Return on equity" };
const capitalLabels = { numerator: "After-tax operating profit", denominator: "Closing gross capital", result: "Return on all capital" };
const turnoverLabels = { numerator: "Annual sales", denominator: "Closing gross capital", result: "Sales per rupee invested" };
const growthLabels = { numerator: "Capital per ₹100 in extra sales", denominator: "", result: "Capital per ₹100 in extra sales" };
const scope = `FY ${financialYear} · consolidated · simplified`;
const recordedTurnover = capitalTurnover(income.sales, recordedKiranCapital);
const bankScope = "HDFC Bank appears in return on equity. Its main business is lending and taking deposits, so the sales and funding measures here use the six other companies.";

type Controls = {
  widget: CapitalReturnWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
};

function KiranReturn({ widget, inputs, onChange, disabled }: Controls) {
  switch (widget.variant) {
    case "equity": {
      const { financialYear: year, netProfit, equity } = kiranEquityYear(String(inputs.year));
      const otherYear = kiranEquityYear(inputs.year === "prior" ? "current" : "prior");
      return (
        <>
          <WidgetSelect label="Financial year" options={returnYearOptions} value={String(inputs.year)} disabled={disabled}
            onChange={(value) => onChange({ year: value })} />
          <RatioFormula operands={{ numerator: netProfit, denominator: equity }} labels={equityLabels}
            formatAmount={moneyInRupees} format="percent"
            reference={{ label: `FY ${otherYear.financialYear} return on equity`, value: formatRatio(returnOnEquity(otherYear.netProfit, otherYear.equity), "percent") }}
            explanation={<p>FY {year} earned {moneyInRupees(netProfit)} for the owners and closed with {moneyInRupees(equity)} of their money in the books. Changing the year changes both figures. Each year uses the same rule of pairing its net profit with its closing equity.</p>} />
        </>
      );
    }
    case "funding": {
      const loan = Number(inputs.loan);
      const { operatingProfit, capital, equity, netProfit, bankInterest, leaseDebt } = refinanceKiranBakes(loan);
      return (
        <>
          <ExactRange label="Bank loan" exactLabel="Bank loan (₹)" range={widget.loan} value={loan} disabled={disabled}
            format={moneyInRupees} onChange={(value) => onChange({ loan: value })} />
          <RatioFormula operands={{ numerator: afterTaxOperatingProfit(operatingProfit, tax), denominator: capital }} labels={capitalLabels}
            formatAmount={moneyInRupees} format="percent"
            reference={{ label: "Return on equity at this funding mix", value: formatRatio(returnOnEquity(netProfit, equity), "percent") }}
            explanation={<>
              <p>At {moneyInRupees(loan)} of bank debt, closing equity is {moneyInRupees(equity)} and lease debt holds at {moneyInRupees(leaseDebt)}. The loan replaces the owners’ money rupee for rupee. Total capital and {moneyInRupees(operatingProfit)} of operating profit hold.</p>
              <p>Bank interest is {moneyInRupees(bankInterest)} at an illustrative {formatRatio(kiranIllustrativeBankRate, "percent")} rate. Net profit is {moneyInRupees(netProfit)} with the recorded tax charge held fixed. All-capital return applies an assumed {formatRatio(tax, "percent")} tax directly to operating profit, before interest.</p>
            </>} />
        </>
      );
    }
    case "turnover": {
      const sales = Number(inputs.sales);
      return (
        <>
          <ExactRange label="Annual sales" exactLabel="Annual sales (₹)" range={widget.sales} value={sales} disabled={disabled}
            format={moneyInRupees} onChange={(value) => onChange({ sales: value })} />
          <RatioFormula operands={{ numerator: sales, denominator: recordedKiranCapital }} labels={turnoverLabels}
            formatAmount={moneyInRupees} format="multiple"
            reference={{ label: "Turnover in the recorded books", value: formatRatio(recordedTurnover, "multiple") }}
            explanation={<p>With {moneyInRupees(sales)} in annual sales, each ₹1 of closing capital supports {moneyInRupees(capitalTurnover(sales, recordedKiranCapital) ?? 0)} in sales. Closing equity, bank borrowing and lease debt stay fixed. The sales figure alone changes the result.</p>} />
        </>
      );
    }
    case "growth": {
      const target = Number(inputs.target);
      const extraSales = target - income.sales;
      const extraCapital = capitalForAdditionalSales(extraSales, recordedTurnover);
      return (
        <>
          <ExactRange label="Annual sales target" exactLabel="Annual sales target (₹)" range={widget.target} value={target} disabled={disabled}
            format={moneyInRupees} onChange={(value) => onChange({ target: value })} />
          <WidgetResult label="Additional closing capital needed" result={extraCapital === null ? "Unavailable" : moneyInRupees(extraCapital)}
            explanation={<p>The target adds {moneyInRupees(extraSales)} to the recorded {moneyInRupees(income.sales)} of sales. Divide that extra sales amount by the bakery’s unchanged sales per rupee invested. The Widget uses the full turnover before rounding.</p>}>
            <dl className="accounting-rows">
              <div data-tone="reference"><dt>Sales per rupee in the books</dt><dd>{formatRatio(recordedTurnover, "multiple")}</dd></div>
              {extraCapital !== null && <div><dt>Total capital at the target</dt><dd>{moneyInRupees(recordedKiranCapital + extraCapital)}</dd></div>}
            </dl>
          </WidgetResult>
        </>
      );
    }
  }
}

const nonbanks = castCompanyReturns.filter((company) => company.kind === "company");
const continuingNote = "Sales and operating profit at Hindustan Unilever cover continuing operations. Capital is the reported group balance at year-end after the demerger.";
const capitalNote = "Gross capital adds closing book equity, borrowings and lease debt.";
const growthTarget = 100;

function CastReturn({ variant, comparisonWidth }: { variant: CapitalReturnWidget["variant"]; comparisonWidth?: ComparisonWidth }) {
  const id = useId();
  const renderComparison = (rows: readonly RatioComparisonRow[], labels: RatioLabels, notes: string, options: {
    format?: "percent" | "multiple";
    growth?: boolean;
    caption?: string;
  } = {}) => (
    <section className="accounting-cast" aria-labelledby={id} id={comparisonWidth?.id}>
      <ComparisonHeading id={id} title={`The Cast · ${labels.result}`} comparisonWidth={comparisonWidth} />
      <CompanyComparer rows={rows} caption={options.caption ?? scope} labels={labels}
        formatAmount={options.growth ? moneyInRupees : moneyInCrore}
        format={options.format ?? "percent"} display={options.growth ? "amount" : "ratio"} />
      <p className="widget-footnote">{notes}</p>
      {variant !== "equity" && <p className="widget-footnote">{bankScope}</p>}
    </section>
  );

  switch (variant) {
    case "equity":
      return renderComparison(castCompanyReturns.map(({ id, name, netProfit, equity, equitySource }) => ({
        name, numerator: netProfit, denominator: equity, source: equitySource,
        note: id === "hdfc-bank" ? "Profit and equity both include minority interests."
          : id === "hindustan-unilever" ? "The reported group profit includes ₹4,407 cr from discontinued operations."
            : undefined,
      })), equityLabels, "The ratio pairs annual reported net profit with year-end book equity. It uses what the balance sheet records for owners.");
    case "funding":
      return renderComparison(nonbanks.map(({ id, name, operatingProfit, capital, capitalSource }) => ({
        name, numerator: afterTaxOperatingProfit(operatingProfit, tax), denominator: capital, source: capitalSource,
        note: id === "hindustan-unilever" ? continuingNote : undefined,
      })), capitalLabels, `${capitalNote} Every row uses the same illustrative ${formatRatio(tax, "percent")} operating tax, even for a loss. The loss calculation assumes a tax benefit mechanically.`,
      { caption: `${scope} · assumed operating tax` });
    case "turnover":
      return renderComparison(nonbanks.map(({ id, name, sales, capital, turnoverSource }) => ({
        name, numerator: sales, denominator: capital, source: turnoverSource,
        note: id === "hindustan-unilever" ? continuingNote : undefined,
      })), turnoverLabels, `${capitalNote} The result is annual sales supported per ₹1 of that capital.`, { format: "multiple" });
    case "growth":
      return renderComparison(nonbanks.flatMap(({ id, name, sales, capital, turnoverSource }) => {
        const turnover = capitalTurnover(sales, capital);
        const estimate = capitalForAdditionalSales(growthTarget, turnover);
        const note = `Sales ${moneyInCrore(sales)} · closing gross capital ${moneyInCrore(capital)} · measured turnover ${formatRatio(turnover, "multiple")}.${id === "hindustan-unilever" ? ` ${continuingNote}` : ""}`;
        return estimate === null ? [] : [{ name, numerator: estimate, denominator: 1, source: turnoverSource, note }];
      }), growthLabels, "For each company, the estimate assumes the next ₹100 of sales uses capital at the company’s recorded turnover. The figures illustrate equal sales increases and keep the latest measured efficiency fixed.",
      { growth: true, caption: `Illustrative needs at ${financialYear} turnover` });
  }
}

export default function CapitalReturn({ comparisonWidth, ...controls }: Controls & { comparisonWidth?: ComparisonWidth }) {
  const bakeryLabel = controls.widget.variant === "equity" ? "Kiran Bakes · recorded books"
    : controls.widget.variant === "growth" ? "Kiran Bakes · sales target"
      : `Kiran Bakes · FY ${financialYear} books and what-if`;
  return (
    <>
      <p className="field-label">{bakeryLabel}</p>
      <KiranReturn {...controls} />
      <CastReturn variant={controls.widget.variant} comparisonWidth={comparisonWidth} />
    </>
  );
}
