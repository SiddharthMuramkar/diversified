import { useId } from "react";
import { cast } from "@/lib/accounting/cast";
import { getCastLiabilities } from "@/lib/accounting/liability-cast";
import { bookedLoanTerm, sortLiabilities, sortableLiabilities } from "@/lib/accounting/liability-maths";
import { equityYears, getKiranLiabilities } from "@/lib/accounting/liability-scenario";
import { formatRupees } from "@/lib/lesson";
import type { CompanyLiabilitiesWidget, WidgetInputs } from "@/lib/lesson-engine";
import { ExactRange, WidgetResult, WidgetSelect } from "./accounting-widget-parts";
import StackedBar from "./stacked-bar";
import Waterfall from "./waterfall";

type LiabilityControls = {
  widget: CompanyLiabilitiesWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
};

const rupees = (value: number) => formatRupees(value * 100);
const crore = (value: number) => `${rupees(value)} crore`;
const termLabel = (term: number) => `${term} years${term === bookedLoanTerm ? " (recorded)" : ""}`;
const castOptions = cast.map(({ id, name }) => ({ id, label: name }));
const groups = [
  { id: "dues", label: "Everyday dues" },
  { id: "borrowing", label: "Borrowings" },
];

function LiabilitySorter({ inputs, onChange, disabled }: Omit<LiabilityControls, "widget">) {
  const group = useId();
  const { selected } = sortLiabilities(inputs);
  return (
    <div className="accounting-control-grid">
      <WidgetSelect label="Bakery liability" options={sortableLiabilities} value={selected.id} disabled={disabled}
        onChange={(liability) => onChange({ ...inputs, liability })} />
      <fieldset className="accounting-event-choices" disabled={disabled}>
        <legend className="field-label">Sort {selected.label.toLowerCase()}</legend>
        {groups.map(({ id, label }) => (
          <label className="answer-option" key={id}>
            <input type="radio" name={group} value={id} checked={inputs[selected.id] === id}
              onChange={() => onChange({ ...inputs, [selected.id]: id })} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}

function Controls({ widget, inputs, onChange, disabled }: LiabilityControls) {
  switch (widget.variant) {
    case "sort":
      return <LiabilitySorter inputs={inputs} onChange={onChange} disabled={disabled} />;
    case "maturity":
      return <ExactRange label="Bank loan term" exactLabel="Term (years)" range={widget.term} value={Number(inputs.term)}
        format={termLabel} onChange={(term) => onChange({ ...inputs, term })} disabled={disabled} />;
    case "history": {
      const following = inputs.year === equityYears[1].id;
      const profit = following ? "nextProfit" : "profit";
      const payout = following ? "nextPayout" : "payout";
      return (
        <div className="accounting-control-grid">
          <WidgetSelect label="Year to edit" options={equityYears} value={String(inputs.year)} disabled={disabled}
            onChange={(year) => onChange({ ...inputs, year })} />
          <ExactRange key={profit} label="Net profit or loss" exactLabel="Profit or loss (₹)" range={widget.profit}
            value={Number(inputs[profit])} format={rupees} onChange={(value) => onChange({ ...inputs, [profit]: value })} disabled={disabled} />
          <ExactRange key={payout} label="Payout to owners" exactLabel="Payout (₹)" range={widget.payout}
            value={Number(inputs[payout])} format={rupees} onChange={(value) => onChange({ ...inputs, [payout]: value })} disabled={disabled} />
        </div>
      );
    }
    case "market":
      return <ExactRange label="Loss on assets" exactLabel="Loss (₹)" range={widget.loss} value={Number(inputs.loss)}
        format={rupees} onChange={(loss) => onChange({ ...inputs, loss })} disabled={disabled} />;
  }
}

function CastLiabilitiesPanel({ widget, inputs, onChange, disabled }: LiabilityControls) {
  const id = useId();
  const company = cast.find(({ id }) => id === inputs.company);
  if (!company) return null;
  const { stacks, caption, explanation, sources } = getCastLiabilities(company, widget.variant);

  return (
    <section className="accounting-cast" aria-labelledby={id}>
      <h4 id={id}>The Cast</h4>
      <p className="widget-footnote">FY {company.financialYear} · simplified figures · whole ₹ crore</p>
      <WidgetSelect label="Cast company" options={castOptions} value={company.id} disabled={disabled}
        onChange={(company) => onChange({ ...inputs, company })} />
      <StackedBar caption={caption} stacks={stacks} format={crore} />
      <p className="widget-footnote">{explanation}</p>
      <ul className="accounting-cast-sources" aria-label="Sources">
        {sources.map(({ label, href }) => <li key={`${href}:${label}`}><a href={href}>{label}</a></li>)}
      </ul>
    </section>
  );
}

export default function CompanyLiabilities(props: LiabilityControls) {
  const { widget, inputs } = props;
  const scenario = getKiranLiabilities(widget, inputs);
  return (
    <>
      <Controls {...props} />
      <WidgetResult label={scenario.label} result={scenario.result} className="liability-widget-result" explanation={<>
        {scenario.formula ? <p className="present-value-formula">{scenario.formula}</p> : null}
        <p aria-live={widget.variant === "sort" ? "polite" : undefined}>{scenario.explanation}</p>
      </>}>
        {"steps" in scenario
          ? <Waterfall caption={scenario.caption} steps={scenario.steps} format={rupees} />
          : <StackedBar caption={scenario.caption} stacks={scenario.stacks} format={rupees} max={scenario.max} />}
      </WidgetResult>
      <CastLiabilitiesPanel {...props} />
    </>
  );
}
