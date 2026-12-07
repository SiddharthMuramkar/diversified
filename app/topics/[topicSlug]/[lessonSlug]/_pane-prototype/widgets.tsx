"use client";

// Throwaway prototype (#42). Stand-in Widget views that fill their pane.
// Prepared Widgets read the production view models; the Lesson 1 Composed
// Widgets (Statement lines, Balance check, Cash walk, Year compare) compute
// from the reviewed Trent integers. No figure is typed in here.
import { useId, type ReactNode } from "react";
import { describeSaleTimingComparison, resolveSaleTimingWidgetView, saleTimingOptions } from "@/lib/pilot/sale-timing-widget";
import { describeStatementComparison, resolveTrentStatementView, statementOptions } from "@/lib/pilot/statement-widget";
import {
  TRENT_BALANCE_SHEET_CONSOLIDATED, TRENT_CASH_FLOW_CONSOLIDATED, TRENT_INCOME_STATEMENT_CONSOLIDATED, TRENT_ISSUER, TRENT_SCOPE, TRENT_UNIT,
  formatCroreNumber, getTrentStatement, type TrentStatementKey, type TrentStatementRow, type TrentYear,
} from "@/lib/pilot/trent-accounts";
import type { SaleCutoffScenarioId } from "@/lib/pilot/trent-revenue";
import type { SaleLeaf, SaleReadout, WidgetSel } from "./model";

type Edit = (sel: WidgetSel) => void;
type ViewProps<T extends WidgetSel["type"]> = { sel: Extract<WidgetSel, { type: T }>; frozen: boolean; onEdit: Edit };

const statementRows: Record<TrentStatementKey, readonly TrentStatementRow[]> = {
  balance: TRENT_BALANCE_SHEET_CONSOLIDATED.rows,
  income: TRENT_INCOME_STATEMENT_CONSOLIDATED.rows,
  cash: TRENT_CASH_FLOW_CONSOLIDATED.rows,
};

const yearLabels = (statement: TrentStatementKey) =>
  Object.fromEntries(resolveTrentStatementView({ statement, compareYears: true }).columnHeaders.map((column) => [column.year, column.label])) as Record<TrentYear, string>;

function Source({ links, detail }: { links: { href: string; label: string }[]; detail?: ReactNode }) {
  return (
    <footer className="pp-source">
      {links.map((link) => (
        <a key={link.href + link.label} href={link.href} target="_blank" rel="noreferrer">
          {link.label} (opens in a new tab)
        </a>
      ))}
      {detail && <span>{detail}</span>}
    </footer>
  );
}

function KindTag({ kind }: { kind: "reported" | "derived" }) {
  return <span className="pp-kind" data-kind={kind}>{kind === "reported" ? "Reported" : "Derived"}</span>;
}

function YearToggle({ statement, year, frozen, onYear }: { statement: TrentStatementKey; year: TrentYear; frozen: boolean; onYear: (year: TrentYear) => void }) {
  const labels = yearLabels(statement);
  return (
    <div className="pp-toggle" role="group" aria-label="Year">
      {(["2026", "2025"] as const).map((option) => (
        <button key={option} type="button" className="pp-chip" aria-pressed={year === option} disabled={frozen} onClick={() => onYear(option)}>
          <span>{labels[option]}</span>
        </button>
      ))}
    </div>
  );
}

