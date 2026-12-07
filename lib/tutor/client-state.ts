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
import type { PaneSummary, QuestionContext, WorkbenchMark } from '../pilot/workbench-state';
import type { ResolvedCitation } from './citations';

export type ConfirmedTurn = TutorHistoryTurn & {
  readonly citations: readonly Pick<ResolvedCitation, 'passageId' | 'filingUrl' | 'label' | 'period' | 'scope' | 'units'>[];
  /** The redacted turn ID of a completed Tutor reply, which names what the reply did to the Widget panes. */
  readonly turnId?: string;
};

export type TutorRequest = {
  readonly question: string;
  readonly history: readonly TutorHistoryTurn[];
  /** What the Widget panes showed when the question was sent; posted with it. */
  readonly paneSummary?: PaneSummary;
  /** The workbench's mark for when the question was sent; kept in the browser to judge a late reply. */
  readonly askedAt?: WorkbenchMark;
};

/** The JSON body posted to the Tutor: never the browser-only mark. */
export function tutorRequestBody(lessonId: string, { question, history, paneSummary }: TutorRequest) {
  return { lessonId, question, history, ...(paneSummary ? { paneSummary } : {}) };
}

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

/** The pane summary and mark come from an immutable workbench state, so the request keeps them as they were. */
export function submitQuestion(
  state: TutorClientState,
  question: string,
  context?: QuestionContext,
): { state: TutorClientState; requestToSend: TutorRequest } {
  const request: TutorRequest = {
    question: question.trim(),
    history: boundedHistory(state.confirmed),
    ...(context ? { paneSummary: context.paneSummary, askedAt: context.askedAt } : {}),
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

/**
 * Sends the kept question again, with what it captured when it was asked. A
 * question handed across a sign-in redirect lost its panes with the page, so it
 * takes `context`, what the Widget panes show when it is sent, and keeps it.
 */
export function retryPending(
  state: TutorClientState,
  context?: QuestionContext,
): { state: TutorClientState; requestToSend: TutorRequest | null } {
  if (!state.pending || state.sending) {
    return { state, requestToSend: null };
  }
  const pending = context && !state.pending.askedAt
    ? { ...state.pending, paneSummary: context.paneSummary, askedAt: context.askedAt }
    : state.pending;
  return {
    state: { ...state, pending, sending: true, notice: null, awaitingSignIn: false },
    requestToSend: pending,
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
  }).nullable(),
});

/**
 * What to hand across a sign-in redirect: the conversation and the unsent
 * draft, bounded like a Tutor request. Null when there is nothing to keep.
 * The Widget panes start afresh with the page, so a pending question leaves
 * its pane summary and mark behind (see `retryPending`), and turn IDs, which
 * name what a reply did to panes that are gone, stay behind too.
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
