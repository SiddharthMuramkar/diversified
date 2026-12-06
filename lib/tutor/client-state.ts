/** In-memory Tutor conversation state. Reload starts a new conversation;
 * only Final assessment progress is restored from browser storage. */

import {
  MAX_HISTORY_ANSWER_CHARS,
  MAX_HISTORY_QUESTION_CHARS,
  MAX_HISTORY_TURNS,
  type TutorHistoryTurn,
} from './history';
import type { StatementWidgetInputs } from '../pilot/statement-widget';

export type ConfirmedTurn = TutorHistoryTurn & {
  readonly citations: readonly {
    passageId: string;
    filingUrl: string;
    label: string;
    period?: string;
    scope?: string;
    units?: string;
  }[];
};

export type TutorRequestContext = {
  readonly history: readonly TutorHistoryTurn[];
  readonly widgetInputs?: Readonly<StatementWidgetInputs>;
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
  readonly pendingQuestion: string | null;
  readonly pendingContext: TutorRequestContext | null;
  readonly sending: boolean;
  readonly notice: string | null;
};

export function initialTutorState(): TutorClientState {
  return { confirmed: [], pendingQuestion: null, pendingContext: null, sending: false, notice: null };
}

export function submitQuestion(
  state: TutorClientState,
  question: string,
  widgetInputs?: StatementWidgetInputs,
): { state: TutorClientState; questionToSend: string; contextToSend: TutorRequestContext } {
  const trimmed = question.trim();
  const context: TutorRequestContext = {
    history: boundedHistory(state.confirmed),
    widgetInputs: widgetInputs && { ...widgetInputs },
  };
  return {
    state: { ...state, pendingQuestion: trimmed, pendingContext: context, sending: true, notice: null },
    questionToSend: trimmed,
    contextToSend: context,
  };
}

/** Failure keeps the pending message, confirmed turns and notice for retry. */
export function turnFailed(state: TutorClientState, notice: string): TutorClientState {
  return { ...state, sending: false, notice };
}

export function turnSucceeded(state: TutorClientState, turn: ConfirmedTurn): TutorClientState {
  return { confirmed: [...state.confirmed, turn], pendingQuestion: null, pendingContext: null, sending: false, notice: null };
}

export function retryPending(state: TutorClientState):
  | { state: TutorClientState; questionToSend: string; contextToSend: TutorRequestContext }
  | { state: TutorClientState; questionToSend: null; contextToSend: null } {
  if (!state.pendingQuestion || !state.pendingContext || state.sending) {
    return { state, questionToSend: null, contextToSend: null };
  }
  return {
    state: { ...state, sending: true, notice: null },
    questionToSend: state.pendingQuestion,
    contextToSend: state.pendingContext,
  };
}
