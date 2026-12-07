"use client";

import { usePilotWorkbench } from "./use-pilot-workbench";
import { type ReactNode } from "react";
import type { LessonWorkspaceProps } from "@/lib/lesson-workspaces";
import {
  PILOT_LESSON2_PROGRESS_KEY,
  initialLesson2Progress,
  coachLesson2Item,
  canCoachLesson2Item,
  getLesson2AssessmentItems,
  parseLesson2Progress,
  selectLesson2Outcome,
  startLesson2Assessment,
  submitLesson2Assessment,
  type Lesson2OutcomeId,
  type Lesson2Progress,
  type Lesson2Submission,
} from "@/lib/pilot/lesson2-assessment";
import {
  PREPARED_SALE_TIMING_WIDGET_ID,
  describeSaleTimingComparison,
  type SaleTimingWidgetInputs,
} from "@/lib/pilot/sale-timing-widget";
import { PILOT_LESSON2 } from "@/lib/pilot/lesson-data";
import { widgetTitle } from "@/lib/pilot/pane-titles";
import { TRENT_REVENUE_FILING } from "@/lib/pilot/trent-revenue";
import { TUTOR_LESSON2_ID } from "@/lib/tutor/corpus";
import { assessmentCoachingQuestion } from "@/lib/pilot/assessment-core";
import PilotTutorComposer, { PilotTutorTranscript, usePilotTutorConversation } from "./pilot-tutor-composer";
import PilotLesson2Assessment from "./pilot-lesson2-assessment";
import PilotSaleTimingWidget from "./pilot-sale-timing-widget";
import PilotWorkbenchShell, {
  PinnedViewComparison,
  usePilotAssessmentProgress,
  type ShellWidgetPane,
} from "./pilot-workbench-shell";
import styles from "./pilot-workbench.module.css";

