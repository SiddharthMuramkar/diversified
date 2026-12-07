import { defineCatalog, type Spec } from '@json-render/core';
import { schema } from '@json-render/react/schema';
import { z } from 'zod';
import type { ComposedSelection, CompositionLeaf } from './prepared-request';
import {
  HYPOTHETICAL_ORDER_UNIT,
  TRENT_REVENUE_FILING,
  formatRupees,
  getHypotheticalSaleScenario,
  listHypotheticalSaleScenarios,
  type HypotheticalSaleScenario,
  type SaleCutoffScenarioId,
} from './trent-revenue';

export const PREPARED_SALE_TIMING_WIDGET_ID = 'trent-sale-cutoff-order' as const;
export const SALE_TIMING_SCENARIO_ID = 'hypothetical-100-cutoff' as const;

const scenarioIds = [
  'delivery-31-mar-payment-2-apr',
  'delivery-31-mar-payment-30-mar',
  'delivery-2-apr-payment-30-mar',
] as const satisfies readonly SaleCutoffScenarioId[];

export const saleTimingWidgetInputsSchema = z.strictObject({
  scenarioId: z.enum(scenarioIds),
});

export type SaleTimingWidgetInputs = z.infer<typeof saleTimingWidgetInputsSchema>;

export const DEFAULT_SALE_TIMING_WIDGET_INPUTS: SaleTimingWidgetInputs = {
  scenarioId: 'delivery-31-mar-payment-2-apr',
};

export const saleTimingOptions: readonly { value: SaleCutoffScenarioId; label: string }[] =
  listHypotheticalSaleScenarios().map(({ id, label }) => ({ value: id, label }));

const catalog = defineCatalog(schema, {
  components: {
    Group: {props:z.strictObject({}),description:'Group reviewed teaching blocks'},
    EventOrder: {props:z.strictObject({}),description:'Select a reviewed event order'},
    Timeline: {props:z.strictObject({}),description:'Reviewed order timeline'},
    Readout: {props:z.strictObject({output:z.enum(['revenue','receipt','receivable','advance'])}),description:'Reviewed cutoff result'},
    TrentSaleTimingOrder: {
      props: z.strictObject({
        scenario: z.literal(SALE_TIMING_SCENARIO_ID),
        scenarioId: z.enum(scenarioIds),
      }),
      description:
        'Explore a hypothetical ₹100 (rupees, not crore) order under Trent Limited’s consolidated ordinary-goods revenue policy across three delivery/payment combinations around the 31 March cutoff.',
    },
  },
  actions: {},
});

// The library's multi-component spec validator unions props independently of
// the selected type. Check the exact selected component schema as well.
const validateCatalogSpec = catalog.validate.bind(catalog);
catalog.validate = function(spec: unknown): ReturnType<typeof catalog.validate> {
    const result = validateCatalogSpec(spec);
    if (!result.success) return result;
    const checked = z.object({elements:z.record(z.string(),z.object({
      type:z.enum(['Group','EventOrder','Timeline','Readout','TrentSaleTimingOrder']),
      props:z.unknown(),
    }).superRefine((value,ctx)=>{
      if (!catalog.data.components[value.type].props.safeParse(value.props).success)
        ctx.addIssue({code:'custom',message:'Invalid props for selected component'});
    }))}).safeParse(spec);
    return checked.success ? result : {success:false,error:checked.error};
};
export const pilotLesson2Catalog = catalog;

/** Validate learner or caller inputs for the prepared Lesson 2 Widget. */
export function parseSaleTimingWidgetInputs(input: unknown): SaleTimingWidgetInputs | null {
  const parsed = saleTimingWidgetInputsSchema.safeParse(input);
  return parsed.success ? parsed.data : null;
}

/** Build a validated @json-render Spec for the prepared Lesson 2 Widget. */
export function buildSaleTimingWidgetSpec(inputs: SaleTimingWidgetInputs): Spec {
  const valid = parseSaleTimingWidgetInputs(inputs);
  if (!valid) {
    throw new Error('Invalid sale-timing Widget inputs.');
  }
  const spec: Spec = {
    root: 'order',
    elements: {
      order: {
        type: 'TrentSaleTimingOrder',
        props: {
          scenario: SALE_TIMING_SCENARIO_ID,
          scenarioId: valid.scenarioId,
        },
        children: [],
      },
    },
  };
  const checked = pilotLesson2Catalog.validate(spec);
  if (!checked.success) {
    throw new Error(`Invalid json-render spec: ${checked.error?.message ?? 'validation failed'}`);
  }
  return spec;
}

/** Compile only the validated teaching arrangement into app-owned renderer elements. */
export function buildComposedSaleTimingSpec(selection: ComposedSelection): Spec {
  const elements: Spec['elements'] = {root:{type:'Group',props:{},children:[]}};
  let count=0;
  function add(block: CompositionLeaf | ComposedSelection['blocks'][number], parent: string) {
    const id = 'block-' + ++count;
    elements[parent].children!.push(id);
    if(block.kind==='group'){
      elements[id]={type:'Group',props:{},children:[]};
      block.children.forEach(child=>add(child,id));
    } else {
      elements[id]={type:block.kind==='event-order'?'EventOrder':block.kind==='timeline'?'Timeline':'Readout',
        props:block.kind==='readout'?{output:block.output}:{},children:[]};
    }
  }
  selection.blocks.forEach(block=>add(block,'root'));
  const spec:Spec={root:'root',elements};
  if(!pilotLesson2Catalog.validate(spec).success) throw new Error('Invalid composed Widget.');
  return spec;
}

