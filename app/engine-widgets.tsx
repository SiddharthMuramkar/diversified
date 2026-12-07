"use client";

import { defineCatalog, type Spec } from "@json-render/core";
import { defineRegistry, JSONUIProvider, Renderer } from "@json-render/react";
import { schema } from "@json-render/react/schema";
import { createContext, useContext, useId, type ReactNode } from "react";
import { cast } from "@/lib/accounting/cast";
import { getCastProfit } from "@/lib/accounting/profit-cast";
import { kiranProfitLadder } from "@/lib/accounting/profit-ladder";
import { kiranBakes } from "@/lib/kiran-bakes";
import {
  accountsAt, contractByPeriod, financedOven, flourByPeriod, recordCafeSale, saleByPeriod, spreadOvenCost, statementEffects,
} from "@/lib/accounting/widget-maths";
import { balanceWidget, capitalReturnWidget, carryingDebtWidget, cashBridgeWidget, cashUsesWidget, companyAssetsWidget, companyLiabilitiesWidget, costSpreaderWidget, eventWidget, periodBarsWidget, profitLadderWidget, ratioBuilderWidget, misleadingNumbersWidget, saleWidget, statements, timelineWidget,
  type BalanceWidget, type CapitalReturnWidget, type CarryingDebtWidget, type CashBridgeWidget, type CashUsesWidget, type CompanyAssetsWidget, type CompanyLiabilitiesWidget, type CostSpreaderWidget, type EngineWidget, type EventWidget, type PeriodBarsWidget, type ProfitLadderWidget,
  type RatioBuilderWidget, type MisleadingNumbersWidget, type SaleWidget, type TimelineWidget, type WidgetInputs,
} from "@/lib/lesson-engine";
import { formatRupees } from "@/lib/lesson";
import type { TopicLink } from "@/lib/site-nav";
import { ExactRange, WidgetResult, WidgetSelect, type ComparisonWidth } from "./accounting-widget-parts";
import CapitalReturn from "./capital-return-widget";
import CarryingDebt from "./carrying-debt-widget";
import MisleadingNumbers from "./misleading-numbers-widget";
import CashBridge from "./cash-bridge-widget";
import CashUses from "./cash-uses-widget";
import CompanyAssets from "./company-assets-widget";
import CompanyLiabilities from "./company-liabilities-widget";
import RatioBuilder from "./ratio-builder-widget";
import Waterfall from "./waterfall";
import WidgetShell, { WidgetTopic, rangeProgressStyle } from "./widget-shell";

const rupees = (value: number) => formatRupees(value * 100);
const signedRupees = (value: number) => value > 0 ? `+${rupees(value)}` : rupees(value);
const displayDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dateLabel = (date: string) => displayDate.format(new Date(date));
const percent = (value: number) => `${value}%`;

type Controls = { inputs: WidgetInputs; onChange: (inputs: WidgetInputs) => void; disabled: boolean; comparisonWidth?: ComparisonWidth };
const WidgetControls = createContext<Controls | null>(null);

function useControls() {
  const value = useContext(WidgetControls);
  if (!value) throw new Error("Widget controls are unavailable.");
  return value;
}

const catalog = defineCatalog(schema, {
  components: {
    MisleadingNumbers: { props: misleadingNumbersWidget, description: "Compare taxes and alternative analytical treatments of staff pay, leases and research." },
    CarryingDebt: { props: carryingDebtWidget, description: "Compare borrowing with funding, yearly earnings, interest and the short-term cushion." },
    CapitalReturn: { props: capitalReturnWidget, description: "Relate the bakery’s profit and sales to closing book capital, then compare the sourced Cast." },
    RatioBuilder: { props: ratioBuilderWidget, description: "Build a ratio from live operands and compare the recorded Cast on a matching basis." },
    CashUses: { props: cashUsesWidget, description: "Trace investment spending, borrowing, owner payouts and cash left after reinvestment." },
    CashBridge: { props: cashBridgeWidget, description: "Trace cash flows from opening cash or recorded profit. Explore the effect of customer and supplier payments, stock and growth." },
    CompanyAssets: { props: companyAssetsWidget, description: "Explore the bakery’s assets and the corresponding balance sheet lines in the Cast." },
    CompanyLiabilities: { props: companyLiabilitiesWidget, description: "Sort dues, adjust a loan term and explore changes in recorded equity with corresponding Cast figures." },
    AccountsTimeline: { props: timelineWidget, description: "View the bakery’s recorded events and totals on a date." },
    BalanceStack: { props: balanceWidget, description: "See how a loan and the owner’s contribution fund a fixed asset." },
    EventSorter: { props: eventWidget, description: "See the statements affected by a transaction." },
    CafeSale: { props: saleWidget, description: "Change a sale and see the corresponding profit, cash and receivable." },
    PeriodBars: { props: periodBarsWidget, description: "Compare what counts in the accounts with when cash moves." },
    ProfitLadder: { props: profitLadderWidget, description: "Trace a change through the bakery’s profit and read the corresponding lines in a Cast company’s accounts." },
    CostSpreader: { props: costSpreaderWidget, description: "Spread one purchase price across the years an asset is used." },
  },
  actions: {},
});

