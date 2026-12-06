"use client";

import Link from "next/link";
import { useId, useState } from "react";
import {
  DMART_ASSESSMENT_SOURCE,
  getLesson1AssessmentItems,
  interpretAndLimitsFieldOptions,
  isLesson1Complete,
  outcomeOrder,
  selectAndReadFieldOptions,
  type ChoiceOption,
  type InterpretAndLimitsSubmission,
  type Lesson1OutcomeId,
  type Lesson1Progress,
  type SelectAndReadSubmission,
} from "@/lib/pilot/lesson1-assessment";
import styles from "./pilot-workbench.module.css";

type FeedbackState = {
  readonly passed: boolean;
  readonly text: string;
} | null;

const emptySelectAndRead: SelectAndReadSubmission = {
  inventory: { statement: "", line: "", time: "" },
  profit: { statement: "", line: "", time: "" },
  operatingCash: { statement: "", line: "", time: "" },
  scope: "",
  unit: "",
  reason: "",
};

const emptyInterpretAndLimits: InterpretAndLimitsSubmission = {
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
  onSelectOutcome,
  onSubmitOutcome1,
  onSubmitOutcome2,
}: {
  progress: Lesson1Progress;
  ready: boolean;
  nextLessonHref?: string;
  onStart: () => void;
  onSelectOutcome: (outcomeId: Lesson1OutcomeId) => void;
  onSubmitOutcome1: (submission: SelectAndReadSubmission) => { passed: boolean; feedback: string };
  onSubmitOutcome2: (submission: InterpretAndLimitsSubmission) => { passed: boolean; feedback: string };
}) {
  const [outcome1Feedback, setOutcome1Feedback] = useState<FeedbackState>(null);
  const [outcome2Feedback, setOutcome2Feedback] = useState<FeedbackState>(null);
  const headingId = useId();
  const items = getLesson1AssessmentItems(progress);
  const earnedCount = outcomeOrder.filter((id) => progress.outcomes[id].independentCredit).length;
  const complete = isLesson1Complete(progress);
  const activeItem = items.find((item) => item.outcomeId === progress.activeOutcomeId) ?? items[0];

  return (
    <section className={styles.assessmentSection} aria-labelledby={headingId}>
      <div className={styles.assessmentHeader}>
        <h3 id={headingId}>Final assessment · DMart transfer</h3>
        <span className={styles.creditBadge} data-earned={complete}>
          {earnedCount} of {outcomeOrder.length} outcomes earned
        </span>
      </div>

      <p className={styles.metaLine}>
        Start whenever you are ready—no Checkpoints or sign-in required. Use Avenue Supermarts (DMart)’s
        audited consolidated filing to demonstrate both outcomes independently. Retries carry no penalty.
      </p>

      {!progress.assessmentStarted ? (
        <div>
          <button
            type="button"
            className={styles.primaryBtn}
            disabled={!ready}
            onClick={onStart}
          >
            Start Final assessment
          </button>
        </div>
      ) : (
        <>
          <div className={styles.filingLinkCard}>
            <strong>Filing evidence for both outcomes</strong>
            <a href={DMART_ASSESSMENT_SOURCE.url} target="_blank" rel="noreferrer">
              {DMART_ASSESSMENT_SOURCE.title} (opens in a new tab)
            </a>
            <span className={styles.metaLine}>
              Issuer: {DMART_ASSESSMENT_SOURCE.issuer} · Open the audited consolidated statements (PDF pp. 14–16)
              to check each line, date or period, scope, and unit.
            </span>
          </div>

          <div className={styles.outcomeTabs} role="tablist" aria-label="Final assessment outcomes">
            {items.map((item, idx) => {
              const earned = progress.outcomes[item.outcomeId].independentCredit;
              const selected = progress.activeOutcomeId === item.outcomeId;
              return (
                <button
                  key={item.outcomeId}
                  type="button"
                  role="tab"
                  className={styles.outcomeTab}
                  aria-selected={selected}
                  onClick={() => onSelectOutcome(item.outcomeId)}
                >
                  <span>
                    Outcome {idx + 1}: {item.outcomeTitle}
                  </span>
                  <span className={styles.creditBadge} data-earned={earned}>
                    {earned ? "Earned" : "Open"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={styles.assessmentCard} role="tabpanel" aria-label={activeItem.outcomeTitle}>
            <p>{activeItem.prompt}</p>
            {activeItem.outcomeId === "select-and-read" ? (
              <SelectAndReadForm
                disabled={!ready}
                feedback={outcome1Feedback}
                onSubmit={(submission) => {
                  const res = onSubmitOutcome1(submission);
                  setOutcome1Feedback({ passed: res.passed, text: res.feedback });
                }}
              />
            ) : (
              <InterpretAndLimitsForm
                disabled={!ready}
                feedback={outcome2Feedback}
                onSubmit={(submission) => {
                  const res = onSubmitOutcome2(submission);
                  setOutcome2Feedback({ passed: res.passed, text: res.feedback });
                }}
              />
            )}
          </div>

          {complete && (
            <div className={styles.feedbackBanner} data-tone="gain" role="status">
              <p>
                <strong>Lesson complete.</strong> Both DMart outcomes are earned independently.
              </p>
              {nextLessonHref && (
                <div className={styles.nextActions}>
                  <Link className={styles.primaryBtn} href={nextLessonHref}>
                    Next Lesson
                  </Link>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function LabeledSelect({
  id,
  label,
  placeholder,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  options: readonly ChoiceOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label className={styles.selectLabel} htmlFor={id}>
      {label}
      <select
        id={id}
        value={value}
        required
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function RadioChoiceFieldset({
  legend,
  name,
  value,
  options,
  disabled,
  onChange,
}: {
  legend: string;
  name: string;
  value: string;
  options: readonly ChoiceOption[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className={styles.fieldset} disabled={disabled}>
      <legend>{legend}</legend>
      {options.map((option) => (
        <label className={styles.choiceCard} key={option.id}>
          <input
            type="radio"
            name={name}
            value={option.id}
            checked={value === option.id}
            required
            onChange={() => onChange(option.id)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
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
  disabled,
  feedback,
  onSubmit,
}: {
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
        title="1. Merchandise DMart held (₹5,900.64 crore)"
        prefix={`${id}-inv`}
        value={form.inventory}
        onChange={(inventory) => setForm((prev) => ({ ...prev, inventory }))}
      />
      <LocatorRow
        title="2. Profit DMart earned (₹2,969.86 crore)"
        prefix={`${id}-profit`}
        value={form.profit}
        onChange={(profit) => setForm((prev) => ({ ...prev, profit }))}
      />
      <LocatorRow
        title="3. Cash DMart’s operations generated (₹3,466.74 crore)"
        prefix={`${id}-cash`}
        value={form.operatingCash}
        onChange={(operatingCash) => setForm((prev) => ({ ...prev, operatingCash }))}
      />

      <div className={styles.locatorGroup}>
        <strong>4. Reporting scope and unit across all three lines</strong>
        <div className={styles.locatorGrid}>
          <LabeledSelect
            id={`${id}-scope`}
            label="Reporting scope"
            placeholder="Choose scope"
            value={form.scope}
            options={selectAndReadFieldOptions.scopes}
            onChange={(scope) => setForm((prev) => ({ ...prev, scope }))}
          />
          <LabeledSelect
            id={`${id}-unit`}
            label="Units"
            placeholder="Choose unit"
            value={form.unit}
            options={selectAndReadFieldOptions.units}
            onChange={(unit) => setForm((prev) => ({ ...prev, unit }))}
          />
        </div>
      </div>

      <RadioChoiceFieldset
        legend="5. Why do their dates and periods differ?"
        name={`${id}-reason`}
        value={form.reason}
        options={selectAndReadFieldOptions.reasons}
        disabled={disabled}
        onChange={(reason) => setForm((prev) => ({ ...prev, reason }))}
      />

      {feedback && (
        <p
          className={styles.feedbackBanner}
          data-tone={feedback.passed ? "gain" : "loss"}
          role="status"
        >
          {feedback.text}
        </p>
      )}

      <div>
        <button className={styles.primaryBtn} type="submit" disabled={disabled}>
          Check Outcome 1
        </button>
      </div>
    </form>
  );
}

function InterpretAndLimitsForm({
  disabled,
  feedback,
  onSubmit,
}: {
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
        legend="1. Conclusion on interchangeability, market value, and forecasts"
        name={`${id}-answer`}
        value={form.answer}
        options={interpretAndLimitsFieldOptions.answers}
        disabled={disabled}
        onChange={(answer) => setForm((prev) => ({ ...prev, answer }))}
      />

      <div className={styles.locatorGroup}>
        <strong>2. Tie your answer to DMart’s statements, scope, and unit</strong>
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
          <LabeledSelect
            id={`${id}-scope2`}
            label="Reporting scope"
            placeholder="Choose scope"
            value={form.scope}
            options={interpretAndLimitsFieldOptions.scopes}
            onChange={(scope) => setForm((prev) => ({ ...prev, scope }))}
          />
          <LabeledSelect
            id={`${id}-unit2`}
            label="Units"
            placeholder="Choose unit"
            value={form.unit}
            options={interpretAndLimitsFieldOptions.units}
            onChange={(unit) => setForm((prev) => ({ ...prev, unit }))}
          />
        </div>
      </div>

      <RadioChoiceFieldset
        legend="3. Why can’t revenue, profit, operating cash, and closing cash be swapped?"
        name={`${id}-measures-reason`}
        value={form.measuresReason}
        options={interpretAndLimitsFieldOptions.measuresReasons}
        disabled={disabled}
        onChange={(measuresReason) => setForm((prev) => ({ ...prev, measuresReason }))}
      />

      <RadioChoiceFieldset
        legend="4. Why don’t historical statements establish market value or guarantee future profit?"
        name={`${id}-limits-reason`}
        value={form.limitsReason}
        options={interpretAndLimitsFieldOptions.limitsReasons}
        disabled={disabled}
        onChange={(limitsReason) => setForm((prev) => ({ ...prev, limitsReason }))}
      />

      {feedback && (
        <p
          className={styles.feedbackBanner}
          data-tone={feedback.passed ? "gain" : "loss"}
          role="status"
        >
          {feedback.text}
        </p>
      )}

      <div>
        <button className={styles.primaryBtn} type="submit" disabled={disabled}>
          Check Outcome 2
        </button>
      </div>
    </form>
  );
}
