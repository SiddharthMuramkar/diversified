import { z } from 'zod';

export type ItemEligibility = 'eligible' | 'coached-practice';

export type ChoiceOption = {
  readonly id: string;
  readonly label: string;
};

export type GradingResult = {
  readonly passed: boolean;
  readonly feedback: string;
};

export type PilotOutcomeProgress = {
  readonly activeItemId: string;
  readonly itemEligibility: Readonly<Record<string, ItemEligibility>>;
  readonly independentCredit: boolean;
  readonly attempts: number;
};

export type PilotAssessmentProgress<OutcomeId extends string, Version extends number> = {
  readonly version: Version;
  readonly assessmentStarted: boolean;
  readonly activeOutcomeId: OutcomeId;
  readonly outcomes: Readonly<Record<OutcomeId, PilotOutcomeProgress>>;
};

export type PilotAttemptOutcome<Progress> = {
  readonly passed: boolean;
  readonly earnedCredit: boolean;
  readonly feedback: string;
  readonly progress: Progress;
};

export const commonPilotScopes: readonly ChoiceOption[] = [
  { id: 'consolidated-audited', label: 'Consolidated · Audited' },
  { id: 'standalone-unaudited', label: 'Standalone · Unaudited' },
  { id: 'single-store', label: 'Single store estimate' },
];

export const commonPilotUnits: readonly ChoiceOption[] = [
  { id: 'inr-crore', label: '₹ crore' },
  { id: 'inr-lakhs', label: '₹ lakh' },
  { id: 'inr-rupees', label: '₹ (exact rupees)' },
];

const eligibilitySchema = z.enum(['eligible', 'coached-practice']);

export function buildOutcomeProgressSchema(validItemIds: readonly string[]) {
  const itemIdEnum = z.enum(validItemIds as [string, ...string[]]);
  return z
    .strictObject({
      activeItemId: itemIdEnum,
      itemEligibility: z.record(z.string(), eligibilitySchema),
      independentCredit: z.boolean(),
      attempts: z.number().int().nonnegative(),
    })
    .refine(
      (entry) =>
        entry.activeItemId in entry.itemEligibility &&
        Object.keys(entry.itemEligibility).every((id) => validItemIds.includes(id)),
      'Item eligibility keys must be valid authored items for this outcome.',
    );
}

export function initialOutcomeProgress(firstItemId: string): PilotOutcomeProgress {
  return {
    activeItemId: firstItemId,
    itemEligibility: { [firstItemId]: 'eligible' },
    independentCredit: false,
    attempts: 0,
  };
}

export function applyOutcomeSubmission<
  OutcomeId extends string,
  Version extends number,
  Progress extends PilotAssessmentProgress<OutcomeId, Version>,
>(
  progress: Progress,
  outcomeId: OutcomeId,
  grade: (activeItemId: string) => GradingResult,
): PilotAttemptOutcome<Progress> {
  const current = progress.outcomes[outcomeId];
  const eligibility = current.itemEligibility[current.activeItemId] ?? 'coached-practice';
  const result = grade(current.activeItemId);
  const canEarnCredit = eligibility === 'eligible';
  const earnedCredit = result.passed && canEarnCredit;
  const independentCredit = current.independentCredit || earnedCredit;

  const feedback =
    result.passed && !canEarnCredit
      ? `${result.feedback} This item was already marked as practice, so complete an uncoached replacement item to earn independent credit.`
      : result.feedback;

  const nextProgress: Progress = {
    ...progress,
    assessmentStarted: true,
    activeOutcomeId: outcomeId,
    outcomes: {
      ...progress.outcomes,
      [outcomeId]: {
        ...current,
        independentCredit,
        attempts: current.attempts + 1,
      },
    },
  };

  return {
    passed: result.passed,
    earnedCredit,
    feedback,
    progress: nextProgress,
  };
}

/** Only the Lesson can retire an item, after a completed coaching turn. */
export function applyCompletedCoaching<
  OutcomeId extends string,
  Version extends number,
  Progress extends PilotAssessmentProgress<OutcomeId, Version>,
>(
  progress: Progress,
  outcomeId: OutcomeId,
  itemId: string,
  authoredIds: readonly string[],
): Progress {
  const current = progress.outcomes[outcomeId];
  if (!progress.assessmentStarted || current.activeItemId !== itemId ||
      current.itemEligibility[itemId] !== 'eligible') return progress;
  const replacement = authoredIds.find((id) => !(id in current.itemEligibility));
  if (!replacement) return progress;
  return {
    ...progress,
    outcomes: {
      ...progress.outcomes,
      [outcomeId]: {
        ...current,
        activeItemId: replacement,
        itemEligibility: {
          ...current.itemEligibility,
          [itemId]: 'coached-practice',
          [replacement]: 'eligible' as const,
        },
      },
    },
  };
}

export function canCoachOutcome(progress: PilotOutcomeProgress, authoredIds: readonly string[]): boolean {
  return !progress.independentCredit &&
    progress.itemEligibility[progress.activeItemId] === 'eligible' &&
    authoredIds.some((id) => !(id in progress.itemEligibility));
}

export function assessmentCoachingQuestion(prompt: string): string {
  return `Help me understand the concepts for this DMart assessment question without grading my work: ${prompt}`;
}
