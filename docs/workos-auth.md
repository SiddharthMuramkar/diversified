# Tutor sign-in with WorkOS AuthKit

The first two Numbers and stats Lessons stay public. Signing in is only for the
live Tutor, which is available in Lesson 1 when the
[database and provider are configured](tutor-live.md). Sign-in and sign-out
return to the same Lesson on the same origin, so the versioned Final assessment
progress saved in browser storage stays available. When storage is blocked,
progress only lasts until you leave the page. An account does not store or sync
that progress; the live Tutor conversation starts fresh when the Lesson reloads.

## Configuration

Use the **Staging** environment in WorkOS for localhost and its separate
**Production** environment for the production host. In each environment's
AuthKit Redirects settings, register the corresponding URLs exactly:

| Setting | Staging (local development) | Production |
| --- | --- | --- |
| Sign-in callback | `http://localhost:3000/auth/callback` | `https://learn.value-it.xyz/auth/callback` |
| Sign-out URI · Lesson 1 | `http://localhost:3000/topics/numbers-and-stats/company-accounts` | `https://learn.value-it.xyz/topics/numbers-and-stats/company-accounts` |
| Sign-out URI · Lesson 2 | `http://localhost:3000/topics/numbers-and-stats/when-a-sale-counts` | `https://learn.value-it.xyz/topics/numbers-and-stats/when-a-sale-counts` |

WorkOS also requires a Sign-out URI to be marked as default. You can keep the
current default: the app explicitly supplies one of the two Lesson URIs above.
For dashboard-initiated flows, use `https://learn.value-it.xyz/auth/sign-in`
as the Production Initiate login URI.

Use the same origin to start and finish the flow. Locally, browse on
`http://localhost:3000`, not `http://127.0.0.1:3000`. On Vercel, configure auth
only for the stable origin you register; do not reuse production settings on
generated Preview URLs or wildcard callbacks. Other host aliases still serve
public Lessons. The **Sign in to the Tutor** link in the header and mobile menu
starts sign-in on the configured origin. Progress saved on an alias stays on
that alias and is not available on the configured origin. If a dedicated hosted
Preview needs auth, register its exact HTTPS URLs in Staging and use Staging credentials.

Set these variables in the ignored `.env.local` for local testing, or the
Vercel `diversified` project's Production environment variables for production:

| Variable | Value |
| --- | --- |
| `WORKOS_CLIENT_ID` | Client ID from the matching WorkOS environment |
| `WORKOS_COOKIE_PASSWORD` | Independent random secret for this environment, at least 32 characters. Generate one with `openssl rand -base64 32`. |
| `NEXT_PUBLIC_WORKOS_REDIRECT_URI` | Exact registered sign-in callback from the table |
| `WORKOS_API_KEY` | Leave unset for this sign-in-only slice (the SDK uses PKCE). If configured, use a server-only key from the matching environment. |

Never put the cookie password or an API key into a public variable, a commit,
or a test report. Restart local development or redeploy after changing the
variables. With no AuthKit configuration, public learning still works.
See the [WorkOS AuthKit Next.js SDK docs](https://workos.com/docs/sdks/authkit-nextjs)
for the SDK's environment variables and Sign-out URI behavior.

## Verify on the intended deployment

Deploy the commit containing the auth changes and test on the configured origin
with a test learner account. Repeat the round trip from **each** pilot Lesson.

On the homepage, find **Sign in to the Tutor** in the desktop header and under
**Home** in the mobile menu. Both should open hosted AuthKit and, after sign-in,
open **Company accounts**. On either pilot Lesson the same link returns to that
Lesson instead.

To check both links and return targets in the server-rendered HTML, run
`node scripts/smoke-tutor-sign-in.mjs https://learn.value-it.xyz`. When checking
an alias, pass its origin first and the configured canonical origin second.

1. In a fresh browser profile, open the Lesson from the public catalogue.
   Confirm the sign-in invitation and use a Widget and Checkpoint without
   signing in. Record the progress you made.
2. Choose **Sign in**, complete hosted AuthKit, and verify the app returns to
   that exact Lesson, shows that you are signed in, and restores previously
   recorded progress. Confirm the live Tutor is still unavailable.
3. Choose **Sign out** and verify the browser returns to the same Lesson, still
   with the same progress and public access. No other Lesson should start
   prompting for Tutor sign-in.
4. In the same browser, try opening
   `/auth/sign-in?returnTo=https%3A%2F%2Fexample.com` on the app. Complete the
   flow if prompted. It must return to the first pilot Lesson, not the supplied
   external origin. An arbitrary local nonpilot Lesson is also rejected.
5. Check `POST /api/tutor` in the browser's developer console from a Lesson:

   ```js
   const response = await fetch('/api/tutor', { method: 'POST' });
   console.log(response.status, await response.json());
   ```

   Without a session, expect `401` with `sign_in_required`. With a valid session
   but no live Tutor configuration (`DATABASE_URL`/`OPENAI_API_KEY` unset), expect
   `503` with `tutor_unavailable` and no Tutor reply. With the live Tutor
   configured and seeded (see [Live Tutor](tutor-live.md)), a supported Lesson 1
   question returns `completed` with filing citations. To check expiration,
   use a disposable test learner session, revoke only that session in WorkOS,
   and wait for the current access token to expire without clearing the browser
   cookie. Once neither the token nor refresh is valid, the POST returns `401`
   with `sign_in_required`. Reload the Lesson and verify signed-out public access
   and preserved progress.

Record the deployment commit, origin, Lessons exercised, and outcomes without
recording cookies, tokens, or learner details.
