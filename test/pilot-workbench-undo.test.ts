// Any automatic change the Tutor makes to a Widget pane can be undone from its message.
// Driven through the workbench state module's events and read through its selectors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  selectAnnouncement,
  selectEvidence,
  selectMarker,
  selectOffer,
  selectPanes,
  type WorkbenchEvent,
} from '../lib/pilot/workbench-state';
import {
  close,
  edit,
  foldAway,
  lesson1,
  open,
  opened1,
  pin,
  play,
  renderAll,
  replace,
  shown,
  statement,
  suggestPin,
  tutor,
  twoPanes,
} from './fixtures/workbench-driver';

const undo = (turnId: string): WorkbenchEvent => ({ type: 'undo', turnId });
const undoOf = (state: Parameters<typeof selectMarker>[0], turnId: string) => selectMarker(state, turnId)?.undo ?? null;

test('a Tutor message that replaced an untouched Widget offers Undo, which brings that Widget back as the learner had it', () => {
  const two = twoPanes();
  const replaced = tutor(two, 'turn-2', replace('bottom', statement('income')));
  assert.deepEqual(undoOf(replaced, 'turn-2'), {
    status: 'available',
    text: 'Undo',
    detail: 'Brings back the Widget this reply replaced in the bottom pane, as you had it.',
  });

  const undone = play(replaced, undo('turn-2'));
  assert.deepEqual(shown(undone), shown(two), 'the cash flow statement is back in the bottom pane');
  assert.equal(selectPanes(undone)[1].key, selectPanes(two)[1].key, 'in the same pane');
  assert.equal(selectPanes(undone)[1].changed, false);
  assert.deepEqual(selectEvidence(undone), [{ turnId: 'turn-2', pane: 'bottom', outcome: 'undone' }], 'a learner record under the same turn');
  assert.equal(selectAnnouncement(undone)?.text, 'Undone. The bottom Widget pane shows your Widget again.');
  assert.deepEqual(undoOf(undone, 'turn-2'), { status: 'undone', text: 'Undone', detail: 'Brings back the Widget this reply replaced in the bottom pane, as you had it.' });
  assert.equal(play(undone, undo('turn-2')), undone, 'a change is undone once');

  const confirmed = renderAll(undone);
  assert.deepEqual(selectEvidence(confirmed), [], 'the restored Widget records nothing more when it renders');
  assert.deepEqual(selectEvidence(play(confirmed, edit(confirmed, 'bottom', { statement: 'cash', compareYears: true }))),
    [{ turnId: 'turn-1', pane: 'bottom', outcome: 'interaction' }], 'later actions are recorded against the turn that opened the restored Widget');
});

test('a Tutor message that folded away an untouched pane offers Undo, which puts the pane back where it was', () => {
  const two = twoPanes();
  const below = tutor(two, 'turn-2', foldAway('bottom'));
  assert.equal(selectMarker(below, 'turn-2')?.text, 'Folded away');
  assert.equal(undoOf(below, 'turn-2')?.detail, 'Brings back the bottom Widget pane this reply folded away, as you had it.');
  const backBelow = play(below, undo('turn-2'));
  assert.deepEqual(shown(backBelow), shown(two));
  assert.deepEqual(selectPanes(backBelow).map((pane) => pane.key), selectPanes(two).map((pane) => pane.key), 'the same panes, in the same places');
  assert.equal(selectAnnouncement(backBelow)?.text, 'Undone. The bottom Widget pane is back.');
  assert.deepEqual(selectEvidence(backBelow), [{ turnId: 'turn-2', pane: 'bottom', outcome: 'undone' }]);

  const above = tutor(two, 'turn-2', foldAway('top'));
  assert.deepEqual(shown(above).map((pane) => pane.selection), [statement('cash')], 'the bottom pane moved up');
  const backAbove = play(above, undo('turn-2'));
  assert.deepEqual(shown(backAbove), shown(two), 'the top pane is back on top and the other moves down');
  assert.deepEqual(selectPanes(backAbove).map((pane) => pane.key), selectPanes(two).map((pane) => pane.key));
  assert.equal(selectAnnouncement(backAbove)?.text, 'Undone. The top Widget pane is back. The other pane moved down.');
  assert.deepEqual(selectEvidence(backAbove), [{ turnId: 'turn-2', pane: 'top', outcome: 'undone' }]);
});

