import { z } from 'zod';
import { cast } from './accounting/cast';
import { payoutMethods } from './accounting/cash-uses';
import { cashActivities } from './accounting/cash-bridge';
import { sortableLiabilities } from './accounting/liability-maths';
import { marginBases, marginPeriods } from './accounting/margin-scenario';
import { returnYears } from './accounting/return-scenario';
import { debtBases, liquidityBases } from './accounting/debt-scenario';
import { sharePayTreatments, leaseBases } from './accounting/misleading-maths';

const range = z.object({
  min: z.number().int(), max: z.number().int(), step: z.number().int().positive(), initial: z.number().int(),
});
const widgetText = { title: z.string(), setup: z.string() };
export const timelineWidget = z.object({
  ...widgetText, kind: z.literal('timeline'), openingDate: z.iso.date(), openingCash: z.number(),
  events: z.array(z.object({ date: z.iso.date(), label: z.string(), sales: z.number(), cash: z.number() })).readonly(),
});
export const balanceWidget = z.object({
  ...widgetText, kind: z.literal('balance-stack'), cost: z.number().positive(), loan: range,
});
export const statements = ['Balance sheet', 'Income statement', 'Cash flow statement'] as const;
export const eventWidget = z.object({
  ...widgetText, kind: z.literal('event-sorter'), initial: z.string(),
  events: z.array(z.object({
    id: z.string(), label: z.string(), amount: z.number().positive(), explanation: z.string(),
    effects: z.record(z.enum(statements), z.string().nullable()),
  })).readonly(),
});
export const saleWidget = z.object({
  ...widgetText, kind: z.literal('statement-table'), cost: z.number().nonnegative(), sale: range, paid: range,
});
const periodWidgetText = { ...widgetText, kind: z.literal('period-bars') };
export const periodBarsWidget = z.discriminatedUnion('variant', [
  z.object({ ...periodWidgetText, variant: z.literal('sale'), sale: z.number().positive(), late: range }),
  z.object({ ...periodWidgetText, variant: z.literal('flour'), cost: z.number().positive(), sold: range }),
  z.object({ ...periodWidgetText, variant: z.literal('contract'), value: z.number().positive(), years: z.literal(3), advance: range }),
]);
export const costSpreaderWidget = z.object({
  ...widgetText, kind: z.literal('cost-spreader'), cost: z.number().positive(), years: range,
});
const castCompany = z.enum(cast.map(({ id }) => id));
const profitWidgetText = { ...widgetText, kind: z.literal('profit-ladder'), castInitial: castCompany };
export const profitLadderWidget = z.discriminatedUnion('variant', [
  z.object({ ...profitWidgetText, variant: z.literal('gross'), flour: range }),
  z.object({ ...profitWidgetText, variant: z.literal('operating'), staff: range, marketing: range }),
  z.object({ ...profitWidgetText, variant: z.literal('net'), loan: range }),
  z.object({ ...profitWidgetText, variant: z.literal('one-off') }),
]);
const assetWidgetText = { ...widgetText, kind: z.literal('company-assets'), castInitial: castCompany };
export const companyAssetsWidget = z.discriminatedUnion('variant', [
  z.object({ ...assetWidgetText, variant: z.literal('snapshot'), loan: range }),
  z.object({ ...assetWidgetText, variant: z.literal('sort') }),
  z.object({ ...assetWidgetText, variant: z.literal('book'), oven: range, land: range }),
  z.object({ ...assetWidgetText, variant: z.literal('goodwill'), price: range }),
]);
export type CompanyAssetsWidget = z.infer<typeof companyAssetsWidget>;
const liabilityWidgetText = { ...widgetText, kind: z.literal('company-liabilities'), castInitial: castCompany };
export const companyLiabilitiesWidget = z.discriminatedUnion('variant', [
  z.object({ ...liabilityWidgetText, variant: z.literal('sort') }),
  z.object({ ...liabilityWidgetText, variant: z.literal('maturity'), term: range }),
  z.object({ ...liabilityWidgetText, variant: z.literal('history'), profit: range, payout: range }),
  z.object({ ...liabilityWidgetText, variant: z.literal('market'), loss: range }),
]);
const cashBridgeText = { ...widgetText, kind: z.literal('cash-bridge') };
export const cashBridgeWidget = z.discriminatedUnion('variant', [
  z.object({ ...cashBridgeText, variant: z.literal('cash-change') }),
  z.object({ ...cashBridgeText, variant: z.literal('noncash-costs'), depreciation: range }),
  z.object({ ...cashBridgeText, variant: z.literal('cash-tied-up'), customerDays: range, inventory: range }),
  z.object({ ...cashBridgeText, variant: z.literal('funding-growth'), growth: range, supplierDays: range }),
]);
const cashUsesText = { ...widgetText, kind: z.literal('cash-uses') };
export const cashUsesWidget = z.discriminatedUnion('variant', [
  z.object({ ...cashUsesText, variant: z.literal('reinvest'), shop: range }),
  z.object({ ...cashUsesText, variant: z.literal('debt'), borrowing: range, repayment: range }),
  z.object({ ...cashUsesText, variant: z.literal('payout') }),
  z.object({ ...cashUsesText, variant: z.literal('payout-capacity'), shop: range }),
]);
const ratioBuilderText = { ...widgetText, kind: z.literal('ratio-builder') };
export const ratioBuilderWidget = z.discriminatedUnion('variant', [
  z.object({ ...ratioBuilderText, variant: z.literal('ratio') }),
  z.object({ ...ratioBuilderText, variant: z.literal('gross'), flour: range }),
  z.object({ ...ratioBuilderText, variant: z.literal('operating'), sales: range }),
  z.object({ ...ratioBuilderText, variant: z.literal('net'), loan: range }),
]);
const capitalReturnText = { ...widgetText, kind: z.literal('capital-return') };
export const capitalReturnWidget = z.discriminatedUnion('variant', [
  z.object({ ...capitalReturnText, variant: z.literal('equity') }),
  z.object({ ...capitalReturnText, variant: z.literal('funding'), loan: range }),
  z.object({ ...capitalReturnText, variant: z.literal('turnover'), sales: range }),
  z.object({ ...capitalReturnText, variant: z.literal('growth'), target: range }),
]);
const carryingDebtText = { ...widgetText, kind: z.literal('carrying-debt') };
export const carryingDebtWidget = z.discriminatedUnion('variant', [
  z.object({ ...carryingDebtText, variant: z.literal('capital'), loan: range, cash: range }),
  z.object({ ...carryingDebtText, variant: z.literal('earnings'), loan: range }),
  z.object({ ...carryingDebtText, variant: z.literal('cover'), profit: range }),
  z.object({ ...carryingDebtText, variant: z.literal('liquidity'), inventory: range }),
]);
const misleadingNumbersText = { ...widgetText, kind: z.literal('misleading-numbers') };
export const misleadingNumbersWidget = z.discriminatedUnion('variant', [
  z.object({ ...misleadingNumbersText, variant: z.literal('tax'), tax: range }),
  z.object({ ...misleadingNumbersText, variant: z.literal('pay'), share: range }),
  z.object({ ...misleadingNumbersText, variant: z.literal('lease') }),
  z.object({ ...misleadingNumbersText, variant: z.literal('research'), years: range }),
]);
export type MisleadingNumbersWidget = z.infer<typeof misleadingNumbersWidget>;
export type CarryingDebtWidget = z.infer<typeof carryingDebtWidget>;
export type CapitalReturnWidget = z.infer<typeof capitalReturnWidget>;
export type RatioBuilderWidget = z.infer<typeof ratioBuilderWidget>;
export type CashUsesWidget = z.infer<typeof cashUsesWidget>;
export type CashBridgeWidget = z.infer<typeof cashBridgeWidget>;
export type CompanyLiabilitiesWidget = z.infer<typeof companyLiabilitiesWidget>;
export type ProfitLadderWidget = z.infer<typeof profitLadderWidget>;
export type TimelineWidget = z.infer<typeof timelineWidget>;
export type BalanceWidget = z.infer<typeof balanceWidget>;
export type EventWidget = z.infer<typeof eventWidget>;
export type SaleWidget = z.infer<typeof saleWidget>;
export type PeriodBarsWidget = z.infer<typeof periodBarsWidget>;
export type CostSpreaderWidget = z.infer<typeof costSpreaderWidget>;
export type EngineWidget = TimelineWidget | BalanceWidget | EventWidget | SaleWidget | PeriodBarsWidget | CostSpreaderWidget | ProfitLadderWidget | CompanyAssetsWidget | CompanyLiabilitiesWidget | CashBridgeWidget | CashUsesWidget | RatioBuilderWidget | CapitalReturnWidget | CarryingDebtWidget | MisleadingNumbersWidget;

