import { TRENT_BALANCE_SHEET_CONSOLIDATED, TRENT_INCOME_STATEMENT_CONSOLIDATED, TRENT_CASH_FLOW_CONSOLIDATED } from './trent-accounts';
import { listHypotheticalSaleScenarios } from './trent-revenue';

export const statementWidgetId = 'trent-accounts-statement';
export const statementScenarioId = 'trent-fy26-fy25';
export const saleWidgetId = 'trent-sale-cutoff-order';
export const saleScenarioId = 'hypothetical-100-cutoff';
export const reviewedStatements = {
  balance: TRENT_BALANCE_SHEET_CONSOLIDATED,
  income: TRENT_INCOME_STATEMENT_CONSOLIDATED,
  cash: TRENT_CASH_FLOW_CONSOLIDATED,
};
export const statementPresets = ['balance','income','cash'] as const;
export const statementYears = ['2025','2026'] as const;
export const statementLines = Object.values(reviewedStatements).flatMap(statement => statement.rows.map(row => row.key));
export const salePresets = listHypotheticalSaleScenarios().map(scenario => scenario.id);
export const saleReadouts = ['revenue','receipt','receivable','advance'] as const;
export const eventOrderBlock = {kind:'event-order',input:'scenarioId',action:'select-scenario'} as const;
export const saleReadoutUnit = '₹';
export const maxCompositionLeaves = 7;
/** Lesson 1 Composed Widget blocks; a block names at most `maxBlockLines` reviewed line keys. */
export const statementBlocks = ['statement-lines','balance-check','cash-walk','year-compare'] as const;
export const maxBlockLines = 7;

export function widgetRequestInstructions(saleLesson: boolean): string {
  const prepared = (widgetId:string,scenarioId:string,presets:readonly string[]) =>
    `Use kind prepared, widgetId ${widgetId}, scenarioId ${scenarioId}, preset one of ${presets.join(', ')}.`;
  const example = [eventOrderBlock,{kind:'group',children:[{kind:'timeline'},{kind:'readout',output:'receivable',unit:saleReadoutUnit}]}];
  const scoped = saleLesson
    ? prepared(saleWidgetId,saleScenarioId,salePresets) + ` For payment versus delivery prefer kind composed with the same widgetId, scenarioId and preset plus blocks, e.g. ${JSON.stringify(example)}. Readout outputs: ${saleReadouts.join(', ')}. At most ${maxCompositionLeaves} leaves, no duplicates, one level of grouping, must include event-order and a readout. App computes all results.`
    : prepared(statementWidgetId,statementScenarioId,statementPresets) + ` Or use kind annotation with statement, line and year targeting a visible value. Allowed line keys: ${statementLines.join(', ')}. Years are strings ${statementYears.join(' or ')}.`;
  return 'Optionally use a JSON string for widgetRequest. ' + scoped + ' Otherwise use null. Never assert a Widget is displayed or changed as a result of your request; the app decides.';
}
