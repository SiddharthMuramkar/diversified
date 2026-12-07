import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { findLesson } from '../lib/catalogue';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('.module.css')) {
      return { shortCircuit: true, url: `lesson-bar-css-stub:${specifier}` };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('lesson-bar-css-stub:')) {
      return {
        shortCircuit: true,
        format: 'module',
        source: 'export default new Proxy({}, { get: (_, prop) => String(prop) });',
      };
    }
    return nextLoad(url, context);
  },
});

const lesson1 = findLesson('numbers-and-stats', 'company-accounts')!;
const presentValue = findLesson('basics-of-finance', 'present-value')!;

function positionOf(html: string, fragment: string) {
  const index = html.indexOf(fragment);
  assert.ok(index >= 0, `expected the markup to contain ${fragment}`);
  return index;
}

test('the Lesson bar reads breadcrumb, then the Lesson title as the single h1, then position, minutes and status', async () => {
  const { default: LessonBar } = await import('../app/_topics/lesson-bar');
  const html = renderToStaticMarkup(createElement(LessonBar, { lesson: lesson1 }));

  assert.equal(html.match(/<h1\b/g)?.length, 1);
  const topics = positionOf(html, '>Topics</a>');
  const topic = positionOf(html, '>Numbers and stats</a>');
  const title = positionOf(html, '<h1 id="lesson-title"');
  const position = positionOf(html, 'Topic 1 · Lesson 1');
  const minutes = positionOf(html, '>25 min</time>');
  const status = positionOf(html, '>Available</span>');
  assert.ok(topics < topic && topic < title && title < position && position < minutes && minutes < status);

  // The trail ends in the title: the h1 is the last step inside the Breadcrumbs list.
  assert.match(html, /<nav[^>]*aria-label="Breadcrumbs"><ol>.*<li><h1 id="lesson-title">.*<\/h1><\/li><\/ol><\/nav>/);
  assert.equal(html.match(/What do a company&#x27;s accounts tell you\?/g)?.length, 1);
  assert.match(html, /<h1 id="lesson-title"><a [^>]*aria-current="page"[^>]*>What do a company/);
  assert.doesNotMatch(html, /lesson-bar-actions/);
});

test('a workspace can place its own controls at the end of the Lesson bar, after the tag', async () => {
  const { default: LessonBar } = await import('../app/_topics/lesson-bar');
  const { LessonBarActions } = await import('../app/_topics/lesson-bar-actions');
  const html = renderToStaticMarkup(
    createElement(LessonBarActions, {
      actions: createElement('button', { type: 'button' }, 'Saved notes · 2'),
      children: createElement(LessonBar, { lesson: lesson1 }),
    }),
  );

  const status = positionOf(html, '>Available</span>');
  const button = positionOf(html, '<button type="button">Saved notes · 2</button>');
  assert.ok(status < button && button < positionOf(html, '</header>'));
  assert.match(html, /<div class="lesson-bar-actions"><button/);
});

test('the Lesson title scales between rem bounds no more than 2.5 times apart, and the bar wraps by its own width', () => {
  const css = readFileSync(join(import.meta.dirname, '..', 'app', 'globals.css'), 'utf8');
  const title = css.match(/\n\s*\.lesson-bar h1\s*\{([^}]*)\}/)?.[1];
  assert.ok(title, 'expected a rule for the Lesson title');
  const size = title.match(/font(?:-size)?:[^;]*?clamp\(\s*([\d.]+)rem\s*,[^,]+,\s*([\d.]+)rem\s*\)/);
  assert.ok(size, 'expected the title size as clamp() with rem bounds');
  const [smallest, largest] = [Number(size[1]), Number(size[2])];
  assert.ok(smallest > 0 && largest >= smallest && largest <= smallest * 2.5);

  assert.match(css, /\n\s*\.lesson-bar\s*\{[^}]*container:\s*lesson-bar\s*\/\s*inline-size\s*;/);
  assert.match(css, /@container lesson-bar \(/);
});

// The page hands every Lesson workspace its Lesson bar as `heading`.
function assertBarLeadsWorkspace(html: string) {
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  const bar = positionOf(html, '<header class="lesson-bar">');
  assert.ok(bar < positionOf(html, 'id="tutor-pane"'));
  assert.doesNotMatch(html.slice(0, bar), /<header\b/, 'the Lesson bar is not wrapped in a second header row');
}

test('the pilot workspace shows the Lesson bar above the Tutor pane as the only header row', async () => {
  const { default: LessonBar } = await import('../app/_topics/lesson-bar');
  const { default: PilotLesson1Workspace } = await import('../app/pilot-lesson1-workspace');
  assertBarLeadsWorkspace(renderToStaticMarkup(
    createElement(PilotLesson1Workspace, {
      heading: createElement(LessonBar, { lesson: lesson1 }),
      topicLink: { number: 1, title: 'Numbers and stats', href: '/topics/numbers-and-stats' },
      nextLessonHref: '/topics/numbers-and-stats/when-a-sale-counts',
    }),
  ));
});

test('the split workspace shows the Lesson bar above the Tutor pane as the only header row', async () => {
  const { default: LessonBar } = await import('../app/_topics/lesson-bar');
  const { default: PresentValueWorkspace } = await import('../app/present-value-workspace');
  assertBarLeadsWorkspace(renderToStaticMarkup(
    createElement(PresentValueWorkspace, {
      heading: createElement(LessonBar, { lesson: presentValue }),
      topicLink: { number: 2, title: 'Basics of finance', href: '/topics/basics-of-finance' },
    }),
  ));
});
