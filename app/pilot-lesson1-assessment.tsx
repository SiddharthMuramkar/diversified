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
  type Lesson1Submission,
  type PublicInterpretAndLimitsItem,
  type PublicSelectAndReadItem,
  type SelectAndReadSubmission,
} from "@/lib/pilot/lesson1-assessment";
import styles from "./pilot-workbench.module.css";

type FeedbackState = {
  readonly passed: boolean;
  readonly text: string;
} | null;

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
  onSelectOutcome,
  onSubmitOutcome,
}: {
  progress: Lesson1Progress;
  ready: boolean;
  nextLessonHref?: string;
  onStart: () => void;
  onSelectOutcome: (outcomeId: Lesson1OutcomeId) => void;
  onSubmitOutcome: (
    outcomeId: Lesson1OutcomeId,
    submission: Lesson1Submission,
  ) => { passed: boolean; feedback: string };
}) {
  const [feedbackByOutcome, setFeedbackByOutcome] = useState<Record<Lesson1OutcomeId, FeedbackState>>({
    "select-and-read": null,
    "interpret-and-limits": null,
  });
  const headingId = useId();
  const items = getLesson1AssessmentItems(progress);
  const earnedCount = outcomeOrder.filter((id) => progress.outcomes[id].independentCredit).length;
  const complete = isLesson1Complete(progress);
  const activeItem = items.find((item) => item.outcomeId === progress.activeOutcomeId) ?? items[0];

  function recordSubmission(outcomeId: Lesson1OutcomeId, submission: Lesson1Submission) {
    const res = onSubmitOutcome(outcomeId, submission);
    setFeedbackByOutcome((prev) => ({
      ...prev,
      [outcomeId]: { passed: res.passed, text: res.feedback },
    }));
  }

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
                key={activeItem.id}
                item={activeItem}
                disabled={!ready}
                feedback={feedbackByOutcome["select-and-read"]}
                onSubmit={(submission) => recordSubmission("select-and-read", submission)}
              />
            ) : (
              <InterpretAndLimitsForm
                key={activeItem.id}
                item={activeItem}
                disabled={!ready}
                feedback={feedbackByOutcome["interpret-and-limits"]}
                onSubmit={(submission) => recordSubmission("interpret-and-limits", submission)}
              />
            )}
          </div>

          {complete && (
            <div className={styles.feedbackBanner} data-tone="gain" role="status">
              <span className={styles.feedbackIcon} aria-hidden="true">✓</span>
              <div className={styles.feedbackBody}>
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

function ScopeAndUnitFields({
  idPrefix,
  title,
  scope,
  unit,
  scopes,
  units,
  onScopeChange,
  onUnitChange,
}: {
  idPrefix: string;
  title: string;
  scope: string;
  unit: string;
  scopes: readonly ChoiceOption[];
  units: readonly ChoiceOption[];
  onScopeChange: (scope: string) => void;
  onUnitChange: (unit: string) => void;
}) {
  return (
    <div className={styles.locatorGroup}>
      <strong>{title}</strong>
      <div className={styles.locatorGrid}>
        <LabeledSelect
          id={`${idPrefix}-scope`}
          label="Reporting scope"
          placeholder="Choose scope"
          value={scope}
          options={scopes}
          onChange={onScopeChange}
        />
        <LabeledSelect
          id={`${idPrefix}-unit`}
          label="Units"
          placeholder="Choose unit"
          value={unit}
          options={units}
          onChange={onUnitChange}
        />
      </div>
    </div>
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

function FeedbackBanner({ feedback }: { feedback: FeedbackState }) {
  if (!feedback) return null;
  return (
    <p
      className={styles.feedbackBanner}
      data-tone={feedback.passed ? "gain" : "loss"}
      role="status"
    >
      <span className={styles.feedbackIcon} aria-hidden="true">
        {feedback.passed ? "✓" : "!"}
      </span>
      <span>{feedback.text}</span>
    </p>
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
