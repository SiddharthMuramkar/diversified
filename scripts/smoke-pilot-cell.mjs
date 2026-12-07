// One cell of the pilot browser matrix (spec #41, #52): the viewport, theme and motion
// setting a smoke script runs in. Every `scripts/smoke-pilot-*.mjs` script accepts
//
//   node scripts/smoke-pilot-<topic>.mjs <origin> [--viewport 1512x860] [--theme dark|light] [--motion no-preference|reduce] [--browser chromium|webkit|firefox]
//
// Without flags a script keeps its own defaults (Chromium). `scripts/smoke-pilot-matrix.mjs`
// runs every script in every cell. Playwright stays a caller-installed tool, as before.

/** The laptop sizes the pilot is designed for (side by side), then the stacked layout. */
export const VIEWPORTS = [
  {width: 1512, height: 860},
  {width: 1728, height: 1000},
  {width: 1280, height: 650},
  {width: 1280, height: 600},
  {width: 390, height: 844},
];
export const THEMES = ['dark', 'light'];
export const MOTIONS = ['no-preference', 'reduce'];
/** Playwright's engines: Chromium (the default), WebKit for Safari, and Firefox. */
export const BROWSERS = ['chromium', 'webkit', 'firefox'];

export const sizeName = ({width, height}) => `${width}x${height}`;

/** Below `(min-width: 56rem) and (min-height: 40rem)` the panes stack (app/pilot-workbench.module.css). */
export const stacked = ({width, height}) => width < 56 * 16 || height < 40 * 16;

const USAGE = 'flags: --viewport <width>x<height> --theme dark|light --motion no-preference|reduce --browser chromium|webkit|firefox';

/** The cell named by the flags after a script's origin; a field is null when its flag is absent. */
export function parseCell(args) {
  const cell = {viewport: null, theme: null, motion: null, browser: null};
  for (let index = 0; index < args.length; index += 2) {
    const [flag, value] = [args[index], args[index + 1]];
    if (value === undefined) throw new Error(`${flag} needs a value; ${USAGE}`);
    if (flag === '--viewport') {
      const size = /^(\d+)x(\d+)$/.exec(value);
      if (!size) throw new Error(`Unknown viewport "${value}"; ${USAGE}`);
      cell.viewport = {width: Number(size[1]), height: Number(size[2])};
    } else if (flag === '--theme') {
      if (!THEMES.includes(value)) throw new Error(`Unknown theme "${value}"; ${USAGE}`);
      cell.theme = value;
    } else if (flag === '--motion') {
      if (!MOTIONS.includes(value)) throw new Error(`Unknown motion setting "${value}"; ${USAGE}`);
      cell.motion = value;
    } else if (flag === '--browser') {
      if (!BROWSERS.includes(value)) throw new Error(`Unknown browser "${value}"; ${USAGE}`);
      cell.browser = value;
    } else {
      throw new Error(`Unknown flag "${flag}"; ${USAGE}`);
    }
  }
  return cell;
}

/** The flags that name a cell, as the matrix passes them to a script. */
export const cellArgs = ({viewport, theme, motion, browser}) => [
  ...(viewport ? ['--viewport', sizeName(viewport)] : []),
  ...(theme ? ['--theme', theme] : []),
  ...(motion ? ['--motion', motion] : []),
  ...(browser && browser !== 'chromium' ? ['--browser', browser] : []),
];

/** The cell this script was started in: the flags after `node <script> <origin>`. */
export const cellFromArgv = (argv = process.argv) => parseCell(argv.slice(3));

/** The cell's name in logs: only the parts it sets. */
export const cellName = (cell) => [cell.viewport && sizeName(cell.viewport), cell.theme, cell.motion, cell.browser !== 'chromium' && cell.browser].filter(Boolean).join(' ') || 'script defaults';

/** Launches the cell's browser, headless; Chromium unless the cell names another. */
export async function launchBrowser(cell) {
  const playwright = await import('playwright');
  return playwright[cell.browser ?? 'chromium'].launch({headless: true});
}

/** Context options for this run: the cell's viewport and motion setting over the script's own defaults. */
export function contextOptions(cell, defaults = {}) {
  return {
    ...defaults,
    ...(cell.viewport ? {viewport: cell.viewport} : {}),
    ...(cell.motion ? {reducedMotion: cell.motion} : {}),
  };
}

