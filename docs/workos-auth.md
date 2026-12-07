# Sign-in with WorkOS

Every page is public. An account is needed only to ask the live Tutor
([Live Tutor](tutor-live.md)). Learners sign in from **Sign in** in the header
or the small-screen menu, or from the Tutor's **Sign in to send**. They can use
a 6-digit code sent to their email or a supported provider once it is
enabled. There are no passwords.

Sign-in opens a dialog over the current page and never leaves the site, except
for a moment at Google, Apple, Microsoft or GitHub. The learner ends up on the
page they were on. With an email code, they never leave the page at all, so a
Tutor question they had typed sends as soon as they are signed in. Sign-out
also happens in place. Other open tabs update too.

Why the site draws its own screens instead of WorkOS's hosted page:
[ADR 0003](adr/0003-own-the-sign-in-experience-on-workos-apis.md). The code is
in `lib/auth/`. Only `lib/auth/workos.ts` calls WorkOS.

## Routes

| Route | What it does |
| --- | --- |
| `/sign-in` | Full-page sign-in. The dialog's no-JavaScript fallback, where a provider's cancel lands, and the WorkOS Initiate login URI. Not indexed. |
| `POST /auth/social` | Starts Google, Apple, Microsoft or GitHub sign-in at the provider |
| `GET /auth/callback` | Finishes a provider sign-in, then returns to the page the learner came from |
| `POST /auth/email/send` | Emails a 6-digit code |
| `POST /auth/email/verify` | Checks the code and signs in |
| `GET /auth/session` | Says who is signed in, refreshing the session when needed |
| `POST /auth/sign-out` | Revokes the session and clears the cookies |
| `GET /auth/sign-in` | Old entry point, redirects to `/sign-in` |

## Environment variables

Routine development, tests, and PRs do not need credentials. Set Production
variables on the Vercel `diversified` project only. For an authorized local
live test, inject Staging credentials into the test server's process; don't
store or sync an env file. Redeploy after changing variables in Vercel.

| Variable | Value |
| --- | --- |
| `WORKOS_CLIENT_ID` | Client ID from the matching WorkOS environment (Staging for local, Production for production) |
| `WORKOS_API_KEY` | Secret API key from the same environment. Server-only; on Vercel use **Secret**, scoped to Production. |
| `WORKOS_COOKIE_PASSWORD` | Independent random secret, at least 32 characters: `openssl rand -base64 32`. Rotating it signs everyone out. |
| `NEXT_PUBLIC_WORKOS_REDIRECT_URI` | `<origin>/auth/callback` for the one origin that runs sign-in, e.g. `http://localhost:3000/auth/callback` or `https://learn.value-it.xyz/auth/callback` |
| `AUTH_SOCIAL_PROVIDERS` | Comma-separated buttons to show, from `google,apple,microsoft,github`. Empty means email codes only. List a provider only once it works in WorkOS. |

Optional, read the same way the SDK reads them: `WORKOS_COOKIE_NAME`
(default `wos-session`), `WORKOS_COOKIE_DOMAIN`, `WORKOS_COOKIE_SAMESITE`.

Missing or invalid values turn sign-in off, not half on. The **Sign in**
control disappears, and every page, Widget and Final assessment still works.
Never put the API key or cookie password in a `NEXT_PUBLIC_` variable, a
commit or a report.

Only the origin in `NEXT_PUBLIC_WORKOS_REDIRECT_URI` runs sign-in. Other
hosts, such as Vercel's generated URLs, `127.0.0.1` or a tunnel name, stay
public: their `/sign-in` redirects to the configured origin. Locally, open
exactly `http://localhost:3000`. When the app runs on a remote machine,
forward its port to `localhost:3000` on your computer
(`ssh -N -L 127.0.0.1:3000:127.0.0.1:3000 user@host`) and browse
`http://localhost:3000`.

## WorkOS dashboard, per environment

Do this once in **Staging** (local) and once in **Production**.

1. **Redirects:** set the sign-in callback to exactly
   `http://localhost:3000/auth/callback` (Staging) or
   `https://learn.value-it.xyz/auth/callback` (Production). Sign-out URIs are
   no longer used. Set the **Initiate login URI** to `<origin>/sign-in`.
2. **Authentication methods:** turn on **Magic Auth** and **Email verification**,
   and turn off **Password**.
3. **Providers:** leave Production email-only by default. Enable each provider
   only after its own credentials are configured and verified. Staging can
   use WorkOS's demo credentials.