const { registry } = defineRegistry(catalog, {
  components: {
    MisleadingNumbers: ({ props }) => <MisleadingNumbersFromControls widget={props} />,
    CarryingDebt: ({ props }) => <CarryingDebtFromControls widget={props} />,
    CapitalReturn: ({ props }) => <CapitalReturnFromControls widget={props} />,
    RatioBuilder: ({ props }) => <RatioBuilderFromControls widget={props} />,
    CashUses: ({ props }) => <CashUsesFromControls widget={props} />,
    CashBridge: ({ props }) => <CashBridgeFromControls widget={props} />,
    CompanyAssets: ({ props }) => <CompanyAssetsFromControls widget={props} />,
    CompanyLiabilities: ({ props }) => <CompanyLiabilitiesFromControls widget={props} />,
    AccountsTimeline: ({ props }) => <AccountsTimeline widget={props} />,
    BalanceStack: ({ props }) => <BalanceStack widget={props} />,
    EventSorter: ({ props }) => <EventSorter widget={props} />,
    CafeSale: ({ props }) => <CafeSale widget={props} />,
    PeriodBars: ({ props }) => <PeriodBars widget={props} />,
    ProfitLadder: ({ props }) => <ProfitLadder widget={props} />,
    CostSpreader: ({ props }) => <CostSpreader widget={props} />,
  },
});

const widgetKind = {
  timeline: "AccountsTimeline",
  "ratio-builder": "RatioBuilder",
  "capital-return": "CapitalReturn",
  "carrying-debt": "CarryingDebt",
  "misleading-numbers": "MisleadingNumbers",
  "cash-bridge": "CashBridge",
  "cash-uses": "CashUses",
  "company-assets": "CompanyAssets",
  "company-liabilities": "CompanyLiabilities",
  "balance-stack": "BalanceStack",
  "event-sorter": "EventSorter",
  "statement-table": "CafeSale",
  "period-bars": "PeriodBars",
  "cost-spreader": "CostSpreader",
  "profit-ladder": "ProfitLadder",
} satisfies Record<EngineWidget["kind"], string>;

export default function EngineWidgetView({ widget, topicLink, children, ...controls }: Controls & {
  widget: EngineWidget;
  topicLink: TopicLink;
  children?: ReactNode;
}) {
  const id = useId();
  const spec: Spec = {
    root: "widget",
    elements: { widget: { type: widgetKind[widget.kind], props: widget, children: [] } },
  };

  return (
    <WidgetShell aria-labelledby={id}>
      <header className="widget-header">
        <div className="widget-header-row"><WidgetTopic topicLink={topicLink} /></div>
        <h3 id={id}>{widget.title}</h3>
        <p>{widget.setup}</p>
      </header>
      <WidgetControls.Provider value={controls}>
        <JSONUIProvider registry={registry}><Renderer spec={spec} registry={registry} /></JSONUIProvider>
      </WidgetControls.Provider>
      {children}
    </WidgetShell>
  );
}

function MisleadingNumbersFromControls({ widget }: { widget: MisleadingNumbersWidget }) {
  const controls = useControls();
  return <MisleadingNumbers widget={widget} {...controls} />;
}

function CarryingDebtFromControls({ widget }: { widget: CarryingDebtWidget }) {
  const controls = useControls();
  return <CarryingDebt widget={widget} {...controls} />;
}

