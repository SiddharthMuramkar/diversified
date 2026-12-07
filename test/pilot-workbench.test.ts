import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  OPENING_SPLIT,
  applySplitKey,
  capturePinSnapshot,
  pinActionLabel,
  clampSplitPx,
  pinSnapshotsEqual,
  resetSplitPx,
  splitBounds,
  splitKeyAction,
  splitPercent,
} from '../lib/pilot/workbench';

// Width split for a 1200px workbench: Tutor min 20rem (320px), right min 22rem (352px).
const WIDTH = { available: 1200, minFirst: 320, minSecond: 352 };
const HEIGHT = { available: 800, minFirst: 160, minSecond: 160 };

test('split bounds keep both panes usable and never invert', () => {
  assert.deepEqual(splitBounds(WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), { minPx: 320, maxPx: 848 });
  assert.deepEqual(splitBounds(HEIGHT.available, HEIGHT.minFirst, HEIGHT.minSecond), { minPx: 160, maxPx: 640 });
  // Very small available space: minimums cap at half so min never exceeds max.
  const tiny = splitBounds(300, 320, 352);
  assert.ok(tiny.minPx <= tiny.maxPx);
  assert.equal(tiny.minPx, 150);
});

test('the Tutor opens at 40% of the width and two Widget panes open at 50/50', () => {
  assert.deepEqual(OPENING_SPLIT, { tutorWidth: 0.4, topPaneHeight: 0.5 });
});

test('clamp, reset and percent describe the width split; reset returns to the opening split', () => {
  assert.equal(clampSplitPx(100, WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 320);
  assert.equal(clampSplitPx(2000, WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 848);
  assert.equal(clampSplitPx(600, WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 600);
  assert.equal(resetSplitPx('vertical', WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 480);
  assert.equal(splitPercent(480, 1200), 40);
  assert.equal(resetSplitPx('horizontal', HEIGHT.available, HEIGHT.minFirst, HEIGHT.minSecond), 400);
  // A narrow workbench still keeps the Tutor's minimum on reset.
  assert.equal(resetSplitPx('vertical', 700, WIDTH.minFirst, WIDTH.minSecond), 320);
  assert.equal(splitPercent(600, 1200), 50);
  assert.equal(splitPercent(320, 1200), 27);
});

test('keyboard actions: 36px arrows, Home/End limits, Enter reset per orientation', () => {
  assert.deepEqual(splitKeyAction('ArrowRight', 'vertical'), { kind: 'move', deltaPx: 36 });
  assert.deepEqual(splitKeyAction('ArrowLeft', 'vertical'), { kind: 'move', deltaPx: -36 });
  assert.deepEqual(splitKeyAction('ArrowDown', 'horizontal'), { kind: 'move', deltaPx: 36 });
  assert.deepEqual(splitKeyAction('ArrowUp', 'horizontal'), { kind: 'move', deltaPx: -36 });
  assert.equal(splitKeyAction('ArrowUp', 'vertical'), null);
  assert.equal(splitKeyAction('ArrowRight', 'horizontal'), null);
  assert.deepEqual(splitKeyAction('Home', 'vertical'), { kind: 'min' });
  assert.deepEqual(splitKeyAction('End', 'horizontal'), { kind: 'max' });
  assert.deepEqual(splitKeyAction('Enter', 'horizontal'), { kind: 'reset' });
  assert.equal(splitKeyAction('a', 'vertical'), null);

  assert.equal(applySplitKey(600, 'ArrowRight', 'vertical', WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 636);
  assert.equal(applySplitKey(830, 'ArrowRight', 'vertical', WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 848);
  assert.equal(applySplitKey(600, 'Home', 'vertical', WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 320);
  assert.equal(applySplitKey(600, 'End', 'vertical', WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 848);
  assert.equal(applySplitKey(400, 'Enter', 'horizontal', HEIGHT.available, HEIGHT.minFirst, HEIGHT.minSecond), 400);
  assert.equal(applySplitKey(600, 'Enter', 'horizontal', HEIGHT.available, HEIGHT.minFirst, HEIGHT.minSecond), 400);
  assert.equal(applySplitKey(700, 'Enter', 'vertical', WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 480);
  assert.equal(applySplitKey(600, 'x', 'vertical', WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), null);
});

test('workbench CSS keeps panes side by side from 56rem × 40rem, one document scroll below, 0.8rem divider tracks on desktop', () => {
  const css = readFileSync(join(import.meta.dirname, '..', 'app', 'pilot-workbench.module.css'), 'utf8');
  // 1280 × 650 (40.6rem tall) stays side by side; 1280 × 600 stacks.
  const thresholds = css.match(/@media[^{]*min-height[^{]*\{/g) ?? [];
  assert.deepEqual(thresholds, ['@media (min-width: 56rem) and (min-height: 40rem) {']);
  // The side-by-side page is one dynamic viewport tall.
  assert.match(css, /block-size: 100dvb;/);
  assert.doesNotMatch(css, /\b100vh\b|\b100dvh\b/, 'heights use dynamic viewport block units');
  assert.match(css, /0\.8rem/);
  assert.match(css, /\.splitter/);
  // Dividers are desktop-only; the stacked layout hides them.
  assert.match(css, /\.splitter \{\s*display: none;/);
});

test('pin snapshot is an immutable copy that live changes cannot mutate', () => {
  const live = { statement: 'cash', compareYears: false };
  const pin = capturePinSnapshot(live);
  assert.deepEqual(pin, { statement: 'cash', compareYears: false });
  assert.ok(Object.isFrozen(pin));
  live.statement = 'income';
  live.compareYears = true;
  assert.deepEqual(pin, { statement: 'cash', compareYears: false });
  assert.equal(pinSnapshotsEqual(pin, { statement: 'cash', compareYears: false }), true);
  assert.equal(pinSnapshotsEqual(pin, live), false);
  assert.equal(pinSnapshotsEqual(null, pin), false);
  assert.equal(pinSnapshotsEqual(pin, null), false);
  assert.equal(pinActionLabel(false, false), 'Pin this view');
  assert.equal(pinActionLabel(true, true), 'Pin this view');
  assert.equal(pinActionLabel(true, false), 'Replace pinned view');
});