export default function PilotLesson2Workspace({
  heading,
  nextLessonHref,
  tutorAccess,
}: LessonWorkspaceProps & { tutorAccess?: ReactNode }) {
  // Widget panes live in memory; Pinned views are kept in Saved notes, never in assessment progress.
  const workbench = usePilotWorkbench<SaleTimingWidgetInputs>(PILOT_LESSON2);
  const { progress, progressRef, storageStatus, ready, commitProgress } =
    usePilotAssessmentProgress<Lesson2Progress>({
      storageKey: PILOT_LESSON2_PROGRESS_KEY,
      initialProgress: initialLesson2Progress,
      parseProgress: parseLesson2Progress,
    });

  const conversation = usePilotTutorConversation(workbench.questionContext, TUTOR_LESSON2_ID, workbench.receive);

  function requestCoaching() {
    const current = progressRef.current;
    if (!ready || !canCoachLesson2Item(current)) return;
    const outcomeId = current.activeOutcomeId;
    const item = getLesson2AssessmentItems(current).find((candidate) => candidate.outcomeId === outcomeId);
    if (item) conversation.submit(assessmentCoachingQuestion(item.prompt), () =>
      commitProgress(coachLesson2Item(progressRef.current, outcomeId, item.id)),
    );
  }

  function handleStartAssessment() {
    if (!ready) return;
    commitProgress(startLesson2Assessment(progressRef.current));
  }

  function handleSelectOutcome(outcomeId: Lesson2OutcomeId) {
    if (!ready) return;
    commitProgress(selectLesson2Outcome(progressRef.current, outcomeId));
  }

  function handleSubmitOutcome(outcomeId: Lesson2OutcomeId, submission: Lesson2Submission) {
    const result = submitLesson2Assessment(progressRef.current, outcomeId, submission);
    commitProgress(result.progress);
    return { passed: result.passed, feedback: result.feedback };
  }

  const { sending } = conversation.state;
  const panes = workbench.panes.map((pane): ShellWidgetPane => {
    const other = workbench.panes.find((candidate) => candidate.key !== pane.key);
    const comparison = pane.view === "pinned" && other?.view === "live" ? describeSaleTimingComparison(other.inputs, pane.inputs) : null;
    const { selection } = pane;
    const composition = selection.kind === "composed" && selection.widgetId === PREPARED_SALE_TIMING_WIDGET_ID ? selection : undefined;
    return {
      key: pane.key,
      position: pane.position,
      view: pane.view,
      widgetTitle: widgetTitle(selection),
      regionLabel: pane.view === "pinned" ? "Pinned ₹100 order timing view" : "Hypothetical ₹100 order timing Widget",
      feedback: workbench.feedback(pane.position, conversation.submit, sending),
      renderKey: pane.renderKey,
      ...(pane.view === "live" && { onPin: () => workbench.pin(pane.key), pinLabel: pane.pinActionLabel }),
      onClose: () => workbench.close(pane.key),
      onRendered: () => workbench.rendered(pane.key),
      onRenderFailure: () => workbench.renderFailed(pane.key),
      children: pane.view === "live" ? (
        <PilotSaleTimingWidget
          inputs={pane.inputs}
          composition={composition}
          onPatch={(patch) => workbench.edit(pane.key, { ...pane.inputs, ...patch })}
          onReset={() => workbench.edit(pane.key, pane.resetInputs)}
        />
      ) : (
        <div className={styles.pinnedStack}>
          <PilotSaleTimingWidget inputs={pane.inputs} composition={composition} variant="pinned" />
          {comparison && (
            <PinnedViewComparison
              comparison={{
                direction: comparison.direction,
                summary: comparison.summary,
                deltaLabel: `Change in March revenue: ${comparison.deltaFormatted}`,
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
      tutorConversation={<PilotTutorTranscript state={conversation.state} marker={(turn) => workbench.marker(turn.turnId)} belowAnswer={(turn) => workbench.closeQuestion(turn.turnId)} />}
      composer={<PilotTutorComposer {...conversation} />}
      storageStatus={storageStatus}
      notesStorageStatus={workbench.notesStorage}
      savedNotes={workbench.notesPanel}
      panes={panes}
      closedFeedback={workbench.feedback("top", conversation.submit, sending)}
      onReopen={workbench.reopen}
      announcement={workbench.announcement}
      tutorReading={(
        <>
          <article className={styles.tutorTurn}>
            <p className={styles.speaker}>Lesson guide · Trent Limited (FY 2025–26 consolidated)</p>
            <h3 className={styles.turnTitle}>1. Ordinary goods sales count when control passes</h3>
            <p>
              A customer can pay on a different day from the day goods arrive. Under{" "}
              <a href={TRENT_REVENUE_FILING.sources.policy.url} target="_blank" rel="noreferrer">
                Trent Limited’s consolidated revenue recognition policy (PDF p. 217, printed pp. 338–339)
              </a>
              , revenue from ordinary sales of goods is recognized when control of the goods passes
              to the customer (on delivery in this retail example), not simply when cash moves.
            </p>
            <p className={styles.metaLine}>
              Note: Some service or long-term contracts recognize revenue over time as performance
              obligations are satisfied, rather than at a single delivery date.
            </p>
          </article>

          <article className={styles.tutorTurn}>
            <h3 className={styles.turnTitle}>2. Trade receivables versus customer advances</h3>
            <p>
              When goods are delivered before payment, the customer owes cash: that asset is a{" "}
              <strong>trade receivable</strong>, and collecting it later swaps the receivable for
              cash without creating a second sale. When a customer pays before delivery, the receipt
              is not revenue yet—it creates an <strong>income received in advance</strong>{" "}
              liability until the company delivers the goods.
            </p>
            <p>
              On 31 March 2026 (Consolidated · Audited · ₹ crore),{" "}
              <a
                href={TRENT_REVENUE_FILING.sources.receivablesAndAdvances.url}
                target="_blank"
                rel="noreferrer"
              >
                Notes 10 and 12 (PDF p. 225, printed pp. 354–355)
              </a>{" "}
              report <strong>₹51.14 crore</strong> in net trade receivables (Reported) and{" "}
              <strong>₹6.69 crore</strong> in income received in advance (Reported). Neither
              consolidated closing balance identifies an individual order or payment date.
            </p>
          </article>

          <article className={styles.tutorTurn}>
            <h3 className={styles.turnTitle}>3. Merchandise cost follows the sale, not supplier payments</h3>
            <p>
              Paying a supplier does not by itself create cost of sales. Unsold merchandise stays in{" "}
              <strong>inventory</strong> on the balance sheet (₹2,289.01 crore held at 31 March
              2026, Reported). Only when goods transfer to customers does their related cost leave
              inventory and enter profit alongside revenue.
            </p>
            <p>
              For the year ended 31 March 2026, Trent’s{" "}
              <a
                href={TRENT_REVENUE_FILING.sources.profitAndLoss.url}
                target="_blank"
                rel="noreferrer"
              >
                Statement of profit and loss (PDF p. 213, printed p. 331)
              </a>{" "}
              and{" "}
              <a
                href={TRENT_REVENUE_FILING.sources.merchandiseCostNote.url}
                target="_blank"
                rel="noreferrer"
              >
                Note 26 (PDF p. 228, printed pp. 360–361)
              </a>{" "}
              report ₹11,496.89 crore in purchases of stock-in-trade (Reported) less ₹232.18 crore
              for the inventory adjustment (Reported), giving a{" "}
              <strong>derived merchandise-cost subtotal of ₹11,264.71 crore</strong> (Derived).
              That subtotal is neither a separate reported line nor cash paid to suppliers.
            </p>

            <div
              className={styles.tableWrap}
              role="region"
              aria-label="Trent Limited FY 2025–26 revenue and merchandise cost evidence"
              tabIndex={0}
            >
              <table className={styles.statementTable}>
                <caption>
                  Trent Limited · Consolidated · Audited · ₹ crore
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Disclosure</th>
                    <th scope="col">Date / Period</th>
                    <th scope="col">Amount (₹ crore)</th>
                  </tr>
                </thead>
                <tbody>
                  {TRENT_REVENUE_FILING.disclosures.map((row) => (
                    <tr
                      key={row.key}
                      className={row.kind === "derived" ? styles.keyRow : undefined}
                    >
                      <th scope="row">
                        <span className={styles.rowTitle}>
                          <span>{row.label}</span>
                          <span className={styles.kindTag} data-kind={row.kind}>
                            {row.kind === "reported" ? "Reported" : "Derived"}
                          </span>
                        </span>
                        <span className={styles.rowNote}>
                          {row.role}{" "}
                          <a href={row.sourceUrl} target="_blank" rel="noreferrer">
                            {row.sourceLabel} (opens in a new tab)
                          </a>
                        </span>
                      </th>
                      <td>{row.periodOrDate}</td>
                      <td>{row.formatted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className={styles.tutorTurn}>
            <h3 className={styles.turnTitle}>4. Test the hypothetical ₹100 order around 31 March</h3>
            <p>
              Use the Widget on the right to switch a hypothetical ₹100 order (in rupees, not crore)
              across three delivery/payment combinations around the 31 March cutoff:
            </p>
            <div className={styles.calloutBox}>
              <span className={styles.calloutLabel}>Try all three scenarios before the assessment</span>
              <p>
                Compare <strong>31 March delivery / 2 April payment</strong> with{" "}
                <strong>31 March delivery / 30 March payment</strong> to see why shifting payment
                alone does not move revenue or cost out of March, then switch to{" "}
                <strong>2 April delivery / 30 March payment</strong> to see why moving delivery
                past cutoff leaves a ₹100 advance liability and goods held in inventory.
              </p>
            </div>
          </article>
        </>
      )}
      assessment={(
        <PilotLesson2Assessment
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
