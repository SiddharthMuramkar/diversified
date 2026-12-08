// The Tutor composer, rendered: "Ask Tutor" stays in the focus order while it cannot
// send, so pressing it never drops keyboard focus to the page.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TutorClientState } from '../lib/tutor/client-state';
import { TUTOR_LESSON_ID } from '../lib/tutor/corpus';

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

const idle: TutorClientState = { confirmed: [], pending: null, sending: false, notice: null, awaitingSignIn: false };
const sending: TutorClientState = { ...idle, pending: { question: 'Why did cash fall?' } as TutorClientState['pending'], sending: true };

async function askButton(state: TutorClientState, draft = '') {
  const { default: PilotTutorComposer } = await import('../app/pilot-tutor-composer');
  const html = renderToStaticMarkup(createElement(PilotTutorComposer, { state, submit: () => true, retry: () => {}, lessonId: TUTOR_LESSON_ID, draft, setDraft: () => {} }));
  const button = /<button type="submit"[^>]*>Ask Tutor<\/button>/.exec(html)?.[0];
  assert.ok(button, 'the Ask Tutor button renders');
  return button;
}

test('"Ask Tutor" is marked unavailable, not disabled, while the Tutor answers and while the draft is empty', async () => {
  for (const [why, state, draft] of [['while sending a question, with a new draft typed', sending, 'Next question'], ['with an empty draft', idle, '']] as const) {
    const button = await askButton(state, draft);
    assert.match(button, /aria-disabled="true"/, `${why}: it says it cannot send`);
    assert.doesNotMatch(button, /\sdisabled=""/, `${why}: it stays focusable, so focus never falls to the page`);
  }
});
