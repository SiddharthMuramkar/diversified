import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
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

test('clamp, reset and percent describe the width split', () => {
  assert.equal(clampSplitPx(100, WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 320);
  assert.equal(clampSplitPx(2000, WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 848);
  assert.equal(clampSplitPx(600, WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 600);
  assert.equal(resetSplitPx(WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), 600);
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
  assert.equal(applySplitKey(600, 'x', 'vertical', WIDTH.available, WIDTH.minFirst, WIDTH.minSecond), null);
});

test('workbench CSS keeps one document scroll below 56rem or 44rem and 0.8rem divider tracks on desktop', () => {
  const css = readFileSync(join(import.meta.dirname, '..', 'app', 'pilot-workbench.module.css'), 'utf8');
  assert.match(css, /@media \(min-width: 56rem\) and \(min-height: 44rem\)/);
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
