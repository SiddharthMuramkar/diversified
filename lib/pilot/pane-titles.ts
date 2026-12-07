/** Titles for the pilot Widget panes. A pane's title bar names the Widget it holds,
 * and the close button is "Close ⟨that title⟩", so the two panes stay apart. */

import type { WidgetSelection } from './widget-selection';
import type { PaneView } from './workspace-request';
import { describeStatementComposition, isStatementComposition } from './statement-composition';
import { statementWidgetId } from './widget-contract';

/** More blocks than this read as a list, not a title. */
const BLOCKS_IN_A_TITLE = 2;

const sentence = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

/** The name of the Widget a selection shows. */
export function widgetTitle(selection: WidgetSelection): string {
  if (isStatementComposition(selection)) {
    const leaves = selection.blocks.flatMap((block) => (block.kind === 'group' ? block.children : [block]));
    return leaves.length > BLOCKS_IN_A_TITLE ? 'Composed from Trent’s accounts' : sentence(describeStatementComposition(selection));
  }
  if (selection.widgetId === statementWidgetId) return 'Trent’s statements';
  return selection.kind === 'composed' ? 'Sale timing breakdown' : 'Sale timing';
}

/** The titles of the open panes, top first. A Pinned view is titled as one; a pane
 * whose title the pane above already has says it is the one below. */
export function paneTitles(panes: readonly { readonly view: PaneView; readonly widgetTitle: string }[]): string[] {
  const titles = panes.map((pane) => (pane.view === 'pinned' ? 'Pinned view' : pane.widgetTitle));
  return titles.map((title, index) => (index > 0 && titles.slice(0, index).includes(title) ? `${title} below` : title));
}
