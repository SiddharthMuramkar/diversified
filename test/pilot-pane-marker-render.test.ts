// The marker on a Tutor message: a small link to its Widget pane while that pane is
// open, shown beside the "Tutor" label of the message.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PaneMarker } from '../lib/pilot/workbench-state';
import type { TutorClientState } from '../lib/tutor/client-state';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('.module.css')) return { shortCircuit: true, url: `pilot-css-stub:${specifier}` };
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('pilot-css-stub:')) {
      return { shortCircuit: true, format: 'module', source: 'export default new Proxy({}, { get: (_, prop) => String(prop) });' };
    }
    return nextLoad(url, context);
  },
});

const openedBelow: PaneMarker = { turnId: 'turn-1', kind: 'opened', text: 'Opened below', paneKey: 'pane-2', pane: { key: 'pane-2', at: 'bottom' }, undo: null };
const go = () => {};

test('a marker that leads to an open pane is a link to that pane that names where it goes', async () => {
  const { default: PilotPaneMarker } = await import('../app/pilot-pane-marker');
  const html = renderToStaticMarkup(createElement(PilotPaneMarker, { marker: openedBelow, onGo: go }));
  assert.match(html, /^<span aria-live="off"[^>]*><a [^>]*href="#widget-pane-bottom"[^>]*data-pane-marker="turn-1"/);
  assert.match(html, /data-kind="opened"/);
  assert.doesNotMatch(html, /aria-disabled|<button/);
  // The name starts with the words on screen, then says where the link goes.
  assert.match(html, /aria-label="Opened below\. Go to the bottom Widget pane\."[^>]*>Opened below<\/a>/);
  const movedUp = renderToStaticMarkup(createElement(PilotPaneMarker, { marker: { ...openedBelow, pane: { key: 'pane-2', at: 'top' } }, onGo: go }));
  assert.match(movedUp, /href="#widget-pane" aria-label="Opened below\. Go to the top Widget pane\."/, 'it follows the pane when it moves up');
});

test('a marker whose pane has gone stays in place and focusable, disabled, and says so', async () => {
  const { default: PilotPaneMarker } = await import('../app/pilot-pane-marker');
  const html = renderToStaticMarkup(createElement(PilotPaneMarker, { marker: { ...openedBelow, pane: null }, onGo: go }));
  assert.match(html, /<a [^>]*role="link"[^>]*tabindex="0"[^>]*aria-disabled="true"/);
  assert.doesNotMatch(html, /href=/);
  assert.match(html, /aria-label="Opened below\. That pane is no longer open\."[^>]*>Opened below<\/a>/);
});

test('a message that replaced or folded away a pane by itself has a quiet Undo beside its marker, described by what it brings back', async () => {
  const { default: PilotPaneMarker } = await import('../app/pilot-pane-marker');
  const detail = 'Brings back the bottom Widget pane this reply folded away, as you had it.';
  const folded: PaneMarker = { turnId: 'turn-2', kind: 'folded', text: 'Folded away', paneKey: 'pane-2', pane: null, undo: { status: 'available', text: 'Undo', detail } };
  const html = renderToStaticMarkup(createElement(PilotPaneMarker, { marker: folded, onGo: go, onUndo: go }));
  assert.match(html, /data-kind="folded"[^>]*>Folded away<\/span><button type="button" class="quietButton undo" aria-describedby="([^"]+)">Undo<\/button>/);
  const described = /aria-describedby="([^"]+)"/.exec(html)?.[1];
  assert.match(html, new RegExp(`<span id="${described}" hidden="">${detail}</span>`));

  for (const [status, text] of [['undone', 'Undone'], ['gone', 'Can no longer be undone']] as const) {
    const line = renderToStaticMarkup(createElement(PilotPaneMarker, { marker: { ...folded, undo: { status, text, detail } }, onGo: go, onUndo: go }));
    assert.doesNotMatch(line, /<button/, `${status}: the button goes`);
    assert.match(line, new RegExp(`<span class="undoLine" tabindex="-1" data-undo="${status}">${text}</span>`), `${status}: a quiet line stays`);
  }
});

test('"Folded away" leads nowhere, so it is not a link', async () => {
  const { default: PilotPaneMarker } = await import('../app/pilot-pane-marker');
  const folded: PaneMarker = { turnId: 'turn-2', kind: 'folded', text: 'Folded away', paneKey: 'pane-2', pane: null, undo: null };
  const html = renderToStaticMarkup(createElement(PilotPaneMarker, { marker: folded, onGo: go }));
  assert.doesNotMatch(html, /<a /);
  assert.match(html, /<span[^>]*data-pane-marker="turn-2"[^>]*data-kind="folded"[^>]*>Folded away<\/span>/);
});

test('the transcript shows a message\'s marker beside its "Tutor" label, before the answer', async () => {
  const { PilotTutorTranscript } = await import('../app/pilot-tutor-composer');
  const state: TutorClientState = {
    confirmed: [
      { question: 'What is inventory?', answer: 'Synthetic answer one.', citations: [], turnId: 'turn-1' },
      { question: 'Thanks', answer: 'Synthetic answer two.', citations: [], turnId: 'turn-2' },
    ],
    pending: null, sending: false, notice: null, awaitingSignIn: false,
  };
  const html = renderToStaticMarkup(createElement(PilotTutorTranscript, {
    state,
    marker: (turn) => (turn.turnId === 'turn-1' ? createElement('i', null, 'MARK') : null),
  }));
  const [first, second] = html.split('<article').slice(1);
  assert.match(first, /<p class="speaker">Tutor <i>MARK<\/i><\/p><p class="answer">Synthetic answer one\./);
  assert.match(second, /<p class="speaker">Tutor<\/p><p class="answer">Synthetic answer two\./, 'no marker, no change');
});
