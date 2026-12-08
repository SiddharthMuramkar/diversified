// What a Widget pane says about the Tutor's requests, rendered: offers and the pin
// prompt are labelled groups of quiet buttons with clear, distinct names.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PinFeedback, WorkbenchFeedback } from '../lib/pilot/workbench-state';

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

const quiet: WorkbenchFeedback = { answering: null, failure: null, retryQuestion: null, offer: null };
const noPin: PinFeedback = { suggestion: null, full: null };
const none = () => {};
const handlers = { onRetry: none, onAcceptOffer: none, onDeclineOffer: none, onPin: none, onNotNow: none };

async function render(position: 'top' | 'bottom', feedback: WorkbenchFeedback, pinning: PinFeedback = noPin) {
  const { default: PilotPaneFeedback } = await import('../app/pilot-pane-feedback');
  return renderToStaticMarkup(createElement(PilotPaneFeedback, { position, feedback, pinning, sending: false, ...handlers }));
}

test('a pane with nothing to say renders nothing', async () => {
  assert.equal(await render('top', quiet), '');
});

test("the Tutor's offer is a group of two quiet buttons labelled by what it offers", async () => {
  const text = 'The Tutor suggests cash. Keep your current work or open the suggestion.';
  const html = await render('bottom', { ...quiet, offer: { text, of: 'suggestion' } });
  const group = /<div role="group" aria-labelledby="([^"]+)"[^>]*>(.*?)<\/div>/.exec(html);
  assert.ok(group, 'the offer is a group');
  assert.match(group[2], new RegExp(`<p role="status" id="${group[1]}">${text}</p>`), 'labelled by its own words');
  assert.match(group[2], /<button type="button" class="quietButton">Accept suggested Widget<\/button><button type="button" class="quietButton">Decline suggestion<\/button>/);

  const pinned = await render('bottom', { ...quiet, offer: { text: 'Your Pinned view is kept.', of: 'pinned-view' } });
  assert.match(pinned, /<div role="group" aria-labelledby="[^"]+"[^>]*>.*>Show Pinned view<\/button>.*>Keep this Widget<\/button><\/div>/);
  assert.notEqual(/aria-labelledby="([^"]+)"/.exec(html)?.[1], /aria-labelledby="([^"]+)"/.exec(await render('top', { ...quiet, offer: { text, of: 'suggestion' } }))?.[1], 'each pane labels its own offer');
});

test("the Tutor's pin prompt is a labelled group whose pin button is named apart from the title bar's \"Pin this view\"", async () => {
  const html = await render('top', quiet, { suggestion: 'The Tutor suggests pinning this view to Saved notes.', full: null });
  const group = /<div [^>]*role="group" aria-labelledby="([^"]+)"[^>]*data-pin-prompt=""[^>]*>(.*?)<\/div>/.exec(html);
  assert.ok(group, 'the prompt is a group');
  assert.match(group[2], new RegExp(`<p id="${group[1]}">The Tutor suggests pinning this view to Saved notes.</p>`));
  assert.match(group[2], /<button type="button" class="quietButton" aria-label="Pin this view, as the Tutor suggests">Pin this view<\/button>/,
    'the name starts with the words on the button and differs from the title bar pin');
  assert.match(group[2], /<button type="button" class="quietButton">Not now<\/button>/);
});

test('waiting, failure, retry and a full Saved notes say so in the pane', async () => {
  const html = await render('top', {
    answering: 'Tutor is answering. Keep exploring your confirmed Widget.',
    failure: 'Widget suggestion could not be loaded. Your existing work is unchanged.',
    retryQuestion: 'Show me income',
    offer: null,
  }, { suggestion: null, full: 'Saved notes already holds 50 notes for this Lesson. Delete one to pin this view.' });
  assert.match(html, /<p role="status">Tutor is answering\. Keep exploring your confirmed Widget\.<\/p>/);
  assert.match(html, /<p role="status">Widget suggestion could not be loaded\. Your existing work is unchanged\.<\/p>/);
  assert.match(html, /<button type="button" class="quietButton">Retry Widget suggestion<\/button>/);
  assert.match(html, /<p class="notesFull" data-notes-full="">Saved notes already holds 50 notes/);
});
