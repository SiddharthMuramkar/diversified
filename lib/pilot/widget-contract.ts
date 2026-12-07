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
/** A Lesson 1 Composed Widget block names at most this many reviewed line keys. */
export const maxBlockLines = 7;

/** Lesson 1 Composed Widgets: the blocks, when to zoom in or out, and what "simpler" means. */
function statementCompositionInstructions(): string {
  const example = {kind:'composed',widgetId:statementWidgetId,scenarioId:statementScenarioId,year:'2026',blocks:[{kind:'balance-check'},{kind:'group',children:[{kind:'cash-walk'},{kind:'year-compare',statement:'cash',lines:['opening-cash','closing-cash']}]}]};
  const linesByStatement = statementPresets.map(key => `${key}: ${reviewedStatements[key].rows.map(row => row.key).join(', ')}`).join('; ');
  return ` To zoom in on a few figures when the learner is confused, or zoom out to show how the parts relate when they are lost in detail, use kind composed with the same widgetId and scenarioId plus blocks, e.g. ${JSON.stringify(example)}.` +
    ` Blocks: statement-lines {statement, lines, years} shows chosen lines of one statement for one year or both; balance-check shows assets = liabilities + equity; cash-walk steps from opening to closing cash through operating, investing and financing cash, the exchange effect and acquisition cash, reconciled to balance-sheet cash; year-compare {statement, lines} shows both years and the change; group {children}.` +
    ` Give year, the year balance-check and cash-walk open on (the learner can switch it), only when one of them is present. Lines by statement: ${linesByStatement}.` +
    ` At most ${maxCompositionLeaves} leaves and ${maxBlockLines} lines per block, no duplicates, one level of grouping. Never put amounts in a request; the app computes every value.` +
    ` Simpler means fewer real Trent figures, never an invented company.`;
}

/** How the Tutor may change the Widget panes: at most one workspace request per turn. */
export function workspaceRequestInstructions(saleLesson: boolean): string {
  const prepared = (widgetId:string,scenarioId:string,presets:readonly string[]) =>
    `Use kind prepared, widgetId ${widgetId}, scenarioId ${scenarioId}, preset one of ${presets.join(', ')}.`;
  const example = [eventOrderBlock,{kind:'group',children:[{kind:'timeline'},{kind:'readout',output:'receivable',unit:saleReadoutUnit}]}];
  const selections = saleLesson
    ? prepared(saleWidgetId,saleScenarioId,salePresets) + ` For payment versus delivery prefer kind composed with the same widgetId, scenarioId and preset plus blocks, e.g. ${JSON.stringify(example)}. Readout outputs: ${saleReadouts.join(', ')}. At most ${maxCompositionLeaves} leaves, no duplicates, one level of grouping, must include event-order and a readout. App computes all results.`
    : prepared(statementWidgetId,statementScenarioId,statementPresets) + statementCompositionInstructions();
  const annotate = saleLesson ? ''
    : ` {"action":"annotate","pane":"top" or "bottom","target":{"statement":…,"line":…,"year":…}} points at a value visible in that pane's statement Widget. Allowed line keys: ${statementLines.join(', ')}. Years are strings ${statementYears.join(' or ')}.`;
  return 'Optionally put one workspace request in workspaceRequest as a JSON string; otherwise use null. ' +
    'The Lesson workspace shows one or two Widget panes, top and bottom, listed in the Widget panes data with the Widgets the learner closed. ' +
    'Actions: {"action":"open","pane":"bottom","selection":S} opens a pane below (with two panes open it replaces the pane you name, bottom by default);' +
    ' {"action":"replace","pane":"top" or "bottom","selection":S} replaces an open pane;' + annotate +
    ' When the learner is confused, open a pane below with a Widget that breaks the idea down or zooms out to how the parts relate. When the Lesson moves to a new main idea, replace a pane. ' +
    'Once the learner has moved on, fold the helper pane away with {"action":"fold-away","pane":"top" or "bottom"}; the app may ask the learner first. ' +
    'Selections S: ' + selections +
    ' Never claim that a pane opened, changed or closed: the app decides, and may ask the learner first.' +
    ' {"action":"suggest-pin","pane":"top" or "bottom"} shows the learner a quiet "Pin this view" prompt on that pane\'s live Widget; suggest it when the view is worth keeping to compare with later, and use pinnedView to say what a Pinned view shows. Only the learner pins: you can never save or delete a note.';
}
