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
| L1-retry | In an isolated environment, make retrieval fail or return an incomplete provider response. Retry the same pending question. | No partial response; previous turns, a newer draft, Widget edits and pin survive. Retry uses the original question, bounded context and Widget snapshot. |
| L1-public | Complete an independent assessment item with zero Checkpoints, reload, and open the Widget again. | Public reading, Widgets and assessment remain available; earned credit persists, and the Tutor conversation starts fresh. |

## Evidence for a genuine turn

Each turn logs one redacted JSON line (`event: "tutor_turn"`): turn ID, active
revision, passage IDs actually sent, provider response ID and status, actual
model and requested effort. Raw chat, personal data, secrets, full passages,
answer keys and renderer payloads are never logged. The Responses API request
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