test('Undo is offered only while the pane still shows what the Tutor left there, then a quiet line stays', () => {
  const two = twoPanes();
  const replaced = tutor(two, 'turn-2', replace('bottom', statement('income')));
  const gone = { status: 'gone', text: 'Can no longer be undone', detail: 'Brings back the Widget this reply replaced in the bottom pane, as you had it.' };

  const edited = play(replaced, edit(replaced, 'bottom', { statement: 'income', compareYears: true }));
  assert.deepEqual(undoOf(edited, 'turn-2'), gone, 'the learner changed that pane');
  assert.equal(play(edited, undo('turn-2')), edited, 'and Undo does nothing');

  const closed = play(replaced, close(replaced, 'bottom'));
  assert.equal(undoOf(closed, 'turn-2')?.status, 'gone', 'the learner closed it');

  const againReplaced = tutor(replaced, 'turn-3', replace('bottom', statement('balance')));
  assert.equal(undoOf(againReplaced, 'turn-2')?.status, 'gone', 'the Tutor changed that pane again');
  assert.equal(undoOf(againReplaced, 'turn-3')?.status, 'available', 'only its latest automatic change can be undone');
  const undoneLatest = play(againReplaced, undo('turn-3'));
  assert.deepEqual(shown(undoneLatest), shown(replaced));
  assert.equal(undoOf(undoneLatest, 'turn-2')?.status, 'gone', 'undoing the latest change does not bring back the one before');

  const folded = tutor(two, 'turn-2', foldAway('bottom'));
  const reopenedBelow = tutor(folded, 'turn-3', open(statement('income')));
  assert.equal(undoOf(reopenedBelow, 'turn-2')?.status, 'gone', 'a pane opened since takes the place the folded pane would need');
  const otherClosed = play(folded, close(folded, 'top'));
  assert.equal(undoOf(otherClosed, 'turn-2')?.status, 'gone', 'the learner closed the pane that was left');

  const movedUp = play(replaced, close(replaced, 'top'));
  assert.equal(undoOf(movedUp, 'turn-2')?.status, 'available', 'a pane that moved up still shows what the Tutor left there');
  assert.deepEqual(shown(play(movedUp, undo('turn-2'))).map((pane) => pane.selection), [statement('cash')]);
  const pinned = play(replaced, pin(replaced, 'bottom'));
  assert.equal(undoOf(pinned, 'turn-2')?.status, 'available', 'pinning saves the view without changing the pane');
});

test('only automatic changes carry Undo: offers, close questions, openings and suggestions do not', () => {
  const opening = opened1();
  const changed = play(opening, edit(opening, 'top', { statement: 'income', compareYears: false }));
  const offered = tutor(changed, 'turn-1', replace('top', statement('cash')));
  assert.equal(selectMarker(offered, 'turn-1')?.kind, 'offered');
  assert.equal(undoOf(offered, 'turn-1'), null);
  const accepted = play(offered, { type: 'acceptOffer' });
  assert.equal(undoOf(accepted, 'turn-1'), null, 'accepting is the learner\'s own change');

  const two = twoPanes();
  assert.equal(undoOf(two, 'turn-1'), null, 'an opened pane has its own close button');
  const workedIn = play(two, edit(two, 'bottom', { statement: 'cash', compareYears: true }));
  const askedFirst = tutor(workedIn, 'turn-2', foldAway('bottom'));
  assert.equal(selectMarker(askedFirst, 'turn-2')?.kind, 'asked');
  assert.equal(undoOf(askedFirst, 'turn-2'), null);
  assert.equal(undoOf(tutor(two, 'turn-2', suggestPin('top')), 'turn-2'), null);
  assert.equal(undoOf(play(two, undo('turn-1')), 'turn-1'), null, 'and Undo on such a message does nothing');
  assert.equal(play(two, undo('turn-1')), two);
});

test('Undo is a learner action: a late Tutor reply asked before it becomes an offer', () => {
  const two = twoPanes();
  const replaced = tutor(two, 'turn-2', replace('bottom', statement('income')));
  const late = lesson1(replaced, 'turn-3', replace('bottom', statement('balance')));
  const afterUndo = play(replaced, undo('turn-2'), late);
  assert.deepEqual(shown(afterUndo), shown(two), 'the restored Widget stays');
  assert.deepEqual(selectOffer(afterUndo), { at: 'bottom', view: 'live', selection: statement('balance') });
});

test('a restored Widget that fails to render goes back to what the Tutor left, and Undo is offered again', () => {
  const two = twoPanes();
  const replaced = tutor(two, 'turn-2', replace('bottom', statement('income')));
  const undone = play(replaced, undo('turn-2'));
  const failed = play(undone, { type: 'renderFailed', pane: selectPanes(undone)[1].key });
  assert.deepEqual(shown(failed), shown(replaced));
  assert.equal(undoOf(failed, 'turn-2')?.status, 'available');

  const folded = tutor(two, 'turn-2', foldAway('bottom'));
  const restored = play(folded, undo('turn-2'));
  const restoreFailed = play(restored, { type: 'renderFailed', pane: selectPanes(restored)[1].key });
  assert.deepEqual(shown(restoreFailed), shown(folded));
  assert.equal(undoOf(restoreFailed, 'turn-2')?.status, 'available');
});
