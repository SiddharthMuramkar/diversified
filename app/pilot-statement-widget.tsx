"use client";

import { defineRegistry, JSONUIProvider, Renderer } from "@json-render/react";
import { createContext, useContext, useId } from "react";
import {
  buildTrentStatementSpec,
  pilotLesson1Catalog,
  resolveTrentStatementView,
  statementOptions,
  type StatementWidgetInputs,
} from "@/lib/pilot/statement-widget";
import type { Annotation } from "@/lib/pilot/prepared-request";
import {
  buildComposedStatementSpec,
  compositionShowsYear,
  type ComposedStatementInputs,
  type StatementComposedSelection,
} from "@/lib/pilot/statement-composition";
import type { TrentStatementKey, TrentYear } from "@/lib/pilot/trent-accounts";
import {
  BalanceCheckBlock,
  CashWalkBlock,
  ComposedStatementFrame,
  StatementLinesBlock,
  YearCompareBlock,
} from "./pilot-statement-blocks";
import styles from "./pilot-workbench.module.css";

type StatementWidgetContext = {
  annotation?: Annotation | null;
  inputs: StatementWidgetInputs;
  updateInputs: (patch: Partial<StatementWidgetInputs>) => void;
  variant: "live" | "pinned";
  onPin?: () => void;
  onReset?: () => void;
  pinActionLabel?: string;
};

const WidgetContext = createContext<StatementWidgetContext | null>(null);

function useStatementContext() {
  const ctx = useContext(WidgetContext);
  if (!ctx) throw new Error("Statement Widget context is unavailable.");
  return ctx;
}

const { registry } = defineRegistry(pilotLesson1Catalog, {
  components: {
    Group: ({ children }) => <div className={styles.composedGroup}>{children}</div>,
    StatementLines: ({ props }) => <StatementLinesBlock statement={props.statement} lines={props.lines} years={props.years} />,
    BalanceCheck: ({ props }) => <BalanceCheckBlock year={props.year} />,
    CashWalk: ({ props }) => <CashWalkBlock year={props.year} />,
    YearCompare: ({ props }) => <YearCompareBlock statement={props.statement} lines={props.lines} />,
    TrentAccountsStatement: ({ props }) => (
      <TrentAccountsStatementView
        statement={props.statement}
        compareYears={props.compareYears}
      />
    ),
  },
});

