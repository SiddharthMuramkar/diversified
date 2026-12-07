"use client";

import { useId, useState } from "react";
import {
  DMART_ASSESSMENT_SOURCE,
  getLesson1AssessmentItems,
  interpretAndLimitsFieldOptions,
  isLesson1Complete,
  selectAndReadFieldOptions,
  type InterpretAndLimitsSubmission,
  type Lesson1OutcomeId,
  type Lesson1Progress,
  type Lesson1Submission,
  type PublicInterpretAndLimitsItem,
  type PublicSelectAndReadItem,
  type SelectAndReadSubmission,
} from "@/lib/pilot/lesson1-assessment";
import {
  FeedbackBanner,
  LabeledSelect,
  PilotAssessmentFrame,
  RadioChoiceFieldset,
  ScopeAndUnitFields,
  type FeedbackState,
} from "./pilot-assessment-parts";
import styles from "./pilot-workbench.module.css";

const emptySelectAndRead: SelectAndReadSubmission = {
  kind: "select-and-read",
  inventory: { statement: "", line: "", time: "" },
  profit: { statement: "", line: "", time: "" },
  operatingCash: { statement: "", line: "", time: "" },
  scope: "",
  unit: "",
  reason: "",
};

const emptyInterpretAndLimits: InterpretAndLimitsSubmission = {
  kind: "interpret-and-limits",
  answer: "",
  revenueAndProfitStatement: "",
  operatingAndReconcilingStatement: "",
  closingCashStatement: "",
  scope: "",
  unit: "",
  measuresReason: "",
  limitsReason: "",
};

export default function PilotLesson1Assessment({
  progress,
  ready,
  nextLessonHref,
  onStart,
  onRequestCoaching,
  onSelectOutcome,
  onSubmitOutcome,
}: {
  progress: Lesson1Progress;
  ready: boolean;
  nextLessonHref?: string;
  onStart: () => void;
  onRequestCoaching?: () => void;
  onSelectOutcome: (outcomeId: Lesson1OutcomeId) => void;
  onSubmitOutcome: (
    outcomeId: Lesson1OutcomeId,
    submission: Lesson1Submission,
  ) => { passed: boolean; feedback: string };
}) {
  const [feedbackByItem, setFeedbackByItem] = useState<Record<string, FeedbackState>>({});
  const items = getLesson1AssessmentItems(progress);
  const activeItem = items.find((item) => item.outcomeId === progress.activeOutcomeId) ?? items[0];

  function recordSubmission(outcomeId: Lesson1OutcomeId, submission: Lesson1Submission) {
    const res = onSubmitOutcome(outcomeId, submission);
    setFeedbackByItem((prev) => ({
      ...prev,
      [activeItem.id]: { passed: res.passed, text: res.feedback },
    }));
  }

  return (
    <PilotAssessmentFrame
      intro="Start whenever you are ready—no Checkpoints or sign-in required. Use Avenue Supermarts (DMart)’s audited consolidated filing to demonstrate both outcomes independently. Retries carry no penalty."
      assessmentStarted={progress.assessmentStarted}
      ready={ready}
      tabs={items.map((item) => ({
        outcomeId: item.outcomeId,
        outcomeTitle: item.outcomeTitle,
        earned: progress.outcomes[item.outcomeId].independentCredit,
      }))}
      activeOutcomeId={progress.activeOutcomeId}
      activeOutcomeTitle={activeItem.outcomeTitle}
      complete={isLesson1Complete(progress)}
      nextLessonHref={nextLessonHref}
      onStart={onStart}
      onSelectOutcome={onSelectOutcome}
      filingCard={(
        <>
          <strong>Filing evidence for both outcomes</strong>
          <a href={DMART_ASSESSMENT_SOURCE.url} target="_blank" rel="noreferrer">
            {DMART_ASSESSMENT_SOURCE.title} (opens in a new tab)
          </a>
          <span className={styles.metaLine}>
            Issuer: {DMART_ASSESSMENT_SOURCE.issuer} · Open the audited consolidated statements (PDF pp. 14–16)
            to check each line, date or period, scope, and unit.
          </span>
        </>
      )}
    >
      <p>{activeItem.prompt}</p>
      <p role="status">
        {progress.outcomes[activeItem.outcomeId].itemEligibility[activeItem.id] === "coached-practice"
          ? "Practice only — all authored items for this outcome have been coached. No independent credit can be earned on this item."
          : activeItem.variant === "replacement"
            ? "Fresh independent item — previous coached items are practice only."
            : "Independent item"}
      </p>
      <p className={styles.metaLine}>A completed Tutor reply during the assessment makes the current item practice and offers a fresh item. Failed replies do not affect credit.</p>
      {onRequestCoaching && (
        <button type="button" className={styles.primaryBtn} disabled={!ready} onClick={onRequestCoaching}>
          Ask Tutor for help on this item
        </button>
      )}
      {activeItem.outcomeId === "select-and-read" ? (
        <SelectAndReadForm
          key={activeItem.id}
          item={activeItem}
          disabled={!ready}
          feedback={feedbackByItem[activeItem.id] ?? null}
          onSubmit={(submission) => recordSubmission("select-and-read", submission)}
        />
      ) : (
        <InterpretAndLimitsForm
          key={activeItem.id}
          item={activeItem}
          disabled={!ready}
          feedback={feedbackByItem[activeItem.id] ?? null}
          onSubmit={(submission) => recordSubmission("interpret-and-limits", submission)}
        />
      )}
    </PilotAssessmentFrame>
  );
}

