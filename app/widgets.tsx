"use client";

import { defineCatalog, type Spec } from "@json-render/core";
import { defineRegistry, JSONUIProvider, Renderer } from "@json-render/react";
import { schema } from "@json-render/react/schema";
import { createContext, useContext, useId, useState } from "react";
import { z } from "zod";
import {
  BASELINE_RATE_BPS,
  FUTURE_CASH_FLOW_PAISE,
  RATE_MAX_BPS,
  RATE_STEP_BPS,
  formatRate,
  formatRupees,
  presentValuePaise,
  rateSchema,
} from "../lib/lesson";
import type { TopicLink } from "../lib/site-nav";
import WidgetShell, { WidgetTopic, rangeProgressStyle } from "./widget-shell";

const comparisonSchema = z.object({ rateBps: rateSchema });

export const COMPARISON_WIDGET_ID = "comparison";
export const COMPARISON_TOGGLE_ID = "compare-starting-rate";

type WorkspaceControls = {
  topicLink: TopicLink;
  rateBps: number;
  changeRate: (rateBps: number) => void;
  toggleComparison?: () => void;
  closeComparison: () => void;
};

const WidgetControls = createContext<(WorkspaceControls & { comparisonOpen: boolean }) | null>(null);

const catalog = defineCatalog(schema, {
  components: {
    PresentValueExperiment: {
      props: z.object({}),
      description: "Explore how a discount rate changes one payment’s present value.",
    },
    PresentValueComparison: {
      props: comparisonSchema,
      description: "Compare the starting rate and the rate selected by the learner.",
    },
  },
  actions: {},
});

const { registry } = defineRegistry(catalog, {
  components: {
    PresentValueExperiment: Experiment,
    PresentValueComparison: ({ props }) => <ComparisonWidget rateBps={props.rateBps} />,
  },
});

function useWidgetControls() {
  const controls = useContext(WidgetControls);
  if (!controls) throw new Error("Workspace controls are unavailable.");
  return controls;
}

const experimentSpec: Spec = {
  root: "experiment",
  elements: { experiment: { type: "PresentValueExperiment", props: {}, children: [] } },
};

const discountFactorFormat = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 4 });

export default function LessonWidgets({
  comparisonRate,
  ...controls
}: WorkspaceControls & { comparisonRate?: number }) {
  const comparisonSpec: Spec | undefined = comparisonRate === undefined ? undefined : {
    root: "comparison",
    elements: { comparison: { type: "PresentValueComparison", props: { rateBps: comparisonRate }, children: [] } },
  };

  return (
    <WidgetControls.Provider value={{ ...controls, comparisonOpen: comparisonRate !== undefined }}>
      <JSONUIProvider registry={registry}>
        <div className="widget-stack">
          <Renderer spec={experimentSpec} registry={registry} />
          {comparisonSpec && <Renderer spec={comparisonSpec} registry={registry} />}
        </div>
      </JSONUIProvider>
    </WidgetControls.Provider>
  );
}

