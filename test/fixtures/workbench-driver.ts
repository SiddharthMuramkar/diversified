// Drives the workbench state module the way the React adapter does: events in,
// selectors out. Shared by the workbench tests so each reads as its rules, not its plumbing.
import assert from 'node:assert/strict';
import {
  applyWorkbenchEvent,
  initialWorkbenchState,
  selectPanes,
  selectQuestionContext,
  tutorRequestEvent,
  type SavedNote,
  type WorkbenchEvent,
  type WorkbenchState,
} from '../../lib/pilot/workbench-state';
import { PILOT_LESSON1, PILOT_LESSON2 } from '../../lib/pilot/lesson-data';
import { saleScenarioId, saleWidgetId, statementScenarioId, statementWidgetId } from '../../lib/pilot/widget-contract';
import { TUTOR_LESSON2_ID, TUTOR_LESSON_ID } from '../../lib/tutor/corpus';

export type Position = 'top' | 'bottom';

/** A Prepared view of Trent's statements (Lesson 1) or of the hypothetical ₹100 order (Lesson 2). */
export const statement = <P extends string>(preset: P) => ({ kind: 'prepared', widgetId: statementWidgetId, scenarioId: statementScenarioId, preset }) as const;
export const sale = <P extends string>(preset: P) => ({ kind: 'prepared', widgetId: saleWidgetId, scenarioId: saleScenarioId, preset }) as const;

/** Workspace requests, as the Tutor writes them: untrusted, so any pane name goes. */
export const open = (selection: unknown, pane?: string) => ({ action: 'open', ...(pane ? { pane } : {}), selection });
export const replace = (pane: string, selection: unknown) => ({ action: 'replace', pane, selection });
export const foldAway = (pane: string) => ({ action: 'fold-away', pane });
export const suggestPin = (pane: string) => ({ action: 'suggest-pin', pane });

export function play(state: WorkbenchState, ...events: WorkbenchEvent[]): WorkbenchState {
  return events.reduce(applyWorkbenchEvent, state);
}

/** What each pane shows, top first. */
export const shown = (state: WorkbenchState) =>
  selectPanes(state).map(({ position, view, selection, inputs }) => ({ position, view, selection, inputs }));

export function keyAt(state: WorkbenchState, position: Position) {
  const pane = selectPanes(state).find((candidate) => candidate.position === position);
  assert.ok(pane, `a ${position} pane is open`);
  return pane.key;
}

/** The learner's own events, naming a pane by where it is now. */
export const edit = (state: WorkbenchState, position: Position, inputs: object): WorkbenchEvent =>
  ({ type: 'edit', pane: keyAt(state, position), inputs }) as WorkbenchEvent;
export const close = (state: WorkbenchState, position: Position): WorkbenchEvent => ({ type: 'close', pane: keyAt(state, position) });
export const pin = (state: WorkbenchState, position: Position): WorkbenchEvent => ({ type: 'pin', pane: keyAt(state, position) });

/** Every open pane confirms its render, as the React boundaries do after each commit. */
export const renderAll = (state: WorkbenchState) =>
  play(state, ...selectPanes(state).map((pane): WorkbenchEvent => ({ type: 'rendered', pane: pane.key })));
export const failRender = (state: WorkbenchState, position: Position): WorkbenchEvent => ({ type: 'renderFailed', pane: keyAt(state, position) });

/** The Tutor's reply to a question asked while `asked` was on screen. */
export function reply(lessonId: string, asked: WorkbenchState, turnId: string, workspaceRequest: unknown, question = 'Why?'): WorkbenchEvent {
  const event = tutorRequestEvent(lessonId, { workspaceRequest, evidence: { turnId } }, { question, ...selectQuestionContext(asked) });
  assert.ok(event, 'the reply carries a workspace request');
  return event;
}
export const lesson1 = (asked: WorkbenchState, turnId: string, request: unknown, question?: string) => reply(TUTOR_LESSON_ID, asked, turnId, request, question);
export const lesson2 = (asked: WorkbenchState, turnId: string, request: unknown, question?: string) => reply(TUTOR_LESSON2_ID, asked, turnId, request, question);
/** The Tutor replies in Lesson 1 to a question asked on `state`, and every pane renders. */
export const tutor = (state: WorkbenchState, turnId: string, request: unknown) => renderAll(play(state, lesson1(state, turnId, request)));

/** Each pilot Lesson as it opens, its Widget rendered, with any Saved notes it starts with. */
export const opened1 = (notes: readonly SavedNote[] = []) => renderAll(initialWorkbenchState(PILOT_LESSON1, notes));
export const opened2 = (notes: readonly SavedNote[] = []) => renderAll(initialWorkbenchState(PILOT_LESSON2, notes));
/** Lesson 1 with the Tutor's cash flow statement open below the learner's Balance sheet. */
export const twoPanes = () => tutor(opened1(), 'turn-1', open(statement('cash')));
