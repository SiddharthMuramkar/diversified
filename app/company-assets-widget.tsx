import { useId } from "react";
import { getCastAssets } from "@/lib/accounting/asset-cast";
import { sortableAssets } from "@/lib/accounting/asset-maths";
import { getKiranAssets } from "@/lib/accounting/asset-scenario";
import { cast } from "@/lib/accounting/cast";
import { formatRupees } from "@/lib/lesson";
import type { CompanyAssetsWidget, WidgetInputs } from "@/lib/lesson-engine";
import { ExactRange, WidgetResult, WidgetSelect } from "./accounting-widget-parts";
import StackedBar from "./stacked-bar";

type AssetControls = {
  widget: CompanyAssetsWidget;
  inputs: WidgetInputs;
  onChange: (inputs: WidgetInputs) => void;
  disabled: boolean;
};

const rupees = (value: number) => formatRupees(value * 100);
const crore = (value: number) => `${rupees(value)} crore`;
const castOptions = cast.map(({ id, name }) => ({ id, label: name }));
const groups = [
  { id: "current", label: "Current assets" },
  { id: "longer-lived", label: "Longer-lived assets" },
];

function AssetSorter({ inputs, onChange, disabled }: Omit<AssetControls, "widget">) {
  const group = useId();
  const selected = sortableAssets.find(({ id }) => id === inputs.asset) ?? sortableAssets[0];

  return (
    <div className="accounting-control-grid">
      <WidgetSelect label="Bakery asset" options={sortableAssets} value={selected.id} disabled={disabled}
        onChange={(asset) => onChange({ ...inputs, asset })} />
      <fieldset className="accounting-event-choices" disabled={disabled}>
        <legend className="field-label">Place {selected.label.toLowerCase()} in a group</legend>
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

function Controls({ widget, inputs, onChange, disabled }: AssetControls) {
  switch (widget.variant) {
    case "snapshot":
      return <ExactRange label="New oven loan" exactLabel="Loan (₹)" range={widget.loan} value={Number(inputs.loan)} format={rupees}
        onChange={(loan) => onChange({ ...inputs, loan })} disabled={disabled} />;
    case "sort":
      return <AssetSorter inputs={inputs} onChange={onChange} disabled={disabled} />;
    case "book":
      return (
        <div className="accounting-control-grid">
          <ExactRange label="Offer for the older oven" exactLabel="Oven offer (₹)" range={widget.oven} value={Number(inputs.oven)} format={rupees}
            onChange={(oven) => onChange({ ...inputs, oven })} disabled={disabled} />
          <ExactRange label="Offer for the land" exactLabel="Land offer (₹)" range={widget.land} value={Number(inputs.land)} format={rupees}
            onChange={(land) => onChange({ ...inputs, land })} disabled={disabled} />
        </div>
      );
    case "goodwill":
      return <ExactRange label="Price for the rival" exactLabel="Price (₹)" range={widget.price} value={Number(inputs.price)} format={rupees}
        onChange={(price) => onChange({ ...inputs, price })} disabled={disabled} />;
  }
}

function CastAssetsPanel({ widget, inputs, onChange, disabled }: AssetControls) {
  const id = useId();
  const company = cast.find(({ id }) => id === inputs.company);
  if (!company) return null;

  const { stacks, source, explanation } = getCastAssets(company, widget.variant);

  return (
    <section className="accounting-cast" aria-labelledby={id}>
      <h4 id={id}>The Cast</h4>
      <p className="widget-footnote">Simplified consolidated accounts · 31 March 2026 · ₹ crore</p>
      <WidgetSelect label="Cast company" options={castOptions} value={company.id} disabled={disabled}
        onChange={(company) => onChange({ ...inputs, company })} />
      {stacks.length > 0 ? (
        <StackedBar caption={company.name} stacks={stacks} format={crore} showPercent={widget.variant === "sort" || widget.variant === "goodwill"} />
      ) : null}
      <p className="widget-footnote">{explanation}</p>
      <ul className="accounting-cast-sources" aria-label="Annual report pages">
        <li><a href={source.href}>{source.label}</a></li>
      </ul>
    </section>
  );
}

export default function CompanyAssets(props: AssetControls) {
  const { widget, inputs } = props;
  const { label, result, formula, stacks, caption, explanation, max } = getKiranAssets(widget, inputs);
  return (
    <>
      <Controls {...props} />
      <WidgetResult label={label} result={result} className="asset-widget-result" explanation={<>
        {formula ? <p className="present-value-formula">{formula}</p> : null}
        <p aria-live={widget.variant === "sort" ? "polite" : undefined}>{explanation}</p>
      </>}>
        <StackedBar caption={caption} stacks={stacks} format={rupees} max={max} showPercent={widget.variant === "sort"} />
      </WidgetResult>
      <CastAssetsPanel {...props} />
    </>
  );
}