function Experiment() {
  const { topicLink, rateBps, changeRate, comparisonOpen, toggleComparison } = useWidgetControls();
  const id = useId();
  const [rateDraft, setRateDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const presentPaise = presentValuePaise(FUTURE_CASH_FLOW_PAISE, rateBps);
  const baselinePaise = presentValuePaise(FUTURE_CASH_FLOW_PAISE, BASELINE_RATE_BPS);
  const payment = formatRupees(FUTURE_CASH_FLOW_PAISE);
  const rate = formatRate(rateBps);
  const presentValue = formatRupees(presentPaise);
  const startingRate = formatRate(BASELINE_RATE_BPS);
  const direction = valueDirection(baselinePaise, presentPaise);
  const factorBps = 10_000 + rateBps;
  const discountFactor = discountFactorFormat.format(factorBps / 10_000);
  const roundsToPaise = presentPaise * factorBps !== FUTURE_CASH_FLOW_PAISE * 10_000;

  function updateRate(nextRate: number) {
    setRateDraft(null);
    setInvalid(false);
    changeRate(nextRate);
  }

  function typeRate(text: string) {
    setRateDraft(text);
    const match = /^(?:\d+|\d*\.\d{1,2})$/.test(text);
    const next = match ? rateSchema.safeParse(Math.round(Number(text) * 100)) : null;
    setInvalid(!next?.success);
    if (next?.success) changeRate(next.data);
  }

  return (
    <WidgetShell aria-labelledby={`${id}-title`}>
      <header className="widget-header">
        <div className="widget-header-row">
          <WidgetTopic topicLink={topicLink} />
          <button type="button" className="button quiet" onClick={() => updateRate(BASELINE_RATE_BPS)}>Reset to {startingRate}</button>
        </div>
        <h3 id={`${id}-title`}>What is {payment} worth today?</h3>
        <p>Change the annual discount rate and watch today’s value move.</p>
      </header>

      <div className="rate-fields">
        <div className="range-field">
          <label className="field-label" htmlFor={`${id}-range`}>Discount rate</label>
          <input
            id={`${id}-range`}
            type="range"
            min={0}
            max={RATE_MAX_BPS}
            step={RATE_STEP_BPS}
            value={rateBps}
            style={rangeProgressStyle(rateBps, 0, RATE_MAX_BPS)}
            aria-valuetext={rate}
            onChange={(event) => updateRate(event.currentTarget.valueAsNumber)}
          />
        </div>
        <div>
          <label className="field-label" htmlFor={`${id}-rate`}>Exact rate (%)</label>
          <input
            className="text-input"
            id={`${id}-rate`}
            inputMode="decimal"
            value={rateDraft ?? String(rateBps / 100)}
            onChange={(event) => typeRate(event.currentTarget.value)}
            onBlur={() => { if (!invalid) setRateDraft(null); }}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
          />
        </div>
        {invalid && <p id={`${id}-error`} className="field-error" role="status">Enter 0 to 40 in steps of 0.25. Using {rate} for now.</p>}
      </div>

      <figure className="present-value-visual">
        <div className="present-value-chart">
          <div className="value-readout" data-direction={direction}>
            <p className="field-label">Present value today</p>
            <div className="value-readout-detail">
              <p className="key-number" data-testid="present-value">{presentValue}</p>
              <ValueDelta from={baselinePaise} to={presentPaise} suffix={`vs. the ${startingRate} starting rate`} />
            </div>
            <div className="value-track" aria-hidden="true">
              <span style={{ inlineSize: `${100 * presentPaise / FUTURE_CASH_FLOW_PAISE}%` }} />
            </div>
          </div>
          <div className="value-readout value-readout-fixed">
            <p className="field-label">Payment in one year</p>
            <div className="value-readout-detail">
              <p className="value-secondary">{payment}</p>
              <p className="field-label">Stays fixed</p>
            </div>
            <div className="value-track" aria-hidden="true"><span /></div>
          </div>
        </div>
        <figcaption className="present-value-explanation">
          <p className="present-value-formula">{payment} ÷ {discountFactor} {roundsToPaise ? "≈" : "="} {presentValue}</p>
          <p>A higher rate grows money faster, so a smaller amount today can reach the same payment in a year.</p>
        </figcaption>
      </figure>
      {toggleComparison && (
        <button
          className="button"
          id={COMPARISON_TOGGLE_ID}
          type="button"
          aria-expanded={comparisonOpen}
          aria-controls={comparisonOpen ? COMPARISON_WIDGET_ID : undefined}
          onClick={toggleComparison}
        >
          {comparisonOpen ? "Hide comparison" : "Compare with the starting rate"}
        </button>
      )}
    </WidgetShell>
  );
}

function valueDirection(from: number, to: number) {
  if (to < from) return "loss";
  if (to > from) return "gain";
  return undefined;
}

function ValueDelta({ from, to, suffix }: { from: number; to: number; suffix: string }) {
  const change = to - from;
  if (change === 0) return <p className="delta">No change {suffix}</p>;

  return (
    <p className="delta" data-direction={valueDirection(from, to)}>
      <strong>{change < 0 ? "−" : "+"}{formatRupees(Math.abs(change))}</strong> {suffix}
    </p>
  );
}

function ComparisonWidget({ rateBps }: { rateBps: number }) {
  const { closeComparison } = useWidgetControls();
  const id = useId();
  const payment = formatRupees(FUTURE_CASH_FLOW_PAISE);
  const before = presentValuePaise(FUTURE_CASH_FLOW_PAISE, BASELINE_RATE_BPS);
  const after = presentValuePaise(FUTURE_CASH_FLOW_PAISE, rateBps);

  return (
    <WidgetShell className="comparison-widget" id={COMPARISON_WIDGET_ID} tabIndex={-1} aria-labelledby={`${id}-title`}>
      <header className="widget-header with-action">
        <div>
          <h3 id={`${id}-title`}>Compare discount rates</h3>
          <p>See the present value at the starting rate and the rate you selected.</p>
        </div>
        <button className="button" type="button" onClick={closeComparison}>Close comparison</button>
      </header>
      <table className="comparison-table">
        <caption className="visually-hidden">Starting and selected discount rates</caption>
        <thead>
          <tr>
            <th scope="col">Scenario</th>
            <th scope="col">Starting</th>
            <th scope="col">Selected</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Discount rate</th>
            <td>{formatRate(BASELINE_RATE_BPS)}</td>
            <td>{formatRate(rateBps)}</td>
          </tr>
          <tr className="comparison-result">
            <th scope="row">Present value today</th>
            <td>{formatRupees(before)}</td>
            <td>{formatRupees(after)}</td>
          </tr>
          <tr className="comparison-fixed">
            <th scope="row">Payment in one year <span>Unchanged</span></th>
            <td>{payment}</td>
            <td>{payment}</td>
          </tr>
        </tbody>
      </table>
      <ValueDelta from={before} to={after} suffix="in present value" />
    </WidgetShell>
  );
}
