"use client";

import Link from "next/link";
import { useId, type ReactNode } from "react";
import type { ChoiceOption, PilotOutcomeProgress } from "@/lib/pilot/assessment-core";
import styles from "./pilot-workbench.module.css";

export type FeedbackState = {
  readonly passed: boolean;
  readonly text: string;
} | null;

export function LabeledSelect({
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

export function ScopeAndUnitFields({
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

export function RadioChoiceFieldset({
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

export function FeedbackBanner({ feedback }: { feedback: FeedbackState }) {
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

export type AssessmentTabItem<OutcomeId extends string> = {
  readonly outcomeId: OutcomeId;
  readonly outcomeTitle: string;
  readonly earned: boolean;
};

/** Shared outer frame for pilot Final assessments: header, tabs, active form, and completion banner. */
export function PilotAssessmentFrame<OutcomeId extends string>({
  intro,
  assessmentStarted,
  ready,
  tabs,
  activeOutcomeId,
  activeOutcomeTitle,
  complete,
  nextLessonHref,
  filingCard,
  onStart,
  onSelectOutcome,
  children,
}: {
  intro: string;
  assessmentStarted: boolean;
  ready: boolean;
  tabs: readonly AssessmentTabItem<OutcomeId>[];
  activeOutcomeId: OutcomeId;
  activeOutcomeTitle: string;
  complete: boolean;
  nextLessonHref?: string;
  filingCard: ReactNode;
  onStart: () => void;
  onSelectOutcome: (outcomeId: OutcomeId) => void;
  children: ReactNode;
}) {
  const headingId = useId();
  const earnedCount = tabs.filter((tab) => tab.earned).length;

  return (
    <section className={styles.assessmentSection} aria-labelledby={headingId}>
      <div className={styles.assessmentHeader}>
        <h3 id={headingId}>Final assessment · DMart transfer</h3>
        <span className={styles.creditBadge} data-earned={complete}>
          {earnedCount} of {tabs.length} outcomes earned
        </span>
      </div>

      <p className={styles.metaLine}>{intro}</p>

      {!assessmentStarted ? (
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
          <div className={styles.filingLinkCard}>{filingCard}</div>

          <div className={styles.outcomeTabs} role="tablist" aria-label="Final assessment outcomes">
            {tabs.map((tab, idx) => (
              <button
                key={tab.outcomeId}
                type="button"
                role="tab"
                className={styles.outcomeTab}
                aria-selected={activeOutcomeId === tab.outcomeId}
                onClick={() => onSelectOutcome(tab.outcomeId)}
              >
                <span>
                  Outcome {idx + 1}: {tab.outcomeTitle}
                </span>
                <span className={styles.creditBadge} data-earned={tab.earned}>
                  {tab.earned ? "Earned" : "Open"}
                </span>
              </button>
            ))}
          </div>

          <div className={styles.assessmentCard} role="tabpanel" aria-label={activeOutcomeTitle}>
            {children}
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

export function AssessmentCoachingControls({
  ready, replacement, outcome, canCoach, onRequestCoaching,
}: {
  ready: boolean;
  replacement: boolean;
  outcome: PilotOutcomeProgress;
  canCoach: boolean;
  onRequestCoaching?: () => void;
}) {
  return (
    <>
      <p role="status">
        {outcome.itemEligibility[outcome.activeItemId] === "coached-practice"
          ? "Practice only — this item cannot earn independent credit."
          : outcome.independentCredit
            ? "Independent credit earned."
            : replacement
              ? "Fresh independent item — previous coached items are practice only."
              : "Independent item"}
      </p>
      {canCoach ? (
        <>
          <p className={styles.metaLine}>A completed reply to item coaching makes this item practice and offers a fresh item. Failed replies do not affect credit.</p>
          {onRequestCoaching && (
            <button type="button" className={styles.outcomeTab} disabled={!ready} onClick={onRequestCoaching}>
              Ask Tutor for help on this item
            </button>
          )}
        </>
      ) : !outcome.independentCredit && (
        <p className={styles.metaLine}>This is the last authored independent item for this outcome. Review the Lesson and filing before answering; item coaching is paused so you can still earn credit.</p>
      )}
    </>
  );
}
