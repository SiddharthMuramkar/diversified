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

/** How the Tutor may change the Widget panes: at most one workspace request per turn. */
export function workspaceRequestInstructions(saleLesson: boolean): string {
  const prepared = (widgetId:string,scenarioId:string,presets:readonly string[]) =>
    `Use kind prepared, widgetId ${widgetId}, scenarioId ${scenarioId}, preset one of ${presets.join(', ')}.`;
  const example = [eventOrderBlock,{kind:'group',children:[{kind:'timeline'},{kind:'readout',output:'receivable',unit:saleReadoutUnit}]}];
  const selections = saleLesson
    ? prepared(saleWidgetId,saleScenarioId,salePresets) + ` For payment versus delivery prefer kind composed with the same widgetId, scenarioId and preset plus blocks, e.g. ${JSON.stringify(example)}. Readout outputs: ${saleReadouts.join(', ')}. At most ${maxCompositionLeaves} leaves, no duplicates, one level of grouping, must include event-order and a readout. App computes all results.`
    : prepared(statementWidgetId,statementScenarioId,statementPresets);
  const annotate = saleLesson ? ''
    : ` {"action":"annotate","pane":"top" or "bottom","target":{"statement":…,"line":…,"year":…}} points at a value visible in that pane's statement Widget. Allowed line keys: ${statementLines.join(', ')}. Years are strings ${statementYears.join(' or ')}.`;
  return 'Optionally put one workspace request in workspaceRequest as a JSON string; otherwise use null. ' +
    'The Lesson workspace shows one or two Widget panes, top and bottom, listed in the Widget panes data with the Widgets the learner closed. ' +
    'Actions: {"action":"open","pane":"bottom","selection":S} opens a pane below (with two panes open it replaces the pane you name, bottom by default);' +
    ' {"action":"replace","pane":"top" or "bottom","selection":S} replaces an open pane;' + annotate +
    ' When the learner is confused, open a pane below with a Widget that breaks the idea down or zooms out to how the parts relate. When the Lesson moves to a new main idea, replace a pane. ' +
    'Selections S: ' + selections +
    ' Never claim that a pane opened, changed or closed: the app decides, and may ask the learner first.';
}