function Statements({ sel, frozen, onEdit }: ViewProps<"statements">) {
  const selectId = useId();
  const view = resolveTrentStatementView({ statement: sel.statement, compareYears: sel.compareYears });
  return (
    <article className="pp-widget" aria-label="Trent Limited consolidated statements">
      <div className="pp-controls">
        <label className="pp-field" htmlFor={selectId}>
          Statement
          <select id={selectId} value={sel.statement} disabled={frozen} onChange={(event) => onEdit({ ...sel, statement: event.currentTarget.value as TrentStatementKey })}>
            {statementOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <div className="pp-toggle" role="group" aria-label="Statement years">
          <button type="button" className="pp-chip" aria-pressed={!sel.compareYears} disabled={frozen} onClick={() => onEdit({ ...sel, compareYears: false })}><span>One year</span></button>
          <button type="button" className="pp-chip" aria-pressed={sel.compareYears} disabled={frozen} onClick={() => onEdit({ ...sel, compareYears: true })}><span>Compare years</span></button>
        </div>
        <dl className="pp-readout">
          <div className="pp-readout-title">{view.headline} · {view.unit}</div>
          {view.summaryItems.map((item) => (
            <div key={item.year}><dt>{item.label}</dt><dd>{item.value}</dd></div>
          ))}
        </dl>
      </div>
      <div className="pp-table-wrap" role="region" aria-label={`${view.title} table`} tabIndex={0}>
        <table className="pp-table">
          <caption>{view.caption}</caption>
          <thead>
            <tr>
              <th scope="col">Line item</th>
              {view.columnHeaders.map((column) => <th key={column.year} scope="col">{column.label}</th>)}
            </tr>
          </thead>
          {view.groups.map((group) => (
            <tbody key={group.group}>
              <tr className="pp-group-row"><th scope="rowgroup" colSpan={1 + view.columnHeaders.length}>{group.group}</th></tr>
              {group.rows.map((row) => (
                <tr key={row.key} data-emphasis={row.emphasis}>
                  <th scope="row">
                    <span className="pp-row-title"><span>{row.label}</span><KindTag kind={row.kind} /></span>
                    {row.note && <span className="pp-row-note">{row.note}</span>}
                  </th>
                  {row.cells.map((cell) => <td key={cell.year} data-negative={cell.negative || undefined}>{cell.display}</td>)}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <p className="pp-meta">{view.note}</p>
      <Source links={[{ href: view.sourceUrl, label: view.sourceLabel }]} detail={<>Issuer: {view.issuer} · Scope: {view.scope} · Units: {view.unit} · Period: {view.periodLabel}</>} />
    </article>
  );
}

function Lines({ sel }: ViewProps<"lines">) {
  const both = sel.years === "both";
  const view = resolveTrentStatementView({ statement: sel.statement, compareYears: both });
  const rows = statementRows[sel.statement].filter((row) => sel.lines.includes(row.key));
  const largest = Math.max(1, ...rows.flatMap((row) => view.years.map((year) => Math.abs(row.values[year] ?? 0))));
  const showChange = both && sel.change;
  return (
    <article className="pp-widget" aria-label={`${view.title} lines for Trent Limited`}>
      <p className="pp-meta">{view.issuer} · {view.scope} · {view.unit} · {view.periodLabel}</p>
      <div className="pp-split">
        <div className="pp-table-wrap" role="region" aria-label={`${view.title} lines table`} tabIndex={0}>
          <table className="pp-table">
            <caption>{rows.length} reviewed {rows.length === 1 ? "line" : "lines"} from the {view.title.toLowerCase()} · {view.unit}</caption>
            <thead>
              <tr>
                <th scope="col">Line item</th>
                {view.columnHeaders.map((column) => <th key={column.year} scope="col">{column.label}</th>)}
                {showChange && <th scope="col">Change</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const now = row.values["2026"];
                const before = row.values["2025"];
                const change = now === null || before === null ? null : now - before;
                return (
                  <tr key={row.key} data-emphasis={row.emphasis}>
                    <th scope="row"><span className="pp-row-title"><span>{row.label}</span><KindTag kind={row.kind} /></span></th>
                    {view.years.map((year) => {
                      const value = row.values[year];
                      return <td key={year} data-negative={(value ?? 0) < 0 || undefined}>{value === null ? "—" : formatCroreNumber(value, { signed: row.signed })}</td>;
                    })}
                    {showChange && <td data-negative={(change ?? 0) < 0 || undefined}>{change === null ? "—" : formatCroreNumber(change, { signed: true })}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="pp-bars" aria-hidden="true">
          {rows.map((row) => (
            <div key={row.key} className="pp-bars-line">
              <span className="pp-bars-label">{row.label}</span>
              {view.columnHeaders.map((column) => {
                const value = row.values[column.year];
                return (
                  <span key={column.year} className="pp-bars-row">
                    <span className="pp-bars-year">{column.label}</span>
                    <span className="pp-bars-track"><span data-year={column.year} data-negative={(value ?? 0) < 0 || undefined} style={{ inlineSize: `${(Math.abs(value ?? 0) / largest) * 100}%` }} /></span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {showChange && <p className="pp-meta">Change is the later year minus the earlier year, computed from the two reported figures.</p>}
      <Source links={[{ href: view.sourceUrl, label: view.sourceLabel }]} />
    </article>
  );
}

function BalanceCheck({ sel, frozen, onEdit }: ViewProps<"balance-check">) {
  const statement = getTrentStatement("balance", sel.year);
  const { assets, liabilities, equity, liabilitiesAndEquity } = statement.totals;
  const row = (key: string) => statement.rows.find((entry) => entry.key === key)!;
  const figures = [
    { row: row("total-assets"), value: assets, tone: "asset", before: "" },
    { row: row("total-liabilities"), value: liabilities, tone: "liability", before: "=" },
    { row: row("total-equity"), value: equity, tone: "equity", before: "+" },
  ];
  return (
    <article className="pp-widget" aria-label="Balance check for Trent Limited">
      <div className="pp-controls">
        <p className="pp-meta">{TRENT_ISSUER} · {TRENT_SCOPE} · {TRENT_UNIT} · {statement.periodLabel}</p>
        <YearToggle statement="balance" year={sel.year} frozen={frozen} onYear={(year) => onEdit({ ...sel, year })} />
      </div>
      <div className="pp-equation" role="group" aria-label={`${statement.headline}, ${statement.periodLabel}`}>
        {figures.map((figure) => (
          <div key={figure.row.key} className="pp-equation-term">
            {figure.before && <span className="pp-equation-sign" aria-hidden="true">{figure.before}</span>}
            <div className="pp-figure" data-tone={figure.tone}>
              <span className="pp-figure-label">{figure.row.label} <KindTag kind={figure.row.kind} /></span>
              <strong>{formatCroreNumber(figure.value)}</strong>
            </div>
          </div>
        ))}
      </div>
      <div className="pp-stack-bars" aria-hidden="true">
        <div><span data-tone="asset" style={{ flexGrow: assets }}>Assets</span></div>
        <div>
          <span data-tone="liability" style={{ flexGrow: liabilities }}>Liabilities</span>
          <span data-tone="equity" style={{ flexGrow: equity }}>Equity</span>
        </div>
      </div>
      <p className="pp-check">
        <span aria-hidden="true">✓</span> {formatCroreNumber(liabilities)} + {formatCroreNumber(equity)} = {formatCroreNumber(liabilitiesAndEquity)}, the same as total assets.
      </p>
      <p className="pp-meta">{row("total-liabilities").note}</p>
      <Source links={[{ href: statement.sourceUrl, label: statement.sourceLabel }]} />
    </article>
  );
}

function CashWalk({ sel, frozen, onEdit }: ViewProps<"cash-walk">) {
  const statement = getTrentStatement("cash", sel.year);
  const sheet = getTrentStatement("balance", sel.year);
  const totals = statement.totals;
  const label = (key: string) => statement.rows.find((entry) => entry.key === key)!.label;
  const changes = [
    { key: "operating-cash", value: totals.operating },
    { key: "investing-cash", value: totals.investing },
    { key: "financing-cash", value: totals.financing },
    { key: "fx-effect", value: totals.fxEffect },
    ...(totals.acquisitionCash === null ? [] : [{ key: "acquisition-cash", value: totals.acquisitionCash }]),
  ];
  let running = totals.openingCash;
  const steps = [
    { key: "opening-cash", value: totals.openingCash, from: 0, to: totals.openingCash, total: true },
    ...changes.map((change) => {
      const from = running;
      running += change.value;
      return { ...change, from, to: running, total: false };
    }),
    { key: "closing-cash", value: totals.closingCash, from: 0, to: totals.closingCash, total: true },
  ];
  const peak = Math.max(...steps.map((step) => Math.max(step.from, step.to)));
  return (
    <article className="pp-widget" aria-label="Cash walk for Trent Limited">
      <div className="pp-controls">
        <p className="pp-meta">{TRENT_ISSUER} · {TRENT_SCOPE} · {TRENT_UNIT} · {statement.periodLabel}</p>
        <YearToggle statement="cash" year={sel.year} frozen={frozen} onYear={(year) => onEdit({ ...sel, year })} />
      </div>
      <ol className="pp-walk" aria-label={`From opening cash to closing cash, ${statement.periodLabel}`}>
        {steps.map((step) => (
          <li key={step.key} data-total={step.total || undefined} data-negative={(!step.total && step.value < 0) || undefined}>
            <span className="pp-walk-label">{label(step.key)}</span>
            <span className="pp-walk-track" aria-hidden="true">
              <span style={{ insetInlineStart: `${(Math.min(step.from, step.to) / peak) * 100}%`, inlineSize: `${(Math.abs(step.to - step.from) / peak) * 100}%` }} />
            </span>
            <span className="pp-walk-value">{formatCroreNumber(step.value, { signed: !step.total })}</span>
          </li>
        ))}
      </ol>
      <p className="pp-check">
        <span aria-hidden="true">✓</span> Closing cash of {formatCroreNumber(totals.closingCash)} equals cash and cash equivalents on the balance sheet ({formatCroreNumber(sheet.totals.cash)}, {sheet.periodLabel.toLowerCase()}).
      </p>
      <Source links={[{ href: statement.sourceUrl, label: statement.sourceLabel }, { href: sheet.sourceUrl, label: sheet.sourceLabel }]} />
    </article>
  );
}

const eventLabels = { delivery: "Delivery", payment: "Payment", cutoff: "Reporting cutoff" } as const;

function EventOrder({ scenarioId, frozen, onScenario }: { scenarioId: SaleCutoffScenarioId; frozen: boolean; onScenario: (id: SaleCutoffScenarioId) => void }) {
  return (
    <div className="pp-toggle" role="group" aria-label="Delivery and payment combinations">
      {saleTimingOptions.map((option) => (
        <button key={option.value} type="button" className="pp-chip" aria-pressed={scenarioId === option.value} disabled={frozen} onClick={() => onScenario(option.value)}>
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  );
}

function Timeline({ scenarioId }: { scenarioId: SaleCutoffScenarioId }) {
  const { scenario } = resolveSaleTimingWidgetView({ scenarioId });
  return (
    <section className="pp-block" aria-label="Chronological order events">
      <h4>Event sequence around 31 March</h4>
      <ol className="pp-timeline">
        {scenario.timeline.map((step) => (
          <li key={`${step.date}-${step.eventType}`} data-event={step.eventType}>
            <span className="pp-timeline-head">
              <strong>{step.date}</strong>
              <span className="pp-kind" data-event={step.eventType}>{eventLabels[step.eventType]}</span>
            </span>
            <span className="pp-timeline-title">{step.title}</span>
            <span className="pp-meta">{step.detail}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function CutoffTable({ scenarioId }: { scenarioId: SaleCutoffScenarioId }) {
  const view = resolveSaleTimingWidgetView({ scenarioId });
  return (
    <div className="pp-table-wrap" role="region" aria-label="Incremental cutoff position table" tabIndex={0}>
      <table className="pp-table" data-wrap="">
        <caption>Hypothetical ₹100 order · Incremental position at {view.scenario.cutoffLabel} · {view.scenario.unit}</caption>
        <thead><tr><th scope="col">Incremental measure</th><th scope="col">Position at 31 March</th></tr></thead>
        <tbody>
          {view.cutoffRows.map((row) => (
            <tr key={row.key} data-emphasis={row.key === "revenue" ? "key" : undefined}>
              <th scope="row"><span className="pp-row-title">{row.label}</span><span className="pp-row-note">{row.note}</span></th>
              <td>{row.display}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Readout({ scenarioId, output }: { scenarioId: SaleCutoffScenarioId; output: SaleReadout }) {
  const row = resolveSaleTimingWidgetView({ scenarioId }).cutoffRows.find((entry) => entry.key === output)!;
  return (
    <div className="pp-figure" data-tone={output === "revenue" ? "equity" : output === "advance" ? "liability" : "asset"}>
      <span className="pp-figure-label">{row.label}</span>
      <strong>{row.display}</strong>
      <span className="pp-meta">{row.note}</span>
    </div>
  );
}

function SaleSource({ scenarioId }: { scenarioId: SaleCutoffScenarioId }) {
  const { filingEvidence, scenario } = resolveSaleTimingWidgetView({ scenarioId });
  return (
    <footer className="pp-source">
      <a href={filingEvidence.sources.policy.url} target="_blank" rel="noreferrer">{filingEvidence.sources.policy.label} (opens in a new tab)</a>
      <span>Policy issuer: {filingEvidence.issuer} · Scope: {filingEvidence.scope} · Filing balances in {filingEvidence.unit} (the hypothetical order is in {scenario.unit})</span>
      <details>
        <summary>Trent consolidated policy figures (FY 2025–26, ₹ crore)</summary>
        <ul>
          {filingEvidence.disclosures.map((row) => (
            <li key={row.key}>
              <strong>{row.label}</strong> ({row.kind === "reported" ? "Reported" : "Derived"} · {row.periodOrDate}): {row.formatted} —{" "}
              <a href={row.sourceUrl} target="_blank" rel="noreferrer">{row.sourceLabel} (opens in a new tab)</a>
            </li>
          ))}
        </ul>
      </details>
    </footer>
  );
}

function SaleTiming({ sel, frozen, onEdit }: ViewProps<"sale-timing">) {
  const view = resolveSaleTimingWidgetView({ scenarioId: sel.scenarioId });
  const { scenario } = view;
  return (
    <article className="pp-widget" aria-label="Hypothetical ₹100 order timing around cutoff">
      <p className="pp-meta">{view.hypotheticalDisclosure}</p>
      <div className="pp-controls">
        <EventOrder scenarioId={sel.scenarioId} frozen={frozen} onScenario={(scenarioId) => onEdit({ ...sel, scenarioId })} />
        <dl className="pp-readout">
          <div className="pp-readout-title">{scenario.cutoffLabel} · Order {scenario.amountRupees} {scenario.unit} · Hypothetical example</div>
          <div><dt>When the sale counts</dt><dd>{view.headline}</dd></div>
          <div><dt>Delivery date</dt><dd>{scenario.deliveryDate}</dd></div>
          <div><dt>Payment date</dt><dd>{scenario.paymentDate}</dd></div>
        </dl>
      </div>
      <div className="pp-split">
        <Timeline scenarioId={sel.scenarioId} />
        <CutoffTable scenarioId={sel.scenarioId} />
      </div>
      <div className="pp-callout">
        <strong>Later event and comparison</strong>
        <p>{scenario.laterEvent}</p>
        <p className="pp-meta">{scenario.comparisonInsight}</p>
      </div>
      <SaleSource scenarioId={sel.scenarioId} />
    </article>
  );
}

function SaleComposed({ sel, frozen, onEdit }: ViewProps<"sale-composed">) {
  const view = resolveSaleTimingWidgetView({ scenarioId: sel.scenarioId });
  const leaf = (block: SaleLeaf, key: string) =>
    block.kind === "event-order" ? (
      <EventOrder key={key} scenarioId={sel.scenarioId} frozen={frozen} onScenario={(scenarioId) => onEdit({ ...sel, scenarioId })} />
    ) : block.kind === "timeline" ? (
      <Timeline key={key} scenarioId={sel.scenarioId} />
    ) : (
      <Readout key={key} scenarioId={sel.scenarioId} output={block.output} />
    );
  return (
    <article className="pp-widget" aria-label="Hypothetical ₹100 order breakdown">
      <p className="pp-meta">{view.hypotheticalDisclosure}</p>
      <div className="pp-composed">
        {sel.blocks.map((block, index) =>
          block.kind === "group" ? (
            <div key={index} className="pp-group">{block.children.map((child, inner) => leaf(child, `${index}-${inner}`))}</div>
          ) : (
            leaf(block, String(index))
          ),
        )}
      </div>
      <SaleSource scenarioId={sel.scenarioId} />
    </article>
  );
}

export function WidgetView({ sel, frozen, onEdit }: { sel: WidgetSel; frozen: boolean; onEdit: Edit }) {
  switch (sel.type) {
    case "statements": return <Statements sel={sel} frozen={frozen} onEdit={onEdit} />;
    case "lines": return <Lines sel={sel} frozen={frozen} onEdit={onEdit} />;
    case "balance-check": return <BalanceCheck sel={sel} frozen={frozen} onEdit={onEdit} />;
    case "cash-walk": return <CashWalk sel={sel} frozen={frozen} onEdit={onEdit} />;
    case "sale-timing": return <SaleTiming sel={sel} frozen={frozen} onEdit={onEdit} />;
    case "sale-composed": return <SaleComposed sel={sel} frozen={frozen} onEdit={onEdit} />;
  }
}

/** The existing live-versus-pinned comparison, shown when both panes hold the same Widget. */
export function comparisonFor(live: WidgetSel | null, pinned: WidgetSel): { summary: string; direction: string } | null {
  if (!live) return null;
  if (live.type === "statements" && pinned.type === "statements") {
    return describeStatementComparison(
      { statement: live.statement, compareYears: live.compareYears },
      { statement: pinned.statement, compareYears: pinned.compareYears },
    );
  }
  const scenario = (sel: WidgetSel) => (sel.type === "sale-timing" || sel.type === "sale-composed" ? sel.scenarioId : null);
  const liveScenario = scenario(live);
  const pinnedScenario = scenario(pinned);
  if (live.type === pinned.type && liveScenario && pinnedScenario) {
    return describeSaleTimingComparison({ scenarioId: liveScenario }, { scenarioId: pinnedScenario });
  }
  return null;
}
