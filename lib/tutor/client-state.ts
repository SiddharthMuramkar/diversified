/** In-memory Tutor conversation state. Reload starts a new conversation;
 * only Final assessment progress is restored from browser storage. */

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
};

export function initialTutorState(): TutorClientState {
  return { confirmed: [], pending: null, sending: false, notice: null };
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
    state: { ...state, pending: request, sending: true, notice: null },
    requestToSend: request,
  };
}

/** Failure keeps the pending message, confirmed turns and notice for retry. */
export function turnFailed(state: TutorClientState, notice: string): TutorClientState {
  return { ...state, sending: false, notice };
}

export function turnSucceeded(state: TutorClientState, turn: ConfirmedTurn): TutorClientState {
  return { confirmed: [...state.confirmed, turn], pending: null, sending: false, notice: null };
}

export function retryPending(state: TutorClientState): { state: TutorClientState; requestToSend: TutorRequest | null } {
  if (!state.pending || state.sending) {
    return { state, requestToSend: null };
  }
  return {
    state: { ...state, sending: true, notice: null },
    requestToSend: state.pending,
  };
}
