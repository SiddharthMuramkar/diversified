"use client";

import { useId, useState } from "react";
import {
  DMART_LESSON2_SOURCES,
  getLesson2AssessmentItems,
  isLesson2Complete,
  lesson2FieldOptions,
  type AccountForBothOrdersSubmission,
  type DisclosureLocator,
  type Lesson2OutcomeId,
  type Lesson2Progress,
  type Lesson2Submission,
  type MatchCostToSaleSubmission,
  type PublicAccountForBothOrdersItem,
  type PublicMatchCostToSaleItem,
} from "@/lib/pilot/lesson2-assessment";
import {
  FeedbackBanner,
  LabeledSelect,
  PilotAssessmentFrame,
  RadioChoiceFieldset,
  ScopeAndUnitFields,
  type FeedbackState,
} from "./pilot-assessment-parts";
import styles from "./pilot-workbench.module.css";

const emptyAccountForBothOrders: AccountForBothOrdersSubmission = {
  kind: "account-for-both-orders",
  cutoffAnswer: "",
  goodsRevenue: { note: "", line: "", time: "" },
  tradeReceivables: { note: "", line: "", time: "" },
  customerAdvances: { note: "", line: "", time: "" },
  scope: "",
  unit: "",
  reasonAndLimits: "",
};

const emptyMatchCostToSale: MatchCostToSaleSubmission = {
  kind: "match-cost-to-sale",
  costAndInventoryAnswer: "",
  inventoryDisclosure: { note: "", line: "", time: "" },
  scope: "",
  unit: "",
  reasonAndRounding: "",
};