function CapitalReturnFromControls({ widget }: { widget: CapitalReturnWidget }) {
  const controls = useControls();
  return <CapitalReturn widget={widget} {...controls} />;
}

function RatioBuilderFromControls({ widget }: { widget: RatioBuilderWidget }) {
  const controls = useControls();
  return <RatioBuilder widget={widget} {...controls} />;
}

function CashUsesFromControls({ widget }: { widget: CashUsesWidget }) {
  const controls = useControls();
  return <CashUses widget={widget} {...controls} />;
}

function CashBridgeFromControls({ widget }: { widget: CashBridgeWidget }) {
  const controls = useControls();
  return <CashBridge widget={widget} {...controls} />;
}

function CompanyAssetsFromControls({ widget }: { widget: CompanyAssetsWidget }) {
  const controls = useControls();
  return <CompanyAssets widget={widget} {...controls} />;
}

function CompanyLiabilitiesFromControls({ widget }: { widget: CompanyLiabilitiesWidget }) {
  const controls = useControls();
  return <CompanyLiabilities widget={widget} {...controls} />;
}

function AccountsTimeline({ widget }: { widget: TimelineWidget }) {
  const { inputs, onChange, disabled } = useControls();
  const id = useId();
  const cursor = Number(inputs.date);
  const dates = [widget.openingDate, ...widget.events.map(({ date }) => date)];
  const date = dates[cursor];
  const recorded = widget.events.slice(0, cursor);
  const lastEvent = recorded.at(-1);
  const { cash, sales } = accountsAt(widget.openingCash, widget.events, cursor);
  let balance = widget.openingCash;
  let highestCash = balance;
  for (const event of widget.events) {
    balance += event.cash;
    highestCash = Math.max(highestCash, balance);
  }

  return (
    <>
      <div className="rate-fields accounting-controls">
        <div className="range-field">
          <div className="accounting-control-label field-label">
            <label htmlFor={id}>Accounts as of</label><span aria-hidden="true">{dateLabel(date)}</span>
          </div>
          <input type="range" id={id} min={0} max={dates.length - 1} step={1} value={cursor}
            style={rangeProgressStyle(cursor, 0, dates.length - 1)}
            aria-valuetext={dateLabel(date)} disabled={disabled} onChange={(event) => onChange({ date: event.currentTarget.valueAsNumber })} />
        </div>
        <div>
          <label className="field-label" htmlFor={`${id}-date`}>Choose a date</label>
          <select className="text-input" id={`${id}-date`} value={cursor} disabled={disabled}
            onChange={(event) => onChange({ date: Number(event.currentTarget.value) })}>
            {dates.map((value, index) => <option key={value} value={index}>{dateLabel(value)}</option>)}
          </select>
        </div>
      </div>
      <WidgetResult label="Sales recorded to date" result={rupees(sales)}
        explanation={<p>
          {lastEvent ? `By ${dateLabel(date)}, the books include ${recorded.length} dated ${recorded.length === 1 ? "entry" : "entries"}. ` : "The year opens with cash from before this year. "}
          Opening cash stays at {rupees(widget.openingCash)}. Later events enter the totals only when the date reaches them.
        </p>}>
        <dl className="accounting-rows">
          <div data-tone="reference">
            <dt>Opening cash</dt><dd>{rupees(widget.openingCash)}</dd>
            <span className="accounting-cash-track" aria-hidden="true"><span style={{ width: percent(100 * widget.openingCash / highestCash) }} /></span>
          </div>
          <div data-tone="primary">
            <dt>Cash on this date</dt><dd>{rupees(cash)}</dd>
            <span className="accounting-cash-track" aria-hidden="true"><span style={{ width: percent(100 * cash / highestCash) }} /></span>
          </div>
        </dl>
        {lastEvent && (
          <div className="accounting-event">
            <p className="field-label">Latest recorded entry · <time dateTime={lastEvent.date}>{dateLabel(lastEvent.date)}</time></p>
            <p>{lastEvent.label}</p>
            <p data-tone={lastEvent.cash < 0 ? "loss" : lastEvent.cash > 0 ? "gain" : undefined}>
              {signedRupees(lastEvent.cash)} cash
            </p>
          </div>
        )}
      </WidgetResult>
    </>
  );
}

