// The Saved notes button and its panel as the server renders them: the button in
// the Lesson bar of the pilot Lessons only, and the panel over the Widget column.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { findLesson } from '../lib/catalogue';
import { findEngineLesson } from '../lib/engine-lessons';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('.module.css')) {
      return { shortCircuit: true, url: `notes-panel-css-stub:${specifier}` };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('notes-panel-css-stub:')) {
      return {
        shortCircuit: true,
        format: 'module',
        source: 'export default new Proxy({}, { get: (_, prop) => String(prop) });',
      };
    }
    return nextLoad(url, context);
  },
});

const topicLink = { number: 1, title: 'Numbers and stats', href: '/topics/numbers-and-stats' };

/** The page's Lesson bar for a Lesson, as every workspace receives it. */
async function bar(topicSlug: string, lessonSlug: string) {
  const { default: LessonBar } = await import('../app/_topics/lesson-bar');
  const lesson = findLesson(topicSlug, lessonSlug);
  assert.ok(lesson, `${lessonSlug} is in the catalogue`);
  return createElement(LessonBar, { lesson });
}

function assertSavedNotesInPilot(html: string) {
  const actions = html.match(/<div class="lesson-bar-actions">(.*?)<\/div>/)?.[1];
  assert.ok(actions, 'the Lesson bar has an actions slot');
  const button = actions.match(/<button\b[^>]*>.*?<\/button>/)?.[0];
  assert.ok(button, 'with one button in it');
  assert.match(button, /\btype="button"/);
  assert.match(button, /aria-expanded="false"/);
  assert.match(button, /aria-controls="saved-notes"/);
  assert.match(button.replace(/<[^>]+>/g, ''), /^Saved notes/, 'named by its visible text');
  assert.ok(html.indexOf('<header class="lesson-bar">') < html.indexOf(button), 'the button is in the Lesson bar');

  const workspace = html.indexOf('id="widget-workspace"');
  const panel = html.match(/<dialog\b[^>]*id="saved-notes"[^>]*>/)?.[0];
  assert.ok(panel, 'the panel is a dialog');
  assert.ok(html.indexOf(panel) > workspace, 'over the Widget column');
  assert.doesNotMatch(panel, /\bopen\b/, 'closed until the learner opens it');
  assert.doesNotMatch(panel, /aria-modal|role=/, 'a native non-modal dialog');
  assert.match(panel, /aria-labelledby="saved-notes-title"/);
  assert.match(html, /<h2 id="saved-notes-title"[^>]*>Saved notes<\/h2>/);
  assert.match(html, /aria-label="Close Saved notes"/);
}

test('the pilot Lessons show a "Saved notes" button in the Lesson bar that opens a labelled panel over the Widget column', async () => {
  const { default: PilotLesson1Workspace } = await import('../app/pilot-lesson1-workspace');
  const { default: PilotLesson2Workspace } = await import('../app/pilot-lesson2-workspace');
  assertSavedNotesInPilot(renderToStaticMarkup(createElement(PilotLesson1Workspace, {
    heading: await bar('numbers-and-stats', 'company-accounts'), topicLink,
  })));
  assertSavedNotesInPilot(renderToStaticMarkup(createElement(PilotLesson2Workspace, {
    heading: await bar('numbers-and-stats', 'when-a-sale-counts'), topicLink,
  })));
});

test('other Lessons show no Saved notes button', async () => {
  const { default: EngineWorkspace } = await import('../app/engine-workspace');
  const { default: PresentValueWorkspace } = await import('../app/present-value-workspace');
  const engine = findEngineLesson('reading-profit');
  assert.ok(engine);
  const pages = [
    renderToStaticMarkup(createElement(EngineWorkspace, { lesson: engine, heading: await bar('numbers-and-stats', 'reading-profit'), topicLink })),
    renderToStaticMarkup(createElement(PresentValueWorkspace, { heading: await bar('basics-of-finance', 'present-value'), topicLink })),
  ];
  for (const html of pages) {
    assert.match(html, /<header class="lesson-bar">/);
    assert.doesNotMatch(html, /Saved notes/);
    assert.doesNotMatch(html, /lesson-bar-actions/);
  }
});
