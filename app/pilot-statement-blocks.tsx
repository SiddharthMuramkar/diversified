import { useId, type CSSProperties, type ReactNode } from "react";
import {
  resolveBalanceCheck,
  resolveCashWalk,
  resolveStatementLines,
  resolveYearCompare,
  type BlockFigure,
  type BlockRow,
  type BlockSource,
} from "@/lib/pilot/statement-composition";
import { TRENT_ISSUER, TRENT_SCOPE, TRENT_UNIT, formatCroreNumber, type TrentStatementKey, type TrentYear } from "@/lib/pilot/trent-accounts";
import Waterfall from "./waterfall";
import styles from "./pilot-workbench.module.css";
import blockStyles from "./pilot-statement-blocks.module.css";

/** The Lesson 1 Composed Widget blocks. Each takes only reviewed line keys and
 * years; every figure comes from `lib/pilot/statement-composition.ts`. */

const yearLabels: Record<TrentYear, string> = { "2025": "FY 2024–25", "2026": "FY 2025–26" };

function Sources({ sources }: { sources: readonly BlockSource[] }) {
  return (
    <p className={blockStyles.blockSource}>
      Source:{" "}
      {sources.map((source, index) => (
        <span key={source.url}>
          {index > 0 && " and "}
          <a href={source.url} target="_blank" rel="noreferrer">
            {source.label} (opens in a new tab)
          </a>
        </span>
      ))}
    </p>
  );
}

function Block({ title, meta, sources, children }: { title: string; meta?: string; sources: readonly BlockSource[]; children: ReactNode }) {
  return (
    <section className={blockStyles.block} aria-label={title}>
      <header className={blockStyles.blockHeader}>
        <h4 className={blockStyles.blockTitle}>{title}</h4>
        {meta && <p className={styles.metaLine}>{meta}</p>}
      </header>
      {children}
      <Sources sources={sources} />
    </section>
  );
}

function RowHeader({ row }: { row: BlockRow }) {
  return (
    <th scope="row">
      <span className={styles.rowTitle}>
        <span>{row.label}</span>
        <span className={styles.kindTag} data-kind={row.kind}>{row.kindLabel}</span>
      </span>
    </th>
  );
}