4. **Sessions:** set the inactivity timeout to 30 days, the maximum session
   length to 1 year, and keep the access token lifetime at 5 minutes.
5. **Branding:** set the name **Diversified**, the logo and icon from
   `assets/diversified-logo.png`, and the colors `#050e17` / `#93d6e3` for dark
   and `#eef3f7` / `#0c6077` for light. These appear in the code email.
6. **Radar** (Production): start in log-only mode.

## Provider credentials

Each provider needs an app of its own. Copy the **Redirect URI** that WorkOS
shows on that provider's settings page into the provider's console, then paste
the provider's ID and secret back into WorkOS. Add the provider to
`AUTH_SOCIAL_PROVIDERS` and redeploy only once a test sign-in works.

| Provider | What to create | Notes |
| --- | --- | --- |
| Google | A Google Cloud OAuth client of type **Web application**, plus an OAuth consent screen named **Diversified** | Publish the consent screen to Production. Brand verification needs a privacy policy and terms URL. |
| Apple | An Apple Developer Program membership ($99 per year), then a **Services ID**, a **Sign in with Apple** key (`.p8`), your Team ID and the Key ID | To reach learners who hide their email, register WorkOS's email sending domain under **Sign in with Apple for Email Communication**. |
| Microsoft | A Microsoft Entra app registration for **Personal Microsoft accounts only**, with the optional ID-token claims `email`, `given_name` and `family_name` | Work and school accounts need WorkOS support to enable them. The client secret lasts at most 24 months; set a reminder to rotate it. |
| GitHub | A GitHub OAuth App | GitHub may report an unverified email. The panel then asks for a code, which is expected. |

## Rate limits and abuse

WorkOS rate-limits code requests and attempts. The app also waits 30 seconds
between codes to the same address in the same browser, and drops form posts
that fill a hidden field. Every WorkOS call carries the learner's IP address
and user agent, so WorkOS sees real people. On Vercel, also consider Firewall
rate limits: `POST /auth/email/send` at 5 per 10 minutes per IP, and
`POST /auth/email/verify` at 20 per 10 minutes per IP.

## Verify

Automated checks:

- `npm test` covers the handlers, cookies, failures, return paths, the panel
  state machine and the boundaries.
- `node scripts/smoke-auth.mjs <origin> [canonical-origin]` checks every route
  over HTTP. It sends no email. With a second origin, it checks alias mode.
- `node scripts/smoke-auth-ui.mjs http://localhost:<port>` runs Playwright
  against a local build. It mocks WorkOS and checks the dialog, the code step,
  sign-in, sign-out, the Tutor's waiting question and two-tab sync, in both
  themes, at 1280 and 390 pixels wide.
- `node scripts/smoke-auth-live.mjs http://localhost:3000 [--refresh]` signs
  in for real with Playwright and Chromium. Start the loopback server with
  Staging settings, and pass the same `WORKOS_CLIENT_ID` and `WORKOS_API_KEY`
  to the smoke process. The script reads no env file and checks that its key
  can read a known Staging organization before sending any email.
  It covers a code sent by WorkOS, a wrong code, sign-in on the same page, a
  reload, the Tutor's session check and sign-out. `--refresh` also waits about
  5 minutes for the access token to expire and checks that the session
  refreshes. Each run leaves a throwaway Staging user at `example.net`.
  Staging's seeded test organization owns `example.com` and requires SSO
  there, so a sign-in with that domain fails with `sso_required`.

By hand on the configured origin, with a test learner and a fresh profile:

1. From any page, choose **Sign in** and use **email**. Paste the code and it
   submits by itself. The avatar appears on the same page without a reload.
2. Open the avatar, then **Sign out**. You stay on the page. A second tab
   shows **Sign in** once you return to it.
3. Repeat with each enabled provider. Each one returns to the page you
   started on. Cancel at the provider: `/sign-in` says sign-in was cancelled.
4. Enter a wrong code. An inline error appears, the code clears, and you can
   type again. Repeated wrong codes show the wait message.
5. On a pilot Lesson, signed out, ask the Tutor a question. **Sign in to send**
   appears. Sign in with email: the question sends by itself. Repeat with an
   enabled provider: after the round trip the question is back, with
   **Send your question**.
6. Open `/auth/sign-in?returnTo=https%3A%2F%2Fexample.com`. You land on
   `/sign-in` and finish on `/`, never the other site.
7. With JavaScript disabled, sign in with email on `/sign-in`.
8. Check light and dark themes at phone width.

Record the deployment commit, origin and outcomes. Never record cookies,
tokens, codes or learner details.
