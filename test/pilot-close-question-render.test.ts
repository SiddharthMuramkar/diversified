// The close question renders under the Tutor message that asked, with "Close it" and "Keep it".
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { applyWorkbenchEvent, initialWorkbenchState, selectCloseQuestion, selectPanes, selectQuestionContext, tutorRequestEvent, type WorkbenchEvent, type WorkbenchState } from '../lib/pilot/workbench-state';
import { PILOT_LESSON1 } from '../lib/pilot/lesson-data';
import { TUTOR_LESSON_ID } from '../lib/tutor/corpus';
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

const play = (state: WorkbenchState, ...events: WorkbenchEvent[]) => events.reduce(applyWorkbenchEvent, state);
/** Lesson 1 with a Pinned view in the bottom pane, and turn 2 asking to fold it away. */
function askedState() {
  const opening = initialWorkbenchState(PILOT_LESSON1);
  const pinned = play(opening, { type: 'pin', pane: selectPanes(opening)[0].key });
  const reply = tutorRequestEvent(TUTOR_LESSON_ID, { workspaceRequest: { action: 'fold-away', pane: 'bottom' }, evidence: { turnId: 'turn-2' } }, { question: 'Got it', ...selectQuestionContext(pinned) });
  assert.ok(reply);
  return play(pinned, reply);
}
const conversation: TutorClientState = {
  confirmed: [
    { question: 'What is inventory?', answer: 'Synthetic answer one.', citations: [], turnId: 'turn-1' },
    { question: 'Got it', answer: 'Synthetic answer two.', citations: [], turnId: 'turn-2' },
  ],
  pending: null, sending: false, notice: null, awaitingSignIn: false,
};

async function transcript(workbench: WorkbenchState) {
  const { PilotTutorTranscript } = await import('../app/pilot-tutor-composer');
  const { default: PilotCloseQuestion } = await import('../app/pilot-close-question');
  return renderToStaticMarkup(createElement(PilotTutorTranscript, {
    state: conversation,
    belowAnswer: (turn) => {
      const question = selectCloseQuestion(workbench, turn.turnId);
      return question && createElement(PilotCloseQuestion, { question, onCloseIt: () => {}, onKeepIt: () => {} });
    },
  }));
}

test('the close question sits under the Tutor message that asked, after its answer', async () => {
  const html = await transcript(askedState());
  const [first, second] = html.split('</article>');
  assert.ok(!first.includes('Close it'), 'not under an earlier message');
  assert.ok(second.indexOf('Synthetic answer two.') < second.indexOf('Close the bottom Widget pane?'));
  assert.match(second, /role="group" aria-labelledby="([^"]+)"[^>]*>[\s\S]*<p id="\1"[^>]*>Close the bottom Widget pane\?<\/p>/);
  assert.match(second, /It shows your Pinned view, which is kept either way\./);
  // Close questions use the same quiet button as offers.
  assert.match(second, /<button type="button" class="quietButton"[^>]*>Close it<\/button>/);
  assert.match(second, /<button type="button" class="quietButton"[^>]*>Keep it<\/button>/);
  assert.ok(second.indexOf('Close it') < second.indexOf('Keep it'));
});

test('an answered close question leaves a quiet line and no buttons', async () => {
  const html = await transcript(play(askedState(), { type: 'keepIt', turnId: 'turn-2' }));
  assert.match(html, /You kept the bottom Widget pane\./);
  assert.ok(!html.includes('<button'));
});
