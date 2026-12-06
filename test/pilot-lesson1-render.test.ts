import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.endsWith('.module.css')) {
      return { shortCircuit: true, url: `pilot-css-stub:${specifier}` };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('pilot-css-stub:')) {
      return {
        shortCircuit: true,
        format: 'module',
        source: 'export default new Proxy({}, { get: (_, prop) => String(prop) });',
      };
    }
    return nextLoad(url, context);
  },
});

test('PilotLesson1Workspace renders Always visible shell, heading order, Trent reading, and empty Pinned frame', async () => {
  const { default: PilotLesson1Workspace } = await import('../app/pilot-lesson1-workspace');
  const html = renderToStaticMarkup(
    createElement(PilotLesson1Workspace, {
      heading: createElement('h1', { id: 'lesson-title' }, "What do a company's accounts tell you?"),
      topicLink: { number: 1, title: 'Numbers and stats', href: '/topics/numbers-and-stats' },
      nextLessonHref: '/topics/numbers-and-stats/when-a-sale-counts',
      tutorAccess: createElement('aside', null, 'Live Tutor · Sign in with WorkOS'),
    }),
  );

  // Heading hierarchy: <h1> precedes <h2>Tutor</h2>, <h2>Widget</h2>, and <h2>Pinned comparison</h2>.
  const h1Index = html.indexOf('<h1 id="lesson-title"');
  const tutorH2Index = html.indexOf('<h2 id="tutor-pane-title"');
  assert.ok(h1Index >= 0 && tutorH2Index > h1Index);

  assert.match(html, /Live Tutor · Sign in with WorkOS/);
  assert.match(html, /11,728\.58 = 4,620\.62 \+ 7,107\.96/);
  assert.match(html, /−₹57\.11 crore/);
  assert.match(html, /same-day retail sale/);
  assert.match(html, /No pinned statement/);
  assert.match(html, /role="separator"[^>]*aria-orientation="vertical"/);
  assert.match(html, /role="separator"[^>]*aria-orientation="horizontal"/);
  assert.match(html, /aria-label="Close Widget"/);
  assert.match(html, /Pin this view/);
  assert.match(html, /Reset live view/);
  assert.match(html, /Jump to Pinned comparison/);
  assert.match(html, /Start Final assessment/);
  assert.match(html, /Ask Tutor/);
  assert.match(html, /Ask the Tutor about this Lesson/);
  assert.match(html, /https:\/\/docs\.trent-tata\.com\/Annual_Report_FY_2025-26\.pdf#page=213/);
});

test('PilotStatementWidget renders all three statements and Compare years through @json-render/react', async () => {
  const { default: PilotStatementWidget } = await import('../app/pilot-statement-widget');

  const bsHtml = renderToStaticMarkup(
    createElement(PilotStatementWidget, {
      inputs: { statement: 'balance', compareYears: false },
      onPatch: () => {},
    }),
  );
  assert.match(bsHtml, /role="region" aria-label="Balance sheet table" tabindex="0"/i);
  assert.match(bsHtml, /aria-pressed="true">One year/);
  assert.match(bsHtml, /2,289\.01/);
  assert.match(bsHtml, /Reported/);
  assert.match(bsHtml, /Derived/);
  assert.match(bsHtml, /Derived check: Total liabilities \+ Total equity equals Total assets\./);
  assert.match(bsHtml, /Period: As at 31 March 2026/);

  const cfHtml = renderToStaticMarkup(
    createElement(PilotStatementWidget, {
      inputs: { statement: 'cash', compareYears: true },
      onPatch: () => {},
    }),
  );
  assert.match(cfHtml, /aria-pressed="true">Compare years/);
  assert.match(cfHtml, /\+0\.40/);
  assert.match(cfHtml, /−57\.11/);
  assert.match(cfHtml, /338\.47/);
  assert.match(cfHtml, /281\.36/);
  assert.match(cfHtml, /Period: Years ended 31 March 2025 and 31 March 2026/);
  assert.match(cfHtml, /https:\/\/docs\.trent-tata\.com\/Annual_Report_FY_2025-26\.pdf#page=215/);
});

test('PilotStatementWidget live view offers Pin and Reset, pinned view is a disabled fixed snapshot', async () => {
  const { default: PilotStatementWidget } = await import('../app/pilot-statement-widget');

  const liveHtml = renderToStaticMarkup(
    createElement(PilotStatementWidget, {
      inputs: { statement: 'cash', compareYears: false },
      onPatch: () => {},
      onPin: () => {},
      onReset: () => {},
    }),
  );
  assert.match(liveHtml, /Live view/);
  assert.match(liveHtml, /Pin this view/);
  assert.match(liveHtml, /Reset live view/);

  const pinnedHtml = renderToStaticMarkup(
    createElement(PilotStatementWidget, {
      inputs: { statement: 'cash', compareYears: false },
      variant: 'pinned',
    }),
  );
  assert.match(pinnedHtml, /Pinned view · Fixed snapshot/);
  assert.match(pinnedHtml, /−57\.11/);
  assert.doesNotMatch(pinnedHtml, /Pin this view/);
  // Pinned controls cannot change the snapshot.
  assert.match(pinnedHtml, /<select[^>]*disabled/);
});

test('PilotLesson1Assessment renders DMart filing link and both outcomes without leaking unit cues', async () => {
  const { default: PilotLesson1Assessment } = await import('../app/pilot-lesson1-assessment');
  const { initialLesson1Progress, startLesson1Assessment } = await import('../lib/pilot/lesson1-assessment');

  const started = startLesson1Assessment(initialLesson1Progress());
  const html = renderToStaticMarkup(
    createElement(PilotLesson1Assessment, {
      progress: started,
      ready: true,
      nextLessonHref: '/topics/numbers-and-stats/when-a-sale-counts',
      onStart: () => {},
      onSelectOutcome: () => {},
      onSubmitOutcome: () => ({ passed: false, feedback: '' }),
    }),
  );

  assert.match(
    html,
    /https:\/\/nsearchives\.nseindia\.com\/corporate\/DMART_02052026170224_ASLOutcomeofBoardMeeting02052026\.pdf#page=14/,
  );
  // Row headings must not leak the "₹ crore" unit answer right above the Units select.
  assert.doesNotMatch(html, /<strong>1\. Merchandise DMart held \(₹5,900\.64 crore\)<\/strong>/);
  assert.match(html, /<strong>1\. Merchandise DMart held<\/strong>/);
  assert.match(html, /Outcome 1: Select and read a statement/);
  assert.match(html, /Outcome 2: Interpret the measures and their limits/);
});

test('the live Tutor invites adaptive follow-ups and marks the conversation as a live log', async () => {
  const { default: PilotLesson1Workspace } = await import('../app/pilot-lesson1-workspace');
  const html = renderToStaticMarkup(createElement(PilotLesson1Workspace, {
    heading: createElement('h1', null, 'Company accounts'),
    topicLink: { number: 1, title: 'Numbers and stats', href: '/topics/numbers-and-stats' },
  }));
  assert.match(html, /role="log"[^>]*aria-label="Tutor conversation"/);
  const body = html.indexOf('aria-label="Lesson reading and Final assessment"');
  const transcript = html.indexOf('aria-label="Tutor conversation"');
  const rail = html.indexOf('class="composerRail"');
  const form = html.indexOf('action="/api/tutor"');
  assert.ok(body < transcript && transcript < rail && rail < form,
    'Transcript belongs to the Tutor scroll body and the composer stays anchored beyond it');
  assert.match(html, /Optional Checkpoints do not count toward completion/);
  assert.match(html, /Ask Tutor/);
});
