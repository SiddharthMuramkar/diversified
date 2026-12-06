"use client";

import { useId, useState } from "react";
import type { TopicLink } from "@/lib/site-nav";
import {
  changeInWholeRupees, formatGrowthFactor, formatPercent, formatRupees0, formatSignedRupees0, isWholeNumber, presentValuePaise,
} from "@/lib/widget-maths";
import { Delta, KeyReadout, LandingWidget, RangeField, SecondaryReadout, WidgetVisual } from "./widget-parts";

// Same maths as Topic 2 · Lesson 2, at a size that reads as real money.
const PAYMENT_PAISE = 1_10_00_000; // ₹1,10,000, due in one year
const START_RATE_BPS = 1000;
const RATE_MAX_BPS = 3000;
const RATE_STEP_BPS = 100;

export default function PresentValueWidget({ topicLink }: { topicLink: TopicLink }) {
  const id = useId();
  const [rateBps, setRateBps] = useState(START_RATE_BPS);
  const todayPaise = presentValuePaise(PAYMENT_PAISE, rateBps);
  // The change between today's value and the starting one, as both are shown.
  const changeRupees = changeInWholeRupees(presentValuePaise(PAYMENT_PAISE, START_RATE_BPS) / 100, todayPaise / 100);
  const payment = formatRupees0(PAYMENT_PAISE / 100);
  const today = formatRupees0(todayPaise / 100);
  const rate = formatPercent(rateBps, 0);
  const change = formatSignedRupees0(changeRupees);
  const against = `vs. the ${formatPercent(START_RATE_BPS, 0)} starting rate`;
  // "=" only when the division comes out at a whole rupee, as it does at 10%.
  const exact = isWholeNumber((PAYMENT_PAISE / 100) * 10_000 / (10_000 + rateBps));

  return (
    <LandingWidget
      titleId={`${id}-title`}
      topicLink={topicLink}
      title="A higher rate makes future money worth less"
      description={<>Someone promises you {payment} in one year. Move the discount rate to see what that promise is worth today.</>}
      onReset={() => setRateBps(START_RATE_BPS)}
    >
      <div className="widget-controls">
        <RangeField
          id={`${id}-rate`}
          label="Discount rate"
          valueText={rate}
          spokenText={`${rate} a year`}
          min={0}
          max={RATE_MAX_BPS}
          step={RATE_STEP_BPS}
          value={rateBps}
          onChange={(event) => setRateBps(event.currentTarget.valueAsNumber)}
        />
      </div>

      <WidgetVisual
        stacked
        calculation={<>{payment} ÷ {formatGrowthFactor(rateBps)}</>}
        result={<>{exact ? "=" : "≈"} {today}</>}
        explanation={rateBps === 0
          ? <>At {rate}, money does not grow, so the promise is worth its full {payment} today.</>
          : <>At {rate}, {today} today grows to {payment} in a year, so that is what the promise is worth now.</>}
        assumptions="Example payment, due in exactly one year."
      >
        {/* Both values sit beside their tracks as text, so the tracks are hidden from screen readers. */}
        <KeyReadout
          label="Worth today"
          value={today}
          forIds={`${id}-rate`}
          direction={changeRupees < 0 ? "loss" : changeRupees > 0 ? "gain" : undefined}
          delta={changeRupees === 0 ? <Delta>No change {against}</Delta> : <Delta amount={change}>{against}</Delta>}
        >
          <div className="value-track" aria-hidden="true">
            <span style={{ inlineSize: `${(100 * todayPaise) / PAYMENT_PAISE}%` }} />
          </div>
        </KeyReadout>
        <SecondaryReadout label="Payment in one year" value={payment} note="Stays fixed" fixed>
          <div className="value-track" aria-hidden="true"><span /></div>
        </SecondaryReadout>
      </WidgetVisual>
    </LandingWidget>
  );
}
