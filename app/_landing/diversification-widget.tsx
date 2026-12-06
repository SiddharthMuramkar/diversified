"use client";

import { useId, useState } from "react";
import type { TopicLink } from "@/lib/site-nav";
import { formatCorrelation, formatPercent, formatSignedPoints, portfolioVolatilityBps, roundBpsToPercent } from "@/lib/widget-maths";
import { Delta, KeyReadout, LandingWidget, LegendItem, RangeField, WidgetVisual } from "./widget-parts";

// Example assets: fixed, labelled volatilities, so the visitor moves only the two
// inputs that carry the idea (docs/WIDGETS.md §1.3, §5.13).
const VOL_A_BPS = 2000;
const VOL_B_BPS = 1000;
const TOP_BPS = 2000; // top of the chart: the riskier asset
const START_WEIGHT = 50;
const START_CORRELATION = 50;
const WEIGHTS = Array.from({ length: 101 }, (_, weight) => weight);

function volatility(weightAPercent: number, correlationHundredths: number) {
  return portfolioVolatilityBps({ weightAPercent, volABps: VOL_A_BPS, volBBps: VOL_B_BPS, correlationHundredths });
}

// How far down the plot a volatility sits, in percent of its height.
function plotY(bps: number) {
  return 100 - (100 * bps) / TOP_BPS;
}

// Points for an SVG drawn in a 100 × 100 box: x is the share in asset A.
function linePoints(correlationHundredths: number) {
  return WEIGHTS.map((weight) => `${weight},${plotY(volatility(weight, correlationHundredths))}`).join(" ");
}

const IN_STEP = 100; // correlation 1: the two assets always move together
const IN_STEP_POINTS = linePoints(IN_STEP);
const IN_STEP_TEXT = formatCorrelation(IN_STEP);

export default function DiversificationWidget({ topicLink }: { topicLink: TopicLink }) {
  const id = useId();
  const [weight, setWeight] = useState(START_WEIGHT);
  const [correlation, setCorrelation] = useState(START_CORRELATION);
  const mix = volatility(weight, correlation);
  const inStep = volatility(weight, IN_STEP);
  // The three numbers on screen are rounded first and subtracted after, so that
  // "in step − gap = mix" holds as printed in every state.
  const mixShown = roundBpsToPercent(mix, 1);
  const inStepShown = roundBpsToPercent(inStep, 1);
  const gapShown = inStepShown - mixShown;
  const mixText = formatPercent(mixShown, 1);
  const inStepText = formatPercent(inStepShown, 1);
  const gapText = formatSignedPoints(-gapShown, 1);
  const removedText = gapText.replace("−", "");
  const correlationText = formatCorrelation(correlation);
  const split = `${weight}% in A, ${100 - weight}% in B`;
  const oneAsset = weight === 0 ? "B" : weight === 100 ? "A" : undefined;

  function reset() {
    setWeight(START_WEIGHT);
    setCorrelation(START_CORRELATION);
  }

  return (
    <LandingWidget
      titleId={`${id}-title`}
      topicLink={topicLink}
      title="Mixing assets that move differently lowers risk"
      description={<>Split your money between two example assets. Correlation says how closely they move: 1 in step, 0 unrelated, −1 opposite.</>}
      onReset={reset}
    >
      <div className="widget-controls">
        <RangeField
          id={`${id}-weight`}
          label="Share in asset A"
          valueText={`${weight}%`}
          spokenText={split}
          min={0}
          max={100}
          step={5}
          value={weight}
          onChange={(event) => setWeight(event.currentTarget.valueAsNumber)}
        />
        <RangeField
          id={`${id}-correlation`}
          label="Correlation"
          valueText={correlationText}
          min={-100}
          max={100}
          step={10}
          value={correlation}
          onChange={(event) => setCorrelation(event.currentTarget.valueAsNumber)}
        />
      </div>

      <WidgetVisual
        calculation={<>{inStepText} − {removedText} points</>}
        result={<>= {mixText}</>}
        explanation={oneAsset
          ? <>With all the money in {oneAsset} there is nothing to mix, so correlation changes nothing: the swing is {oneAsset}’s own {mixText} a year.</>
          : correlation === IN_STEP
            ? <>At correlation {correlationText}, A and B always move together, so mixing removes no risk: this mix swings {mixText} a year, the weighted average of A and B.</>
            : <>If A and B always moved together, this mix would swing {inStepText} a year. At correlation {correlationText} their ups and downs partly cancel, which removes {gapShown === 0 ? "less than 0.1" : removedText} points of risk.</>}
        assumptions={<>Example assets: A swings {formatPercent(VOL_A_BPS, 0)} a year, B {formatPercent(VOL_B_BPS, 0)}.</>}
      >
        <KeyReadout
          label={<>Volatility of the mix, {weight}/{100 - weight}</>}
          value={mixText}
          forIds={`${id}-weight ${id}-correlation`}
          // A real gap too small to show as a number is still said to be there.
          delta={gapShown !== 0
            ? <Delta amount={gapText} tone="risk">points vs. {inStepText} in step</Delta>
            : oneAsset || correlation === IN_STEP
              ? <Delta>Same as moving in step</Delta>
              : <Delta>Less than 0.1 points vs. {inStepText} in step</Delta>}
        />
        <ul className="widget-legend">
          <LegendItem tone="primary" mark="line">At correlation {correlationText}</LegendItem>
          <LegendItem tone="reference" mark="dash">In step, at correlation {IN_STEP_TEXT}</LegendItem>
        </ul>
        <div
          className="mix-chart"
          role="img"
          aria-label={`Line chart of volatility against the share in asset A. At correlation ${correlationText}, ${split} has ${mixText} volatility, against ${inStepText} at correlation ${IN_STEP_TEXT}, in step.`}
        >
          <div className="mix-y" aria-hidden="true">
            <span style={{ insetBlockStart: "0%" }}>{formatPercent(TOP_BPS, 0)}</span>
            <span style={{ insetBlockStart: "50%" }}>{formatPercent(TOP_BPS / 2, 0)}</span>
            <span style={{ insetBlockStart: "100%" }}>0%</span>
          </div>
          <div className="mix-plot">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              {/* The dashed line is painted last: at correlation 1 the two lines are one, and its dashes still show over the solid line. */}
              <polyline className="mix-line" data-tone="primary" points={linePoints(correlation)} />
              <polyline className="mix-line" data-tone="reference" points={IN_STEP_POINTS} />
            </svg>
            <span className="mix-guide" style={{ insetInlineStart: `${weight}%` }} />
            {/* The risk the mix removes: from the in-step line down to the marker. */}
            <span className="mix-gap" style={{ insetInlineStart: `${weight}%`, insetBlockStart: `${plotY(inStep)}%`, blockSize: `${plotY(mix) - plotY(inStep)}%` }} />
            <span className="mix-marker" style={{ insetInlineStart: `${weight}%`, insetBlockStart: `${plotY(mix)}%` }} />
          </div>
          <div className="widget-axis mix-x" aria-hidden="true">
            <span>All in B</span>
            <span>50/50</span>
            <span>All in A</span>
          </div>
        </div>
      </WidgetVisual>
    </LandingWidget>
  );
}
