import { z } from 'zod';
import { TUTOR_LESSON_ID, TUTOR_LESSON2_ID } from '../tutor/corpus';
import type { StatementWidgetInputs } from './statement-widget';
import { TRENT_BALANCE_SHEET_CONSOLIDATED, TRENT_INCOME_STATEMENT_CONSOLIDATED, TRENT_CASH_FLOW_CONSOLIDATED } from './trent-accounts';
import type { SaleTimingWidgetInputs } from './sale-timing-widget';

const statement = z.enum(['balance','income','cash']);
const salePreset = z.enum(['delivery-31-mar-payment-2-apr','delivery-31-mar-payment-30-mar','delivery-2-apr-payment-30-mar']);
const line = z.enum(['inventory','cash-and-equivalents','other-assets','total-assets','total-liabilities','total-equity','total-liabilities-and-equity','revenue','total-profit','operating-cash','investing-cash','financing-cash','fx-effect','net-change','acquisition-cash','opening-cash','closing-cash']);
const statementRequest = z.strictObject({kind:z.literal('prepared'),widgetId:z.literal('trent-accounts-statement'),scenarioId:z.literal('trent-fy26-fy25'),preset:statement});
const saleRequest = z.strictObject({kind:z.literal('prepared'),widgetId:z.literal('trent-sale-cutoff-order'),scenarioId:z.literal('hypothetical-100-cutoff'),preset:salePreset});
const leaf = z.discriminatedUnion('kind', [
  z.strictObject({kind:z.literal('event-order'),input:z.literal('scenarioId'),action:z.literal('select-scenario')}),
  z.strictObject({kind:z.literal('timeline')}),
  z.strictObject({kind:z.literal('readout'),output:z.enum(['revenue','receipt','receivable','advance']),unit:z.literal('₹')}),
]);
export type CompositionLeaf = z.infer<typeof leaf>;
const block = z.union([leaf,z.strictObject({kind:z.literal('group'),children:z.array(leaf).min(1).max(7)})]);
export type CompositionBlock = z.infer<typeof block>;
const composedRequest = z.strictObject({
  kind:z.literal('composed'),widgetId:z.literal('trent-sale-cutoff-order'),
  scenarioId:z.literal('hypothetical-100-cutoff'),preset:salePreset,
  blocks:z.array(block).min(2).max(7),
}).refine(({blocks})=>{
  const leaves=blocks.flatMap(b=>b.kind==='group'?b.children:[b]);
  const identities=leaves.map(b=>b.kind==='readout'?b.output:b.kind);
  return leaves.length<=7 && new Set(identities).size===identities.length &&
    identities.includes('event-order') && leaves.some(b=>b.kind==='readout');
});
export type ComposedSelection = z.infer<typeof composedRequest>;
const annotationRequest = z.strictObject({kind:z.literal('annotation'),statement,line,year:z.enum(['2025','2026'])});
export type Annotation = z.infer<typeof annotationRequest>;
export type PreparedSelection = z.infer<typeof statementRequest> | z.infer<typeof saleRequest> | ComposedSelection;
export type PreparedRequest = PreparedSelection | Annotation;
type Inputs = StatementWidgetInputs | SaleTimingWidgetInputs;

export function annotationVisible(inputs: Inputs, annotation: Annotation): boolean {
  if (!('statement' in inputs) || inputs.statement !== annotation.statement) return false;
  const rows = {balance:TRENT_BALANCE_SHEET_CONSOLIDATED.rows,income:TRENT_INCOME_STATEMENT_CONSOLIDATED.rows,cash:TRENT_CASH_FLOW_CONSOLIDATED.rows}[inputs.statement];
  return (inputs.compareYears || annotation.year==='2026') && rows.some(row=>row.key===annotation.line && row.values[annotation.year]!==null);
}

export function parsePreparedRequest(lesson: string, raw: unknown): PreparedRequest | null {
  const parsed = (lesson===TUTOR_LESSON_ID ? z.union([statementRequest,annotationRequest]) : lesson===TUTOR_LESSON2_ID ? z.union([saleRequest,composedRequest]) : z.never()).safeParse(raw);
  if (!parsed.success) return null;
  if (parsed.data.kind==='annotation' && !annotationVisible({statement:parsed.data.statement,compareYears:true}, parsed.data)) return null;
  return parsed.data;
}

function selectInputs(selection: PreparedSelection): Inputs {
  return selection.widgetId==='trent-accounts-statement'
    ? {statement:selection.preset,compareYears:false}
    : {scenarioId:selection.preset};
}

export type PreparedView<T extends Inputs = Inputs> = {
  inputs:T; closed:boolean; edited:boolean; selection:PreparedSelection; offer:PreparedSelection|null;
  annotation:Annotation|null; status:'idle'|'displayed'|'offered'|'invalid'|'ignored';
};
export function initialPreparedView(lesson: string): PreparedView {
  const selection:PreparedSelection = lesson===TUTOR_LESSON_ID
    ? {kind:'prepared',widgetId:'trent-accounts-statement',scenarioId:'trent-fy26-fy25',preset:'balance'}
    : {kind:'prepared',widgetId:'trent-sale-cutoff-order',scenarioId:'hypothetical-100-cutoff',preset:'delivery-31-mar-payment-2-apr'};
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
  const equivalent = JSON.stringify(request)===JSON.stringify(view.selection);
  if (!view.closed && equivalent) return {...view,status:'displayed',offer:null};
  if(view.closed || view.edited) return {...view,offer:request,status:'offered'};
  return {...view,selection:request,inputs:selectInputs(request),annotation:null,offer:null,status:'displayed'};
}
export function acceptPreparedOffer(view:PreparedView):PreparedView {
  if(!view.offer)return view;
  return {...view,inputs:view.offer.preset===view.selection.preset?view.inputs:selectInputs(view.offer),selection:view.offer,closed:false,edited:view.offer.preset===view.selection.preset && view.edited,offer:null,annotation:null,status:'displayed'};
}
