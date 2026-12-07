"use client";

import { defineRegistry, JSONUIProvider, Renderer } from "@json-render/react";
import { createContext, useContext, type ReactNode } from "react";
import {
  buildSaleTimingWidgetSpec,
  buildComposedSaleTimingSpec,
  pilotLesson2Catalog,
  resolveSaleTimingWidgetView,
  saleTimingOptions,
  type SaleTimingWidgetInputs,
} from "@/lib/pilot/sale-timing-widget";
import type { ComposedSelection } from "@/lib/pilot/prepared-request";
import type { SaleCutoffScenarioId } from "@/lib/pilot/trent-revenue";
import styles from "./pilot-workbench.module.css";

type SaleTimingContext = {
  inputs: SaleTimingWidgetInputs;
  updateInputs: (patch: Partial<SaleTimingWidgetInputs>) => void;
  variant: "live" | "pinned";
  onPin?: () => void;
  onReset?: () => void;
  pinActionLabel?: string;
};

const WidgetContext = createContext<SaleTimingContext | null>(null);

function useSaleTimingContext() {
  const ctx = useContext(WidgetContext);
  if (!ctx) throw new Error("Sale-timing Widget context is unavailable.");
  return ctx;
}

const { registry } = defineRegistry(pilotLesson2Catalog, {
  components: {
    Group: ({ children }) => <div className={styles.composedGroup}>{children}</div>,
    EventOrder: () => <EventOrder />,
    Timeline: () => <Timeline />,
    Readout: ({props}) => <CutoffReadout output={props.output} />,
    TrentSaleTimingOrder: ({ props }) => (
      <TrentSaleTimingOrderView scenarioId={props.scenarioId} />
    ),
  },
});

const eventTypeLabels = {
  delivery: "Delivery",
  payment: "Payment",
  cutoff: "Reporting cutoff",
} as const;

function TrentSaleTimingOrderView({ scenarioId }: { scenarioId: SaleCutoffScenarioId }) {
  const view = resolveSaleTimingWidgetView({ scenarioId });
  const { scenario } = view;

  return <SaleTimingFrame>
    <EventOrder />
          <div className={styles.readoutBox}>
        <p className={styles.metaLine}>
          {scenario.cutoffLabel} · Order {scenario.amountRupees} {scenario.unit} · Hypothetical example
        </p>
        <dl className={styles.readoutList}>
          <div>
            <dt>When the sale counts</dt>
            <dd>{view.headline}</dd>
          </div>
          <div>
            <dt>Delivery date</dt>
            <dd>{scenario.deliveryDate}</dd>
          </div>
          <div>
            <dt>Payment date</dt>
            <dd>{scenario.paymentDate}</dd>
          </div>
        </dl>
      </div>


    <Timeline />
    <CutoffReadout />
          <div className={styles.calloutBox}>
        <span className={styles.calloutLabel}>Later event & comparison</span>
        <p>{scenario.laterEvent}</p>
        <p className={styles.metaLine}>{scenario.comparisonInsight}</p>
      </div>


  </SaleTimingFrame>;
}

