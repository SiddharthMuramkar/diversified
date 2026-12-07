"use client";

import { usePreparedWidget } from "./use-prepared-widget";
import { type ReactNode } from "react";
import { TUTOR_LESSON_ID } from "@/lib/tutor/corpus";
import type { LessonWorkspaceProps } from "@/lib/lesson-workspaces";
import {
  PILOT_LESSON1_PROGRESS_KEY,
  initialLesson1Progress,
  coachLesson1Item,
  canCoachLesson1Item,
  getLesson1AssessmentItems,
  parseLesson1Progress,
  selectLesson1Outcome,
  startLesson1Assessment,
  submitLesson1Assessment,
  type Lesson1OutcomeId,
  type Lesson1Progress,
  type Lesson1Submission,
} from "@/lib/pilot/lesson1-assessment";
import { describeStatementComparison, type StatementWidgetInputs } from "@/lib/pilot/statement-widget";
import { isStatementComposition, type ComposedStatementInputs } from "@/lib/pilot/statement-composition";
import { PILOT_LESSON1 } from "@/lib/pilot/lesson-data";
import { widgetTitle } from "@/lib/pilot/pane-titles";
import PilotLesson1Assessment from "./pilot-lesson1-assessment";
import { assessmentCoachingQuestion } from "@/lib/pilot/assessment-core";
import PilotTutorComposer, { PilotTutorTranscript, usePilotTutorConversation } from "./pilot-tutor-composer";
import PilotStatementWidget, { PilotComposedStatementWidget } from "./pilot-statement-widget";
import PilotWorkbenchShell, {
  PinnedViewComparison,
  usePilotAssessmentProgress,
  type ShellWidgetPane,
} from "./pilot-workbench-shell";
import styles from "./pilot-workbench.module.css";

export default function PilotLesson1Workspace({
  heading,
  nextLessonHref,
  tutorAccess,
}: LessonWorkspaceProps & { tutorAccess?: ReactNode }) {
  // Widget panes live in memory; Pinned views are kept in Saved notes, never in assessment progress.
  const workbench = usePreparedWidget<StatementWidgetInputs | ComposedStatementInputs>(PILOT_LESSON1);
  const { progress, progressRef, storageStatus, ready, commitProgress } =
    usePilotAssessmentProgress<Lesson1Progress>({
      storageKey: PILOT_LESSON1_PROGRESS_KEY,
      initialProgress: initialLesson1Progress,
      parseProgress: parseLesson1Progress,
    });

  const conversation = usePilotTutorConversation(workbench.questionContext, TUTOR_LESSON_ID, workbench.receive);

  function requestCoaching() {
    const current = progressRef.current;
    if (!ready || !canCoachLesson1Item(current)) return;
    const outcomeId = current.activeOutcomeId;
    const item = getLesson1AssessmentItems(current).find((candidate) => candidate.outcomeId === outcomeId);
    if (item) conversation.submit(assessmentCoachingQuestion(item.prompt), () =>
      commitProgress(coachLesson1Item(progressRef.current, outcomeId, item.id)),
    );
  }

  function handleStartAssessment() {
    if (!ready) return;
    commitProgress(startLesson1Assessment(progressRef.current));
  }

  function handleSelectOutcome(outcomeId: Lesson1OutcomeId) {
    if (!ready) return;
    commitProgress(selectLesson1Outcome(progressRef.current, outcomeId));
  }

  function handleSubmitOutcome(outcomeId: Lesson1OutcomeId, submission: Lesson1Submission) {
    const result = submitLesson1Assessment(progressRef.current, outcomeId, submission);
    commitProgress(result.progress);
    return { passed: result.passed, feedback: result.feedback };
  }

  const { sending } = conversation.state;
  type Pane = (typeof workbench.panes)[number];

  /** A Composed Widget or the Prepared statements Widget, live or as a Pinned view. */
  function widgetFor(pane: Pane) {
    const { key, inputs, selection } = pane;
    const live = pane.view === "live";
    if (isStatementComposition(selection) && "year" in inputs) {
      return live ? (
        <PilotComposedStatementWidget
          selection={selection}
          inputs={inputs}
          onYearChange={(year) => workbench.edit(key, { year })}
          onReset={() => workbench.edit(key, pane.resetInputs)}
        />
      ) : <PilotComposedStatementWidget selection={selection} inputs={inputs} variant="pinned" />;
    }
    if (!("statement" in inputs)) return null;
    return live ? (
      <PilotStatementWidget
        annotation={pane.annotation}
        inputs={inputs}
        onPatch={(patch) => workbench.edit(key, { ...inputs, ...patch })}
        onReset={() => workbench.edit(key, pane.resetInputs)}
      />
    ) : <PilotStatementWidget inputs={inputs} variant="pinned" />;
  }

  const panes = workbench.panes.map((pane): ShellWidgetPane => {
    const other = workbench.panes.find((candidate) => candidate.key !== pane.key);
    // The live-versus-pinned comparison reads two statement views; a Composed Widget on either side has none.
    const comparison = pane.view === "pinned" && other?.view === "live" && "statement" in pane.inputs && "statement" in other.inputs
      ? describeStatementComparison(other.inputs, pane.inputs)
      : null;
    const composed = isStatementComposition(pane.selection);
    return {
      key: pane.key,
      position: pane.position,
      view: pane.view,
      widgetTitle: widgetTitle(pane.selection),
      regionLabel: pane.view === "pinned" ? "Pinned financial statement view"
        : composed ? "Composed financial statement Widget" : "Prepared financial statement Widget",
      feedback: workbench.feedback(pane.position, conversation.submit, sending),
      renderKey: pane.renderKey,
      ...(pane.view === "live" && { onPin: () => workbench.pin(pane.key), pinLabel: pane.pinActionLabel }),
      onClose: () => workbench.close(pane.key),
      onRendered: () => workbench.rendered(pane.key),
      onRenderFailure: () => workbench.renderFailed(pane.key),
      children: pane.view === "live" ? widgetFor(pane) : (
        <div className={styles.pinnedStack}>
          {widgetFor(pane)}
          {comparison && (
            <PinnedViewComparison
              comparison={{
                direction: comparison.direction,
                summary: comparison.summary,
                deltaLabel: comparison.deltaFormatted
                  ? `Change: ${comparison.deltaFormatted}`
                  : `Live: ${comparison.liveFigure.formatted} · Pinned: ${comparison.pinnedFigure.formatted}`,
              }}
            />
          )}
        </div>
      ),
    };
  });

  return (
    <PilotWorkbenchShell
      heading={heading}
      tutorAccess={tutorAccess}
      storageStatus={storageStatus}
      notesStorageStatus={workbench.notesStorage}
      savedNotes={workbench.notesPanel}
      tutorConversation={<PilotTutorTranscript state={conversation.state} marker={(turn) => workbench.marker(turn.turnId)} belowAnswer={(turn) => workbench.closeQuestion(turn.turnId)} />}
      composer={<PilotTutorComposer {...conversation} />}
      panes={panes}
      closedFeedback={workbench.feedback("top", conversation.submit, sending)}
      onReopen={workbench.reopen}
      announcement={workbench.announcement}
      tutorReading={(
        <>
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
        </>
      )}
      assessment={(
        <PilotLesson1Assessment
          progress={progress}
          ready={ready && !conversation.state.sending}
          onRequestCoaching={requestCoaching}
          nextLessonHref={nextLessonHref}
          onStart={handleStartAssessment}
          onSelectOutcome={handleSelectOutcome}
          onSubmitOutcome={handleSubmitOutcome}
        />
      )}
    />
  );
}
