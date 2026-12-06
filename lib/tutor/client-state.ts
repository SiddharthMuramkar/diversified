/** In-memory Tutor conversation state. Reload starts a new conversation;
 * only Final assessment progress is restored from browser storage. */

export type ConfirmedTurn = {
  readonly question: string;
  readonly answer: string;
  readonly citations: readonly { passageId: string; filingUrl: string; label: string }[];
};

export type TutorClientState = {
  readonly confirmed: readonly ConfirmedTurn[];
  readonly pendingQuestion: string | null;
  readonly sending: boolean;
  readonly notice: string | null;
};

export function initialTutorState(): TutorClientState {
  return { confirmed: [], pendingQuestion: null, sending: false, notice: null };
}

export function submitQuestion(
  state: TutorClientState,
  question: string,
): { state: TutorClientState; questionToSend: string } {
  const trimmed = question.trim();
  return {
    state: { ...state, pendingQuestion: trimmed, sending: true, notice: null },
    questionToSend: trimmed,
  };
}

/** Failure keeps the pending message, confirmed turns and notice for retry. */
export function turnFailed(state: TutorClientState, notice: string): TutorClientState {
  return { ...state, sending: false, notice };
}

export function turnSucceeded(state: TutorClientState, turn: ConfirmedTurn): TutorClientState {
  return { confirmed: [...state.confirmed, turn], pendingQuestion: null, sending: false, notice: null };
}

export function retryPending(state: TutorClientState): { state: TutorClientState; questionToSend: string | null } {
  if (!state.pendingQuestion || state.sending) return { state, questionToSend: null };
  return { state: { ...state, sending: true, notice: null }, questionToSend: state.pendingQuestion };
}