function EventOrder() {
  const {inputs,updateInputs,variant}=useSaleTimingContext();
  const pinned=variant==='pinned';
  return (
      <div className={styles.controlsBar}>
        <div className={styles.toggleGroup} role="group" aria-label="Delivery and payment combinations">
          {saleTimingOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              className={styles.toggleButton}
              aria-pressed={inputs.scenarioId === option.value}
              disabled={pinned}
              onClick={() => updateInputs({ scenarioId: option.value })}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

  );
}

function Timeline() {
  const {inputs}=useSaleTimingContext();
  const {scenario}=resolveSaleTimingWidgetView(inputs);
  return (
      <section className={styles.locatorGroup} aria-label="Chronological order events">
        <strong>Event sequence around 31 March</strong>
        <ol className={styles.timelineList}>
          {scenario.timeline.map((step) => (
            <li key={`${step.date}-${step.eventType}`} className={styles.timelineItem} data-event={step.eventType}>
              <div className={styles.timelineMeta}>
                <span className={styles.timelineDate}>{step.date}</span>
                <span className={styles.kindTag} data-event={step.eventType}>
                  {eventTypeLabels[step.eventType]}
                </span>
                <span>{step.title}</span>
              </div>
              <p className={styles.metaLine}>{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

  );
}

function CutoffReadout({output}:{output?: 'revenue'|'receipt'|'receivable'|'advance'|'related-cost'}) {
  const {inputs}=useSaleTimingContext();
  const view=resolveSaleTimingWidgetView(inputs);
  const {scenario}=view;
  return (
      <div
        className={styles.tableWrap}
        role="region"
        aria-label="Incremental cutoff position table"
        tabIndex={0}
      >
        <table className={styles.statementTable}>
          <caption>
            Hypothetical ₹100 order · Incremental position at {scenario.cutoffLabel} · {scenario.unit}
          </caption>
          <thead>
            <tr>
              <th scope="col">Incremental measure</th>
              <th scope="col">Position at 31 March</th>
            </tr>
          </thead>
          <tbody>
            {view.cutoffRows.filter(row=>!output || row.key===output).map((row) => (
              <tr key={row.key} className={row.key === "revenue" ? styles.keyRow : undefined}>
                <th scope="row">
                  <span className={styles.rowTitle}>{row.label}</span>
                  <span className={styles.rowNote}>{row.note}</span>
                </th>
                <td>{row.display}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

  );
}

function SaleTimingFrame({children}:{children:ReactNode}) {
  const {inputs,variant,onPin,onReset,pinActionLabel}=useSaleTimingContext();
  const pinned=variant==='pinned';
  const view=resolveSaleTimingWidgetView(inputs);
  const {scenario, filingEvidence}=view;
  return (
    <article className={styles.widgetCard} aria-label="Hypothetical ₹100 order timing around cutoff">
      <div className={styles.widgetIntro}>
        <h3 className={styles.widgetTitle}>Delivery, payment, and cost around cutoff</h3>
        <span className={styles.stateTag} data-state={pinned ? "pinned" : undefined}>
          {pinned ? "Pinned view · Fixed snapshot" : "Live view"}
        </span>
      </div>
      {pinned && (
        <p className={styles.metaLine}>Fixed snapshot · Changing the live view will not update it.</p>
      )}
      <p className={styles.metaLine}>{view.hypotheticalDisclosure}</p>

      {!pinned && (onPin || onReset) && (
        <div className={styles.widgetActions}>
          {onPin && (
            <button type="button" className={styles.toggleButton} onClick={onPin}>
              {pinActionLabel ?? "Pin this view"}
            </button>
          )}
          {onReset && (
            <button type="button" className={styles.toggleButton} onClick={onReset}>
              Reset live view
            </button>
          )}
        </div>
      )}

      {children}
      <footer className={styles.sourceBox}>
        <a href={filingEvidence.sources.policy.url} target="_blank" rel="noreferrer">
          {filingEvidence.sources.policy.label} (opens in a new tab)
        </a>
        <span>
          Policy issuer: {filingEvidence.issuer} · Scope: {filingEvidence.scope} · Filing balances in{" "}
          {filingEvidence.unit} (hypothetical order above is in {scenario.unit})
        </span>
        <details className={styles.disclosureDetails}>
          <summary>Trent consolidated policy figures & limits (FY 2025–26, ₹ crore)</summary>
          <ul className={styles.disclosureList}>
            {filingEvidence.disclosures.map((row) => (
              <li key={row.key}>
                <strong>{row.label}</strong> ({row.kind === "reported" ? "Reported" : "Derived"} ·{" "}
                {row.periodOrDate}): {row.formatted} —{" "}
                <a href={row.sourceUrl} target="_blank" rel="noreferrer">
                  {row.sourceLabel} (opens in a new tab)
                </a>
              </li>
            ))}
          </ul>
        </details>
      </footer>
    </article>
  );
}

export default function PilotSaleTimingWidget({
  inputs,
  onPatch,
  variant = "live",
  onPin,
  onReset,
  pinActionLabel,
  composition,
}: {
  inputs: SaleTimingWidgetInputs;
  onPatch?: (patch: Partial<SaleTimingWidgetInputs>) => void;
  variant?: "live" | "pinned";
  onPin?: () => void;
  onReset?: () => void;
  pinActionLabel?: string;
  composition?: ComposedSelection;
}) {
  const spec = composition ? buildComposedSaleTimingSpec(composition) : buildSaleTimingWidgetSpec(inputs);

  return (
    <WidgetContext.Provider
      value={{ inputs, updateInputs: onPatch ?? (() => {}), variant, onPin, onReset, pinActionLabel }}
    >
      <JSONUIProvider registry={registry}>
        {composition ? <SaleTimingFrame><Renderer spec={spec} registry={registry} /></SaleTimingFrame> : <Renderer spec={spec} registry={registry} />}
      </JSONUIProvider>
    </WidgetContext.Provider>
  );
}