function LocatorRow({
  title,
  prefix,
  value,
  onChange,
}: {
  title: string;
  prefix: string;
  value: { statement: string; line: string; time: string };
  onChange: (next: { statement: string; line: string; time: string }) => void;
}) {
  return (
    <div className={styles.locatorGroup}>
      <strong>{title}</strong>
      <div className={styles.locatorGrid}>
        <LabeledSelect
          id={`${prefix}-statement`}
          label="Statement"
          placeholder="Choose statement"
          value={value.statement}
          options={selectAndReadFieldOptions.statements}
          onChange={(statement) => onChange({ ...value, statement })}
        />
        <LabeledSelect
          id={`${prefix}-line`}
          label="Filing line"
          placeholder="Choose line"
          value={value.line}
          options={selectAndReadFieldOptions.lines}
          onChange={(line) => onChange({ ...value, line })}
        />
        <LabeledSelect
          id={`${prefix}-time`}
          label="Date or period"
          placeholder="Choose date or period"
          value={value.time}
          options={selectAndReadFieldOptions.times}
          onChange={(time) => onChange({ ...value, time })}
        />
      </div>
    </div>
  );
}

function SelectAndReadForm({
  item,
  disabled,
  feedback,
  onSubmit,
}: {
  item: PublicSelectAndReadItem;
  disabled: boolean;
  feedback: FeedbackState;
  onSubmit: (submission: SelectAndReadSubmission) => void;
}) {
  const id = useId();
  const [form, setForm] = useState<SelectAndReadSubmission>(emptySelectAndRead);

  return (
    <form
      className={styles.tutorStream}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(form);
      }}
    >
      <LocatorRow
        title={item.rowLabels[0]}
        prefix={`${id}-inv`}
        value={form.inventory}
        onChange={(inventory) => setForm((prev) => ({ ...prev, inventory }))}
      />
      <LocatorRow
        title={item.rowLabels[1]}
        prefix={`${id}-profit`}
        value={form.profit}
        onChange={(profit) => setForm((prev) => ({ ...prev, profit }))}
      />
      <LocatorRow
        title={item.rowLabels[2]}
        prefix={`${id}-cash`}
        value={form.operatingCash}
        onChange={(operatingCash) => setForm((prev) => ({ ...prev, operatingCash }))}
      />

      <ScopeAndUnitFields
        idPrefix={id}
        title="4. Reporting scope and unit across all three lines"
        scope={form.scope}
        unit={form.unit}
        scopes={selectAndReadFieldOptions.scopes}
        units={selectAndReadFieldOptions.units}
        onScopeChange={(scope) => setForm((prev) => ({ ...prev, scope }))}
        onUnitChange={(unit) => setForm((prev) => ({ ...prev, unit }))}
      />

      <RadioChoiceFieldset
        legend={item.reasonLegend}
        name={`${id}-reason`}
        value={form.reason}
        options={item.reasons}
        disabled={disabled}
        onChange={(reason) => setForm((prev) => ({ ...prev, reason }))}
      />

      <FeedbackBanner feedback={feedback} />

      <div>
        <button className={styles.primaryBtn} type="submit" disabled={disabled}>
          Check Outcome 1
        </button>
      </div>
    </form>
  );
}