export type ResolvedCutoffRow = {
  readonly key: 'revenue' | 'receipt' | 'receivable' | 'advance' | 'related-cost';
  readonly label: string;
  readonly display: string;
  readonly note: string;
};

export type ResolvedSaleTimingView = {
  readonly scenario: HypotheticalSaleScenario;
  readonly headline: string;
  readonly hypotheticalDisclosure: string;
  readonly cutoffRows: readonly ResolvedCutoffRow[];
  readonly filingEvidence: typeof TRENT_REVENUE_FILING;
};

export type SaleTimingComparison = {
  readonly liveLabel: string;
  readonly pinnedLabel: string;
  readonly liveRevenueRupees: number;
  readonly pinnedRevenueRupees: number;
  readonly direction: 'higher' | 'lower' | 'same';
  readonly deltaRupees: number;
  readonly deltaFormatted: string;
  readonly summary: string;
};

/** Compare live March revenue with a fixed pinned scenario, with a signed direction. */
export function describeSaleTimingComparison(
  live: SaleTimingWidgetInputs,
  pinned: SaleTimingWidgetInputs,
): SaleTimingComparison {
  const liveScenario = getHypotheticalSaleScenario(live.scenarioId);
  const pinnedScenario = getHypotheticalSaleScenario(pinned.scenarioId);
  const deltaRupees = liveScenario.revenueAtCutoffRupees - pinnedScenario.revenueAtCutoffRupees;
  const direction = deltaRupees > 0 ? 'higher' : deltaRupees < 0 ? 'lower' : 'same';
  const deltaFormatted = deltaRupees > 0 ? `+${formatRupees(deltaRupees)}` : formatRupees(deltaRupees);
  const summary =
    direction === 'same'
      ? `Live March revenue is the same as the pinned view (${formatRupees(pinnedScenario.revenueAtCutoffRupees)}); the pinned view is fixed on ${pinnedScenario.label}.`
      : `Live March revenue is ${deltaFormatted} ${direction} than the pinned view (${formatRupees(pinnedScenario.revenueAtCutoffRupees)} → ${formatRupees(liveScenario.revenueAtCutoffRupees)}); the pinned view is fixed on ${pinnedScenario.label}.`;
  return {
    liveLabel: liveScenario.label,
    pinnedLabel: pinnedScenario.label,
    liveRevenueRupees: liveScenario.revenueAtCutoffRupees,
    pinnedRevenueRupees: pinnedScenario.revenueAtCutoffRupees,
    direction,
    deltaRupees,
    deltaFormatted,
    summary,
  };
}

/** Resolve the full app-owned view model for the hypothetical ₹100 order and Trent's filing policy. */
export function resolveSaleTimingWidgetView(inputs: SaleTimingWidgetInputs): ResolvedSaleTimingView {
  const scenario = getHypotheticalSaleScenario(inputs.scenarioId);
  const headline =
    scenario.revenueAtCutoffRupees > 0
      ? `Revenue in March · ${formatRupees(scenario.revenueAtCutoffRupees)}`
      : `Revenue in April · ${formatRupees(0)} in March`;

  const advanceNote =
    scenario.advanceAtCutoffRupees > 0
      ? 'Customer cash received before delivery leaves a ₹100 advance liability at 31 March.'
      : scenario.initialAdvanceBeforeDeliveryRupees > 0
        ? '30 March receipt created a ₹100 advance that 31 March delivery released into revenue.'
        : 'No cash arrived before delivery.';

  const costDisplay = scenario.relatedCostRecognizedAtCutoff
    ? 'Recognized in March (with delivery)'
    : '₹0 in March (goods held in inventory)';

  const costNote = scenario.relatedCostRecognizedAtCutoff
    ? 'Cost is recognized alongside March revenue when goods transfer; no rupee cost amount is invented.'
    : 'Unsold goods stay in inventory at 31 March; related cost waits for 2 April delivery.';

  return {
    scenario,
    headline,
    hypotheticalDisclosure: `Hypothetical ₹100 single-order scenario (in rupees, not ₹ crore) illustrating Trent Limited’s consolidated goods policy — not an actual Trent transaction.`,
    cutoffRows: [
      {
        key: 'revenue',
        label: 'Incremental revenue in March',
        display: formatRupees(scenario.revenueAtCutoffRupees),
        note:
          scenario.revenueAtCutoffRupees > 0
            ? 'Control passes on 31 March delivery.'
            : 'Control has not transferred by 31 March cutoff.',
      },
      {
        key: 'receipt',
        label: 'Incremental cash receipt by 31 March',
        display: formatRupees(scenario.receiptAtCutoffRupees),
        note:
          scenario.receiptAtCutoffRupees > 0
            ? 'Customer paid ₹100 on 30 March.'
            : 'Customer pays ₹100 later on 2 April.',
      },
      {
        key: 'receivable',
        label: 'Trade receivable at 31 March',
        display: formatRupees(scenario.receivableAtCutoffRupees),
        note:
          scenario.receivableAtCutoffRupees > 0
            ? 'Asset owed by the customer after 31 March delivery until 2 April collection.'
            : 'No unpaid customer balance at cutoff.',
      },
      {
        key: 'advance',
        label: 'Customer advance liability at 31 March',
        display: formatRupees(scenario.advanceAtCutoffRupees),
        note: advanceNote,
      },
      {
        key: 'related-cost',
        label: 'Related merchandise cost & inventory',
        display: costDisplay,
        note: costNote,
      },
    ],
    filingEvidence: TRENT_REVENUE_FILING,
  };
}
