/** In-memory Tutor conversation state. Reload starts a new conversation;
 * only Final assessment progress is restored from browser storage. The one
 * exception is a sign-in redirect: the conversation is handed across it once,
 * through sessionStorage, and then removed. */

import { z } from 'zod';
import {
  MAX_HISTORY_ANSWER_CHARS,
  MAX_HISTORY_QUESTION_CHARS,
  MAX_HISTORY_TURNS,
  type TutorHistoryTurn,
} from './history';
import { saleTimingWidgetInputsSchema, type SaleTimingWidgetInputs } from '../pilot/sale-timing-widget';
import { statementWidgetInputsSchema, type StatementWidgetInputs } from '../pilot/statement-widget';
import type { ResolvedCitation } from './citations';

export type ConfirmedTurn = TutorHistoryTurn & {
  readonly citations: readonly Pick<ResolvedCitation, 'passageId' | 'filingUrl' | 'label' | 'period' | 'scope' | 'units'>[];
};

export type TutorRequest = {
  readonly question: string;
  readonly history: readonly TutorHistoryTurn[];
  readonly widgetInputs?: Readonly<StatementWidgetInputs | SaleTimingWidgetInputs>;
};

function boundedText(text: string, limit: number): string {
  if (text.length <= limit) return text;
  // Keep the outgoing history intact and mark any clipped text as incomplete.
  return text.slice(0, limit - 1).replace(/[\uD800-\uDBFF]$/, '') + '…';
}

export function boundedHistory(confirmed: readonly ConfirmedTurn[]): readonly TutorHistoryTurn[] {
  return confirmed.slice(-MAX_HISTORY_TURNS).map(({ question, answer }) => ({
    question: boundedText(question, MAX_HISTORY_QUESTION_CHARS),
    answer: boundedText(answer, MAX_HISTORY_ANSWER_CHARS),
  }));
}

export type TutorClientState = {
  readonly confirmed: readonly ConfirmedTurn[];
  readonly pending: TutorRequest | null;
  readonly sending: boolean;
  readonly notice: string | null;
  /** The pending question waits for the learner to sign in, then sends as is. */
  readonly awaitingSignIn: boolean;
};

export function initialTutorState(): TutorClientState {
  return { confirmed: [], pending: null, sending: false, notice: null, awaitingSignIn: false };
}

export function submitQuestion(
  state: TutorClientState,
  question: string,
  widgetInputs?: StatementWidgetInputs | SaleTimingWidgetInputs,
): { state: TutorClientState; requestToSend: TutorRequest } {
  const request: TutorRequest = {
    question: question.trim(),
    history: boundedHistory(state.confirmed),
    widgetInputs: widgetInputs && { ...widgetInputs },
  };
  return {
    state: { ...state, pending: request, sending: true, notice: null, awaitingSignIn: false },
    requestToSend: request,
  };
}

/**
 * The learner is signed out: keep the question (a new one, or the pending one
 * the server refused) and send it once they sign in.
 */
export function awaitSignIn(state: TutorClientState, request?: TutorRequest): TutorClientState {
  return { ...state, pending: request ?? state.pending, sending: false, notice: null, awaitingSignIn: true };
}

/** Failure keeps the pending message, confirmed turns and notice for retry. */
export function turnFailed(state: TutorClientState, notice: string): TutorClientState {
  return { ...state, sending: false, notice, awaitingSignIn: false };
}

export function turnSucceeded(state: TutorClientState, turn: ConfirmedTurn): TutorClientState {
  return { confirmed: [...state.confirmed, turn], pending: null, sending: false, notice: null, awaitingSignIn: false };
}

export function retryPending(state: TutorClientState): { state: TutorClientState; requestToSend: TutorRequest | null } {
  if (!state.pending || state.sending) {
    return { state, requestToSend: null };
  }
  return {
    state: { ...state, sending: true, notice: null, awaitingSignIn: false },
    requestToSend: state.pending,
  };
}

// ---- Sign-in redirect handoff ----

export const TUTOR_HANDOFF_TTL_MS = 15 * 60 * 1000;
const MAX_HANDOFF_TURNS = 24;
const MAX_HANDOFF_ANSWER_CHARS = 16_000;

export function tutorHandoffKey(lessonId: string): string {
  return `dv-tutor-handoff:${lessonId}`;
}

const question = z.string().trim().min(1).max(MAX_HISTORY_QUESTION_CHARS);
const historyTurn = z.strictObject({ question, answer: z.string().trim().min(1).max(MAX_HISTORY_ANSWER_CHARS) });
const handoffSchema = z.strictObject({
  v: z.literal(1),
  savedAt: z.number(),
  draft: z.string().max(MAX_HISTORY_QUESTION_CHARS),
  confirmed: z.array(z.strictObject({
    question,
    answer: z.string().min(1).max(MAX_HANDOFF_ANSWER_CHARS),
    citations: z.array(z.strictObject({
      passageId: z.string().max(200),
      filingUrl: z.url({ protocol: /^https$/ }).max(2048),
      label: z.string().max(500),
      period: z.string().max(200),
      scope: z.enum(['consolidated', 'standalone']),
      units: z.string().max(100),
    })).max(12),
  })).max(MAX_HANDOFF_TURNS),
  pending: z.strictObject({
    question,
    history: z.array(historyTurn).max(MAX_HISTORY_TURNS),
    widgetInputs: z.union([statementWidgetInputsSchema, saleTimingWidgetInputsSchema]).optional(),
  }).nullable(),
});

/**
 * What to hand across a sign-in redirect: the conversation and the unsent
 * draft, bounded like a Tutor request. Null when there is nothing to keep.
 */
export function tutorHandoff(state: TutorClientState, draft: string, now: number): string | null {
  const keptDraft = draft.slice(0, MAX_HISTORY_QUESTION_CHARS);
  if (!state.pending && !state.confirmed.length && !keptDraft.trim()) return null;
  return JSON.stringify({
    v: 1,
    savedAt: now,
    draft: keptDraft,
    confirmed: state.confirmed.slice(-MAX_HANDOFF_TURNS).map(({ question, answer, citations }) => ({
      question: boundedText(question, MAX_HISTORY_QUESTION_CHARS),
      answer: boundedText(answer, MAX_HANDOFF_ANSWER_CHARS),
      citations: citations.map(({ passageId, filingUrl, label, period, scope, units }) => ({ passageId, filingUrl, label, period, scope, units })),
    })),
    pending: state.pending && {
      question: state.pending.question,
      history: state.pending.history,
      ...(state.pending.widgetInputs && { widgetInputs: state.pending.widgetInputs }),
    },
  });
}

/**
 * The conversation handed across a sign-in redirect, if it is recent and
 * well-formed. A restored question waits for the learner to send it: nothing
 * is sent on their behalf after a page load.
 */
export function restoreTutorHandoff(raw: string | null, now: number): { state: TutorClientState; draft: string } | null {
  if (!raw || raw.length > 512_000) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const parsed = handoffSchema.safeParse(value);
  if (!parsed.success) return null;
  const { savedAt, draft, confirmed, pending } = parsed.data;
  if (savedAt > now || now - savedAt > TUTOR_HANDOFF_TTL_MS) return null;
  return {
    state: { confirmed, pending, sending: false, notice: null, awaitingSignIn: pending !== null },
    draft,
  };
}