type Choice = { readonly id: string; readonly text: string };

export type KeyIdea = {
  readonly id: string;
  readonly title: string;
  readonly label: string;
  readonly explanation: readonly string[];
  readonly widget: EngineWidget;
  readonly checkpoint: {
    readonly question: string;
    readonly answers: readonly Choice[];
    readonly reasons: readonly Choice[];
    readonly correct: { readonly answer: string; readonly reason: string };
    readonly hint: string;
  };
  readonly cast?: {
    readonly placement?: "workspace";
    readonly intro: string;
    readonly companies: readonly { name: string; role: string; figures: string; source: string }[];
  };
  readonly notes?: readonly string[];
};

export type LessonDefinition = {
  readonly id: string;
  readonly version: number;
  readonly ideas: readonly [KeyIdea, ...KeyIdea[]];
  readonly review: { readonly title: string; readonly paragraphs: readonly string[] };
};

export type WidgetInputs = Record<string, number | string>;

export type LessonProgress = {
  revision: number;
  currentIdeaId: string | null;
  ideas: Record<string, { inputs: WidgetInputs; attempts: number }>;
};

export type EngineWrite = {
  ideaId: string;
  inputs: WidgetInputs;
  answer?: string;
  reason?: string;
};

export function findKeyIdea(lesson: LessonDefinition, ideaId: string | null) {
  return lesson.ideas.find((idea) => idea.id === ideaId);
}

