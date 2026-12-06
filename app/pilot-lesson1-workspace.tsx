"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LessonWorkspaceProps } from "@/lib/lesson-workspaces";
import {
  PILOT_LESSON1_PROGRESS_KEY,
  initialLesson1Progress,
  parseLesson1Progress,
  selectLesson1Outcome,
  startLesson1Assessment,
  submitLesson1Assessment,
  type Lesson1OutcomeId,
  type Lesson1Progress,
  type Lesson1Submission,
} from "@/lib/pilot/lesson1-assessment";
import {
  DEFAULT_STATEMENT_WIDGET_INPUTS,
  type StatementWidgetInputs,
} from "@/lib/pilot/statement-widget";
import PilotLesson1Assessment from "./pilot-lesson1-assessment";
import PilotStatementWidget from "./pilot-statement-widget";
import styles from "./pilot-workbench.module.css";

type StorageStatus = "loading" | "local" | "memory-only";

const storageMessage: Record<StorageStatus, string> = {
  loading: "Checking saved assessment progress…",
  local: "Assessment progress stays in this browser.",
  "memory-only": "Assessment progress is temporary while browser storage is unavailable.",
};

function PaneIcon({ kind }: { kind: "tutor" | "widget" | "pin" }) {
  return (
    <svg className={styles.paneIcon} aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
      {kind === "tutor" && (
        <>
          <path d="M2.5 3.5h11v7H7l-3 2v-2H2.5z" stroke="currentColor" strokeLinejoin="round" />
          <path d="M5.5 7h5" stroke="currentColor" strokeLinecap="round" />
        </>
      )}
      {kind === "widget" && (
        <>
          <rect x="2.25" y="2.5" width="11.5" height="11" rx="1.5" stroke="currentColor" />
          <path d="M2.5 6h11M6 6v7" stroke="currentColor" />
        </>
      )}
      {kind === "pin" && (
        <path d="M3 4.5h10v7H3zM5.5 7.25h5m-5 2h3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export default function PilotLesson1Workspace({
  heading,
  nextLessonHref,
  tutorAccess,
}: LessonWorkspaceProps & { tutorAccess?: ReactNode }) {
  const [widgetInputs, setWidgetInputs] = useState<StatementWidgetInputs>(DEFAULT_STATEMENT_WIDGET_INPUTS);
  const [progress, setProgress] = useState<Lesson1Progress>(initialLesson1Progress);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>("loading");
  const progressRef = useRef(progress);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let raw: string | null;
      try {
        raw = localStorage.getItem(PILOT_LESSON1_PROGRESS_KEY);
      } catch {
        setStorageStatus("memory-only");
        return;
      }
      if (raw !== null) {
        try {
          const restored = parseLesson1Progress(JSON.parse(raw));
          if (restored) {
            progressRef.current = restored;
            setProgress(restored);
          }
        } catch {
          // Malformed JSON leaves progress at its initial state without disabling storage.
        }
      }
      setStorageStatus("local");
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function commitProgress(next: Lesson1Progress) {
    progressRef.current = next;
    setProgress(next);
    try {
      localStorage.setItem(PILOT_LESSON1_PROGRESS_KEY, JSON.stringify(next));
      setStorageStatus("local");
    } catch {
      setStorageStatus("memory-only");
    }
  }

  function handleStartAssessment() {
    if (storageStatus === "loading") return;
    commitProgress(startLesson1Assessment(progressRef.current));
  }

  function handleSelectOutcome(outcomeId: Lesson1OutcomeId) {
    if (storageStatus === "loading") return;
    commitProgress(selectLesson1Outcome(progressRef.current, outcomeId));
  }

  function handleSubmitOutcome(outcomeId: Lesson1OutcomeId, submission: Lesson1Submission) {
    const result = submitLesson1Assessment(progressRef.current, outcomeId, submission);
    commitProgress(result.progress);
    return { passed: result.passed, feedback: result.feedback };
  }

  return (
    <div className={styles.shell}>
      <header className={styles.lessonRail}>{heading}</header>

      <div className={styles.workbench}>
        <section className={styles.pane} id="tutor-pane" tabIndex={-1} aria-labelledby="tutor-pane-title">
          <header className={styles.paneHead}>
            <div className={styles.paneName}>
              <PaneIcon kind="tutor" />
              <h2 id="tutor-pane-title">Tutor</h2>
            </div>
            <a className={styles.jumpLink} href="#widget-pane-title">
              Jump to Widget ↓
            </a>
          </header>

          <div className={styles.paneScroll} role="region" aria-label="Lesson reading and Final assessment" tabIndex={0}>
            {tutorAccess}

            <div className={styles.tutorStream}>
              <article className={styles.tutorTurn}>
                <p className={styles.speaker}>Lesson guide · Trent Limited (FY 2025–26 & FY 2024–25)</p>
                <h3 className={styles.turnTitle}>1. Dates versus periods: stock versus flow</h3>
                <p>
                  A company’s accounts answer three distinct questions using three main statements.
                  Start with the <strong>Balance sheet</strong> on the right: it defaults to{" "}
                  <strong>One year</strong> as at 31 March 2026 and works like a photograph on one
                  date. On that closing day, Trent Limited held ₹2,289.01 crore of inventories on its
                  shelves and ₹281.36 crore of cash. Total assets of ₹11,728.58 crore equal total
                  liabilities of ₹4,620.62 crore plus total equity of ₹7,107.96 crore.
                </p>
                <p>
                  Why is inventory reported on a single date? Because unsold stock is what sits in stores
                  and warehouses at the end of 31 March, not the merchandise Trent sold over the year.
                  Switch the Widget to <strong>Income statement</strong> or{" "}
                  <strong>Cash flow statement</strong> to read flows <em>over a period</em> (the year
                  ended 31 March 2026): ₹20,074.21 crore in revenue from operations and ₹1,721.33 crore
                  in total profit.
                </p>
              </article>

              <article className={styles.tutorTurn}>
                <h3 className={styles.turnTitle}>2. Follow one same-day retail sale across all three</h3>
                <p>
                  Imagine a shopper buys clothes at a Trent store and pays at the counter on the same
                  day. When the customer takes the goods, the retailer recognizes revenue for the sale
                  and records the cost of those goods sold; together they shape profit on the income
                  statement. On the balance sheet, inventory falls by the cost of the goods that left
                  the shelf and cash rises by the receipt. On the cash flow statement, that cash
                  collection flows into operating cash flow.
                </p>
                <p className={styles.metaLine}>
                  Published consolidated statements report whole-group aggregates across the year—not an
                  individual receipt or item cost as a separate row.
                </p>
              </article>

              <article className={styles.tutorTurn}>
                <h3 className={styles.turnTitle}>3. How profit can stay positive while cash falls</h3>
                <p>
                  Open the <strong>Cash flow statement</strong> in the Widget. In FY 2025–26, Trent
                  earned ₹1,721.33 crore in total profit and generated +₹2,667.62 crore of cash from
                  operating activities. Yet total cash fell by −₹57.11 crore because investing outflows
                  (−₹1,578.36 crore, such as new store equipment and assets) and financing outflows
                  (−₹1,147.61 crore) outweighed operations, with a +₹1.24 crore exchange effect.
                </p>
                <p>
                  Now turn on <strong>Compare years</strong>. Notice that FY 2024–25’s closing cash of
                  ₹338.47 crore (which rose by +₹43.52 crore from the four cash flow lines plus +₹0.40
                  crore of cash taken over on acquisition from ₹294.55 crore opening cash) becomes FY
                  2025–26’s opening cash of ₹338.47 crore, before falling −₹57.11 crore to ₹281.36 crore
                  at 31 March 2026.
                </p>
              </article>

              <article className={styles.tutorTurn}>
                <h3 className={styles.turnTitle}>4. What historical statements cannot tell you</h3>
                <p>
                  Audited consolidated accounts report what has already happened under a defined scope
                  and unit (here, Trent Limited’s group statements in ₹ crore). They do not tell you
                  today’s market value for Trent’s shares, and past profit or cash flow cannot guarantee
                  next year’s earnings.
                </p>
                <div className={styles.calloutBox}>
                  <span className={styles.calloutLabel}>Try the Widget before the assessment</span>
                  <p>
                    Check 11,728.58 = 4,620.62 + 7,107.96 on the Balance sheet, switch to Income
                    statement and Cash flow statement, then enable Compare years to trace FY 2024–25
                    closing cash into FY 2025–26 opening cash.
                  </p>
                </div>
              </article>

              <PilotLesson1Assessment
                progress={progress}
                ready={storageStatus !== "loading"}
                nextLessonHref={nextLessonHref}
                onStart={handleStartAssessment}
                onSelectOutcome={handleSelectOutcome}
                onSubmitOutcome={handleSubmitOutcome}
              />

              <p className={styles.metaLine} role={storageStatus === "memory-only" ? "status" : undefined}>
                {storageMessage[storageStatus]}
              </p>
            </div>
          </div>

          <div className={styles.composerRail}>
            <span className={styles.promptMarker} aria-hidden="true">›</span>
            <span>Public reading and assessment work without signing in. Live Tutor turns arrive in a later update.</span>
          </div>
        </section>

        <div className={styles.rightColumn}>
          <section className={styles.pane} id="widget-pane" aria-labelledby="widget-pane-title">
            <header className={styles.paneHead}>
              <div className={styles.paneName}>
                <PaneIcon kind="widget" />
                <h2 id="widget-pane-title" tabIndex={-1}>Widget</h2>
              </div>
              <a className={styles.jumpLink} href="#tutor-pane">
                Back to Tutor ↑
              </a>
            </header>
            <div className={styles.paneScroll} role="region" aria-label="Prepared financial statement Widget" tabIndex={0}>
              <PilotStatementWidget
                inputs={widgetInputs}
                onPatch={(patch) => setWidgetInputs((prev) => ({ ...prev, ...patch }))}
              />
            </div>
          </section>

          <section className={styles.pane} id="pinned-pane" aria-labelledby="pinned-pane-title">
            <header className={styles.paneHead}>
              <div className={styles.paneName}>
                <PaneIcon kind="pin" />
                <h2 id="pinned-pane-title" tabIndex={-1}>Pinned comparison</h2>
              </div>
              <a className={styles.jumpLink} href="#tutor-pane">
                Back to Tutor ↑
              </a>
            </header>
            <div className={styles.paneScroll} role="region" aria-label="Pinned comparison" tabIndex={0}>
              <div className={styles.emptyPin}>
                <div className={styles.widgetIntro}>
                  <h3>No pinned statement</h3>
                  <span className={styles.stateTag} data-state="pinned">Empty frame</span>
                </div>
                <p className={styles.metaLine}>
                  Pinning a fixed statement snapshot arrives in a later workbench update. For now, use
                  Compare years above to place FY 2024–25 and FY 2025–26 side by side.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