/** The theme a run uses: the cell's, else the script's default, else none (the page stays dark). */
export const themeOf = (cell, fallback = null) => cell.theme ?? fallback;

/** A browser context in the cell. The theme is stored before any page script runs, as a visitor's choice is. */
export async function cellContext(browser, cell, {theme, ...defaults} = {}) {
  const context = await browser.newContext(contextOptions(cell, defaults));
  const chosen = themeOf(cell, theme);
  if (chosen) await context.addInitScript((value) => localStorage.setItem('diversify-theme', value), chosen);
  return context;
}

/** The page really is in the cell: its size, its theme and its motion preference. Throws if not. */
export async function assertCell(page, cell, {theme = cell.theme} = {}) {
  const seen = await page.evaluate(() => ({
    width: innerWidth,
    height: innerHeight,
    theme: document.documentElement.dataset.theme,
    reduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
  }));
  const wrong = [];
  if (cell.viewport && (seen.width !== cell.viewport.width || seen.height !== cell.viewport.height)) wrong.push(`the window is ${seen.width}x${seen.height}`);
  if (theme && seen.theme !== theme) wrong.push(`the theme is ${seen.theme}`);
  if (cell.motion && seen.reduce !== (cell.motion === 'reduce')) wrong.push(`prefers-reduced-motion is ${seen.reduce ? 'reduce' : 'no-preference'}`);
  if (wrong.length) throw new Error(`Not in the cell ${cellName(cell)}: ${wrong.join(', ')}`);
}

/** A page whose Tutor replies are scripted, with every `tutor_widget` record it writes.
 * Reply n (turn ID `fixture-n`) answers "Synthetic teaching reply n" and follows `turns[n-1]`:
 * `request` is its workspace request; `held` holds it until `released()` (or every reply
 * when `holdAll`); `failure: [status, body status]` fails it, still carrying `request`;
 * `abort` drops the connection. `sent` holds every request body, in order. */
export async function scriptedTutorPage(context, turns = [], {holdAll = false} = {}) {
  const page = await context.newPage();
  const sent = [];
  const records = [];
  const held = [];
  page.on('console', async (message) => {
    if (!message.text().startsWith('tutor_widget')) return;
    records.push(await message.args()[1].jsonValue());
  });
  await page.route('**/api/tutor', async (route) => {
    const id = sent.push(route.request().postDataJSON());
    const turn = turns[id - 1] ?? {};
    if (turn.held || holdAll) await new Promise((resolve) => held.push(resolve));
    if (turn.abort) return route.abort('connectionreset');
    const request = turn.request ? {workspaceRequest: JSON.parse(JSON.stringify(turn.request))} : {};
    if (turn.failure) return route.fulfill({status: turn.failure[0], json: {status: turn.failure[1], citations: [], evidence: {turnId: 'fixture-' + id}, ...request}});
    await route.fulfill({json: {status: 'completed', answer: 'Synthetic teaching reply ' + id, citations: [], evidence: {turnId: 'fixture-' + id}, ...request}});
  });
  const textbox = page.getByRole('textbox', {name: 'Ask the Tutor about this Lesson'});
  return {
    page, sent, records, textbox,
    /** Send a question from the composer. */
    ask: async (question) => {
      await textbox.fill(question);
      await page.getByRole('button', {name: 'Ask Tutor', exact: true}).click();
    },
    /** Wait for a `tutor_widget` record of `turnId` with these fields; they arrive asynchronously. */
    recorded: async (turnId, fields) => {
      const matches = () => records.some((record) => record.turnId === turnId && Object.entries(fields).every(([key, value]) => record[key] === value));
      for (let tries = 0; tries < 80 && !matches(); tries++) await new Promise((resolve) => setTimeout(resolve, 25));
      if (!matches()) throw new Error(`No tutor_widget record for ${turnId} with ${JSON.stringify(fields)}`);
    },
    /** Wait until a reply is held, then let the oldest land. */
    released: async () => {
      while (held.length === 0) await new Promise((resolve) => setTimeout(resolve, 20));
      held.shift()();
    },
    /** How many replies are held now. */
    holding: () => held.length,
  };
}
