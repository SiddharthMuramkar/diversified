# Adaptive pilot acceptance — #27 / #16, and the dynamic workspace of spec #41

Status: **local verification only; production and maintainer acceptance open**.
The intended learner boundary is the two existing Lesson routes, not a
prototype. Baseline tested 2026-12-07: `5fe55db` (includes #25 and #26).
Do not use these fixture results as evidence of learning or live AI.
**The live Tutor proof for spec #41 (#52) has not been run**: no
model-originated fold-in, replacement, fold-away or close question has been
observed. The checklist is in [Live Tutor](tutor-live.md#dynamic-widget-panes-and-saved-notes-spec-41).

## Reproduce local evidence

- `npm ci && npm run check && npm test && npm run build`: initial
  candidate passed typecheck and build; 337 tests passed, 1 opt-in skipped.
- Run the opt-in retrieval test in a disposable empty loopback Postgres 17 /
  pgvector database. This command uses fixture-only credentials and never the
  production database:

  ```sh
  docker run --rm -d --name diversify-issue27-fixture \
    -e POSTGRES_USER=fixture -e POSTGRES_PASSWORD=fixture-only \
    -e POSTGRES_DB=diversify_issue22 -p 127.0.0.1:35427:5432 pgvector/pgvector:pg17
  # Wait for pg_isready in the disposable container before testing.
  TUTOR_RETRIEVAL_TEST_DATABASE_URL=postgres://fixture:fixture-only@127.0.0.1:35427/diversify_issue22 \
    npx tsx --test test/tutor-retrieval-postgres.test.ts
  docker stop diversify-issue27-fixture
  ```

  Passed SQL integration including atomic seed rollback and eligible passages.
  Revision `pilot-lessons-2026-12-07.1`. Fixture embeddings: L1 6/6
  required passages and 6/6 abstentions; L2 7/7 required passages across
  6 supported cases and 5/5 abstentions in both keyword-only and hybrid modes.
  This does not evaluate real provider embeddings.
- Start an isolated loopback build with no production credentials. For
  sign-in rendering, set non-secret dummy sign-in configuration at
  **build and start** (variables described in [sign-in](workos-auth.md)).
  Do not follow provider buttons with dummy values.
  `npm run start -- --hostname 127.0.0.1 --port 3427`.
  Actual unauthenticated POST returned 401/sign_in_required, no-store.
  With the dummy build, run `node scripts/smoke-auth.mjs http://localhost:3427`
  and the alias check `node scripts/smoke-auth.mjs http://127.0.0.1:3427 http://localhost:3427`;
  this is not a hosted auth round trip.
- With Playwright and Chromium in the caller's environment, run
  `node scripts/smoke-pilot-coaching.mjs http://127.0.0.1:3427`.
  Passed both routes using only intercepted Tutor API: failed coaching
  (401, 429, retrieval and provider 503, incomplete 502), original question
  retry, prior credit, replacement, reload, wrong reason and completion.
  This is controlled assessment behavior, not independent human transfer.
- `node scripts/smoke-pilot-workbench.mjs http://127.0.0.1:3427` exercises
  both actual routes, both themes, both desktop splitters (pointer, keys,
  limits and reset), narrow/short stacked order and jump links. Initial run
  caught a narrow header overflow (document wider than viewport), addressed
  by wrapping the Widget header actions rather than clipping them. Retest
  passed all four route/theme combinations and coaching smoke again.
- Focused suite checks arithmetic, quota gating, provider/retrieval failures,
  incomplete and invalid Widget outputs, prepared and composed lifecycle,
  annotation clearing and preservation of inputs, conversation and pins.
  These are synthetic dependency/interaction checks; complete same-build
  browser fault and Widget walkthrough remains necessary.

## Dynamic pilot workspace (spec #41): local evidence

The Lesson workspace of both pilot Lessons is the Tutor beside one or two
Widget panes that the Tutor opens, replaces and folds away, with Saved notes
and a compact Lesson bar. Everything here ran against synthetic (fixture)
Tutor replies, intercepted in the browser: no account, quota or provider call,
and no live evidence.

Run the browser matrix with one command against a local production build:

```sh
npm ci && npm run check && npm test && npm run build
npm install --no-save playwright@1.65.2   # not in package.json; npm ci removes it again
npx playwright install chromium           # once per machine, if Playwright's Chromium is missing
npm run start -- --hostname 127.0.0.1 --port 3452
node scripts/smoke-pilot-matrix.mjs http://127.0.0.1:3452 --out pilot-matrix.md
```

- It runs the nine `scripts/smoke-pilot-*.mjs` scripts in 20 cells: 1512 × 860,
  1728 × 1000 and 1280 × 650 side by side, 1280 × 600 and 390 × 844 stacked,
  each in both themes, with and without reduced motion. That is 180 runs, four
  at a time (`--jobs`); it exits 1 if any run fails and prints a table, and
  `--out` also writes the table and each failure's excerpt as Markdown.
- Narrow it with `--scripts`, `--viewports`, `--themes` and `--motions`
  (comma-separated); `--list` prints the plan. One script in one cell:
  `node scripts/smoke-pilot-motion.mjs http://127.0.0.1:3452 --viewport 1512x860 --theme light --motion reduce`.
  Without flags each script keeps its own defaults.
- Safari's engine and Firefox: `npx playwright install webkit firefox`, then
  add `--browsers webkit,firefox`. Chromium is the default.

What the matrix asserts in every cell:

| Spec #41 check | Script |
| --- | --- |
| Header of about 90px or less: on laptop sizes the panes start at 90px and the Lesson bar is one `2.75rem` row; narrower, the bar wraps without overflow | `lesson-bar`, `workbench` |
| A fold-in grows out of its marker, a replacement out of its own, and a fold-away folds back into "Folded away" (side by side). Stacked, a pane below the window neither grows nor folds: it scales and fades where it is and the page does not scroll. Reduced motion: a crossfade of 150ms or less with no movement. Without View Transitions, the CSS fallback | `motion`, `workbench` |
| No focus movement and the unsent draft kept, plus the polite announcement | `widget-requests`, `fold-away`, `motion` |
| Offers (accept, decline, late reply, a late open after the learner closed its pane) and close questions ("Close it", "Keep it", late question) | `widget-requests`, `fold-away`, `lesson1-composed` |
| Undo beside the marker of an automatic fold-away (by keyboard) and replace: the pane comes back as the learner had it, focus stays on the line that replaces the button | `fold-away` |
| Pin to note to bottom pane, suggest-pin (staying in sight while its pane scrolls), the Saved notes panel, notes surviving a reload, 50-note limit, two tabs (including two pinning at the same moment) | `saved-notes`, `saved-notes-panel` |
| A reply that lands is brought into view in the Tutor pane, unless the learner scrolled up to read | `fold-away` |
| Working dividers: keyboard, pointer drag, Enter and double-click reset, at every side-by-side size | `workbench` |
| Widgets fill their pane; no sideways scroll; quiet `2.75rem` pane chrome | `workbench` |
| A failed Tutor turn leaves every pane and note untouched: 401, 429, two 503s, two 502s, a "completed" reply without an answer and a network failure, each carrying a workspace request; focus and draft kept; the retry resends the same question and pane summary | `widget-requests` |
| Lesson 1 Composed Widgets with reviewed Trent figures | `lesson1-composed` |
| Final assessment coaching failures, retry and reload | `coaching` |

Observed on 2026-12-07 at commit `b05b9a7` (headless Chromium 159 through Playwright 1.65.2,
`next start`, fixture Tutor): **180 runs, 180 passed**, in about four
minutes. To show the matrix fails when something is wrong, three breaks were
built and run, then restored: a `3.25rem` Lesson bar failed 28 runs (the
Lesson bar and workbench scripts in every laptop cell, and the Lesson bar at
1280 × 600: "the panes start 98px down, over the 90px header budget"); a
Tutor failure that applied its workspace request failed `widget-requests` in
all 20 cells ("401 sign_in_required: every pane and note is untouched"); and a
`300ms` reduced-motion crossfade failed `motion` in all 10 reduced-motion
cells.

A walkthrough by hand with the fixture Tutor (both Lessons at 1512 × 860
dark; Lesson 1 at 1728 × 1000 light and 390 × 844 light; Lesson 2 at
1280 × 650 light with reduced motion) went through a fold-in, a replacement,
an annotation (Lesson 1), a pin, a pin suggestion, a close question answered
"Keep it" then "Close it", an automatic fold-away, Saved notes (a line, "Open
beside", a delete) and a reload. Each behaved as the scripts assert, with no
console errors. Seen on screen and not checked by any script:

- A reply was not scrolled into view when it landed, so side by side its
  marker sat at the foot of the Tutor pane and a close question's "Close it" /
  "Keep it" stayed below the composer. Since the review fixes, a reply that
  lands brings the start of its message (and its close question, when it
  fits) into view inside the Tutor pane, unless the learner scrolled up to
  read earlier messages; `fold-away` checks both.
- A pin suggestion or an offer showed at the top of its pane and went out of
  sight when the learner had scrolled that pane. Since the review fixes, a
  pane's messages stay at the top of the pane while it scrolls (stacked, just
  under the site bar while the pane is in view); `saved-notes` checks it.
- At 1280 × 650 with two panes, each pane shows about 220px under its title
  bar, so neither Widget's key figure is in view without scrolling the pane
  (as #42 and #50 found).
- Pressing "Ask Tutor" disabled it while the Tutor answered, so focus on it
  fell to the page (this predated spec #41). Since the review fixes it is
  `aria-disabled` and keeps focus; `widget-requests` checks it by keyboard.

Not run here: Safari (WebKit cannot start on this machine) and Firefox (not
installed), a real Mac display, a screen reader (announcements are asserted
as text), forced colours (checked by earlier tickets, not in the matrix), and
the live Tutor.

## Production acceptance — execute in order

1. **Prepare:** maintainer configures provider key and project spending
   controls securely, WorkOS Production callbacks, and VPS mutual TLS/roles.
   Apply required migration and run the real seed procedure in
   [VPS database operations](tutor-postgres-vps.md). Run both real held-out
   comparisons documented in [Live Tutor](tutor-live.md) (including
   `--lesson2`); verify active revision and inspect mismatches. Never activate
   fixture embeddings in production. Manually deploy the exact reviewed
   candidate to the canonical origin; record its commit and deployment ID.
2. **Public and auth:** fresh browser at
   `/topics/numbers-and-stats`. Open `company-accounts` first and
   `when-a-sale-counts` second. On each, read signed out, operate a Widget,
   start the Final assessment without Checkpoints, independently earn one
   outcome with the named DMart filing. Sign in from the Tutor's
   **Sign in to send** (email code, then a provider); verify you stay on the
   Lesson with its credit, and the kept question sends. Use disposable test session expiry as
   documented in [WorkOS](workos-auth.md) (do not delete the cookie as a
   substitute for expiry). Verify missing and expired sessions gate retrieval
   and paid work, and sign-out in place retains public access.
3. **L1 live:** ask all three prompts in the spec (inventory at 31 March,
   inventory as a date rather than period, cash falling with positive profit).
   Open official Trent PDF pp. 213 and 215; independently compare units,
   scope, dates, each balance equation, inventory, profit/revenue, and both
   exact cash bridges, including 2025 acquisition cash. Ask for a reframe,
   wrong issuer/year/scope/unit, particular receipt date and off-topic
   recommendation. Verify relevant evidence and abstention. Request a
   prepared Widget and exact statement callout; verify that switching away
   clears it without moving focus or the Pinned view.
4. **L1 transfer:** request coaching on remaining outcome, verify coached
   item becomes practice, solve a comparable replacement unaided using the
   real DMart filing. Intentionally try a wrong reason and retry without
   penalty; reload midway preserves eligibility and prior credit, starts
   fresh chat. Complete, sign out, advance via catalogue.
5. **L2 live and transfer:** ask both prompts in the spec (customer pays first,
   supplier paid first). Independently inspect consolidated Trent policy
   PDF p. 217, balance notes p. 225, cost note p. 228, P&L p. 213.
   Check reported vs derived vs hypothetical, crore vs rupees, distinct
   payment/cost timing and no inferred individual receipt. Request composition
   combining event ordering, timeline and receivable readout; accept and
   use it. Run all three reviewed ₹100 cases from #16; pin one (a Pinned view in Saved notes) and vary live
   inputs. Repeat mismatched/unsupported/off-topic questions and L1's
   independent/coached transfer protocol using L2's named DMart filing.
6. **Both workbenches:** ask same request after input edit; confirm no reset.
   Edit and dismiss during delayed reply; retry/reopen, decline/accept new
   offer, verify exact callouts and stale annotations, frozen Pinned views,
   no unsolicited focus shift, and both splitters in both themes/viewport
   modes. Use isolated same-build faults only: retrieval outage, provider
   failure, incomplete output, invalid binding, first-load and update
   failure, failed coaching and quota exhaustion. Verify explicit status,
   same-message retry, no partial answer/credit changes, preserved confirmed
   conversation, draft, edits, every Widget pane, Saved notes and public
   learning.
7. **Dynamic workspace (spec #41):** in each Lesson, run the live checks in
   [Live Tutor](tutor-live.md#dynamic-widget-panes-and-saved-notes-spec-41):
   a fold-in growing out of its marker, a replacement (or an offer over a
   changed Widget), a fold-away and a close question answered with "Keep it"
   and "Close it", "Undo" beside an automatic replace or fold-away, pin to Saved notes, the Saved notes panel ("Open beside",
   edit a line, delete), then reload: notes stay, panes return to the opening
   pane, the conversation starts fresh. Repeat the local browser matrix in
   Safari and Firefox on the Mac (`--browsers webkit,firefox`).
8. **Evidence:** one real completed production turn per Lesson minimum.
   Correlate redacted server `tutor_turn` events (turn ID, active revision,
   passages sent, real response ID, completed status, actual model, requested
   effort, `workspaceValidation` and the validated `workspaceRequest` naming
   the action and pane) with client `tutor_widget` events (the same turn ID,
   action, pane and outcome: `displayed`, `offered`, `asked`, `folded`,
   `ignored`; then the learner's `accepted`, `declined`, `interaction`, `undone`) for
   model-originated requests across both Lessons, including at least one
   fold-in per Lesson and one fold-away or close question. Never use fixtures
   for this requirement. Record case ID, commit/deployment, date, device
   class, outcome, cited passage IDs and source support verdict, correlated
   evidence, discrepancy, revision and retest result, as a comment on #52 for
   spec #41. Omit exact wording, raw chats, full passages/output/prompt
   bodies, renderer payloads, private study material, answer keys, personal
   data and credentials.
9. **Acceptance gate:** maintainer genuinely completes both Lessons in
   sequence, records actual discrepancies in learning, evidence, arithmetic
   or interaction, revises the pilot and reruns the affected checks. Keep
   #27 and #16 open until this occurs, and #52 until its live evidence is
   recorded. Neither deployment nor an agent-driven script can establish
   this gate.

Source links and reviewed calculations are in #16 and
[the filing research](research/pilot-sources.md). The production proof should
independently read the linked official filings, not merely repeat the source
notes or the fixture expectations. No provider or production DB calls,
credential probing, authentication round trip, or deployment were performed
in this verification.
