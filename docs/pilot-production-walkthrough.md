# Adaptive pilot acceptance — #27 / #16

Status: **local verification only; production and maintainer acceptance open**.
The intended learner boundary is the two existing Lesson routes, not a
prototype. Baseline tested 2026-12-07: `5fe55db` (includes #25 and #26).
Do not use these fixture results as evidence of learning or live AI.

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
   clears it without moving focus or pin.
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
   use it. Run all three reviewed ₹100 cases from #16; pin one and vary live
   inputs. Repeat mismatched/unsupported/off-topic questions and L1's
   independent/coached transfer protocol using L2's named DMart filing.
6. **Both workbenches:** ask same request after input edit; confirm no reset.
   Edit and dismiss during delayed reply; retry/reopen, decline/accept new
   offer, verify exact callouts and stale annotations, fixed snapshots,
   no unsolicited focus shift, and both splitters in both themes/viewport
   modes. Use isolated same-build faults only: retrieval outage, provider
   failure, incomplete output, invalid binding, first-load and update
   failure, failed coaching and quota exhaustion. Verify explicit status,
   same-message retry, no partial answer/credit changes, preserved confirmed
   conversation, draft, edits, pin and public learning.
7. **Evidence:** one real completed production turn per Lesson minimum.
   Correlate redacted server `tutor_turn` events (turn ID, active revision,
   passages sent, real response ID, completed status, actual model, requested
   effort, Widget validation) with client `tutor_widget` events (reviewed
   request, display/offer, acceptance and interaction) for model-originated
   prepared and composed requests across both Lessons. Never use fixtures
   for this requirement. Record case ID, commit/deployment, date, device
   class, outcome, cited passage IDs and source support verdict, correlated
   evidence, discrepancy, revision and retest result. Omit exact wording,
   raw chats, full passages/output/prompt bodies, renderer payloads, private
   study material, answer keys, personal data and credentials.
8. **Acceptance gate:** maintainer genuinely completes both Lessons in
   sequence, records actual discrepancies in learning, evidence, arithmetic
   or interaction, revises the pilot and reruns the affected checks. Keep
   #27 and #16 open until this occurs. Neither deployment nor an agent-driven
   script can establish this gate.

Source links and reviewed calculations are in #16 and
[the filing research](research/pilot-sources.md). The production proof should
independently read the linked official filings, not merely repeat the source
notes or the fixture expectations. No provider or production DB calls,
credential probing, authentication round trip, or deployment were performed
in this verification.
