// The Widget pane motion contract, read from the stylesheets themselves: the durations
// and springs from the pane prototype (#42), held in named custom properties; only
// transform, opacity and clipping animate; reduced motion is a short crossfade; and
// without View Transitions panes enter from @starting-style while the rows interpolate.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const read = (...path: string[]) => readFileSync(join(import.meta.dirname, '..', ...path), 'utf8');
/** A stylesheet without its comments, which may name what they explain. */
const rules = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '');
const css = rules(read('app', 'widget-pane-motion.css'));

/** The value of a custom property declared once in the motion stylesheet. */
function property(name: string): string {
  const values = [...css.matchAll(new RegExp(`${name}:\\s*([^;]+);`, 'g'))].map((match) => match[1].trim());
  assert.equal(values.length, 1, `${name} is declared once`);
  return values[0];
}
const ms = (name: string) => {
  const value = property(name);
  assert.match(value, /^\d+ms$/, `${name} is in milliseconds`);
  return Number.parseInt(value, 10);
};
/** The text of the block that follows `opening`, up to its matching brace. */
function block(source: string, opening: string): string {
  const start = source.indexOf(opening);
  assert.ok(start >= 0, `${opening} is present`);
  let depth = 0;
  for (let index = source.indexOf('{', start); index < source.length; index++) {
    if (source[index] === '{') depth++;
    if (source[index] === '}' && --depth === 0) return source.slice(start, index + 1);
  }
  throw new Error(`${opening} is not closed`);
}

test('the motion stylesheet is loaded on every page, after the global stylesheet', () => {
  const layout = read('app', 'layout.tsx');
  assert.ok(layout.indexOf("import './widget-pane-motion.css';") > layout.indexOf("import './globals.css';"));
});

test('opening takes 350–450 ms and closing 250–300 ms, each on a spring drawn with linear()', () => {
  const open = ms('--pane-open-duration');
  const close = ms('--pane-close-duration');
  assert.ok(open >= 350 && open <= 450, `open is ${open}ms`);
  assert.ok(close >= 250 && close <= 300, `close is ${close}ms`);
  for (const name of ['--pane-open-easing', '--pane-close-easing']) {
    const stops = property(name).match(/^linear\((.*)\)$/)?.[1].split(',').map(Number);
    assert.ok(stops && stops.length >= 10, `${name} is a linear() spring with enough stops`);
    assert.equal(stops[0], 0);
    assert.equal(stops.at(-1), 1);
  }
});

test('reduced motion is a crossfade of 150 ms or less in which nothing moves', () => {
  assert.ok(ms('--pane-fade-duration') <= 150);
  const reduced = block(css, '@media (prefers-reduced-motion: reduce)');
  assert.match(reduced, /::view-transition-group\(\*\)\s*\{\s*animation: none;/);
  assert.match(reduced, /::view-transition-old\(\*\)\s*\{\s*animation: pane-fade-out var\(--pane-fade-duration\) linear both;/);
  assert.match(reduced, /::view-transition-new\(\*\)\s*\{\s*animation: pane-fade-in var\(--pane-fade-duration\) linear both;/);
  // Every movement is opted into, never declared for everyone and cancelled.
  const moving = [...css.matchAll(/pane-scale-(?:in|out)|transition: grid-template-rows|@starting-style/g)].map((match) => match.index);
  const allowed = [...css.matchAll(/@media \(prefers-reduced-motion: no-preference\)/g)].map((match) => block(css.slice(match.index), '@media'));
  const keyframes = [...css.matchAll(/@keyframes [\w-]+/g)].map((match) => [match.index, match.index + block(css.slice(match.index), '@keyframes').length]);
  for (const at of moving) {
    const inKeyframes = keyframes.some(([start, end]) => at >= start && at < end);
    const inAllowed = allowed.some((text) => { const start = css.indexOf(text); return at >= start && at < start + text.length; });
    assert.ok(inKeyframes || inAllowed, `the movement at offset ${at} is inside @media (prefers-reduced-motion: no-preference)`);
  }
});

test('only transform, opacity and clipping animate', () => {
  const frames = [...css.matchAll(/@keyframes [\w-]+/g)].map((match) => block(css.slice(match.index), '@keyframes'));
  assert.ok(frames.length > 0);
  for (const text of frames) {
    for (const [, property] of text.matchAll(/([\w-]+)\s*:/g)) {
      assert.ok(['opacity', 'scale', 'translate', 'transform', 'clip-path'].includes(property), `${property} animates in ${text.split('{')[0]}`);
    }
  }
  // The live page is never animated during a View Transition: the column's rows
  // interpolate only in the fallback, which the browser code turns on without View
  // Transitions, and a Widget swapped in place (no View Transition) only fades in.
  for (const [rule] of css.matchAll(/[^{}]*\{[^{}]*transition:[^{}]*\}/g)) {
    if (/data-pane-swap/.test(rule)) assert.match(rule, /transition: opacity [^,;]+;/, 'a Widget swapped in place only fades');
    else assert.match(rule, /data-pane-motion-fallback/, `${rule.trim().split('{')[0]} transitions only in the fallback`);
  }
});

test('a View Transition keeps the page live under it, and the composer is never covered', () => {
  assert.match(css, /html\[data-pane-motion\]\s*\{\s*view-transition-name: none;/);
  assert.match(block(css, 'html[data-pane-motion]::view-transition {'), /pointer-events: none;[^}]*clip-path: var\(--pane-motion-clip, none\);/);
});

test('without View Transitions a new pane enters from @starting-style with discrete display, and the rows interpolate', () => {
  const fallback = [...css.matchAll(/@media \(prefers-reduced-motion: no-preference\)/g)]
    .map((match) => block(css.slice(match.index), '@media'))
    .find((text) => text.includes('data-pane-motion-fallback'));
  assert.ok(fallback, 'the fallback is inside @media (prefers-reduced-motion: no-preference)');
  assert.match(fallback, /@starting-style\s*\{\s*#widget-workspace\[data-pane-motion-fallback\] > \[data-pane-key\]\s*\{\s*opacity: 0;/);
  assert.match(fallback, /, display var\(--pane-open-duration\);\s*transition-behavior: allow-discrete;/);
  assert.match(fallback, /transition: grid-template-rows var\(--pane-open-duration\) var\(--pane-open-easing\);/);
});

test('a Widget swapped in place fades in where it is, only when motion is welcome', () => {
  const swap = [...css.matchAll(/@media \(prefers-reduced-motion: no-preference\)/g)]
    .map((match) => block(css.slice(match.index), '@media'))
    .find((text) => text.includes('data-pane-swap'));
  assert.ok(swap, 'the swap fade is inside @media (prefers-reduced-motion: no-preference)');
  assert.match(swap, /@starting-style\s*\{\s*#widget-workspace > \[data-pane-swap\] > \[role="region"\] > \*\s*\{\s*opacity: 0;\s*\}/);
});

test('one Widget pane and two keep the same three row tracks, so the rows can interpolate', () => {
  const pilot = rules(read('app', 'pilot-workbench.module.css'));
  const desktop = block(pilot, '@media (min-width: 56rem) and (min-height: 40rem)');
  const tracks = (selector: string) => {
    let rows = block(desktop, `${selector} {`).match(/grid-template-rows: ([^;]+);/)?.[1];
    assert.ok(rows, `${selector} sets its rows`);
    while (/\([^()]*\)/.test(rows)) rows = rows.replace(/\([^()]*\)/g, '');
    return rows.trim().split(/\s+/);
  };
  assert.equal(tracks('.rightColumn').length, 3);
  assert.equal(tracks('.rightColumnSingle').length, 3);
});
