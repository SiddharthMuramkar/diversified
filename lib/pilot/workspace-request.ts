/** The workspace request: what the Tutor may ask of the Widget panes in one turn,
 * and the pane summary the browser sends with each question so the Tutor knows
 * what the panes show. Both are strict and scoped to each pilot Lesson; the
 * server and the browser validate them with the same functions. */

import { z } from 'zod';
import { TUTOR_LESSON_ID, TUTOR_LESSON2_ID } from '../tutor/corpus';
import {
  annotationTarget,
  annotationTargetExists,
  annotationVisible,
  selectionSchema,
  type AnnotationTarget,
  type WidgetSelection,
} from './widget-selection';
import { saleTimingWidgetInputsSchema, type SaleTimingWidgetInputs } from './sale-timing-widget';
import { compositionShowsYear, isStatementComposition, type ComposedStatementInputs } from './statement-composition';
import { statementWidgetInputsSchema, type StatementWidgetInputs } from './statement-widget';
import { statementYears } from './widget-contract';

/** The Lesson workspace has at most two Widget panes, top then bottom. */
export const panePositions = ['top', 'bottom'] as const;
export type PanePosition = (typeof panePositions)[number];
/** What a Widget pane holds: a live Widget, or a Pinned view of one. */
export type PaneView = 'live' | 'pinned';
const pane = z.enum(panePositions);

export type WidgetInputs = StatementWidgetInputs | SaleTimingWidgetInputs | ComposedStatementInputs;

/** One action per turn. `open` defaults to the bottom pane. */
export type WorkspaceRequest =
  | { readonly action: 'open'; readonly pane: PanePosition; readonly selection: WidgetSelection }
  | { readonly action: 'replace'; readonly pane: PanePosition; readonly selection: WidgetSelection }
  | { readonly action: 'annotate'; readonly pane: PanePosition; readonly target: AnnotationTarget }
  | { readonly action: 'fold-away'; readonly pane: PanePosition }
  | { readonly action: 'suggest-pin'; readonly pane: PanePosition };
export type WorkspaceAction = WorkspaceRequest['action'];

type ActionRule = {
  readonly action: WorkspaceAction;
  /** Whether the pane the action names must be in the pane summary sent with the question. */
  readonly namesOpenPane: boolean;
  /** The action's strict schema in a Lesson, or null where the Lesson does not offer it. */
  readonly schema: (lessonId: string) => z.ZodType<WorkspaceRequest> | null;
};

/** Every action the Tutor may take, one rule each. A new action is one more rule here. */
const workspaceActions: readonly ActionRule[] = [
  {
    action: 'open',
    namesOpenPane: false,
    schema: (lessonId) => z.strictObject({ action: z.literal('open'), pane: pane.default('bottom'), selection: selectionSchema(lessonId) }),
  },
  {
    action: 'replace',
    namesOpenPane: true,
    schema: (lessonId) => z.strictObject({ action: z.literal('replace'), pane, selection: selectionSchema(lessonId) }),
  },
  {
    action: 'annotate',
    namesOpenPane: true,
    schema: (lessonId) => lessonId === TUTOR_LESSON_ID
      ? z.strictObject({ action: z.literal('annotate'), pane, target: annotationTarget.refine(annotationTargetExists) })
      : null,
  },
  {
    action: 'fold-away',
    namesOpenPane: true,
    schema: () => z.strictObject({ action: z.literal('fold-away'), pane }),
  },
  {
    action: 'suggest-pin',
    namesOpenPane: true,
    schema: () => z.strictObject({ action: z.literal('suggest-pin'), pane }),
  },
];

/** What the Widget panes showed when a question was sent, top first, and the
 * Widgets the learner closed this session. Saved notes are never part of it. */
export type PaneSummaryEntry = {
  readonly pane: PanePosition;
  readonly view: PaneView;
  readonly selection: WidgetSelection;
  readonly inputs: WidgetInputs;
  readonly changed: boolean;
  readonly annotation: AnnotationTarget | null;
};
export type PaneSummary = {
  readonly panes: readonly PaneSummaryEntry[];
  readonly closed: readonly WidgetSelection[];
};
export const EMPTY_PANE_SUMMARY: PaneSummary = { panes: [], closed: [] };
/** The most recently closed Widgets the summary lists. */
export const MAX_CLOSED_IN_SUMMARY = 10;

/** A strict workspace request for this Lesson, or null. Actions that name an
 * open pane are checked against the pane summary sent with the question. */
export function parseWorkspaceRequest(lessonId: string, raw: unknown, summary: PaneSummary): WorkspaceRequest | null {
  const action = raw && typeof raw === 'object' && 'action' in raw ? raw.action : undefined;
  const rule = workspaceActions.find((candidate) => candidate.action === action);
  const schema = rule?.schema(lessonId);
  if (!rule || !schema) return null;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return null;
  if (rule.namesOpenPane && !summary.panes.some((entry) => entry.pane === parsed.data.pane)) return null;
  return parsed.data;
}

/** A Lesson 1 Composed Widget's committed input: the year its balance check and cash walk show. */
const composedStatementInputsSchema = z.strictObject({ year: z.enum(statementYears).nullable() });

/** The committed inputs a Widget pane may hold in this Lesson. */
export function inputsSchema(lessonId: string): z.ZodType<WidgetInputs> {
  return lessonId === TUTOR_LESSON_ID ? z.union([statementWidgetInputsSchema, composedStatementInputsSchema])
    : lessonId === TUTOR_LESSON2_ID ? saleTimingWidgetInputsSchema
    : z.never();
}

/** The inputs belong to the selection's Widget: a year exactly where a Lesson 1 composition shows one. */
export function inputsFit(selection: WidgetSelection, inputs: WidgetInputs): boolean {
  if (!isStatementComposition(selection)) return !('year' in inputs);
  return 'year' in inputs && (inputs.year !== null) === compositionShowsYear(selection);
}

/** A strict pane summary for this Lesson, or null. Panes are top then bottom;
 * an annotation must be on a live Lesson 1 Prepared Widget that shows its figure. */
export function parsePaneSummary(lessonId: string, raw: unknown): PaneSummary | null {
  const entry = z.strictObject({
    pane,
    view: z.enum(['live', 'pinned']),
    selection: selectionSchema(lessonId),
    inputs: inputsSchema(lessonId),
    changed: z.boolean(),
    annotation: annotationTarget.nullable(),
  }).refine(({ selection, inputs }) => inputsFit(selection, inputs))
    .refine(({ view, selection, inputs, annotation }) => annotation === null ||
      (lessonId === TUTOR_LESSON_ID && view === 'live' && selection.kind === 'prepared' && annotationVisible(inputs, annotation)));
  const schema = z.strictObject({
    panes: z.array(entry).max(panePositions.length),
    closed: z.array(selectionSchema(lessonId)).max(MAX_CLOSED_IN_SUMMARY),
  }).refine(({ panes }) => panes.every((entry, index) => entry.pane === panePositions[index]));
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
