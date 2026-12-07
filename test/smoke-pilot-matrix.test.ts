// The browser matrix runner (spec #41, #52): one command runs every pilot smoke script
// at every viewport, theme and motion setting, and fails when any run fails. These tests
// drive the runner as the maintainer does, through its command line, with small fixture
// scripts in place of the browser scripts, so they need no browser; a stub server stands
// in for the build.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';

const root = join(import.meta.dirname, '..');
const runner = join(root, 'scripts', 'smoke-pilot-matrix.mjs');
const fixture = (name: string) => join(root, 'test', 'fixtures', name);

// A stand-in for the running build: the runner checks that something answers at the origin.
let server: Server;
let origin = '';
before(async () => {
  server = createServer((_request, response) => response.end('ok'));
  await new Promise<void>((listening) => server.listen(0, '127.0.0.1', listening));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

function run(...args: string[]) {
  return new Promise<{ status: number | null; output: string }>((done) => {
    execFile(process.execPath, [runner, ...args], { cwd: root }, (error, stdout, stderr) => {
      done({ status: error ? (typeof error.code === 'number' ? error.code : null) : 0, output: stdout + stderr });
    });
  });
}

test('by default the runner plans all nine pilot smoke scripts in twenty cells: five viewports, two themes, two motion settings', async () => {
  const { status, output } = await run(origin, '--list');
  assert.equal(status, 0, output);
  const planned = output.trim().split('\n').filter((line) => line.startsWith('run '));
  assert.equal(planned.length, 9 * 20);
  for (const script of ['coaching', 'fold-away', 'lesson-bar', 'lesson1-composed', 'motion', 'saved-notes', 'saved-notes-panel', 'widget-requests', 'workbench']) {
    assert.equal(planned.filter((line) => line.endsWith(` ${script}`)).length, 20, `${script} runs in every cell`);
  }
  for (const viewport of ['1512x860', '1728x1000', '1280x650', '1280x600', '390x844']) {
    for (const theme of ['dark', 'light']) {
      for (const motion of ['no-preference', 'reduce']) {
        assert.equal(planned.filter((line) => line.includes(` ${viewport} ${theme} ${motion} `)).length, 9, `${viewport} ${theme} ${motion}`);
      }
    }
  }
});

test('the runner runs each script in each cell and fails when one run fails, naming the cell and the reason', async () => {
  const { status, output } = await run(origin, '--scripts', fixture('smoke-fails-in-one-cell.mjs'));
  assert.equal(status, 1, output);
  assert.match(output, /20 runs: 19 passed, 1 failed/);
  assert.match(output, /FAIL +390x844 light reduce +smoke-fails-in-one-cell/);
  assert.match(output, /fixture failure in 390x844 light reduce/);
});

test('the runner passes when every run passes, and can be narrowed to some viewports, themes and motion settings', async () => {
  const { status, output } = await run(origin, '--scripts', fixture('smoke-fails-in-one-cell.mjs'), '--viewports', '1512x860,390x844', '--themes', 'dark', '--motions', 'reduce,no-preference');
  assert.equal(status, 0, output);
  assert.match(output, /4 runs: 4 passed, 0 failed/);
});

test('the same matrix can run in WebKit and Firefox; Chromium runs are unchanged', async () => {
  const listed = await run(origin, '--list', '--browsers', 'webkit,firefox');
  assert.equal(listed.status, 0, listed.output);
  const planned = listed.output.trim().split('\n');
  assert.equal(planned.length, 2 * 9 * 20);
  assert.equal(planned.filter((line) => line.startsWith('run 390x844 light reduce webkit ')).length, 9);
  const { status, output } = await run(origin, '--scripts', fixture('smoke-fails-in-one-cell.mjs'), '--browsers', 'chromium,firefox', '--viewports', '390x844', '--themes', 'light', '--motions', 'reduce');
  assert.equal(status, 1, output);
  assert.match(output, /2 runs: 1 passed, 1 failed/);
  assert.match(output, /FAIL +390x844 light reduce +smoke-fails-in-one-cell/);
  assert.match(output, /PASS +390x844 light reduce firefox +smoke-fails-in-one-cell/);
});

test('every pilot smoke script is in the matrix', async () => {
  const { output } = await run(origin, '--list', '--viewports', '1512x860', '--themes', 'dark', '--motions', 'reduce');
  const planned = output.trim().split('\n').map((line) => line.split(' ').at(-1)).sort();
  const scripts = readdirSync(join(root, 'scripts'))
    .map((file) => /^smoke-pilot-(.+)\.mjs$/.exec(file)?.[1])
    .filter((topic): topic is string => topic !== undefined && !['cell', 'matrix'].includes(topic))
    .sort();
  assert.deepEqual(planned, scripts);
});

test('the runner refuses an origin that is not loopback, an unknown option and an origin where nothing answers', async () => {
  assert.equal((await run('https://learn.example', '--list')).status, 2);
  assert.equal((await run(origin, '--theme', 'light')).status, 2);
  assert.equal((await run(origin, '--viewports', 'wide')).status, 2);
  const closed = createServer();
  await new Promise<void>((listening) => closed.listen(0, '127.0.0.1', listening));
  const port = (closed.address() as AddressInfo).port;
  await new Promise((closing) => closed.close(closing));
  const nobody = await run(`http://127.0.0.1:${port}`, '--scripts', fixture('smoke-fails-in-one-cell.mjs'));
  assert.equal(nobody.status, 2);
  assert.match(nobody.output, /Nothing answers at/);
});

type CellModule = {
  parseCell: (args: string[]) => { viewport: { width: number; height: number } | null; theme: string | null; motion: string | null; browser?: string | null };
  stacked: (viewport: { width: number; height: number }) => boolean;
};
const cellModule = async (): Promise<CellModule> => import(pathToFileURL(join(root, 'scripts', 'smoke-pilot-cell.mjs')).href);

test('a script reads its cell from flags after the origin, and refuses one it does not know', async () => {
  const { parseCell } = await cellModule();
  assert.deepEqual(parseCell([]), { viewport: null, theme: null, motion: null, browser: null });
  assert.deepEqual(parseCell(['--viewport', '1728x1000', '--motion', 'reduce', '--theme', 'light']), { viewport: { width: 1728, height: 1000 }, theme: 'light', motion: 'reduce', browser: null });
  assert.equal(parseCell(['--browser', 'webkit']).browser, 'webkit');
  assert.throws(() => parseCell(['--browser', 'safari']), /Unknown browser/);
  assert.throws(() => parseCell(['--viewport', '1728']), /Unknown viewport/);
  assert.throws(() => parseCell(['--theme', 'sepia']), /Unknown theme/);
  assert.throws(() => parseCell(['--motion', 'none']), /Unknown motion setting/);
  assert.throws(() => parseCell(['--colour', 'dark']), /Unknown flag/);
  assert.throws(() => parseCell(['--theme']), /needs a value/);
});

test('the matrix stacks the panes exactly where the pilot stylesheet does: below 56rem wide or 40rem tall', async () => {
  const { stacked } = await cellModule();
  const css = readFileSync(join(root, 'app', 'pilot-workbench.module.css'), 'utf8');
  assert.match(css, /@media \(min-width: 56rem\) and \(min-height: 40rem\)/);
  assert.equal(stacked({ width: 896, height: 640 }), false);
  assert.equal(stacked({ width: 895, height: 640 }), true);
  assert.equal(stacked({ width: 896, height: 639 }), true);
  const sizes = [[{ width: 1512, height: 860 }, false], [{ width: 1728, height: 1000 }, false], [{ width: 1280, height: 650 }, false], [{ width: 1280, height: 600 }, true], [{ width: 390, height: 844 }, true]] as const;
  for (const [viewport, expected] of sizes) assert.equal(stacked(viewport), expected, `${viewport.width}x${viewport.height}`);
});
