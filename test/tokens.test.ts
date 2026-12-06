import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { ink } from '../app/brand-image';
import { THEME_COLORS } from '../lib/theme';

// The colour tokens are read from the stylesheet itself, so the floors below
// are checked against what a visitor is shown (DESIGN.md §2.1 and §2.3).
const css = readFileSync(join(import.meta.dirname, '..', 'app', 'globals.css'), 'utf8');

type Tokens = Record<string, string>;

// The hex-valued custom properties of the one rule with exactly this selector.
function tokensOf(selector: string): Tokens {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/,\s*/g, ',\\s*');
  const rules = [...css.matchAll(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`, 'g'))];
  assert.equal(rules.length, 1, `expected one rule for ${selector}, found ${rules.length}`);
  return Object.fromEntries(
    [...rules[0][1].matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(([, name, hex]) => [name, hex.toLowerCase()]),
  );
}

const themes: Record<'dark' | 'light', { site: Tokens; widget: Tokens }> = {
  dark: { site: tokensOf(':root, [data-theme="dark"]'), widget: tokensOf('.widget-shell') },
  light: { site: tokensOf('[data-theme="light"]'), widget: tokensOf('[data-theme="light"] .widget-shell') },
};

// WCAG 2.x contrast ratio of two sRGB colours.
function luminance(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one: string, other: string) {
  const [lighter, darker] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const siteTokens = [
  '--bg', '--surface', '--raised', '--line', '--line-strong', '--text', '--muted',
  '--accent', '--on-accent', '--chart-2', '--user', '--user-text', '--gain', '--loss',
];
const widgetTokens = ['--widget-primary', '--widget-reference', '--widget-gain', '--widget-loss', '--widget-risk'];

// [foreground, background, the least the pair may measure]
const siteFloors: [string, string, number][] = [
  ['--text', '--bg', 15],
  ['--text', '--surface', 14],
  ['--muted', '--bg', 7],
  ['--muted', '--surface', 7],
  ['--muted', '--raised', 6],
  ['--line-strong', '--bg', 3],
  ['--line-strong', '--surface', 3],
  ['--on-accent', '--accent', 15],
  ['--user-text', '--user', 7],
  ['--chart-2', '--surface', 3],
];

test('the contrast check measures black on white as 21 and a colour on itself as 1', () => {
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.equal(contrast('#ffffff', '#000000'), 21);
  assert.equal(contrast('#05101c', '#05101c'), 1);
});

test('both themes define every colour token, so neither falls back to the other’s value', () => {
  for (const [theme, { site, widget }] of Object.entries(themes)) {
    assert.deepEqual(Object.keys(site).sort(), [...siteTokens].sort(), `${theme} site tokens`);
    assert.deepEqual(Object.keys(widget).sort(), [...widgetTokens].sort(), `${theme} Widget palette`);
  }
});

test('text, muted text, operable edges, filled controls and chart marks keep their contrast floors in both themes', () => {
  for (const [theme, { site }] of Object.entries(themes)) {
    for (const [foreground, background, floor] of siteFloors) {
      const ratio = contrast(site[foreground], site[background]);
      assert.ok(ratio >= floor, `${theme}: ${foreground} on ${background} is ${ratio.toFixed(2)}:1, below ${floor}:1`);
    }
  }
});

test('every Widget palette colour reads as text on a Widget’s surface in both themes', () => {
  for (const [theme, { site, widget }] of Object.entries(themes)) {
    for (const token of widgetTokens) {
      const ratio = contrast(widget[token], site['--surface']);
      assert.ok(ratio >= 4.5, `${theme}: ${token} on --surface is ${ratio.toFixed(2)}:1, below 4.5:1`);
    }
  }
});

test('the site has one green and one red: gain and loss match the Widget palette', () => {
  for (const [theme, { site, widget }] of Object.entries(themes)) {
    assert.equal(site['--gain'], widget['--widget-gain'], `${theme} gain`);
    assert.equal(site['--loss'], widget['--widget-loss'], `${theme} loss`);
  }
});

test('the browser’s theme colour is the page background of each theme', () => {
  assert.equal(THEME_COLORS.dark.toLowerCase(), themes.dark.site['--bg']);
  assert.equal(THEME_COLORS.light.toLowerCase(), themes.light.site['--bg']);
});

test('the share image is drawn in the dark theme’s background, text and muted colours', () => {
  assert.equal(ink.bg.toLowerCase(), themes.dark.site['--bg']);
  assert.equal(ink.text.toLowerCase(), themes.dark.site['--text']);
  assert.equal(ink.muted.toLowerCase(), themes.dark.site['--muted']);
});