const assetGroup = z.enum(['unsorted', 'current', 'longer-lived']);
const assetSorting = {
  cash: assetGroup, inventory: assetGroup, receivables: assetGroup, ovens: assetGroup, shopFittings: assetGroup,
};
const liabilityGroup = z.enum(['unsorted', 'dues', 'borrowing']);
const liabilitySorting = Object.fromEntries(sortableLiabilities.map(({ id }) => [id, liabilityGroup]));
const equityYear = z.enum(['recorded', 'following']);

type InputField = readonly [initial: number | string, schema: z.ZodType<number | string>];
type InputContract = {
  initial: WidgetInputs;
  schema: z.ZodType<WidgetInputs>;
};

function field(initial: number | string, schema: InputField[1]): InputField {
  return [initial, schema];
}

function rangeField({ min, max, step, initial }: z.infer<typeof range>): InputField {
  return field(initial, z.number().int().min(min).max(max).refine((value) => (value - min) % step === 0));
}

/** Keep each control's default and accepted values together. */
function contract(fields: Record<string, InputField>): InputContract {
  const initial: WidgetInputs = {};
  const shape: Record<string, InputField[1]> = {};
  for (const [key, [value, schema]] of Object.entries(fields)) {
    initial[key] = value;
    shape[key] = schema;
  }
  return { initial, schema: z.strictObject(shape) };
}

