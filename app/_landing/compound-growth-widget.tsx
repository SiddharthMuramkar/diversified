"use client";

import { useId, useState } from "react";
import type { TopicLink } from "@/lib/site-nav";
import {
  compoundGrowth, formatGrowthFactor, formatPercent, formatRupees0, formatSignedRupees0, growthBands, growthOnGrowth, isWholeNumber,
  simpleGrowth,
} from "@/lib/widget-maths";
import { Delta, KeyReadout, LandingWidget, LegendItem, RangeField, WidgetVisual } from "./widget-parts";

const PRINCIPAL_RUPEES = 1_00_000;
const START_RATE_BPS = 800;
const START_YEARS = 10;

export default function CompoundGrowthWidget({ topicLink }: { topicLink: TopicLink }) {
  const id = useId();
  const [rateBps, setRateBps] = useState(START_RATE_BPS);
  const [years, setYears] = useState(START_YEARS);
  const amount = compoundGrowth(PRINCIPAL_RUPEES, rateBps, years);
  const onSum = simpleGrowth(PRINCIPAL_RUPEES, rateBps, years);
  const onGrowth = growthOnGrowth(PRINCIPAL_RUPEES, rateBps, years);
  const principal = formatRupees0(PRINCIPAL_RUPEES);
  const final = formatRupees0(amount);
  const rate = formatPercent(rateBps, 0);
  const yearsText = `${years} ${years === 1 ? "year" : "years"}`;
  // One bar for today and one for the end of each year, scaled to the last bar and
  // always as tall as its value. Each is split into what was put in, growth on that
  // sum, and growth on earlier growth; `growthBands` folds a band too thin to draw
  // into the one under it.
  const bars = Array.from({ length: years + 1 }, (_, year) => growthBands(PRINCIPAL_RUPEES, rateBps, year, years));

  function reset() {
    setRateBps(START_RATE_BPS);
    setYears(START_YEARS);
  }

  return (
    <LandingWidget
      titleId={`${id}-title`}
      topicLink={topicLink}
      title="Growth earns growth, and it snowballs"
      description={<>Put {principal} away and let it grow. Each year’s growth is added to the pot, so the next year grows on a bigger amount.</>}
      onReset={reset}
    >
      <div className="widget-controls">
        <RangeField
          id={`${id}-rate`}
          label="Yearly growth"
          valueText={rate}
          spokenText={`${rate} a year`}
          min={0}
          max={1500}
          step={100}
          value={rateBps}
          onChange={(event) => setRateBps(event.currentTarget.valueAsNumber)}
        />
        <RangeField
          id={`${id}-years`}
          label="Years"
          valueText={String(years)}
          spokenText={yearsText}
          min={1}
          max={30}
          step={1}
          value={years}
          onChange={(event) => setYears(event.currentTarget.valueAsNumber)}
        />
      </div>

      <WidgetVisual
        calculation={<>
          {principal} × {formatGrowthFactor(rateBps)}<sup aria-hidden="true">{years}</sup>
          <span className="visually-hidden"> to the power of {years}</span>
        </>}
        result={<>{isWholeNumber(amount) ? "=" : "≈"} {final}</>}
        explanation={rateBps === 0
          ? <>At {rate} nothing is added, so the pot stays at {principal} however long you wait.</>
          : years === 1
            ? <>The first year adds {rate} of the {principal} you put in. From the second year, growth earns growth too.</>
            : <>Each year adds {rate} of the whole pot, so growth earns growth too: {formatRupees0(onGrowth)} of it so far, and that share rises the longer you wait.</>}
        assumptions="Example amount, growth added once a year, before tax and fees."
      >
        <KeyReadout
          label={`After ${yearsText}`}
          value={final}
          forIds={`${id}-rate ${id}-years`}
          delta={rateBps === 0 ? <Delta>No growth</Delta> : <Delta amount={formatSignedRupees0(amount - PRINCIPAL_RUPEES)} tone="gain">growth</Delta>}
        />
        <ul className="widget-legend">
          <LegendItem tone="reference" value={principal}>What you put in</LegendItem>
          <LegendItem tone="gain" value={formatSignedRupees0(onSum)}>Growth on that sum</LegendItem>
          <LegendItem tone="primary" value={formatSignedRupees0(onGrowth)}>Growth on earlier growth</LegendItem>
        </ul>
        <div className="widget-chart">
          <div className="growth-bars" role="img" aria-label={`Stacked bar chart, one bar a year: ${principal} today grows to ${final} after ${yearsText} at ${rate} a year.`}>
            {bars.map((bar, year) => (
              <span key={year} className="growth-bar" style={{ blockSize: `${(100 * bar.total) / amount}%` }}>
                <span data-tone="reference" style={{ blockSize: `${(100 * bar.base) / bar.total}%` }} />
                {bar.onSum > 0 && <span data-tone="gain" style={{ blockSize: `${(100 * bar.onSum) / bar.total}%` }} />}
                {bar.onGrowth > 0 && <span data-tone="primary" style={{ blockSize: `${(100 * bar.onGrowth) / bar.total}%` }} />}
              </span>
            ))}
          </div>
          <div className="widget-axis" aria-hidden="true">
            <span>Today</span>
            <span>Year {years}</span>
          </div>
        </div>
      </WidgetVisual>
    </LandingWidget>
  );
}
