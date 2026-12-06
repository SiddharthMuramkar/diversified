# Live Tutor: first source-grounded turn

Lesson 1 (**What do a company's accounts tell you?**) answers supported
questions from reviewed Diversify notes about Trent's filing. Public reading,
Widgets and the Final assessment never need this setup.

## Run it locally

1. Start the pinned database and apply the migration:

   ```sh
   docker compose up -d db
   psql "$DATABASE_URL" -f db/migrations/0001_tutor_corpus.sql
   ```

2. Set `DATABASE_URL`, `OPENAI_API_KEY` and the WorkOS variables from
   [`.env.example`](../.env.example) and [WorkOS setup](workos-auth.md).
   Provider project spending limits remain the backstop for the app quotas.
3. Seed the approved corpus (full 3,072-dimensional embeddings; activation is
   atomic, so a failed seed leaves the previous revision live):

   ```sh
   npm run seed:tutor
   ```

4. Sign in on Lesson 1 and ask: *What stock did Trent hold on 31 March?*

## Evidence for a genuine turn

Each turn logs one redacted JSON line (`event: "tutor_turn"`): turn ID, active
revision, passage IDs actually sent, provider response ID and status, actual
model and requested effort. Raw chat, personal data, secrets, full passages,
answer keys and renderer payloads are never logged. A claim of live execution
needs a real provider response ID with `completed` status from the deployed
route — local fixtures cannot supply it.