function widgetInputContract(widget: EngineWidget): InputContract {
  switch (widget.kind) {
    case 'timeline': return contract({ date: field(0, z.number().int().min(0).max(widget.events.length)) });
    case 'balance-stack': return contract({ loan: rangeField(widget.loan) });
    case 'event-sorter':
      return contract({ event: field(widget.initial, z.string().refine((id) => widget.events.some((event) => event.id === id))) });
    case 'statement-table': return contract({ sale: rangeField(widget.sale), paid: rangeField(widget.paid) });
    case 'period-bars': {
      switch (widget.variant) {
        case 'sale': return contract({ late: rangeField(widget.late) });
        case 'flour': return contract({ sold: rangeField(widget.sold) });
        case 'contract': return contract({ advance: rangeField(widget.advance) });
      }
    }
    case 'cost-spreader': return contract({ years: rangeField(widget.years) });
    case 'company-assets': {
      const company = field(widget.castInitial, castCompany);
      switch (widget.variant) {
        case 'snapshot': return contract({ loan: rangeField(widget.loan), company });
        case 'sort': return contract({
          asset: field('cash', z.enum(Object.keys(assetSorting))),
          ...Object.fromEntries(Object.entries(assetSorting).map(([id, schema]) => [id, field('unsorted', schema)])),
          company,
        });
        case 'book': return contract({ oven: rangeField(widget.oven), land: rangeField(widget.land), company });
        case 'goodwill': return contract({ price: rangeField(widget.price), company });
      }
    }
    case 'company-liabilities': {
      const company = field(widget.castInitial, castCompany);
      switch (widget.variant) {
        case 'sort': return contract({
          liability: field(sortableLiabilities[0].id, z.enum(sortableLiabilities.map(({ id }) => id))),
          company,
          ...Object.fromEntries(Object.entries(liabilitySorting).map(([id, schema]) => [id, field('unsorted', schema)])),
        });
        case 'maturity': return contract({ term: rangeField(widget.term), company });
        case 'history': {
          const profit = rangeField(widget.profit);
          const payout = rangeField(widget.payout);
          return contract({ year: field('recorded', equityYear), profit, payout, nextProfit: profit, nextPayout: payout, company });
        }
        case 'market': return contract({ loss: rangeField(widget.loss), company });
      }
    }
    case 'misleading-numbers': {
      switch (widget.variant) {
        case 'tax': return contract({ tax: rangeField(widget.tax) });
        case 'pay': return contract({ share: rangeField(widget.share), treatment: field('expense', z.enum(sharePayTreatments)) });
        case 'lease': return contract({ basis: field('included', z.enum(leaseBases)) });
        case 'research': return contract({ years: rangeField(widget.years) });
      }
    }
    case 'carrying-debt': {
      switch (widget.variant) {
        case 'capital': return contract({ loan: rangeField(widget.loan), cash: rangeField(widget.cash), basis: field('gross', z.enum(debtBases)) });
        case 'earnings': return contract({ loan: rangeField(widget.loan) });
        case 'cover': return contract({ profit: rangeField(widget.profit) });
        case 'liquidity': return contract({ inventory: rangeField(widget.inventory), basis: field('current', z.enum(liquidityBases)) });
      }
    }
    case 'capital-return': {
      switch (widget.variant) {
        case 'equity': return contract({ year: field('current', z.enum(returnYears)) });
        case 'funding': return contract({ loan: rangeField(widget.loan) });
        case 'turnover': return contract({ sales: rangeField(widget.sales) });
        case 'growth': return contract({ target: rangeField(widget.target) });
      }
    }
    case 'ratio-builder': {
      switch (widget.variant) {
        case 'ratio': return contract({ period: field('current', z.enum(marginPeriods)), basis: field('rupees', z.enum(marginBases)) });
        case 'gross': return contract({ flour: rangeField(widget.flour) });
        case 'operating': return contract({ sales: rangeField(widget.sales) });
        case 'net': return contract({ loan: rangeField(widget.loan) });
      }
    }
    case 'cash-uses': {
      switch (widget.variant) {
        case 'reinvest':
        case 'payout-capacity': return contract({ shop: rangeField(widget.shop) });
        case 'debt': return contract({ borrowing: rangeField(widget.borrowing), repayment: rangeField(widget.repayment) });
        case 'payout': return contract({ method: field('dividend', z.enum(payoutMethods.map(({ id }) => id))) });
      }
    }
    case 'cash-bridge': {
      switch (widget.variant) {
        case 'cash-change': return contract({ activity: field('all', z.enum(cashActivities.map(({ id }) => id))) });
        case 'noncash-costs': return contract({ depreciation: rangeField(widget.depreciation) });
        case 'cash-tied-up': return contract({ customerDays: rangeField(widget.customerDays), inventory: rangeField(widget.inventory) });
        case 'funding-growth': return contract({ growth: rangeField(widget.growth), supplierDays: rangeField(widget.supplierDays) });
      }
    }
    case 'profit-ladder': {
      const company = field(widget.castInitial, castCompany);
      switch (widget.variant) {
        case 'gross': return contract({ flour: rangeField(widget.flour), company });
        case 'operating': return contract({ staff: rangeField(widget.staff), marketing: rangeField(widget.marketing), company });
        case 'net': return contract({ loan: rangeField(widget.loan), company });
        case 'one-off': return contract({ van: field('included', z.enum(['included', 'excluded'])), company });
      }
    }
  }
}

