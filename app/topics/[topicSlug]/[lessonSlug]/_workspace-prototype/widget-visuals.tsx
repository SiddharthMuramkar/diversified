import type { CSSProperties, ReactNode } from "react";
import { pilots, type PilotLesson } from "./fixtures";

export const treatments = {
  A: "Impact first",
  B: "Filing ledger",
} as const;
export type Treatment = keyof typeof treatments;

type Pilot = (typeof pilots)[PilotLesson];
type View = Pilot["views"][number];
type Mark = "widget" | "compare" | "pin" | "delivery" | "payment" | "cutoff" | "source";

const trentPdf = "https://docs.trent-tata.com/Annual_Report_FY_2025-26.pdf?download=1";

function Icon({ name }: { name: Mark }) {
  const shape: Record<Mark, ReactNode> = {
    widget: <><rect x="2.25" y="2.5" width="11.5" height="11" rx="1.5" /><path d="M2.5 6h11M6 6v7" /></>,
    compare: <path d="M3 4.5h10v7H3zM5.5 7.25h5m-5 2h3" />,
    pin: <path d="M6 2.5h4m-3.5 0v4L4.5 9v1h7V9l-2-2.5v-4M8 10v3.5" />,
    delivery: <path d="m8 2.5 5 2.75v5.5l-5 2.75-5-2.75v-5.5L8 2.5ZM3 5.25 8 8l5-2.75M8 8v5.5" />,
    payment: <><rect x="2.5" y="4.25" width="11" height="7.5" rx="1.25" /><path d="M3 7h10" /></>,
    cutoff: <path d="M8 2.5v11M4 4.5h8M4 11.5h8" />,
    source: <><path d="M3.5 2.5h5l4 4v7h-9zM8.5 2.5v4h4M6 9h4m-4 2h4" /></>,
  };
  return <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shape[name]}</svg>;
}

function Result({ view, lesson, index }: { view: View; lesson: PilotLesson; index: number }) {
  const [kind, scope] = view.qualifier.split(" · ");
  const isCash = lesson === "company-accounts" && index === 0;
  return <div className="wv-result">
    <span className="wv-result-label">{lesson === "company-accounts" ? kind : "When the sale counts"}</span>
    <strong className="wv-result-value" data-tone={isCash ? "loss" : undefined}>{view.readout}</strong>
    <span className="wv-result-scope">{lesson === "company-accounts" ? scope : view.qualifier}</span>
  </div>;
}

function Facts({ view }: { view: View }) {
  return <dl className="wv-facts">{view.details.map(([label, amount]) =>
    <div key={label}><dt>{label}</dt><dd data-tone={amount.startsWith("+") ? "gain" : amount.startsWith("−") ? "loss" : undefined}>{amount}</dd></div>
  )}</dl>;
}

function Bridge({ view }: { view: View }) {
  const rows = view.details.slice(1, -1);
  const [opening, closing] = [view.details[0], view.details[view.details.length - 1]];
  const magnitude = (amount: string) => Number(amount.replace(/[^\d.]/g, ""));
  const largest = Math.max(...rows.map(([, amount]) => magnitude(amount)));
  return <section className="wv-bridge" aria-label="Cash movement breakdown">
    <header className="wv-bridge-head">
      <h3>What moved cash</h3>
      <span>Increase (+) / decrease (−)</span>
    </header>
    <dl className="wv-movements">
      <div className="wv-balance"><dt>{opening[0]}</dt><dd><strong>{opening[1]}</strong></dd></div>
      {rows.map(([label, amount]) => {
        const positive = amount.startsWith("+");
        return <div className="wv-movement" data-sign={positive ? "up" : "down"} key={label}>
          <dt>{label}</dt><dd><span className="wv-movement-amount">{amount}</span>
            <span className="wv-scale" aria-hidden="true"><span style={{ "--extent": `${100 * magnitude(amount) / largest}%` } as CSSProperties} /></span>
          </dd>
        </div>;
      })}
      <div className="wv-balance"><dt>{closing[0]}</dt><dd><strong>{closing[1]}</strong></dd></div>
    </dl>
  </section>;
}

function Events({ view, index, journal }: { view: View; index: number; journal: boolean }) {
  return <ol className={journal ? "wv-journal" : "wv-timeline"} role="list" aria-label="Events around the reporting cutoff">
    {view.details.map(([label, detail]) => {
      const [date, event] = label.split(" · ") as [string, "delivery" | "payment" | "cutoff"];
      return <li className="wv-event" data-event={event} data-open={event === "cutoff" && index !== 2 ? "true" : undefined} key={label}>
        <div className="wv-event-head">
          <time className="wv-date" dateTime={date === "28 March" ? "03-28" : date === "31 March" ? "03-31" : "04-04"}>{date}</time>
          <span className="wv-event-type"><Icon name={event} />{event === "cutoff" ? "Reporting cutoff" : event === "delivery" ? "Delivery" : "Payment"}</span>
        </div>
        <p className="wv-event-detail">{detail}</p>
      </li>;
    })}
  </ol>;
}

