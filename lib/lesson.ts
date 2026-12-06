import { z } from 'zod';

export const LESSON_ID = 'present-value';
export const LESSON_VERSION = 1;
export const BASELINE_RATE_BPS = 1000;
export const FUTURE_CASH_FLOW_PAISE = 11000;
export const RATE_MAX_BPS = 4000;
export const RATE_STEP_BPS = 25;
export const CHECKPOINT_FUTURE_CASH_FLOW_PAISE = 24000;
export const checkpointResultRates = [1000, 2000] as const;

export const lessonSteps = ['objective', 'worked-example', 'experiment', 'checkpoint', 'review'] as const;
export type LessonStep = (typeof lessonSteps)[number];

export const presentValueStepLabels = [
  { id: 'objective', name: 'Goal' },
  { id: 'worked-example', name: 'Example' },
  { id: 'experiment', name: 'Experiment' },
  { id: 'checkpoint', name: 'Checkpoint' },
] as const;

export const rateSchema = z.number().int().min(0).max(RATE_MAX_BPS).multipleOf(RATE_STEP_BPS);
export const revisionSchema = z.number().int().min(0).max(2_147_483_646);

export type Progress = {
  step: LessonStep;
  rateBps: number;
  revision: number;
  completed: boolean;
  attempts: number;
  hint: string | null;
};

export const initialProgress: Progress = {
  step: 'objective',
  rateBps: BASELINE_RATE_BPS,
  revision: 0,
  completed: false,
  attempts: 0,
  hint: null,
};

export const checkpointDirections = [
  { id: 'rises', label: 'The value today rises' },
  { id: 'falls', label: 'The value today falls' },
  { id: 'same', label: 'The value today stays the same' },
] as const;

export const checkpointReasons = [
  { id: 'payment-changes', label: 'A higher rate reduces the payment due next year' },
  { id: 'less-needed', label: 'At a higher rate, less money today grows to the same payment' },
  { id: 'time-only', label: 'Only the time until payment affects its value today' },
] as const;

export type CheckpointDirection = (typeof checkpointDirections)[number]['id'];
export type CheckpointReason = (typeof checkpointReasons)[number]['id'];

export const directionSchema = z.enum(['rises', 'falls', 'same']);
export const reasonSchema = z.enum(['payment-changes', 'less-needed', 'time-only']);

export function gradeCheckpoint(direction: CheckpointDirection, reason: CheckpointReason) {
  const passed = direction === 'falls' && reason === 'less-needed';
  const hint = passed ? null : 'The payment in one year stays fixed. Think about how much you would need today if it grew faster over that year.';
  return { passed, hint };
}

export { presentValuePaise } from './widget-maths';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const inrPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 2 });

export function formatRupees(paise: number) {
  const formatter = paise % 100 === 0 ? inr : inrPaise;
  return formatter.format(paise / 100).replace('-', '−');
}

export function formatRate(rateBps: number) {
  return percent.format(rateBps / 10_000);
}

export const lessonSources = [
  {
    id: 'discounting',
    note: 'At a higher discount rate, a fixed future payment has a lower value today. The payment itself stays fixed.',
  },
  {
    id: 'simple-cash-flows',
    note: 'For a single payment, divide the payment by (1 + annual rate) raised to the number of years. This lesson fixes the term at one year.',
  },
] as const;

export const lessonDefinition = {
  id: LESSON_ID,
  version: LESSON_VERSION,
  title: 'What is future money worth today?',
  objective: 'Predict how a higher discount rate changes what a fixed future payment is worth today.',
  steps: lessonSteps,
  baselineRateBps: BASELINE_RATE_BPS,
  futureCashFlowPaise: FUTURE_CASH_FLOW_PAISE,
  checkpoint: { futureCashFlowPaise: CHECKPOINT_FUTURE_CASH_FLOW_PAISE, ratesBps: checkpointResultRates },
  sources: lessonSources,
};
