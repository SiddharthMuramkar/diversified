"use client";

import { useId, useState } from "react";
import type { TopicLink } from "@/lib/site-nav";
import { bpsToPercent, formatPercent, formatRupees0, interestForBps, percentToBps } from "@/lib/widget-maths";
import { KeyReadout, LandingWidget, RangeField, SecondaryReadout, WidgetVisual } from "./widget-parts";

const LOAN_RUPEES = 50_00_000;
const START_BPS = 25;
const MAX_BPS = 100;
const SQUARES = Array.from({ length: MAX_BPS }, (_, index) => index);

export default function BasisPointsWidget({ topicLink }: { topicLink: TopicLink }) {
  const id = useId();
  const [bps, setBps] = useState(START_BPS);
  // The percent field keeps what the visitor typed while it is invalid, and the
  // last valid change stays on screen until they fix it.
  const [percentDraft, setPercentDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const percent = formatPercent(bps, 2);
  const loan = formatRupees0(LOAN_RUPEES);
  const interest = formatRupees0(interestForBps(LOAN_RUPEES, bps));
  const bpsText = `${bps} ${bps === 1 ? "basis point" : "basis points"}`;
  const unit = bps === 1 ? "bp" : "bps";

  function slide(next: number) {
    setPercentDraft(null);
    setInvalid(false);
    setBps(next);
  }

  function typePercent(text: string) {
    setPercentDraft(text);
    const typed = text.trim();
    // An empty field, or one that ends at the decimal point, is a number still
    // being typed, not an error. Leaving the field puts the current value back.
    if (typed === "" || /^\d*\.$/.test(typed)) {
      setInvalid(false);
      return;
    }
    const wellFormed = /^(?:\d+|\d*\.\d{1,2})$/.test(typed);
    const next = wellFormed ? percentToBps(Number(typed)) : NaN;
    const valid = Number.isInteger(next) && next >= 0 && next <= MAX_BPS;
    setInvalid(!valid);
    if (valid) setBps(next);
  }

  return (
    <LandingWidget
      titleId={`${id}-title`}
      topicLink={topicLink}
      title="A basis point is a hundredth of a percent"
      description={<>Rate changes are quoted in basis points, or bps. Move the change, or type it in percent, and see what it costs on a loan.</>}
      onReset={() => slide(START_BPS)}
    >
      <div className="rate-fields">
        <RangeField
          id={`${id}-bps`}
          label="Rate change"
          valueText={`${bps} ${unit}`}
          spokenText={bpsText}
          min={0}
          max={MAX_BPS}
          step={1}
          value={bps}
          onChange={(event) => slide(event.currentTarget.valueAsNumber)}
        />
        <div>
          <label className="field-label" htmlFor={`${id}-percent`}>In percent</label>
          <input
            className="text-input"
            id={`${id}-percent`}
            inputMode="decimal"
            autoComplete="off"
            value={percentDraft ?? String(bpsToPercent(bps))}
            onChange={(event) => typePercent(event.currentTarget.value)}
            onBlur={() => { if (!invalid) setPercentDraft(null); }}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
          />
        </div>
        {/* Always in the page, so that a screen reader hears the message when its text arrives. */}
        <p id={`${id}-error`} className={invalid ? "field-error" : "visually-hidden"} role="status">
          {invalid && <>Enter 0 to 1, with up to two decimals. Showing {bps} {unit} for now.</>}
        </p>
      </div>

      <WidgetVisual
        calculation={<>{bps} {unit} ÷ 100</>}
        result={<>= {percent}</>}
        explanation={bps === 0
          ? <>Each square is 1 basis point, and all 100 make 1%. With no change in the rate, the interest on the loan stays as it was.</>
          : <>Each square is 1 basis point, and all 100 make 1%. {percent} of {loan} is {interest} more interest a year.</>}
        assumptions="Example home loan, one year of interest on the full amount, before any repayment."
      >
        <div className="bps-layout">
          <div className="widget-readouts">
            <KeyReadout label={`${bps} ${unit} is`} value={percent} forIds={`${id}-bps ${id}-percent`} />
            <SecondaryReadout label="Extra interest a year" value={interest} note={<>on a {loan} loan</>} />
          </div>
          <div className="bps-grid" role="img" aria-label={`${bps} of 100 squares filled. Each square is 1 basis point.`}>
            {SQUARES.map((square) => <span key={square} className="bps-square" data-filled={square < bps || undefined} />)}
          </div>
        </div>
      </WidgetVisual>
    </LandingWidget>
  );
}