function Evidence({ lesson, index, treatment }: { lesson: PilotLesson; index: number; treatment: Treatment }) {
  const view = pilots[lesson].views[index];
  if (lesson === "when-a-sale-counts") return <Events view={view} index={index} journal={treatment === "B"} />;
  if (index === 0 && treatment === "A") return <Bridge view={view} />;
  return <Facts view={view} />;
}

function Source({ lesson, index }: { lesson: PilotLesson; index: number }) {
  const accounts = lesson === "company-accounts";
  const source = pilots[lesson].source;
  const page = index === 0 ? 215 : 213;
  return <footer className="wv-source">
    <span><Icon name="source" /><a href={accounts ? `${trentPdf}#page=${page}` : source.href} target="_blank" rel="noreferrer">
      {source.title}<span className="pw-sr"> (opens in a new tab)</span>
    </a></span>
    <p>{accounts ? `Audited consolidated accounts · PDF p. ${page}` : "Consolidated revenue policy · printed pp. 338–339. Dates shown are hypothetical, not Trent transactions."}</p>
    {!accounts && <details><summary>Notes about Trent’s reported balances</summary><p>{source.context}</p></details>}
  </footer>;
}

export function LiveWidget({ lesson, index, treatment, hasPin, onSelect, onPin }: {
  lesson: PilotLesson; index: number; treatment: Treatment; hasPin: boolean; onSelect: (index: number) => void; onPin: () => void;
}) {
  const pilot = pilots[lesson];
  const view = pilot.views[index];
  const result = <Result view={view} lesson={lesson} index={index} />;
  return <article className="wv-widget wv-live" data-variant={treatment} aria-labelledby="pw-widget-title">
    <header className="wv-head">
      <h2 id="pw-widget-title" className="wv-heading" tabIndex={-1}><Icon name="widget" />Widget</h2>
      <button className="wv-pin" type="button" onClick={onPin}><Icon name="pin" />Pin this view</button>
    </header>
    <div className="wv-body" role="region" aria-label="Live Widget content" tabIndex={0}>
      <div className="wv-intro">
        <h3 className="wv-identity">{pilot.widgetName}</h3>
        <span className="wv-state">Live view</span>
      </div>
      {treatment === "A" && result}
      <div className="wv-controls">
        <div className="wv-field">
          <label htmlFor="pw-widget-view">{lesson === "company-accounts" ? "Statement" : "Event order"}</label>
          <select id="pw-widget-view" value={index} aria-describedby="wv-input-hint" onChange={(event) => onSelect(Number(event.target.value))}>
            {pilot.views.map((item, i) => <option value={i} key={item.label}>{item.label}</option>)}
          </select>
        </div>
      </div>
      <div className="wv-hints">
        <p id="wv-input-hint" className="wv-hint">{pilot.widgetHint}</p>
        {hasPin && <a className="wv-jump-pin" href="#pw-supporting-title">Jump to pin ↓</a>}
      </div>
      <Evidence lesson={lesson} index={index} treatment={treatment} />
      {treatment === "B" && result}
      <p className="wv-explanation">{view.explanation}</p>
      <Source lesson={lesson} index={index} />
    </div>
  </article>;
}

export function PinnedWidget({ lesson, index, treatment, onClear }: {
  lesson: PilotLesson; index: number | null; treatment: Treatment; onClear: () => void;
}) {
  const view = index === null ? null : pilots[lesson].views[index];
  return <article className="wv-widget wv-pinned" data-variant={treatment} aria-labelledby="pw-supporting-title">
    <header className="wv-head">
      <h2 className="wv-heading" id="pw-supporting-title" tabIndex={-1}><Icon name="compare" />Pinned comparison</h2>
    </header>
    <div className="wv-body" role="region" aria-label="Pinned comparison content" tabIndex={0}>
      {view && index !== null ? <>
        <div className="wv-intro">
          <h3 className="wv-identity">{view.label}</h3>
          <span className="wv-state">Pinned view</span>
        </div>
        <p className="wv-hint">Fixed snapshot · Changing the live view won’t update it.</p>
        <Result view={view} lesson={lesson} index={index} />
        <details className="wv-pinned-evidence">
          <summary>See the pinned breakdown</summary>
          <Evidence lesson={lesson} index={index} treatment={treatment} />
          <p className="wv-explanation">{view.explanation}</p>
          <Source lesson={lesson} index={index} />
        </details>
        <button className="wv-clear" type="button" onClick={onClear}>Clear pinned view</button>
      </> : <div>
        <h3 className="wv-identity">No pinned view</h3>
        <p className="wv-empty">Pin the live view to keep its result here while you explore another.</p>
      </div>}
    </div>
  </article>;
}