export default function PilotLesson2Assessment({
  progress,
  ready,
  nextLessonHref,
  onStart,
  onRequestCoaching,
  onSelectOutcome,
  onSubmitOutcome,
}: {
  progress: Lesson2Progress;
  ready: boolean;
  nextLessonHref?: string;
  onStart: () => void;
  onRequestCoaching?: () => void;
  onSelectOutcome: (outcomeId: Lesson2OutcomeId) => void;
  onSubmitOutcome: (
    outcomeId: Lesson2OutcomeId,
    submission: Lesson2Submission,
  ) => { passed: boolean; feedback: string };
}) {
  const [feedbackByItem, setFeedbackByItem] = useState<Record<string, FeedbackState>>({});
  const items = getLesson2AssessmentItems(progress);
  const activeItem = items.find((item) => item.outcomeId === progress.activeOutcomeId) ?? items[0];

  function recordSubmission(outcomeId: Lesson2OutcomeId, submission: Lesson2Submission) {
    const res = onSubmitOutcome(outcomeId, submission);
    setFeedbackByItem((prev) => ({
      ...prev,
      [activeItem.id]: { passed: res.passed, text: res.feedback },
    }));
  }

  return (
    <PilotAssessmentFrame
      intro="Start whenever you are ready—no Checkpoints or sign-in required. Use Avenue Supermarts (DMart)’s consolidated annual report disclosures to demonstrate both outcomes independently. Retries carry no penalty."
      assessmentStarted={progress.assessmentStarted}
      ready={ready}
      tabs={items.map((item) => ({
        outcomeId: item.outcomeId,
        outcomeTitle: item.outcomeTitle,
        earned: progress.outcomes[item.outcomeId].independentCredit,
      }))}
      activeOutcomeId={progress.activeOutcomeId}
      activeOutcomeTitle={activeItem.outcomeTitle}
      complete={isLesson2Complete(progress)}
      nextLessonHref={nextLessonHref}
      onStart={onStart}
      onSelectOutcome={onSelectOutcome}
      filingCard={(
        <>
          <strong>DMart consolidated filing evidence for both outcomes</strong>
          <ul className={styles.disclosureList}>
            {Object.values(DMART_LESSON2_SOURCES.links).map((link) => (
              <li key={link.id}>
                <a href={link.url} target="_blank" rel="noreferrer">
                  {link.label} (opens in a new tab)
                </a>
              </li>
            ))}
          </ul>
          <span className={styles.metaLine}>
            Issuer: {DMART_LESSON2_SOURCES.issuer} · Open Notes 54, 25, and 29 to verify each
            disclosure, date or period, scope, and unit. For Note 29, accept the reported inventory
            adjustment and allow stated rounding of displayed balances.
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
      {activeItem.outcomeId === "account-for-both-orders" ? (
        <AccountForBothOrdersForm
          key={activeItem.id}
          item={activeItem}
          disabled={!ready}
          feedback={feedbackByItem[activeItem.id] ?? null}
          onSubmit={(submission) => recordSubmission("account-for-both-orders", submission)}
        />
      ) : (
        <MatchCostToSaleForm
          key={activeItem.id}
          item={activeItem}
          disabled={!ready}
          feedback={feedbackByItem[activeItem.id] ?? null}
          onSubmit={(submission) => recordSubmission("match-cost-to-sale", submission)}
        />
      )}
    </PilotAssessmentFrame>
  );
}

function DisclosureRow({
  title,
  prefix,
  value,
  onChange,
}: {
  title: string;
  prefix: string;
  value: DisclosureLocator;
  onChange: (next: DisclosureLocator) => void;
}) {
  return (
    <div className={styles.locatorGroup}>
      <strong>{title}</strong>
      <div className={styles.locatorGrid}>
        <LabeledSelect
          id={`${prefix}-note`}
          label="Disclosure"
          placeholder="Choose disclosure"
          value={value.note}
          options={lesson2FieldOptions.notes}
          onChange={(note) => onChange({ ...value, note })}
        />
        <LabeledSelect
          id={`${prefix}-line`}
          label="Filing line"
          placeholder="Choose line"
          value={value.line}
          options={lesson2FieldOptions.lines}
          onChange={(line) => onChange({ ...value, line })}
        />
        <LabeledSelect
          id={`${prefix}-time`}
          label="Date or period"
          placeholder="Choose date or period"
          value={value.time}
          options={lesson2FieldOptions.times}
          onChange={(time) => onChange({ ...value, time })}
        />
      </div>
    </div>
  );
}

function AccountForBothOrdersForm({
  item,
  disabled,
  feedback,
  onSubmit,
}: {
  item: PublicAccountForBothOrdersItem;
  disabled: boolean;
  feedback: FeedbackState;
  onSubmit: (submission: AccountForBothOrdersSubmission) => void;
}) {
  const id = useId();
  const [form, setForm] = useState<AccountForBothOrdersSubmission>(emptyAccountForBothOrders);

  return (
    <form
      className={styles.tutorStream}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(form);
      }}
    >
      <RadioChoiceFieldset
        legend={item.cutoffLegend}
        name={`${id}-cutoff`}
        value={form.cutoffAnswer}
        options={item.cutoffOptions}
        disabled={disabled}
        onChange={(cutoffAnswer) => setForm((prev) => ({ ...prev, cutoffAnswer }))}
      />

      <DisclosureRow
        title={item.rowLabels[0]}
        prefix={`${id}-rev`}
        value={form.goodsRevenue}
        onChange={(goodsRevenue) => setForm((prev) => ({ ...prev, goodsRevenue }))}
      />
      <DisclosureRow
        title={item.rowLabels[1]}
        prefix={`${id}-rec`}
        value={form.tradeReceivables}
        onChange={(tradeReceivables) => setForm((prev) => ({ ...prev, tradeReceivables }))}
      />
      <DisclosureRow
        title={item.rowLabels[2]}
        prefix={`${id}-adv`}
        value={form.customerAdvances}
        onChange={(customerAdvances) => setForm((prev) => ({ ...prev, customerAdvances }))}
      />

      <ScopeAndUnitFields
        idPrefix={id}
        title="3. Reporting scope and unit across all three disclosures"
        scope={form.scope}
        unit={form.unit}
        scopes={lesson2FieldOptions.scopes}
        units={lesson2FieldOptions.units}
        onScopeChange={(scope) => setForm((prev) => ({ ...prev, scope }))}
        onUnitChange={(unit) => setForm((prev) => ({ ...prev, unit }))}
      />

      <RadioChoiceFieldset
        legend={item.reasonLegend}
        name={`${id}-reason`}
        value={form.reasonAndLimits}
        options={item.reasonOptions}
        disabled={disabled}
        onChange={(reasonAndLimits) => setForm((prev) => ({ ...prev, reasonAndLimits }))}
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

function MatchCostToSaleForm({
  item,
  disabled,
  feedback,
  onSubmit,
}: {
  item: PublicMatchCostToSaleItem;
  disabled: boolean;
  feedback: FeedbackState;
  onSubmit: (submission: MatchCostToSaleSubmission) => void;
}) {
  const id = useId();
  const [form, setForm] = useState<MatchCostToSaleSubmission>(emptyMatchCostToSale);

  return (
    <form
      className={styles.tutorStream}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(form);
      }}
    >
      <RadioChoiceFieldset
        legend={item.costAnswerLegend}
        name={`${id}-cost-answer`}
        value={form.costAndInventoryAnswer}
        options={item.costAnswerOptions}
        disabled={disabled}
        onChange={(costAndInventoryAnswer) =>
          setForm((prev) => ({ ...prev, costAndInventoryAnswer }))
        }
      />

      <DisclosureRow
        title={item.disclosureRowLabel}
        prefix={`${id}-inv-disclosure`}
        value={form.inventoryDisclosure}
        onChange={(inventoryDisclosure) => setForm((prev) => ({ ...prev, inventoryDisclosure }))}
      />

      <ScopeAndUnitFields
        idPrefix={id}
        title="3. Reporting scope and unit"
        scope={form.scope}
        unit={form.unit}
        scopes={lesson2FieldOptions.scopes}
        units={lesson2FieldOptions.units}
        onScopeChange={(scope) => setForm((prev) => ({ ...prev, scope }))}
        onUnitChange={(unit) => setForm((prev) => ({ ...prev, unit }))}
      />

      <RadioChoiceFieldset
        legend={item.reasonLegend}
        name={`${id}-reason-rounding`}
        value={form.reasonAndRounding}
        options={item.reasonOptions}
        disabled={disabled}
        onChange={(reasonAndRounding) => setForm((prev) => ({ ...prev, reasonAndRounding }))}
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
