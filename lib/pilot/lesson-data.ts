/** Lesson data for the two pilot Lessons that the Lesson workspace reads.
 * Each Lesson names the Widget pane or panes it opens with, top first. */

import { TUTOR_LESSON_ID, TUTOR_LESSON2_ID } from '../tutor/corpus';
import type { PreparedSelection } from './prepared-request';
import { DEFAULT_SALE_TIMING_WIDGET_INPUTS } from './sale-timing-widget';
import { saleScenarioId, saleWidgetId, statementScenarioId, statementWidgetId } from './widget-contract';

/** One or two selections: the top pane, then the bottom pane. */
export type OpeningPanes = readonly [PreparedSelection] | readonly [PreparedSelection, PreparedSelection];

export type PilotLessonData = {
  readonly lessonId: string;
  readonly openingPanes: OpeningPanes;
};

/** What do a company's accounts tell you? Opens on the Balance sheet, One year. */
export const PILOT_LESSON1: PilotLessonData = {
  lessonId: TUTOR_LESSON_ID,
  openingPanes: [{ kind: 'prepared', widgetId: statementWidgetId, scenarioId: statementScenarioId, preset: 'balance' }],
};

/** When does a sale count? Opens on the hypothetical order's default scenario. */
export const PILOT_LESSON2: PilotLessonData = {
  lessonId: TUTOR_LESSON2_ID,
  openingPanes: [{ kind: 'prepared', widgetId: saleWidgetId, scenarioId: saleScenarioId, preset: DEFAULT_SALE_TIMING_WIDGET_INPUTS.scenarioId }],
};