function TrentAccountsStatementView({
  statement,
  compareYears,
}: {
  statement: TrentStatementKey;
  compareYears: boolean;
}) {
  const { annotation, inputs, updateInputs, variant, onPin, onReset, pinActionLabel } = useStatementContext();
  const pinned = variant === "pinned";
  const selectId = useId();
  const view = resolveTrentStatementView({ statement, compareYears });

  return (
    <article className={styles.widgetCard} aria-label="Trent Limited consolidated statements">
      <div className={styles.widgetIntro}>
        <h3 className={styles.widgetTitle}>Read Trent’s accounts</h3>
        <span className={styles.stateTag} data-state={pinned ? "pinned" : undefined}>
          {pinned ? "Pinned view · Fixed snapshot" : "Live view"}
        </span>
      </div>
      {pinned && (
        <p className={styles.metaLine}>Fixed snapshot · Changing the live view will not update it.</p>
      )}
      <p className={styles.metaLine}>
        {view.issuer} · {view.scope} · {view.unit}
      </p>

      <div className={styles.controlsBar}>
        <label className={styles.selectLabel} htmlFor={selectId}>
          Statement
          <select
            id={selectId}
            value={inputs.statement}
            disabled={pinned}
            onChange={(event) =>
              updateInputs({
                statement: event.currentTarget.value as TrentStatementKey,
              })
            }
          >
            {statementOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className={styles.toggleGroup} role="group" aria-label="Statement years">
          <button
            type="button"
            className={styles.toggleButton}
            aria-pressed={!inputs.compareYears}
            disabled={pinned}
            onClick={() => updateInputs({ compareYears: false })}
          >
            One year
          </button>
          <button
            type="button"
            className={styles.toggleButton}
            aria-pressed={inputs.compareYears}
            disabled={pinned}
            onClick={() => updateInputs({ compareYears: true })}
          >
            Compare years
          </button>
        </div>
      </div>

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

      <div className={styles.readoutBox}>
        <p className={styles.metaLine}>
          {view.headline} · {view.unit}
        </p>
        <dl className={styles.readoutList}>
          {view.summaryItems.map((item) => (
            <div key={item.year}>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className={styles.tableWrap} role="region" aria-label={`${view.title} table`} tabIndex={0}>
        <table className={styles.statementTable}>
          <caption>{view.caption}</caption>
          <thead>
            <tr>
              <th scope="col">Line item</th>
              {view.columnHeaders.map((col) => (
                <th key={col.year} scope="col">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          {view.groups.map((group) => (
            <tbody key={group.group}>
              <tr className={styles.groupRow}>
                <th scope="rowgroup" colSpan={1 + view.columnHeaders.length}>
                  {group.group}
                </th>
              </tr>
              {group.rows.map((row) => {
                const rowClass =
                  row.emphasis === "key"
                    ? styles.keyRow
                    : row.emphasis === "total"
                      ? styles.totalRow
                      : undefined;
                return (
                  <tr key={row.key} className={rowClass}>
                    <th scope="row">
                      <span className={styles.rowTitle}>
                        <span>{row.label}</span>
                        <span className={styles.kindTag} data-kind={row.kind}>
                          {row.kindLabel}
                        </span>
                      </span>
                      {row.note && <span className={styles.rowNote}>{row.note}</span>}
                    </th>
                    {row.cells.map((cell) => (
                      <td
                        key={cell.year}
                        className={cell.negative ? styles.negativeCell : undefined}
                      >
                        {!pinned && annotation?.statement === statement && annotation.line === row.key && annotation.year === cell.year ? <span className={styles.tutorAnnotation}>{cell.display}<span className={styles.annotationCue}>Tutor reference</span></span> : cell.display}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>

      <p className={styles.metaLine}>{view.note}</p>

      <footer className={styles.sourceBox}>
        <a href={view.sourceUrl} target="_blank" rel="noreferrer">
          {view.sourceLabel} (opens in a new tab)
        </a>
        <span>
          Issuer: {view.issuer} · Scope: {view.scope} · Units: {view.unit} · Period: {view.periodLabel}
        </span>
      </footer>
    </article>
  );
}

export default function PilotStatementWidget({
  annotation,
  inputs,
  onPatch,
  variant = "live",
  onPin,
  onReset,
  pinActionLabel,
}: {
  annotation?: Annotation | null;
  inputs: StatementWidgetInputs;
  onPatch?: (patch: Partial<StatementWidgetInputs>) => void;
  variant?: "live" | "pinned";
  onPin?: () => void;
  onReset?: () => void;
  pinActionLabel?: string;
}) {
  const spec = buildTrentStatementSpec(inputs);

  return (
    <WidgetContext.Provider
      value={{ annotation, inputs, updateInputs: onPatch ?? (() => {}), variant, onPin, onReset, pinActionLabel }}
    >
      <JSONUIProvider registry={registry}>
        <Renderer spec={spec} registry={registry} />
      </JSONUIProvider>
    </WidgetContext.Provider>
  );
}

/** A Lesson 1 Composed Widget: the Tutor's arrangement of reviewed blocks at the learner's year. */
export function PilotComposedStatementWidget({
  selection,
  inputs,
  onYearChange,
  variant = "live",
  onPin,
  onReset,
  pinActionLabel,
}: {
  selection: StatementComposedSelection;
  inputs: ComposedStatementInputs;
  onYearChange?: (year: TrentYear) => void;
  variant?: "live" | "pinned";
  onPin?: () => void;
  onReset?: () => void;
  pinActionLabel?: string;
}) {
  const spec = buildComposedStatementSpec(selection, inputs);
  return (
    <ComposedStatementFrame
      showsYear={compositionShowsYear(selection)}
      year={inputs.year}
      onYearChange={onYearChange}
      variant={variant}
      onPin={onPin}
      onReset={onReset}
      pinActionLabel={pinActionLabel}
    >
      <JSONUIProvider registry={registry}>
        <Renderer spec={spec} registry={registry} />
      </JSONUIProvider>
    </ComposedStatementFrame>
  );
}
