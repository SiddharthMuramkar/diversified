/** In-memory Tutor conversation state. Reload starts a new conversation;
 * only Final assessment progress is restored from browser storage. */

import {
  MAX_HISTORY_ANSWER_CHARS,
  MAX_HISTORY_QUESTION_CHARS,
  MAX_HISTORY_TURNS,
  type TutorHistoryTurn,
} from './history';
import type { SaleTimingWidgetInputs } from '../pilot/sale-timing-widget';
import type { StatementWidgetInputs } from '../pilot/statement-widget';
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
};

export function initialTutorState(): TutorClientState {
  return { confirmed: [], pending: null, sending: false, notice: null };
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
