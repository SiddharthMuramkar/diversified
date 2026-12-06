/** Confirmed conversation is ephemeral and untrusted, never an evidence source. */
export type TutorHistoryTurn = {
  readonly question: string;
  readonly answer: string;
};

export const MAX_HISTORY_TURNS = 4;
export const MAX_HISTORY_QUESTION_CHARS = 1000;
export const MAX_HISTORY_ANSWER_CHARS = 4000;

export function parseTutorHistory(value: unknown): TutorHistoryTurn[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_HISTORY_TURNS) return null;
  const history: TutorHistoryTurn[] = [];
  for (const turn of value) {
    if (!turn || typeof turn !== 'object' || Array.isArray(turn) ||
        Object.keys(turn).length !== 2 ||
        typeof turn.question !== 'string' || !turn.question.trim() ||
        turn.question.length > MAX_HISTORY_QUESTION_CHARS ||
        typeof turn.answer !== 'string' || !turn.answer.trim() ||
        turn.answer.length > MAX_HISTORY_ANSWER_CHARS) return null;
    history.push({ question: turn.question, answer: turn.answer });
  }
  return history;
}
