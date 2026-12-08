// DESIGN.md rules for the pilot stylesheets, read from the stylesheets themselves:
// dynamic tints mix in oklab (§2.2), and transitions run only when the learner has not
// asked for reduced motion (§4.3).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const app = join(import.meta.dirname, '..', 'app');
const stylesheets = readdirSync(app).filter((file) => /^pilot-.*\.module\.css$/.test(file));
/** A stylesheet without its comments, which may name what they explain. */
const rules = (file: string) => readFileSync(join(app, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Each declaration of `property`, with the preludes of the blocks around it, outermost first. */
function declarations(source: string, property: string): { at: number; within: string[] }[] {
  const found: { at: number; within: string[] }[] = [];
  const open: string[] = [];
  let start = 0;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    if (character === '{') {
      open.push(source.slice(start, index).trim());
      start = index + 1;
    } else if (character === '}' || character === ';') {
      const statement = source.slice(start, index).trim();
      if (new RegExp(`^${property}(-[a-z-]+)?\\s*:`).test(statement)) found.push({ at: start, within: [...open] });
      if (character === '}') open.pop();
      start = index + 1;
    }
  }
  return found;
}

test('dynamic tints in the pilot stylesheets mix in oklab, never sRGB', () => {
  for (const file of stylesheets) {
    assert.doesNotMatch(rules(file), /color-mix\(\s*in\s+srgb/, `${file} mixes a tint in sRGB`);
  }
});

test('every transition in the pilot stylesheets sits inside @media (prefers-reduced-motion: no-preference)', () => {
  let checked = 0;
  for (const file of stylesheets) {
    for (const { within } of declarations(rules(file), 'transition')) {
      checked++;
      assert.ok(within.some((prelude) => /@media[^{]*prefers-reduced-motion:\s*no-preference/.test(prelude)),
        `${file}: a transition inside ${within.join(' › ') || 'the top level'} runs whatever the motion preference`);
    }
  }
  assert.ok(checked > 0, 'the tooltip fade is among the transitions checked');
});
