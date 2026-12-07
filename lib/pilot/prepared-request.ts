import { z } from 'zod';
import { TUTOR_LESSON_ID, TUTOR_LESSON2_ID } from '../tutor/corpus';
import type { StatementWidgetInputs } from './statement-widget';
import { statementWidgetId, statementScenarioId, saleWidgetId, saleScenarioId, statementPresets, statementLines, statementYears, salePresets, saleReadouts, eventOrderBlock, saleReadoutUnit, maxCompositionLeaves, reviewedStatements } from './widget-contract';
import type { SaleTimingWidgetInputs } from './sale-timing-widget';
import { composedStatementInputs, isStatementComposition, statementCompositionKey, statementCompositionRequest, type ComposedStatementInputs, type StatementComposedSelection } from './statement-composition';

const statement = z.enum(statementPresets);
const salePreset = z.enum(salePresets);
const line = z.enum(statementLines);
const statementRequest = z.strictObject({kind:z.literal('prepared'),widgetId:z.literal(statementWidgetId),scenarioId:z.literal(statementScenarioId),preset:statement});
const saleRequest = z.strictObject({kind:z.literal('prepared'),widgetId:z.literal(saleWidgetId),scenarioId:z.literal(saleScenarioId),preset:salePreset});
const leaf = z.discriminatedUnion('kind', [
  z.strictObject({kind:z.literal(eventOrderBlock.kind),input:z.literal(eventOrderBlock.input),action:z.literal(eventOrderBlock.action)}),
  z.strictObject({kind:z.literal('timeline')}),
  z.strictObject({kind:z.literal('readout'),output:z.enum(saleReadouts),unit:z.literal(saleReadoutUnit)}),
]);
export type CompositionLeaf = z.infer<typeof leaf>;
const block = z.union([leaf,z.strictObject({kind:z.literal('group'),children:z.array(leaf).min(1).max(maxCompositionLeaves)})]);
export type CompositionBlock = z.infer<typeof block>;
const composedRequest = z.strictObject({
  kind:z.literal('composed'),widgetId:z.literal(saleWidgetId),
  scenarioId:z.literal(saleScenarioId),preset:salePreset,
  blocks:z.array(block).min(2).max(maxCompositionLeaves),
}).refine(({blocks})=>{
  const leaves=blocks.flatMap(b=>b.kind==='group'?b.children:[b]);
  const identities=leaves.map(b=>b.kind==='readout'?b.output:b.kind);
  return leaves.length<=maxCompositionLeaves && new Set(identities).size===identities.length &&
    identities.includes('event-order') && leaves.some(b=>b.kind==='readout');
});
export type ComposedSelection = z.infer<typeof composedRequest>;
/** What a Widget pane shows: a Prepared Widget view or a Composed Widget of either Lesson. */
export type PreparedSelection = z.infer<typeof statementRequest> | z.infer<typeof saleRequest> | ComposedSelection | StatementComposedSelection;

/** The figure the Tutor points at: one reviewed statement line in one year. */
export const annotationTarget = z.strictObject({statement,line,year:z.enum(statementYears)});
export type AnnotationTarget = z.infer<typeof annotationTarget>;
export type Annotation = AnnotationTarget;
type Inputs = StatementWidgetInputs | SaleTimingWidgetInputs | ComposedStatementInputs;

/** The selections a Widget pane may show in each pilot Lesson, one strict schema per Lesson.
 * A Lesson's new kind of selection is one more member of its union here. */
export function selectionSchema(lesson: string): z.ZodType<PreparedSelection> {
  return lesson===TUTOR_LESSON_ID ? z.union([statementRequest,statementCompositionRequest])
    : lesson===TUTOR_LESSON2_ID ? z.union([saleRequest,composedRequest])
    : z.never();
}

export function parseSelection(lesson: string, raw: unknown): PreparedSelection | null {
  const parsed = selectionSchema(lesson).safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** Whether the target figure is on screen in a statement Widget showing these inputs. */
export function annotationVisible(inputs: Inputs, annotation: AnnotationTarget): boolean {
  if (!('statement' in inputs) || inputs.statement !== annotation.statement) return false;
  const rows = reviewedStatements[inputs.statement].rows;
  return (inputs.compareYears || annotation.year==='2026') && rows.some(row=>row.key===annotation.line && row.values[annotation.year]!==null);
}

/** Whether the statement reports that line with a value in that year. */
export function annotationTargetExists(target: AnnotationTarget): boolean {
  return annotationVisible({statement:target.statement,compareYears:true}, target);
}

/** The inputs a Widget opens with for a selection. */
export function selectionInputs(selection: PreparedSelection): Inputs {
  if (isStatementComposition(selection)) return composedStatementInputs(selection);
  return selection.widgetId===statementWidgetId
    ? {statement:selection.preset,compareYears:false}
    : {scenarioId:selection.preset};
}

export function selectionKey(selection: PreparedSelection): string {
  if (isStatementComposition(selection)) return statementCompositionKey(selection);
  const key = (block: CompositionBlock): string => block.kind === 'group' ? `group(${block.children.map(key).join(',')})` : block.kind === 'readout' ? `readout:${block.output}` : block.kind;
  return [selection.kind, selection.widgetId, selection.scenarioId, selection.preset, ...(selection.kind === 'composed' ? selection.blocks.map(key) : [])].join('|');
}
export function selectionsEqual(a: PreparedSelection, b: PreparedSelection): boolean {
  return selectionKey(a) === selectionKey(b);
}
