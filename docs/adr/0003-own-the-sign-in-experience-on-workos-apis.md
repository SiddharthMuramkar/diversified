# Own the sign-in experience on WorkOS APIs

Sign-in used WorkOS's hosted AuthKit page. It opened on a WorkOS domain with WorkOS branding (a globe where our logo belonged). It covered only the two pilot Lessons, and both signing in and signing out left the page. We now draw every sign-in screen ourselves, as a dialog over the current page and as a `/sign-in` page, and call WorkOS's User Management API from our own route handlers. WorkOS still owns identities, sessions, social connections and the email that carries each code. Learners never see a WorkOS page, and they stay on the page they were reading.

## Decisions

- **Methods.** Google, Apple, Microsoft and GitHub send the learner straight to the provider (`getAuthorizationUrlWithPKCE` with a `provider`). Email uses a 6-digit code (Magic Auth). There are no passwords. When a provider reports an unverified email (`email_verification_required`), the learner continues in the same panel with a code step.
- **No proxy, no hosted AuthKit.** `@workos-inc/authkit-nextjs` is used only to save, read and refresh the sealed `wos-session` cookie (`saveSession`, `authkit`). Nothing uses `withAuth`, `getSignInUrl`, `handleAuth`, the SDK's `signOut`, `AuthKitProvider` or `authkitProxy`. `lib/auth/workos.ts` is the only module that imports a WorkOS package. `test/auth-boundaries.test.ts` enforces all of this.
- **Route handlers, not server actions.** Each step is a stable path: `/auth/social`, `/auth/callback`, `/auth/email/send`, `/auth/email/verify`, `/auth/session` and `/auth/sign-out`. These paths take firewall rules, work as plain HTML forms without JavaScript, and can be tested as `Request` → `Response` with injected dependencies (`lib/auth/handlers.ts`). Every POST must be same-origin.
- **Short-lived state in sealed cookies.** The PKCE verifier, the address a code was sent to, and a provider's pending token are sealed with `WORKOS_COOKIE_PASSWORD` (iron-session). Each lasts 10 minutes and is checked against a schema with a `purpose`. The browser never sees the code, the user id or a token.
- **Return anywhere on the site.** `returnTo` is any same-origin path. It is parsed against a sentinel origin, and anything that is not plainly `/path?query#hash` is rejected, which replaces the two-Lesson allowlist. Paths under `/auth`, `/sign-in` and `/api` fall back to `/`.
- **Sign-out in place.** We revoke the WorkOS session and expire the cookies in one response. Sign-out never bounces through WorkOS, so WorkOS needs no logout redirect list.
- **Client state over static pages.** Pages stay static. The browser asks `/auth/session` who is signed in. A non-secret `dv-auth=1` hint avoids a "Sign in" flash. Tabs share answers over a BroadcastChannel and take turns refreshing through a Web Lock, because a WorkOS refresh token can be used once.

## Consequences

- The configuration now needs a server-only `WORKOS_API_KEY`. Without one, the site stays public with no sign-in, rather than half working.
- The SDK runs off its default path. Its version is pinned, and the handler tests are the upgrade check.
- Magic Auth creates the WorkOS user when the first code is requested. Rate limits (WorkOS's own, a 30-second resend cooldown and optional Vercel Firewall rules) and a honeypot limit abuse.
- Each provider's credentials live in WorkOS. `AUTH_SOCIAL_PROVIDERS` decides which buttons show, so a provider appears only after its credentials work.
- A future Content Security Policy must allow `form-action` to `https://api.workos.com` and to the providers.
