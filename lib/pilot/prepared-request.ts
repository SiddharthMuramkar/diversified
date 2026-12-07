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
const annotationRequest = z.strictObject({kind:z.literal('annotation'),statement,line,year:z.enum(statementYears)});
export type Annotation = z.infer<typeof annotationRequest>;
export type PreparedSelection = z.infer<typeof statementRequest> | z.infer<typeof saleRequest> | ComposedSelection | StatementComposedSelection;
export type PreparedRequest = PreparedSelection | Annotation;
type Inputs = StatementWidgetInputs | SaleTimingWidgetInputs | ComposedStatementInputs;

export function annotationVisible(inputs: Inputs, annotation: Annotation): boolean {
  if (!('statement' in inputs) || inputs.statement !== annotation.statement) return false;
  const rows = reviewedStatements[inputs.statement].rows;
  return (inputs.compareYears || annotation.year==='2026') && rows.some(row=>row.key===annotation.line && row.values[annotation.year]!==null);
}

export function parsePreparedRequest(lesson: string, raw: unknown): PreparedRequest | null {
  const parsed = (lesson===TUTOR_LESSON_ID ? z.union([statementRequest,annotationRequest,statementCompositionRequest]) : lesson===TUTOR_LESSON2_ID ? z.union([saleRequest,composedRequest]) : z.never()).safeParse(raw);
  if (!parsed.success) return null;
  if (parsed.data.kind==='annotation' && !annotationVisible({statement:parsed.data.statement,compareYears:true}, parsed.data)) return null;
  return parsed.data;
}

function selectInputs(selection: PreparedSelection): Inputs {
  if (isStatementComposition(selection)) return composedStatementInputs(selection);
  return selection.widgetId===statementWidgetId
    ? {statement:selection.preset,compareYears:false}
    : {scenarioId:selection.preset};
}

export type PreparedView<T extends Inputs = Inputs> = {
  inputs:T; closed:boolean; edited:boolean; selection:PreparedSelection; offer:PreparedSelection|null;
  annotation:Annotation|null; status:'idle'|'displayed'|'offered'|'invalid'|'ignored';
};
export function initialPreparedView(lesson: string): PreparedView {
  const selection:PreparedSelection = lesson===TUTOR_LESSON_ID
    ? {kind:'prepared',widgetId:statementWidgetId,scenarioId:statementScenarioId,preset:'balance'}
    : {kind:'prepared',widgetId:saleWidgetId,scenarioId:saleScenarioId,preset:'delivery-31-mar-payment-2-apr'};
  return {inputs:selectInputs(selection),closed:false,edited:false,selection,offer:null,annotation:null,status:'idle'};
}
export function editPreparedView<T extends Inputs>(view:PreparedView<T>, inputs:T):PreparedView<T> {
  return {...view,inputs,edited:true,annotation:view.annotation && annotationVisible(inputs,view.annotation)?view.annotation:null};
}
export function applyPreparedRequest(view:PreparedView, request:PreparedRequest|null):PreparedView {
  if (!request) return {...view,status:'invalid'};
  if(request.kind==='annotation') {
    return !view.closed && annotationVisible(view.inputs,request) ? {...view,annotation:request,status:'displayed'} : {...view,status:'ignored'};
  }
  if (request.widgetId!==view.selection.widgetId) return {...view,status:'invalid'};
  const equivalent = selectionsEqual(request,view.selection);
  if (!view.closed && equivalent) return {...view,status:'displayed',offer:null};
  if(view.closed || view.edited) return {...view,offer:request,status:'offered'};
  return {...view,selection:request,inputs:selectInputs(request),annotation:null,offer:null,status:'displayed'};
}
export function selectionKey(selection: PreparedSelection): string {
  if (isStatementComposition(selection)) return statementCompositionKey(selection);
  const key = (block: CompositionBlock): string => block.kind === 'group' ? `group(${block.children.map(key).join(',')})` : block.kind === 'readout' ? `readout:${block.output}` : block.kind;
  return [selection.kind, selection.widgetId, selection.scenarioId, selection.preset, ...(selection.kind === 'composed' ? selection.blocks.map(key) : [])].join('|');
}
export function selectionsEqual(a: PreparedSelection, b: PreparedSelection): boolean {
  return selectionKey(a) === selectionKey(b);
}
export function acceptPreparedOffer(view:PreparedView):PreparedView {
  if(!view.offer)return view;
  return {...view,inputs:selectionsEqual(view.offer,view.selection)?view.inputs:selectInputs(view.offer),selection:view.offer,closed:false,edited:selectionsEqual(view.offer,view.selection) && view.edited,offer:null,annotation:null,status:'displayed'};
}
