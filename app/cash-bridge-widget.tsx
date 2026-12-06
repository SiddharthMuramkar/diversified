import { useId } from "react";
import { cashActivities, getKiranCashBridge } from "@/lib/accounting/cash-bridge";
import { getCastCashBridge } from "@/lib/accounting/cash-cast";
import { kiranBakes } from "@/lib/kiran-bakes";
import { formatRupees } from "@/lib/lesson";
import type { CashBridgeWidget, WidgetInputs } from "@/lib/lesson-engine";
import { ExactRange, WidgetResult, WidgetSelect } from "./accounting-widget-parts";
import Waterfall from "./waterfall";

type CashBridgeProps = {
  widget: CashBridgeWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
};

const rupees = (value: number) => formatRupees(value * 100);
const days = (value: number) => `${value} days`;
const percent = (value: number) => `${value}%`;

function CashBridgeControls({ widget, inputs, onChange, disabled }: CashBridgeProps) {
  switch (widget.variant) {
    case "cash-change":
      return <WidgetSelect label="Cash flow activity" options={cashActivities} value={String(inputs.activity)}
        onChange={(activity) => onChange({ activity })} disabled={disabled} />;
    case "noncash-costs":
      return <ExactRange label="Oven depreciation" exactLabel="Charge (₹)" range={widget.depreciation} value={Number(inputs.depreciation)}
        onChange={(depreciation) => onChange({ depreciation })} format={rupees} disabled={disabled} />;
    case "cash-tied-up":
      return (
        <div className="accounting-control-grid">
          <ExactRange label="Time for cafés to pay" exactLabel="Café days" range={widget.customerDays} value={Number(inputs.customerDays)}
            onChange={(customerDays) => onChange({ ...inputs, customerDays })} format={days} disabled={disabled} />
          <ExactRange label="Closing flour stock" exactLabel="Stock (₹)" range={widget.inventory} value={Number(inputs.inventory)}
            onChange={(inventory) => onChange({ ...inputs, inventory })} format={rupees} disabled={disabled} />
        </div>
      );
    case "funding-growth":
      return (
        <div className="accounting-control-grid">
          <ExactRange label="Sales growth" exactLabel="Growth (%)" range={widget.growth} value={Number(inputs.growth)}
            onChange={(growth) => onChange({ ...inputs, growth })} format={percent} disabled={disabled} />
          <ExactRange label="Time to pay suppliers" exactLabel="Supplier days" range={widget.supplierDays} value={Number(inputs.supplierDays)}
            onChange={(supplierDays) => onChange({ ...inputs, supplierDays })} format={days} disabled={disabled} />
        </div>
      );
  }
}

type CastExample = ReturnType<typeof getCastCashBridge>[number];

function CastCashExample({ company, caption, explanation, sources, steps, rows }: CastExample) {
  const id = useId();
  return (
    <section className="accounting-cast" aria-labelledby={id}>
      <h4 id={id}>The Cast · {company.name}</h4>
      <p className="widget-footnote">Simplified consolidated accounts · FY {company.financialYear} · whole ₹ crore</p>
      {steps && <Waterfall caption={caption} steps={steps} format={rupees} />}
      {rows && (
        <figure className="accounting-period-figure accounting-visual">
          <figcaption className="accounting-period-caption">{caption}</figcaption>
          <dl className="accounting-rows">
            {rows.map(({ label, value, change }) => (
              <div key={label} data-tone={change ? (value < 0 ? "loss" : "gain") : "reference"}>
                <dt>{label}</dt><dd>{change && value > 0 ? "+" : ""}{rupees(value)}</dd>
              </div>
            ))}
          </dl>
        </figure>
      )}
      <p className="widget-footnote">{explanation}</p>
      <ul className="accounting-cast-sources" aria-label="Annual report pages">
        {sources.map(({ label, href }) => <li key={`${href}:${label}`}><a href={href}>{label}</a></li>)}
      </ul>
    </section>
  );
}

export default function CashBridge(props: CashBridgeProps) {
  const { result, steps, explanation } = getKiranCashBridge(props.widget.variant, props.inputs);
  return (
    <>
      <CashBridgeControls {...props} />
      <WidgetResult label={result.label} result={rupees(result.value)} className="cash-bridge-result"
        explanation={<p>{explanation}</p>}>
        <Waterfall caption={`Kiran Bakes · FY ${kiranBakes.financialYear}`} steps={steps} format={rupees} />
      </WidgetResult>
      {getCastCashBridge(props.widget.variant).map((example) => <CastCashExample key={example.company.name} {...example} />)}
    </>
  );
}
