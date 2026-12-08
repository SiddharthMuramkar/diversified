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

test('PilotLesson1Workspace opens with one Widget pane and no Pinned comparison pane', async () => {
  const { default: PilotLesson1Workspace } = await import('../app/pilot-lesson1-workspace');
  const html = renderToStaticMarkup(
    createElement(PilotLesson1Workspace, {
      heading: createElement('h1', { id: 'lesson-title' }, "What do a company's accounts tell you?"),
      topicLink: { number: 1, title: 'Numbers and stats', href: '/topics/numbers-and-stats' },
      nextLessonHref: '/topics/numbers-and-stats/when-a-sale-counts',
      tutorAccess: createElement('aside', null, 'Live Tutor · Sign in with WorkOS'),
    }),
  );

  // Heading hierarchy: <h1> precedes <h2>Tutor</h2> and <h2>Widget</h2>.
  const h1Index = html.indexOf('<h1 id="lesson-title"');
  const tutorH2Index = html.indexOf('<h2 id="tutor-pane-title"');
  const widgetH2Index = html.indexOf('<h2 id="widget-pane-title"');
  assert.ok(h1Index >= 0 && tutorH2Index > h1Index && widgetH2Index > tutorH2Index);

  assert.match(html, /Live Tutor · Sign in with WorkOS/);
  assert.match(html, /11,728\.58 = 4,620\.62 \+ 7,107\.96/);
  assert.match(html, /−₹57\.11 crore/);
  assert.match(html, /same-day retail sale/);
  // One Widget pane on the Balance sheet, One year; no Pinned comparison pane or its empty frame.
  assert.equal(html.match(/<section[^>]*id="widget-pane/g)?.length, 1);
  assert.match(html, /aria-label="Balance sheet table"/);
  assert.match(html, /aria-pressed="true">One year/);
  assert.doesNotMatch(html, /Pinned comparison|No pinned statement|Empty frame|pinned-pane/);
  assert.match(html, /role="separator"[^>]*aria-orientation="vertical"/);
  // The Tutor opens at 40% of the width, and the divider resets there.
  assert.match(html, /aria-orientation="vertical"[^>]*aria-valuenow="40" aria-valuetext="40% Tutor, 60% Widget panes"/);
  assert.match(html, /title="Resize panes · Double-click to reset to 40:60"/);
  assert.match(html, /Enter resets the split to 40:60\./);
  assert.doesNotMatch(html, /aria-orientation="horizontal"/, 'the height divider appears with a second pane');
  // The pane's title bar names its Widget and holds the pin and close icons, each with a tooltip.
  assert.match(html, /<h2 id="widget-pane-title"[^>]*>Trent’s statements<\/h2>/);
  assert.equal(html.match(/aria-label="Pin this view"/g)?.length, 1, 'one pin, in the title bar');
  assert.ok(html.indexOf('aria-label="Pin this view"') < html.indexOf('aria-label="Prepared financial statement Widget"'), 'pin sits above the Widget');
  assert.doesNotMatch(html, />Pin this view<\/button>/, 'no text pin button in the Widget');
  assert.match(html, /aria-label="Close Trent’s statements"/);
  assert.match(html, /aria-hidden="true">Pin this view<\/span>/);
  assert.match(html, /aria-hidden="true">Close Trent’s statements<\/span>/);
  assert.match(html, /Reset live view/);
  assert.match(html, /href="#widget-pane-title">Jump to Trent’s statements ↓/);
  assert.match(html, /<p[^>]*role="status"[^>]*id="widget-pane-announcements"[^>]*><\/p>/, 'a polite live region waits for pane changes');
  assert.match(html, /Start Final assessment/);
  assert.match(html, /Ask Tutor/);
  assert.match(html, /Ask the Tutor about this Lesson/);
  assert.match(html, /https:\/\/docs\.trent-tata\.com\/Annual_Report_FY_2025-26\.pdf#page=213/);
});

test('two Widget panes stack top then bottom with the height divider between them, each with its own close and jump links', async () => {
  const { default: PilotWorkbenchShell } = await import('../app/pilot-workbench-shell');
  const pane = (key: string, position: 'top' | 'bottom', view: 'live' | 'pinned', text: string) => ({
    key, position, view, widgetTitle: 'Trent’s statements', regionLabel: `${text} region`, feedback: null, renderKey: key,
    onClose: () => {}, onRendered: () => {}, onRenderFailure: () => {}, children: createElement('p', null, text),
    ...(view === 'live' ? { onPin: () => {}, pinLabel: 'Replace pinned view' } : {}),
  });
  const html = renderToStaticMarkup(createElement(PilotWorkbenchShell, {
    heading: createElement('h1', { id: 'lesson-title' }, 'Company accounts'),
    tutorReading: null, assessment: null, storageStatus: 'local',
    panes: [pane('pane-1', 'top', 'live', 'Live statement'), pane('pane-2', 'bottom', 'pinned', 'Pinned statement')],
    closedFeedback: null, onReopen: () => {}, announcement: { text: 'Pinned view shown in the bottom Widget pane.', key: 1 },
  }));
  const top = html.indexOf('<section class="pane" id="widget-pane"');
  const divider = html.indexOf('aria-orientation="horizontal"');
  const bottom = html.indexOf('<section class="pane" id="widget-pane-bottom"');
  assert.ok(top >= 0 && top < divider && divider < bottom, 'top pane, height divider, bottom pane');
  assert.ok(html.indexOf('Live statement') < html.indexOf('Pinned statement'));
  assert.match(html, /<h2 id="widget-pane-title"[^>]*>Trent’s statements<\/h2>/);
  assert.match(html, /<h2 id="widget-pane-bottom-title"[^>]*>Pinned view<\/h2>/);
  assert.match(html, /aria-label="Close Trent’s statements"/);
  assert.match(html, /aria-label="Close Pinned view"/);
  // Only the live pane can be pinned; its tooltip says the pin replaces the Pinned view below.
  assert.equal(html.match(/aria-label="Pin this view"/g)?.length, 1);
  assert.ok(html.indexOf('aria-label="Pin this view"') < bottom);
  const described = html.match(/aria-label="Pin this view" aria-describedby="([^"]+)"/)?.[1];
  assert.ok(described && new RegExp(`id="${described}"[^>]*>Replace pinned view<`).test(html), 'the tooltip describes the pin');
  assert.match(html, /href="#widget-pane-title">Jump to Trent’s statements ↓/);
  assert.match(html, /aria-controls="widget-pane widget-pane-bottom"/);
  assert.match(html, /aria-orientation="horizontal"[^>]*aria-valuenow="50"/);
  assert.match(html, /title="Resize panes · Double-click to reset to 50:50"/);
  assert.match(html, /Enter resets the split to 50:50\./);
  assert.match(html, /href="#widget-pane-bottom-title">Jump to Pinned view ↓/);
  assert.match(html, /role="region" aria-label="Pinned statement region"/);
  assert.match(html, /id="widget-pane-announcements"[^>]*><span>Pinned view shown in the bottom Widget pane\.<\/span>/);
  assert.doesNotMatch(html, /Pinned comparison/);

  const closed = renderToStaticMarkup(createElement(PilotWorkbenchShell, {
    heading: null, tutorReading: null, assessment: null, storageStatus: 'local',
    panes: [], closedFeedback: createElement('p', null, 'Closed feedback'), onReopen: () => {}, announcement: null,
  }));
  assert.match(closed, /aria-label="Widget closed"/);
  assert.match(closed, /Closed feedback/);
  // Offers, close questions and the closed card share one quiet button style.
  assert.match(closed, /<button type="button" class="quietButton">Reopen Widget<\/button>/);
  assert.doesNotMatch(closed, /role="separator"[^>]*aria-orientation="horizontal"/);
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

test('PilotStatementWidget live view offers Reset; a Pinned view is a frozen copy with disabled controls', async () => {
  const { default: PilotStatementWidget } = await import('../app/pilot-statement-widget');

  const liveHtml = renderToStaticMarkup(
    createElement(PilotStatementWidget, {
      inputs: { statement: 'cash', compareYears: false },
      onPatch: () => {},
      onReset: () => {},
    }),
  );
  assert.match(liveHtml, /Live view/);
  assert.doesNotMatch(liveHtml, /Pin this view/, 'the pin is in the pane title bar');
  assert.match(liveHtml, /Reset live view/);

  const pinnedHtml = renderToStaticMarkup(
    createElement(PilotStatementWidget, {
      inputs: { statement: 'cash', compareYears: false },
      variant: 'pinned',
    }),
  );
  assert.match(pinnedHtml, /Pinned view · Frozen/);
  assert.match(pinnedHtml, /A frozen copy to compare with the live view\. Changing the live view will not update this Pinned view\./);
  assert.doesNotMatch(pinnedHtml, /Fixed snapshot/);
  assert.match(pinnedHtml, /−57\.11/);
  assert.doesNotMatch(pinnedHtml, /Pin this view/);
  // A Pinned view's controls cannot change it.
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