function LinesTable({ caption, columns, children }: { caption: string; columns: readonly { key: string; label: string }[]; children: ReactNode }) {
  const captionId = useId();
  return (
    <div className={styles.tableWrap} role="region" aria-labelledby={captionId} tabIndex={0}>
      <table className={`${styles.statementTable} ${blockStyles.figures}`}>
        <caption id={captionId}>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Line item</th>
            {columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const statementNames: Record<TrentStatementKey, string> = { balance: "Balance sheet", income: "Income statement", cash: "Cash flow statement" };

/** Chosen reviewed lines of one statement, for one year or both. */
export function StatementLinesBlock(block: { statement: TrentStatementKey; lines: readonly string[]; years: readonly TrentYear[] }) {
  const view = resolveStatementLines(block);
  return (
    <Block title={`${statementNames[block.statement]} lines`} sources={[view.source]}>
      <LinesTable caption={view.caption} columns={view.columns}>
        {view.rows.map((row) => (
          <tr key={row.key}>
            <RowHeader row={row} />
            {row.cells.map((cell) => (
              <td key={cell.year} className={cell.negative ? styles.negativeCell : undefined}>{cell.display}</td>
            ))}
          </tr>
        ))}
      </LinesTable>
    </Block>
  );
}

/** Chosen reviewed lines in two year columns, with the change between them. */
export function YearCompareBlock(block: { statement: TrentStatementKey; lines: readonly string[] }) {
  const view = resolveYearCompare(block);
  return (
    <Block title={`${statementNames[block.statement]}: two years compared`} sources={[view.source]}>
      <LinesTable caption={view.caption} columns={view.columns}>
        {view.rows.map((row) => (
          <tr key={row.key}>
            <RowHeader row={row} />
            {row.cells.map((cell) => (
              <td key={cell.year} className={cell.negative ? styles.negativeCell : undefined}>{cell.display}</td>
            ))}
            <td className={row.change.negative ? styles.negativeCell : undefined}>{row.change.display}</td>
          </tr>
        ))}
      </LinesTable>
    </Block>
  );
}

/** One line of the sum: its operator, its label keyed to its bar, and its figure. */
function SumLine({ operator, part, figure }: { operator: "" | "=" | "+"; part: "assets" | "liabilities" | "equity"; figure: BlockFigure }) {
  return (
    <div className={blockStyles.sumLine} data-part={part}>
      <span className={blockStyles.operator} aria-hidden="true">{operator}</span>
      <span className={blockStyles.figureLabel}>
        <span><span className={blockStyles.swatch} aria-hidden="true" />{figure.label}</span>
        <span className={styles.kindTag} data-kind={figure.kind}>{figure.kind === "reported" ? "Reported" : "Derived"}</span>
      </span>
      <span className={blockStyles.figureValue}>{figure.display}</span>
    </div>
  );
}

/** Assets = liabilities + equity at one reviewed close. */
export function BalanceCheckBlock({ year }: { year: TrentYear }) {
  const view = resolveBalanceCheck(year);
  const liabilitiesShare = (100 * view.liabilities.valueCentiCrore) / view.liabilitiesPlusEquity.valueCentiCrore;
  return (
    <Block title="Balance check" meta={`${view.periodLabel} · ${view.scope} · ${view.unit}`} sources={[view.source]}>
      <div className={blockStyles.sum}>
        <SumLine operator="" part="assets" figure={view.assets} />
        <SumLine operator="=" part="liabilities" figure={view.liabilities} />
        <SumLine operator="+" part="equity" figure={view.equity} />
      </div>
      <div className={blockStyles.balanceBars} aria-hidden="true">
        <span className={blockStyles.bar}><span className={blockStyles.assets} /></span>
        <span className={blockStyles.bar} style={{ "--liabilities-share": `${liabilitiesShare}%` } as CSSProperties}>
          <span className={blockStyles.liabilities} />
          <span className={blockStyles.equity} />
        </span>
      </div>
      <p className={blockStyles.checkLine}>
        <strong>{view.balances ? "Balances" : "Does not balance"}</strong>: {view.equation}
      </p>
    </Block>
  );
}

/** Opening cash, each reported movement, closing cash, reconciled to the balance sheet. */
export function CashWalkBlock({ year }: { year: TrentYear }) {
  const view = resolveCashWalk(year);
  return (
    <Block title="Cash walk" sources={[view.sources.cashFlow, view.sources.balanceSheet]}>
      <div className={blockStyles.walk}>
        <Waterfall
          caption={`${view.periodLabel} · ${view.scope} · ${view.unit}`}
          steps={view.steps.map(({ label, valueCentiCrore, kind }) => ({ label, value: valueCentiCrore, kind }))}
          format={(value) => formatCroreNumber(value)}
        />
      </div>
      <p className={blockStyles.checkLine}>
        Closing cash {view.closing.display} = cash and cash equivalents on the balance sheet{" "}
        {view.balanceSheetPeriodLabel.replace(/^As at/, "as at")}, {view.balanceSheetCash.display}.{" "}
        <strong>{view.reconciles ? "Reconciles." : "Does not reconcile."}</strong>
      </p>
    </Block>
  );
}

/** The card around a Lesson 1 Composed Widget: its scope and unit, the learner's
 * year control when a balance check or cash walk is present, and pin and reset. */
export function ComposedStatementFrame({
  children,
  showsYear,
  year,
  onYearChange,
  variant,
  onPin,
  onReset,
  pinActionLabel,
}: {
  children: ReactNode;
  showsYear: boolean;
  year: TrentYear | null;
  onYearChange?: (year: TrentYear) => void;
  variant: "live" | "pinned";
  onPin?: () => void;
  onReset?: () => void;
  pinActionLabel?: string;
}) {
  const pinned = variant === "pinned";
  return (
    <article className={styles.widgetCard} aria-label="Trent Limited composed figures">
      <div className={styles.widgetIntro}>
        <h3 className={styles.widgetTitle}>Composed from Trent’s accounts</h3>
        <span className={styles.stateTag} data-state={pinned ? "pinned" : undefined}>
          {pinned ? "Pinned view · Fixed snapshot" : "Live view"}
        </span>
      </div>
      {pinned && <p className={styles.metaLine}>Fixed snapshot · Changing the live view will not update it.</p>}
      <p className={styles.metaLine}>{TRENT_ISSUER} · {TRENT_SCOPE} · {TRENT_UNIT}</p>

      {showsYear && (
        <div className={styles.controlsBar}>
          <div className={styles.toggleGroup} role="group" aria-label="Year for the balance check and cash walk">
            {(["2025", "2026"] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={styles.toggleButton}
                aria-pressed={year === option}
                disabled={pinned}
                onClick={() => onYearChange?.(option)}
              >
                {yearLabels[option]}
              </button>
            ))}
          </div>
        </div>
      )}

      {!pinned && (onPin || (showsYear && onReset)) && (
        <div className={styles.widgetActions}>
          {onPin && (
            <button type="button" className={styles.toggleButton} onClick={onPin}>
              {pinActionLabel ?? "Pin this view"}
            </button>
          )}
          {showsYear && onReset && (
            <button type="button" className={styles.toggleButton} onClick={onReset}>
              Reset live view
            </button>
          )}
        </div>
      )}

      {children}
    </article>
  );
}