function BalanceStack({ widget }: { widget: BalanceWidget }) {
  const { inputs, onChange, disabled } = useControls();
  const amount = Number(inputs.loan);
  const { assets, liabilities, equity } = financedOven(widget.cost, amount);

  return (
    <>
      <ExactRange label="Loan for the oven" exactLabel="Loan (₹)" range={widget.loan} value={amount} format={rupees}
        onChange={(loan) => onChange({ loan })} disabled={disabled} />
      <WidgetResult label="Funded by the bakery" result={rupees(equity)}
        explanation={<>
          <p className="present-value-formula">{rupees(assets)} − {rupees(liabilities)} = {rupees(equity)}</p>
          <p>The oven stays at {rupees(assets)}. Borrowing {rupees(liabilities)} leaves {rupees(equity)} for the bakery to fund. This splits the oven’s price between the bank and the bakery.</p>
        </>}>
        <div className="accounting-balance-bars" aria-hidden="true">
          <div className="accounting-segments"><span data-tone="reference" style={{ flexGrow: 1 }} /></div>
          <div className="accounting-segments">
            {liabilities > 0 && <span data-tone="primary" style={{ flexGrow: liabilities }} />}
            {equity > 0 && <span data-tone="neutral" style={{ flexGrow: equity }} />}
          </div>
        </div>
        <dl className="accounting-rows">
          <div data-tone="reference"><dt>Oven (asset)</dt><dd>{rupees(assets)}</dd></div>
          <div data-tone="primary"><dt>Loan (liability)</dt><dd>{rupees(liabilities)}</dd></div>
          <div data-tone="neutral"><dt>Bakery’s own funding</dt><dd>{rupees(equity)}</dd></div>
        </dl>
      </WidgetResult>
    </>
  );
}

function EventSorter({ widget }: { widget: EventWidget }) {
  const { inputs, onChange, disabled } = useControls();
  const group = useId();
  const selected = widget.events.find(({ id }) => id === inputs.event);
  if (!selected) return null;
  const changed = statementEffects(selected.effects);

  return (
    <>
      <fieldset className="accounting-event-choices" disabled={disabled}>
        <legend className="field-label">Choose a bakery event</legend>
        {widget.events.map((event) => (
          <label className="answer-option" key={event.id}>
            <input type="radio" name={group} value={event.id} checked={event.id === selected.id}
              onChange={() => onChange({ event: event.id })} />
            <span>{event.label} · {rupees(event.amount)}</span>
          </label>
        ))}
      </fieldset>
      <WidgetResult label="Statements affected" result={changed.length} explanation={<p>{selected.explanation}</p>}>
        <dl className="accounting-rows accounting-statement-effects">
          {statements.map((statement) => (
            <div key={statement} data-tone={selected.effects[statement] ? "primary" : "reference"}>
              <dt>{statement}</dt><dd>{selected.effects[statement] ?? "No change"}</dd>
            </div>
          ))}
        </dl>
      </WidgetResult>
    </>
  );
}

function CafeSale({ widget }: { widget: SaleWidget }) {
  const { inputs, onChange, disabled } = useControls();
  const sale = Number(inputs.sale);
  const paid = Number(inputs.paid);
  const { profit, receivables, cash } = recordCafeSale(sale, paid, widget.cost);

  return (
    <>
      <div className="accounting-control-grid">
        <ExactRange label="Café invoice" exactLabel="Invoice (₹)" range={widget.sale} value={sale} format={rupees}
          onChange={(value) => onChange({ sale: value, paid })} disabled={disabled} />
        <ExactRange label="Paid on delivery" exactLabel="Paid (%)" range={widget.paid} value={paid} format={percent}
          onChange={(value) => onChange({ sale, paid: value })} disabled={disabled} />
      </div>
      <WidgetResult label="Profit from this sale" result={signedRupees(profit)}
        explanation={<>
          <p className="present-value-formula">{rupees(sale)} − {rupees(widget.cost)} = {rupees(profit)}</p>
          <p>Ingredients stay at {rupees(widget.cost)}. The café pays {paid}% now, so {rupees(cash)} goes into cash and {rupees(receivables)} remains due. The full invoice counts as sales on delivery.</p>
        </>}>
        <table className="accounting-table">
          <caption>What each statement records</caption>
          <tbody>
            <tr><th scope="row">Income statement <span>Profit</span></th><td>{signedRupees(profit)}</td></tr>
            <tr><th scope="row">Balance sheet <span>Unpaid café bill</span></th><td>{signedRupees(receivables)}</td></tr>
            <tr><th scope="row">Cash flow statement <span>Cash received</span></th><td>{signedRupees(cash)}</td></tr>
          </tbody>
        </table>
      </WidgetResult>
    </>
  );
}

