import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { TopicLink } from "@/lib/site-nav";
import WidgetShell, { WidgetTopic, rangeProgressStyle } from "../widget-shell";

// Pieces shared by the four landing Widgets (docs/WIDGETS.md §2 to §5 and §14). They hold
// no state and import no catalogue copy, so client Widgets can use them freely.
//
// The classes are the shared Widget ones (under "The Widget shell" in
// app/globals.css), so a landing Widget is drawn by the rules that draw a Lesson's
// Widget (app/widgets.tsx): header, controls, then one visual panel with its
// explanation. Only `landing-widget` is the landing page's own.

export type Tone = "primary" | "reference" | "gain" | "loss" | "risk";

// The Widget shell with its header: the Topic and a reset on one row, the claim, then
// the set-up. The shell is a size container named `widget`, so everything inside lays
// out by the Widget's own width.
export function LandingWidget({
  titleId,
  topicLink,
  title,
  description,
  onReset,
  children,
}: {
  titleId: string;
  topicLink: TopicLink;
  title: string;
  description: ReactNode;
  onReset: () => void;
  children: ReactNode;
}) {
  return (
    <WidgetShell className="landing-widget" aria-labelledby={titleId}>
      <header className="widget-header">
        <div className="widget-header-row">
          <WidgetTopic topicLink={topicLink} />
          <button type="button" className="button quiet" aria-label="Reset to starting values" onClick={onReset}>Reset</button>
        </div>
        <h3 id={titleId}>{title}</h3>
        <p>{description}</p>
      </header>
      {children}
    </WidgetShell>
  );
}

// A native slider with a real label, its live value on the right of the label,
// and the same value spoken through aria-valuetext.
export function RangeField({
  id,
  label,
  valueText,
  spokenText,
  style,
  ...input
}: {
  id: string;
  label: string;
  valueText: string;
  spokenText?: string;
} & Omit<ComponentPropsWithoutRef<"input">, "id" | "type">) {
  return (
    <div className="range-field">
      <label className="field-label field-label-row" htmlFor={id}>
        <span>{label}</span>
        <span className="field-value" aria-hidden="true">{valueText}</span>
      </label>
      <input
        id={id}
        type="range"
        aria-valuetext={spokenText ?? valueText}
        style={rangeProgressStyle(input.value, input.min, input.max, style)}
        {...input}
      />
    </div>
  );
}

// The tinted panel that holds the Widget's answer: the readout and chart, then the
// calculation that produced them, what it means in a sentence, and the assumptions.
// The explanation sits under the chart, and beside it once the Widget is wide enough.
// With `stacked` it stays under the chart at every width: for a visual that reads
// across the panel's full width and is short, such as two value tracks.
//
// The formula is written in two parts, the calculation and its result ("= ₹91,667").
// When it cannot fit on one line it breaks between them, before the equals sign.
export function WidgetVisual({
  calculation,
  result,
  explanation,
  assumptions,
  stacked,
  children,
}: {
  calculation: ReactNode;
  result: ReactNode;
  explanation: ReactNode;
  assumptions: ReactNode;
  stacked?: boolean;
  children: ReactNode;
}) {
  return (
    <figure className={stacked ? "widget-visual widget-visual-stacked" : "widget-visual"}>
      <div className="widget-visual-main">{children}</div>
      <figcaption className="widget-explanation">
        <p className="widget-formula"><span>{calculation}</span> <span>{result}</span></p>
        <p>{explanation}</p>
        <p className="widget-assumptions">{assumptions}</p>
      </figcaption>
    </figure>
  );
}

// The one key number of a Widget, under its label. It is an <output> tied to the
// controls that drive it, so a screen reader hears the result and not only the
// slider's value. `delta` is the signed change that goes with the number, and
// `children` a value track under both. `direction` colours the change and the
// track once the number has moved from its start.
export function KeyReadout({
  label,
  value,
  forIds,
  direction,
  delta,
  children,
}: {
  label: ReactNode;
  value: string;
  forIds: string;
  direction?: "gain" | "loss";
  delta?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="value-readout" data-direction={direction}>
      <p className="field-label">{label}</p>
      <div className="value-readout-detail">
        <output className="key-number" htmlFor={forIds}>{value}</output>
        {delta}
      </div>
      {children}
    </div>
  );
}

// A second value, shown smaller than the key number, with a note beside it. With
// `fixed` it is a value the learner does not move, and its track takes the
// reference colour.
export function SecondaryReadout({
  label,
  value,
  note,
  fixed,
  children,
}: {
  label: ReactNode;
  value: string;
  note: ReactNode;
  fixed?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={fixed ? "value-readout value-readout-fixed" : "value-readout"}>
      <p className="field-label">{label}</p>
      <div className="value-readout-detail">
        <p className="value-secondary">{value}</p>
        <p className="field-label">{note}</p>
      </div>
      {children}
    </div>
  );
}

// The signed change beside a key number: the amount, then what it is measured
// against. The amount takes `tone`, or the direction of the readout it sits in.
// A change of nothing is said in words, with no amount and so no colour.
export function Delta({ amount, tone, children }: { amount?: string; tone?: Tone; children: ReactNode }) {
  if (!amount) return <p className="delta">{children}</p>;
  return (
    <p className="delta" data-tone={tone}>
      <strong>{amount}</strong> {children}
    </p>
  );
}

// One row of a chart's key: the mark as the chart draws it, its name and, when the
// chart does not print it, its value.
export function LegendItem({
  tone,
  mark,
  value,
  children,
}: {
  tone: Tone;
  mark?: "line" | "dash";
  value?: string;
  children: ReactNode;
}) {
  return (
    <li>
      <span className="widget-swatch" data-tone={tone} data-mark={mark} aria-hidden="true" />
      <span>{children}</span>
      {value && <span className="widget-legend-value">{value}</span>}
    </li>
  );
}
