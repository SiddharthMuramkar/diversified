// The pilot browser matrix (spec #41, #52): every pilot smoke script at every viewport,
// theme and motion setting, against one running server. Fails if any run fails.
//
//   npm run build && npm run start -- --hostname 127.0.0.1 --port <port>
//   node scripts/smoke-pilot-matrix.mjs http://127.0.0.1:<port>
//
// Options (comma-separated lists narrow the matrix):
//   --scripts workbench,motion   topics from scripts/smoke-pilot-<topic>.mjs, or paths to scripts
//   --viewports 1512x860,390x844 --themes dark,light --motions no-preference,reduce
//   --browsers chromium,webkit,firefox   Chromium only by default; the others need
//                                 `npx playwright install webkit firefox` first
//   --jobs 4                     runs at once (each launches its own Chromium)
//   --out <file.md>              also write the results table and failures as Markdown
//   --list                       print the planned runs and exit
//
// Needs Playwright and its Chromium in the caller's environment, like each script it
// runs (see docs/pilot-production-walkthrough.md). Each script also runs on its own:
// `node scripts/smoke-pilot-<topic>.mjs <origin> --viewport 1512x860 --theme light --motion reduce`.
import {execFile, execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {basename, join, resolve} from 'node:path';
import {MOTIONS, THEMES, VIEWPORTS, cellArgs, cellName, parseCell, sizeName} from './smoke-pilot-cell.mjs';

/** The pilot smoke scripts, by the topic in their file name. */
export const SCRIPTS = ['coaching', 'fold-away', 'lesson-bar', 'lesson1-composed', 'motion', 'saved-notes', 'saved-notes-panel', 'widget-requests', 'workbench'];
const RUN_TIMEOUT_MS = 5 * 60_000;
const OUTPUT_TAIL_LINES = 30;
const USAGE = 'Usage: node scripts/smoke-pilot-matrix.mjs http://127.0.0.1:<port> [--scripts a,b] [--viewports WxH,…] [--themes …] [--motions …] [--browsers …] [--jobs N] [--out file.md] [--list]';

function fail(message) {
  console.error(`${message}\n${USAGE}`);
  process.exit(2);
}

function options(args) {
  const chosen = {scripts: SCRIPTS, viewports: VIEWPORTS, themes: THEMES, motions: MOTIONS, browsers: ['chromium'], jobs: 4, out: null, list: false};
  for (let index = 0; index < args.length; index++) {
    const flag = args[index];
    if (flag === '--list') { chosen.list = true; continue; }
    const value = args[++index];
    if (value === undefined) fail(`${flag} needs a value.`);
    const items = value.split(',').filter(Boolean);
    if (flag === '--scripts') chosen.scripts = items;
    else if (flag === '--viewports') chosen.viewports = items.map((item) => parseCell(['--viewport', item]).viewport);
    else if (flag === '--themes') chosen.themes = items.map((item) => parseCell(['--theme', item]).theme);
    else if (flag === '--motions') chosen.motions = items.map((item) => parseCell(['--motion', item]).motion);
    else if (flag === '--browsers') chosen.browsers = items.map((item) => parseCell(['--browser', item]).browser);
    else if (flag === '--jobs') chosen.jobs = Math.max(1, Number.parseInt(value, 10) || 1);
    else if (flag === '--out') chosen.out = resolve(value);
    else fail(`Unknown option ${flag}.`);
  }
  return chosen;
}

/** A topic names one of the pilot scripts; anything ending in .mjs is a path to a script. */
const scriptFor = (name) => name.endsWith('.mjs')
  ? {label: basename(name, '.mjs'), path: resolve(name)}
  : SCRIPTS.includes(name) ? {label: name, path: join(import.meta.dirname, `smoke-pilot-${name}.mjs`)} : fail(`Unknown script ${name}.`);

const [origin, ...args] = process.argv.slice(2);
if (!origin || origin.startsWith('--')) fail('Give the origin of a running local build first.');
const base = (() => { try { return new URL(origin); } catch { return fail(`Not a URL: ${origin}`); } })();
if (!['localhost', '127.0.0.1'].includes(base.hostname)) fail('Use an isolated loopback origin (localhost or 127.0.0.1).');
let chosen;
try { chosen = options(args); } catch (error) { fail(error.message); }

const cells = chosen.browsers.flatMap((browser) => chosen.viewports.flatMap((viewport) => chosen.themes.flatMap((theme) => chosen.motions.map((motion) => ({viewport, theme, motion, browser})))));
const scripts = chosen.scripts.map(scriptFor);
const runs = cells.flatMap((cell) => scripts.map((script) => ({cell, ...script, name: cellName(cell)})));

/** Exit once everything printed has reached the pipe: `process.exit` drops output a busy reader has not taken yet. */
async function exit(code) {
  await new Promise((flushed) => process.stdout.write('', flushed));
  process.exit(code);
}

if (chosen.list) {
  for (const run of runs) console.log(`run ${run.name} ${run.label}`);
  await exit(0);
}

try {
  await fetch(base, {redirect: 'manual'});
} catch {
  fail(`Nothing answers at ${base.origin}. Start a build there first.`);
}

/** Runs one script in its cell; resolves with how it went, never rejects. */
function runOne(run) {
  const started = Date.now();
  return new Promise((done) => {
    execFile(process.execPath, [run.path, base.origin, ...cellArgs(run.cell)], {timeout: RUN_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024}, (error, stdout, stderr) => {
      const output = `${stdout}${stderr}`.trimEnd();
      done({...run, passed: !error, seconds: (Date.now() - started) / 1000, output: error?.killed ? `${output}\nTimed out after ${RUN_TIMEOUT_MS / 1000}s.` : output});
    });
  });
}

/** The end of a failed run's output, led by its error line when a long diff pushed that out of the tail. */
function failureExcerpt(output) {
  const lines = output.split('\n');
  const tail = lines.slice(-OUTPUT_TAIL_LINES);
  const error = lines.find((line) => /\b\w*Error\b.*:/.test(line));
  return error && !tail.includes(error) ? [error.trim(), '…', ...tail] : tail;
}

const results = [];
let next = 0;
async function worker() {
  while (next < runs.length) {
    const result = await runOne(runs[next++]);
    results.push(result);
    console.log(`${result.passed ? 'PASS' : 'FAIL'}  ${result.name.padEnd(29)}  ${result.label.padEnd(18)}  ${result.seconds.toFixed(1)}s`);
    if (!result.passed) console.log(failureExcerpt(result.output).map((line) => `      ${line}`).join('\n'));
  }
}
const startedAt = new Date();
await Promise.all(Array.from({length: Math.min(chosen.jobs, runs.length)}, worker));

const failed = results.filter((result) => !result.passed);
const summary = `${results.length} runs: ${results.length - failed.length} passed, ${failed.length} failed`;
const table = [
  `| Browser | Viewport | Theme | Motion | ${scripts.map((script) => script.label).join(' | ')} |`,
  `| --- | --- | --- | --- | ${scripts.map(() => '---').join(' | ')} |`,
  ...cells.map((cell) => {
    const row = scripts.map((script) => {
      const result = results.find((each) => each.cell === cell && each.path === script.path);
      return result.passed ? 'pass' : '**FAIL**';
    });
    return `| ${cell.browser} | ${sizeName(cell.viewport)} | ${cell.theme} | ${cell.motion} | ${row.join(' | ')} |`;
  }),
].join('\n');
console.log(`\n${table}\n\n${summary}`);

if (chosen.out) {
  let commit = 'unknown';
  try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim(); } catch {}
  const failures = failed.map((result) => `### ${result.name} · ${result.label}\n\n\`\`\`\n${failureExcerpt(result.output).join('\n')}\n\`\`\``);
  writeFileSync(chosen.out, [
    `# Pilot browser matrix`,
    '',
    `Origin ${base.origin} · commit ${commit} · started ${startedAt.toISOString()} · ${chosen.jobs} at a time · Playwright, headless. Synthetic (fixture) Tutor replies only; not live Tutor evidence.`,
    '',
    table,
    '',
    summary,
    ...(failures.length ? ['', '## Failures', '', ...failures] : []),
    '',
  ].join('\n'));
}
await exit(failed.length ? 1 : 0);