type PeriodMark = {
  amount: number;
  tone: "primary" | "reference" | "loss";
};
type Period = { label: string; marks: readonly PeriodMark[] };

function PeriodPlot({ top, periods }: { top: number; periods: readonly Period[] }) {
  const signed = periods.some(({ marks }) => marks.some(({ amount }) => amount < 0));
  const magnitude = 10 ** Math.floor(Math.log10(top));
  const scale = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((tick) => tick >= top) ?? top;

  return (
    <div aria-hidden="true">
      <p className="accounting-period-scale">
        {signed ? `Chart scale ${rupees(-scale)} to ${rupees(scale)}` : `Top of chart ${rupees(scale)}`}
      </p>
      <div className="accounting-period-plot" data-signed={signed} data-dense={periods.length > 6}>
        {periods.map(({ label, marks }) => (
          <div className="accounting-period-column" key={label}>
            <div className="accounting-period-band">
              {marks.map(({ amount, tone }) => (
                <span key={tone} data-tone={tone} style={{ blockSize: percent(100 * Math.max(0, amount) / scale) }} />
              ))}
            </div>
            {signed && <div className="accounting-period-band accounting-period-negative">
              {marks.map(({ amount, tone }) => (
                <span key={tone} data-tone={tone} style={{ blockSize: percent(100 * Math.max(0, -amount) / scale) }} />
              ))}
            </div>}
            <span className="accounting-period-label">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

type PeriodAmounts = { label: string; recorded: number; cash: number };

function PeriodComparison({ periodLabel, recordedLabel, cashLabel, top, periods, cashTone, recordedTone }: {
  periodLabel: string;
  recordedLabel: string;
  cashLabel: string;
  top: number;
  periods: readonly PeriodAmounts[];
  cashTone: PeriodMark["tone"];
  recordedTone: PeriodMark["tone"];
}) {
  return (
    <figure className="accounting-period-figure">
      <PeriodPlot top={top} periods={periods.map(({ label, recorded, cash }) => ({
        label,
        marks: [{ amount: recorded, tone: recordedTone }, { amount: cash, tone: cashTone }],
      }))} />
      <table className="accounting-table accounting-period-table">
        <caption className="visually-hidden">{recordedLabel} and {cashLabel.toLowerCase()} by period</caption>
        <thead>
          <tr>
            <th scope="col">{periodLabel}</th>
            <th scope="col" data-tone={recordedTone}>{recordedLabel}</th>
            <th scope="col" data-tone={cashTone}>{cashLabel}</th>
          </tr>
        </thead>
        <tbody>
          {periods.map(({ label, recorded, cash }) => (
            <tr key={label}>
              <th scope="row">{label}</th><td>{rupees(recorded)}</td><td>{signedRupees(cash)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function PeriodBars({ widget }: { widget: PeriodBarsWidget }) {
  const { inputs, onChange, disabled } = useControls();

  switch (widget.variant) {
    case "sale": {
      const late = Number(inputs.late);
      const { marchSales, marchCash, aprilCash } = saleByPeriod(widget.sale, late);
      return <>
        <ExactRange label="Paid in April" exactLabel="Paid in April (%)" range={widget.late} value={late} format={percent}
          onChange={(value) => onChange({ late: value })} disabled={disabled} />
        <WidgetResult label="Sales counted in March" result={rupees(marchSales)}
          explanation={<p>March delivery earns {rupees(marchSales)} of sales. Paying {late}% in April moves {rupees(aprilCash)} of cash to April and leaves {rupees(marchCash)} of cash in March. At the March cutoff, the unpaid bill is {rupees(aprilCash)}.</p>}>
          <PeriodComparison periodLabel="Month" recordedLabel="Sales" cashLabel="Cash received"
            top={widget.sale} recordedTone="reference" cashTone="primary" periods={[
              { label: "March", recorded: marchSales, cash: marchCash },
              { label: "April", recorded: 0, cash: aprilCash },
            ]} />
        </WidgetResult>
      </>;
    }
    case "flour": {
      const sold = Number(inputs.sold);
      const { marchCost, aprilCost, marchCash } = flourByPeriod(widget.cost, sold);
      return <>
        <ExactRange label="Flour in March sales" exactLabel="March flour used (₹)" range={widget.sold} value={sold} format={rupees}
          onChange={(value) => onChange({ sold: value })} disabled={disabled} />
        <WidgetResult label="Flour cost counted in March" result={rupees(marchCost)}
          explanation={<p>Cash paid for the flour stays at {rupees(widget.cost)} in March. The March expense follows the bread sold that month. The remaining {rupees(aprilCost)} stays in stock at the March cutoff and counts as a cost when the rest is sold in April.</p>}>
          <PeriodComparison periodLabel="Month" recordedLabel="Flour cost" cashLabel="Cash paid"
            top={widget.cost} recordedTone="primary" cashTone="loss" periods={[
              { label: "March", recorded: marchCost, cash: marchCash },
              { label: "April", recorded: aprilCost, cash: 0 },
            ]} />
        </WidgetResult>
      </>;
    }
    case "contract": {
      const advance = Number(inputs.advance);
      const { annualSales, cash } = contractByPeriod(widget.value, widget.years, advance);
      return <>
        <ExactRange label="Paid at signing" exactLabel="Advance (₹)" range={widget.advance} value={advance} format={rupees}
          onChange={(value) => onChange({ advance: value })} disabled={disabled} />
        <WidgetResult label="Sales counted each year" result={rupees(annualSales)}
          explanation={<>
            <p className="present-value-formula">{rupees(widget.value)} ÷ {widget.years} = {rupees(annualSales)}</p>
            <p>At signing the bakery has received {rupees(advance)} and still owes all the bread. Cash in Years 2 and 3 is {rupees(cash[1])} each. Each year earns {rupees(annualSales)} in sales because the same share of the contract is delivered each year.</p>
          </>}>
          <PeriodComparison periodLabel="Period" recordedLabel="Sales" cashLabel="Cash received"
            top={widget.value} recordedTone="reference" cashTone="primary" periods={cash.map((amount, index) => ({
              label: `Year ${index + 1}`, recorded: annualSales, cash: amount,
            }))} />
        </WidgetResult>
      </>;
    }
  }
}

function CostSpreader({ widget }: { widget: CostSpreaderWidget }) {
  const { inputs, onChange, disabled } = useControls();
  const years = Number(inputs.years);
  const { annualCharge, paidOnPurchase } = spreadOvenCost(widget.cost, years);
  const periods: Period[] = [
    { label: "Buy", marks: [{ amount: paidOnPurchase, tone: "loss" }] },
    ...Array.from({ length: years }, (_, index): Period => ({
      label: String(index + 1),
      marks: [{ amount: annualCharge, tone: "primary" }],
    })),
  ];

  return (
    <>
      <ExactRange label="Full years of use" exactLabel="Life (years)" range={widget.years} value={years} format={(value) => `${value} years`}
        onChange={(value) => onChange({ years: value })} disabled={disabled} />
      <WidgetResult label="Charge per full year" result={rupees(annualCharge)}
        explanation={<>
          <p className="present-value-formula">{rupees(widget.cost)} ÷ {years} {Number.isInteger(annualCharge) ? "=" : "≈"} {rupees(annualCharge)}</p>
          <p>The cash paid on purchase day stays at {rupees(widget.cost)}. With no value left at the end, more years of use spread that price into a smaller yearly depreciation charge. The full price is spread over the oven’s useful life.{!Number.isInteger(annualCharge * 100) && " The displayed yearly charge is rounded to the nearest paise."}</p>
        </>}>
        <figure className="accounting-period-figure">
          <figcaption className="accounting-period-caption">Purchase day and full years of use</figcaption>
          <PeriodPlot top={widget.cost} periods={periods} />
          <dl className="accounting-rows">
            <div data-tone="loss"><dt>Cash on purchase day</dt><dd>{rupees(paidOnPurchase)}</dd></div>
            <div data-tone="primary"><dt>Depreciation each year for {years} years</dt><dd>{rupees(annualCharge)}</dd></div>
          </dl>
        </figure>
      </WidgetResult>
    </>
  );
}

function ProfitLadderControls({ widget }: { widget: ProfitLadderWidget }) {
  const { inputs, onChange, disabled } = useControls();

  switch (widget.variant) {
    case "gross":
      return <ExactRange label="Flour used" exactLabel="Flour cost (₹)" range={widget.flour} value={Number(inputs.flour)}
        onChange={(flour) => onChange({ ...inputs, flour })} format={rupees} disabled={disabled} />;
    case "operating":
      return (
        <div className="accounting-control-grid">
          <ExactRange label="Shop staff" exactLabel="Staff cost (₹)" range={widget.staff} value={Number(inputs.staff)}
            onChange={(staff) => onChange({ ...inputs, staff })} format={rupees} disabled={disabled} />
          <ExactRange label="Marketing" exactLabel="Marketing (₹)" range={widget.marketing} value={Number(inputs.marketing)}
            onChange={(marketing) => onChange({ ...inputs, marketing })} format={rupees} disabled={disabled} />
        </div>
      );
    case "net":
      return <ExactRange label="Bank loan" exactLabel="Loan (₹)" range={widget.loan} value={Number(inputs.loan)}
        onChange={(loan) => onChange({ ...inputs, loan })} format={rupees} disabled={disabled} />;
    case "one-off":
      return (
        <label className="profit-ladder-toggle">
          <input type="checkbox" checked={inputs.van === "included"} disabled={disabled}
            onChange={(event) => onChange({ ...inputs, van: event.currentTarget.checked ? "included" : "excluded" })} />
          Include the van gain
        </label>
      );
  }
}

function ProfitLadder({ widget }: { widget: ProfitLadderWidget }) {
  const { inputs } = useControls();
  const { steps, result, explanation } = kiranProfitLadder(widget.variant, inputs);
  const label = widget.variant === "one-off"
    ? inputs.van === "included" ? "Net profit with van gain" : "Net profit without van gain"
    : result.label;

  return (
    <>
      <ProfitLadderControls widget={widget} />
      <WidgetResult label={label} result={rupees(result.value)} className="profit-ladder-result" explanation={<p>{explanation}</p>}>
        <Waterfall caption={`Kiran Bakes · FY ${kiranBakes.financialYear}`} steps={steps} format={rupees} />
      </WidgetResult>
      <CastProfitPanel focus={widget.variant} />
    </>
  );
}

const castOptions = cast.map(({ id, name }) => ({ id, label: name }));

function CastProfitPanel({ focus }: { focus: ProfitLadderWidget["variant"] }) {
  const id = useId();
  const { inputs, onChange, disabled } = useControls();
  const company = cast.find(({ id }) => id === inputs.company);
  if (!company) return null;

  const { steps, explanation, citations, comparison } = getCastProfit(company, focus);
  const crore = (value: number) => `${rupees(value)} crore`;

  return (
    <section className="accounting-cast" aria-labelledby={id}>
      <h4 id={id}>The Cast</h4>
      <p className="widget-footnote">Simplified consolidated accounts · FY {company.financialYear} · whole ₹ crore</p>
      <WidgetSelect label="Cast company" options={castOptions} value={company.id} disabled={disabled}
        onChange={(company) => onChange({ ...inputs, company })} />
      <Waterfall caption={company.name} steps={steps} format={rupees} />
      <p className="widget-footnote">{explanation}</p>
      {comparison && (
        <div className="profit-cast-comparison">
          <dl>
            <div><dt>{comparison.reported.label}</dt><dd>{crore(comparison.reported.value)}</dd></div>
            <div><dt>{comparison.adjusted.label}</dt><dd>{crore(comparison.adjusted.value)}</dd></div>
          </dl>
          <p className="widget-footnote">{comparison.explanation}</p>
        </div>
      )}
      <ul className="accounting-cast-sources" aria-label="Annual report pages">
        {citations.map(({ label, href }) => <li key={`${href}:${label}`}><a href={href}>{label}</a></li>)}
      </ul>
    </section>
  );
}