export function initialWidgetInputs(widget: EngineWidget): WidgetInputs {
  return widgetInputContract(widget).initial;
}

/** Validate a complete input snapshot against the authored Widget's controls. */
export function parseWidgetInputs(widget: EngineWidget, input: unknown): WidgetInputs | null {
  const result = widgetInputContract(widget).schema.safeParse(input);
  return result.success ? result.data : null;
}

export function widgetInputsAt(idea: KeyIdea, progress: LessonProgress): WidgetInputs {
  return progress.ideas[idea.id]?.inputs ?? initialWidgetInputs(idea.widget);
}

export function initialEngineProgress(lesson: LessonDefinition): LessonProgress {
  return { revision: 0, currentIdeaId: lesson.ideas[0].id, ideas: {} };
}

const progressSchema = z.strictObject({
  revision: z.number().int().nonnegative(),
  currentIdeaId: z.string().nullable(),
  ideas: z.record(z.string(), z.strictObject({
    attempts: z.number().int().nonnegative(),
    inputs: z.record(z.string(), z.union([z.number(), z.string()])),
  })),
});

export function parseEngineProgress(lesson: LessonDefinition, input: unknown): LessonProgress | null {
  const parsed = progressSchema.safeParse(input);
  if (!parsed.success) return null;
  const progress = parsed.data;
  const current = progress.currentIdeaId === null ? lesson.ideas.length : lesson.ideas.findIndex(({ id }) => id === progress.currentIdeaId);
  if (current < 0) return null;
  if (progress.revision === 0 && (current !== 0 || Object.keys(progress.ideas).length !== 0)) return null;
  for (const [id, idea] of Object.entries(progress.ideas)) {
    const index = lesson.ideas.findIndex((candidate) => candidate.id === id);
    if (index < 0 || index > current || !parseWidgetInputs(lesson.ideas[index].widget, idea.inputs)) return null;
  }
  if (lesson.ideas.slice(0, current).some(({ id }) => !progress.ideas[id]?.attempts)) return null;
  return progress;
}

export function isValidEngineWrite(lesson: LessonDefinition, { ideaId, inputs, answer, reason }: EngineWrite): boolean {
  const idea = findKeyIdea(lesson, ideaId);
  if (!idea || !parseWidgetInputs(idea.widget, inputs)) return false;
  if (answer === undefined && reason === undefined) return true;
  return idea.checkpoint.answers.some(({ id }) => id === answer) && idea.checkpoint.reasons.some(({ id }) => id === reason);
}

export function applyEngineWrite(lesson: LessonDefinition, progress: LessonProgress, write: EngineWrite): LessonProgress | null {
  if (progress.currentIdeaId !== write.ideaId || !isValidEngineWrite(lesson, write)) return null;
  const index = lesson.ideas.findIndex(({ id }) => id === write.ideaId);
  const { correct } = lesson.ideas[index].checkpoint;
  const passed = write.answer === correct.answer && write.reason === correct.reason;
  const attempts = (progress.ideas[write.ideaId]?.attempts ?? 0) + (write.answer === undefined ? 0 : 1);

  return {
    revision: progress.revision + 1,
    currentIdeaId: passed ? lesson.ideas[index + 1]?.id ?? null : write.ideaId,
    ideas: { ...progress.ideas, [write.ideaId]: { inputs: write.inputs, attempts } },
  };
}