function InterpretAndLimitsForm({
  item,
  disabled,
  feedback,
  onSubmit,
}: {
  item: PublicInterpretAndLimitsItem;
  disabled: boolean;
  feedback: FeedbackState;
  onSubmit: (submission: InterpretAndLimitsSubmission) => void;
}) {
  const id = useId();
  const [form, setForm] = useState<InterpretAndLimitsSubmission>(emptyInterpretAndLimits);

  return (
    <form
      className={styles.tutorStream}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(form);
      }}
    >
      <RadioChoiceFieldset
        legend={item.answerLegend}
        name={`${id}-answer`}
        value={form.answer}
        options={item.answers}
        disabled={disabled}
        onChange={(answer) => setForm((prev) => ({ ...prev, answer }))}
      />

      <div className={styles.locatorGroup}>
        <strong>2. Tie your answer to DMart’s statements</strong>
        <div className={styles.locatorGrid}>
          <LabeledSelect
            id={`${id}-pl`}
            label="Where revenue and total profit sit"
            placeholder="Choose statement & period"
            value={form.revenueAndProfitStatement}
            options={interpretAndLimitsFieldOptions.revenueAndProfitStatements}
            onChange={(revenueAndProfitStatement) =>
              setForm((prev) => ({ ...prev, revenueAndProfitStatement }))
            }
          />
          <LabeledSelect
            id={`${id}-cf`}
            label="Where operating & reconciling cash sit"
            placeholder="Choose statement & period"
            value={form.operatingAndReconcilingStatement}
            options={interpretAndLimitsFieldOptions.operatingAndReconcilingStatements}
            onChange={(operatingAndReconcilingStatement) =>
              setForm((prev) => ({ ...prev, operatingAndReconcilingStatement }))
            }
          />
          <LabeledSelect
            id={`${id}-closing`}
            label="Where 31 March closing cash sits"
            placeholder="Choose filing source"
            value={form.closingCashStatement}
            options={interpretAndLimitsFieldOptions.closingCashStatements}
            onChange={(closingCashStatement) =>
              setForm((prev) => ({ ...prev, closingCashStatement }))
            }
          />
        </div>
      </div>

      <ScopeAndUnitFields
        idPrefix={id}
        title="Reporting scope and unit"
        scope={form.scope}
        unit={form.unit}
        scopes={interpretAndLimitsFieldOptions.scopes}
        units={interpretAndLimitsFieldOptions.units}
        onScopeChange={(scope) => setForm((prev) => ({ ...prev, scope }))}
        onUnitChange={(unit) => setForm((prev) => ({ ...prev, unit }))}
      />

      <RadioChoiceFieldset
        legend={item.measuresLegend}
        name={`${id}-measures-reason`}
        value={form.measuresReason}
        options={item.measuresReasons}
        disabled={disabled}
        onChange={(measuresReason) => setForm((prev) => ({ ...prev, measuresReason }))}
      />

      <RadioChoiceFieldset
        legend={item.limitsLegend}
        name={`${id}-limits-reason`}
        value={form.limitsReason}
        options={item.limitsReasons}
        disabled={disabled}
        onChange={(limitsReason) => setForm((prev) => ({ ...prev, limitsReason }))}
      />

      <FeedbackBanner feedback={feedback} />

      <div>
        <button className={styles.primaryBtn} type="submit" disabled={disabled}>
          Check Outcome 2
        </button>
      </div>
    </form>
  );
}
