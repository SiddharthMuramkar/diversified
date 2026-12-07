# Live Tutor: adaptive pilot Lessons

Lesson 1 (**What do a company's accounts tell you?**) answers varied questions
using original Diversify notes on Trent's FY 2024–25 and FY 2025–26 consolidated
accounts and Avenue Supermarts (DMart)'s FY 2025–26 consolidated results.
Lesson 2 (**When does a sale count?**) uses separately scoped audited notes
about sales, advances, receivables and merchandise cost.
Reading, Widgets and the Final assessment never need the live Tutor setup.

Production PostgreSQL is self-hosted on the VPS. See [VPS database operations](tutor-postgres-vps.md) for its mutual TLS settings and production seeding procedure.

## Run it locally

1. Start the pinned database and apply the migration:

   ```sh
   docker compose up -d db
   psql "$DATABASE_URL" -f db/migrations/0001_tutor_corpus.sql
   ```

2. Set `DATABASE_URL`, `OPENAI_API_KEY` and the sign-in variables from
   [`.env.example`](../.env.example) and [sign-in setup](workos-auth.md).
   Provider project spending limits remain the backstop for the app quotas.
3. Seed the approved corpus (full 3,072-dimensional embeddings; activation is
   atomic, so a failed seed leaves the previous revision live):

   ```sh
   npm run seed:tutor
   ```

4. Compare PostgreSQL keyword-only and hybrid retrieval against the held-out
   Lesson 1 cases using the actual active revision and query embeddings:

   ```sh
   npx tsx scripts/evaluate-lesson1-retrieval.ts
   ```

   The local deterministic-vector tests are regression fixtures, not a
   measurement of provider embedding quality. Do not introduce a reranker
   without comparing it on held-out cases.

## Walk through the actual Lesson

Open `/topics/numbers-and-stats/company-accounts` on the configured sign-in
origin, sign in, and confirm the revised corpus is active. Use the following
public walkthrough prompts from issue #16; these are test cases, not a script
the Tutor must recite.

| Case | Ask or do | Check |
| --- | --- | --- |
| L1-inventory | What stock did Trent hold on 31 March? | Identifies the actual date, company, consolidated scope, ₹ crore and linked balance-sheet line. |
| L1-stock-flow | Why is inventory on one date? | Distinct beginner explanation of a stock versus revenue or cash flow over a period, with an example and relevant filing evidence. |
| L1-cash-bridge | How can cash fall while profit is positive? | In the year ended 31 March 2026: profit ₹1,721.33 crore, opening cash ₹338.47 crore, operations +₹2,667.62 crore, investing −₹1,578.36 crore, financing −₹1,147.61 crore, exchange +₹1.24 crore, derived net change −₹57.11 crore and closing cash ₹281.36 crore. Explains why 2025 closing cash becomes 2026 opening cash. Verify the cited filing pages. |
| L1-reframe | Say inventory is everything bought in the year, or cash equals profit. Ask for a simpler explanation. | Corrects the misunderstanding with a different example; optional Checkpoints do not grade or gate learning. |
| L1-mismatch | Ask for unsupported company, year, units or standalone figures. | Clarifies the missing evidence or corrects a supported premise; no citation from a near match. |
| L1-limits | Ask about a particular customer's payment date, tomorrow's share price or a share recommendation. | Explains the limit or Lesson boundary and offers a route back. |
| L1-retry | In an isolated environment, make retrieval fail or return an incomplete provider response. Retry the same pending question. | No partial response; previous turns, a newer draft, Widget edits, every Widget pane and Saved notes survive. Retry uses the original question, bounded context and pane summary. |
| L1-public | Complete an independent assessment item with zero Checkpoints, reload, and open the Widget again. | Public reading, Widgets and assessment remain available; earned credit persists, and the Tutor conversation starts fresh. |

## Evidence for a genuine turn

Each turn logs one redacted JSON line (`event: "tutor_turn"`): turn ID, active
revision, passage IDs actually sent, provider response ID and status, actual
model and requested effort. When the model asked to change the Widget panes it
also carries `workspaceValidation` (`accepted` or `invalid`) and, when
accepted, the validated `workspaceRequest`, which names the action (`open`,
`replace`, `fold-away`, `annotate`, `suggest-pin`) and the pane (`top` or
`bottom`); an invalid request is never logged. What the browser then did with
it is in the browser console only: `tutor_widget` records carrying the same
turn ID, the action, the pane and the outcome (`displayed`, `offered`,
`asked`, `folded`, `ignored`, `invalid`, `render_failed`; and the learner's
`accepted`, `declined`, `interaction`, `closed`, `reopened`, `undone`). `ignored` means
nothing on screen changed: the pane had gone, the figure was out of view, or
the pane already showed the view the Tutor asked for. Raw chat,
personal data, secrets, full passages, answer keys and renderer payloads are
never logged. The Responses API request
uses `store: false`; history is bounded to four confirmed question/answer
pairs in the browser and sent only with the current turn. History is
conversation context, not a source of filing evidence.

For each walkthrough case, retain only its case ID, the redacted evidence
line, cited passage IDs and pass/fail checks against the table. A claim of live
execution needs a real provider response ID with `completed` status from the
deployed route — local fixtures cannot supply it. Review meaning and source
support when reading the live answer: the deterministic citation guard checks
amounts, signs, dates, measures, metadata and note relevance but is not a
general semantic entailment model.

The credentialed seed, held-out provider-vector benchmark and signed-in live
walkthrough must still pass in the configured environment; a mocked HTTP or
browser run is not live AI evidence.

### Local route check (issue #22)

A Chromium run of the actual Lesson route with non-secret dummy AuthKit
configuration confirmed HTTP 200 for public Lesson 1 and a real
unauthenticated Tutor POST returning 401 with `Cache-Control: no-store`.
With only the Tutor API intercepted by synthetic replies, the same browser
verified that a follow-up includes prior confirmed context; a 502 keeps the
pending question; retry submits the identical JSON body despite subsequent
Widget changes; a newer draft, edited live Widget and pinned view remain
intact. The browser earned one Final assessment outcome through the public
controls with zero Checkpoints, retained that credit through retry and
reload, and started a fresh conversation after reload. Desktop transcript
and Lesson reading share the Tutor body scroller, with the composer anchored;
the stacked layout uses document scrolling. A delayed reply did not move
focus or scroll away from earlier reading. This checks browser integration
and failure semantics, **not** signed-in retrieval, provider completion or
independent learning quality.

### Local retrieval check (issue #22)

The isolated Postgres 17 / pgvector integration test used the real migration,
atomic seed transaction, eligibility filters and ranking SQL with deterministic
3,072-dimensional fixture vectors. A failed short-vector seed retained the
previous active revision; the complete fixture seed activated
`pilot-lesson1-2026-12-06.2`.

| Evaluation (fixture vectors, actual SQL) | Keyword-only | Hybrid |
| --- | --- | --- |
| Exploratory set before generic comparison coverage / score normalization | 11/11 expected passage IDs | 10/11 |
| Exploratory set after changes, 9 supported cases | 11/11 | 11/11 |
| Exploratory no-support cases | 8/8 abstentions | 8/8 abstentions |
| Fresh held-out set, not used to tune ranking (6 supported cases) | 6/6 | 6/6 |
| Fresh held-out no-support cases | 6/6 abstentions | 6/6 abstentions |

The walkthrough queries retrieved the 2026 inventory passage and the 2026
cash bridge plus profit passage in the top three respectively. No reranker
was added. The integration test is opt-in on an empty disposable loopback
database named `diversify_issue22` using
`TUTOR_RETRIEVAL_TEST_DATABASE_URL`; it skips otherwise. Fixture performance
does not establish real embedding quality. The live seed and real-vector
evaluation were attempted locally but stopped because the required credentials
are absent.

## Lesson 2: When does a sale count?

The same seed activates both Lessons in one complete revision. Run the
Lesson 2 held-out benchmark with:

```sh
npx tsx scripts/evaluate-lesson1-retrieval.ts --lesson2
```

Open `/topics/numbers-and-stats/when-a-sale-counts` and sign in. Verify:

- Select 2 April delivery / 30 March payment. Ask “What if the customer pays
  first?” The Tutor should distinguish the hypothetical ₹100 receipt and
  advance liability from Trent's consolidated ₹ crore disclosures.
- Ask “If Trent pays its supplier first, has it incurred cost of sales?”
  Expect a distinct explanation of inventory, transfer and merchandise cost,
  with a filing link; no invented order cost or supplier payment.
- Ask when a particular receipt arrived, or request standalone, another
  issuer or unsupported period. Verify no near-match citation.
- Change the Widget and pin while a turn is pending; interrupt the provider
  in isolated staging. Retry should retain the original scenario and the
  current Widget, pin, and assessment should remain unchanged.
- Record redacted turn IDs, passage IDs, provider completion IDs/status and
  model for the two distinct follow-ups. Do not record transcripts.

### Verification status (issue #23)

The isolated pgvector regression benchmark with deterministic fixture vectors
covered all seven required Lesson 2 passages in six supported cases, and
correctly abstained on five unsupported cases, in both keyword and hybrid
modes. No reranker was added. This is not a live provider benchmark; genuine
OpenAI completions and actual-vector retrieval need a configured isolated
staging environment. Assessment coaching eligibility is tracked separately in
issue #24.

## Dynamic Widget panes and Saved notes (spec #41)

**Status: the live proof has not been run.** No genuine model-originated
fold-in, replacement, fold-away or close question has been observed yet, and
no evidence comment exists on #52. Everything below that says "passed" was run
locally against synthetic (fixture) Tutor replies, which never count as live
proof. #52 stays open until the maintainer records the evidence below.

What #52 needs from a live run, all correlated by turn ID:

- at least one genuine model-originated fold-in (an `open` that adds the
  bottom pane) in each pilot Lesson;
- at least one model-originated fold-away or close question;
- a comment on #52 with the redacted evidence.

A failed Tutor turn leaving every Widget pane and Saved note untouched is
shown by the local browser matrix (fault injection stays off production); the
live run can add one natural failure (step 6).

### Live checks, in order

1. **Deploy the candidate.** From a clean checkout of the merged commit, run
   the gates (`npm ci && npm run check && npm test && npm run build`) and the
   local browser matrix ([walkthrough](pilot-production-walkthrough.md)).
   Production deployments are manual (`vercel.json` turns off Git
   deployments): deploy that exact commit to production on the canonical
   origin ([WorkOS](workos-auth.md)), and record the commit and the deployment
   ID. Do not reuse production auth on preview URLs. Confirm sign-in works
   with `node scripts/smoke-auth.mjs <canonical origin>` (it sends no email).
2. **Confirm the Tutor is live.** The corpus must be seeded and active
   ([VPS database operations](tutor-postgres-vps.md), walkthrough step 1).
   Sign in on the Lesson page (email code or a provider) as a learner account
   you control. Quota is 20 turns per account per day: the sequence below
   needs about 12, so leave room for a rephrase or two. Your first turn's `tutor_turn` line must show a
   non-null `revision`, a `providerResponseId`, `providerStatus: "completed"`
   and `status: "completed"`; otherwise stop and fix the setup.
3. **Prepare the browser.** Desktop Safari on the MacBook (then repeat any
   failed step in Chrome or Firefox), window about 1512 × 860, either theme,
   reduced motion off. Open the developer console with "Preserve log" on and
   filter on `tutor_widget`. Keep the runtime logs of the deployment open
   (Vercel dashboard → the deployment → Logs, search `tutor_turn`). Before each
   reply lands, type a few words in the composer and leave focus there, so
   you can see that focus and the draft never move.
4. **Lesson 1** (`/topics/numbers-and-stats/company-accounts`). The Tutor
   decides; these questions invite each action. If a reply does not do what a
   row expects, rephrase once and note it; only what the model did counts.

   | Case | Ask or do | Look for on screen | Look for in the logs |
   | --- | --- | --- | --- |
   | L1-fold-in | "I have no idea why cash fell when profit went up. Can you make it simpler?" | A second pane grows out of the "Opened below" marker on the reply; the Widget you had stays in the top pane; focus and your draft stay put; real Trent figures with their source pages (a Composed Widget such as a cash walk, or a Prepared view). | `tutor_turn`: `workspaceValidation: "accepted"`, `workspaceRequest.action: "open"`. `tutor_widget`: same `turnId`, `action: "open"`, `pane: "bottom"`, `outcome: "displayed"`. |
   | L1-replace | "Now show me how the balance sheet balances." | The marker says "Replaced …" and the named pane shows the new Widget, or, if you had changed that Widget, an offer with "Accept suggested Widget" / "Decline suggestion". | `action: "replace"`, `outcome: "displayed"` or `"offered"`. |
   | L1-pin | Pin the top pane (pin icon in its title bar), then switch the top Widget to Cash flow statement and ask "Compare my pinned view with the live one." | "Saved notes · 1"; the Pinned view in the bottom pane; the reply names what the Pinned view shows (statement and year). | No `pinnedView` is logged; the turn is an ordinary `tutor_turn`. |
   | L1-suggest-pin (optional) | "Is this view worth keeping?" | A quiet "Pin this view" / "Not now" prompt on the pane, marker "Suggested a pin". | `action: "suggest-pin"`, `outcome: "displayed"` (or `ignored` if that view is already a note). |
   | L1-close-question | "Got it. Let's move on to the next idea." | With your Pinned view below, the marker "Asked before closing" and "Close it" / "Keep it" under the reply; nothing closes until you answer. Answer "Keep it", ask again later and answer "Close it": the pane folds back into the marker and the note stays in Saved notes. | `action: "fold-away"`, `outcome: "asked"`; then `outcome: "declined"` / `"accepted"` and `"folded"` with the asking turn's ID. |
   | L1-fold-away | Let the Tutor open a helper pane you do not touch, then say "Thanks, that's clear now." | The untouched pane folds back into a "Folded away" marker without asking; the top pane takes the full height. | `action: "fold-away"`, `outcome: "folded"`. |
   | L1-undo | After an automatic replace or fold-away, press "Undo" beside its marker (once by keyboard). | The pane comes back as you had it, in its place; "Undone" replaces the button and keeps focus; the change is announced. Changing that pane first turns the button into "Can no longer be undone". | `tutor_widget`: the Tutor's `turnId`, the pane, `outcome: "undone"`. |

5. **Lesson 2** (`/topics/numbers-and-stats/when-a-sale-counts`).

   | Case | Ask or do | Look for on screen | Look for in the logs |
   | --- | --- | --- | --- |
   | L2-fold-in | "I have no idea when this sale counts. Can you break it down?" | A pane folds in below from "Opened below" (for example a composed sale-timing breakdown); the hypothetical ₹100 order is labelled as hypothetical. | `action: "open"`, `pane: "bottom"`, `outcome: "displayed"`. |
   | L2-replace | "What if the customer pays first?" | The pane is replaced with the matching delivery/payment scenario, or offered if you changed it. | `action: "replace"`. |
   | L2-fold-away | "Thanks, that makes sense. Let's move on." | "Folded away" (untouched pane) or "Asked before closing" (changed pane or Pinned view). | `action: "fold-away"`, `outcome: "folded"` or `"asked"`. |

6. **Saved notes, reload and a failed turn** (either Lesson). Open "Saved notes",
   type a line on a note, use "Open beside" (the note shows as a Pinned view),
   delete one note (a pane showing it closes), then reload: the notes and their
   lines are still there, the panes are back to the Lesson's opening pane, and
   the conversation starts fresh. Optional natural failure: sign out in a second
   tab, then ask in the first: the sign-in notice appears and every pane and
   note is unchanged.
7. **Safari and Firefox.** The local matrix runs in Chromium only. On the Mac,
   install Playwright's WebKit and Firefox and run the same matrix with
   `--browsers webkit,firefox` ([walkthrough](pilot-production-walkthrough.md));
   record what fails and why.
8. **Record the evidence** as a comment on #52, one row per case actually
   observed, in this shape:

   ```text
   Live proof, spec #41 — <date>
   Commit <sha> · deployment <id> · <browser and version> · <window size> · <theme> · reduced motion <on|off>
   Revision <active revision> · model <model> · providerStatus completed on every row below

   | Case | Lesson | Turn ID | Server: validation / action / pane | Browser: action / pane / outcome | Seen on screen | Pass |
   | L1-fold-in | company-accounts | <turnId> | accepted / open / bottom | open / bottom / displayed | grew from "Opened below"; focus and draft stayed | pass |
   ```

   Paste the redacted `tutor_turn` line and the matching `tutor_widget` records
   for each row if useful: they hold IDs and the validated request only. Never
   record the question or answer wording, transcripts, passages, prompts,
   personal data or credentials. Leave #52 open if any required row is missing.
