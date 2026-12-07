// HTTP smoke test for sign-in (docs/workos-auth.md). Sends no email and
// signs nobody in: it checks the public contract of every /auth route.
//
//   node scripts/smoke-auth.mjs <origin> [canonical-origin]
//
// With a canonical origin that differs from <origin>, it checks alias mode:
// <origin> must stay public and send sign-in to the canonical origin.
import assert from "node:assert/strict";

const [base, canonical = base] = process.argv.slice(2);
assert.ok(base, "Usage: node scripts/smoke-auth.mjs <origin> [canonical-origin]");
const origin = new URL(base).origin;
const alias = new URL(canonical).origin !== origin;

const at = (path) => new URL(path, origin);
const noStore = (response, label) =>
  assert.match(response.headers.get("cache-control") ?? "", /no-store/, `${label}: must not be cached`);
const get = (path, init = {}) => fetch(at(path), { redirect: "manual", ...init });
const post = (path, fields, { json = true, from = origin } = {}) =>
  fetch(at(path), {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Origin: from,
      ...(json && { Accept: "application/json" }),
    },
    body: new URLSearchParams(fields),
  });
const ok = (label) => console.log(`ok  ${label}`);

// Pages stay public, and the header's sign-in works without JavaScript.
for (const path of ["/", "/topics", "/topics/numbers-and-stats/company-accounts"]) {
  const response = await get(path);
  assert.equal(response.status, 200, `${path}: must stay public`);
  const html = await response.text();
  if (!alias) assert.match(html, /href="\/sign-in(\?returnTo=[^"]*)?"[^>]*>Sign in<\/a>/, `${path}: header needs a plain "Sign in" link`);
}
ok("pages are public with a no-JavaScript sign-in link");

if (alias) {
  const session = await get("/auth/session");
  assert.deepEqual(await session.json(), { status: "unavailable" }, "alias session must be unavailable");
  const page = await get("/sign-in?returnTo=%2Ftopics");
  assert.ok([303, 307, 308].includes(page.status), "alias /sign-in must redirect");
  assert.equal(new URL(page.headers.get("location"), origin).origin, new URL(canonical).origin, "alias must send sign-in to the canonical origin");
  ok("alias mode: unavailable session, /sign-in redirects to canonical");
  process.exit(0);
}

// The sign-in page.
{
  const response = await get("/sign-in");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Sign in to Diversified/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
  assert.match(html, /action="\/auth\/email\/send"/, "email form must post without JavaScript");
  ok("/sign-in renders, noindex, with no-JavaScript forms");
}

// Session: signed out without an SDK call, never cached.
{
  const response = await get("/auth/session");
  assert.equal(response.status, 200);
  noStore(response, "/auth/session");
  assert.match(response.headers.get("vary") ?? "", /Cookie/i);
  assert.deepEqual(await response.json(), { status: "signed-out" });
  ok("/auth/session: signed-out, no-store, Vary: Cookie");
}

// Every POST refuses another origin.
for (const path of ["/auth/social", "/auth/email/send", "/auth/email/verify", "/auth/sign-out"]) {
  const response = await post(path, { email: "a@example.com", provider: "google" }, { from: "https://evil.example" });
  assert.equal(response.status, 403, `${path}: cross-origin POST must be 403`);
}
ok("cross-origin POSTs are 403");

// Social start: straight to WorkOS for the provider, with a sealed flow cookie.
{
  const response = await post("/auth/social", { provider: "google", returnTo: "/topics" }, { json: false });
  assert.equal(response.status, 303);
  noStore(response, "/auth/social");
  const location = new URL(response.headers.get("location"), origin);
  if (location.origin === origin) {
    assert.equal(location.pathname, "/sign-in", "a disabled provider returns to /sign-in");
    ok(`/auth/social: Google is not enabled here (${location.search})`);
  } else {
    assert.equal(location.searchParams.get("provider"), "GoogleOAuth");
    assert.equal(location.searchParams.get("redirect_uri"), `${new URL(canonical).origin}/auth/callback`);
    assert.ok(location.searchParams.get("state"), "state is required");
    assert.equal(location.searchParams.get("code_challenge_method"), "S256");
    const cookie = response.headers.getSetCookie().find((value) => value.startsWith("dv-oauth="));
    assert.ok(cookie, "dv-oauth flow cookie is required");
    assert.match(cookie, /Path=\/auth\/callback/);
    assert.match(cookie, /HttpOnly/);
    ok("/auth/social: 303 to WorkOS with PKCE and a sealed flow cookie");
  }
}
{
  const response = await post("/auth/social", { provider: "myspace" }, { json: false });
  assert.equal(response.status, 303);
  assert.match(response.headers.get("location"), /\/sign-in\?.*error=unsupported_method/);
  ok("/auth/social: unknown provider returns to /sign-in");
}

// Callback: every failure lands on /sign-in, never JSON.
for (const [query, expected] of [
  ["?error=access_denied", /notice=cancelled/],
  ["?code=abc&state=forged", /error=expired/],
  ["", /error=expired/],
]) {
  const response = await get(`/auth/callback${query}`);
  assert.equal(response.status, 303, `/auth/callback${query}`);
  assert.match(response.headers.get("location"), expected, `/auth/callback${query}`);
  assert.match(response.headers.get("location"), /\/sign-in/);
}
ok("/auth/callback: cancel and forged state redirect to /sign-in");

// Email: validation answers without sending anything.
{
  const response = await post("/auth/email/send", { email: "not-an-email" });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "invalid_email");
  const verify = await post("/auth/email/verify", { code: "123456", intent: "magic" });
  assert.equal((await verify.json()).error, "expired", "a code with no flow cookie has expired");
  ok("/auth/email/*: invalid email and missing flow are refused without a WorkOS call");
}

// Sign-out: in place, every sign-in cookie cleared.
{
  const response = await post("/auth/sign-out", {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "signed-out" });
  const cookies = response.headers.getSetCookie();
  for (const name of ["wos-session", "dv-oauth", "dv-auth-email", "dv-auth-pending"]) {
    assert.ok(cookies.some((value) => value.startsWith(`${name}=;`) && /Max-Age=0/i.test(value)), `${name} must be cleared`);
  }
  assert.ok(cookies.some((value) => value.startsWith("dv-auth=0;")), "signed-out hint must be set");
  ok("/auth/sign-out: clears cookies in place");
}

// The old entry point and open-redirect attempts.
for (const [returnTo, expected] of [
  ["/topics", "/sign-in?returnTo=%2Ftopics"],
  ["https://example.com", "/sign-in"],
  ["//example.com", "/sign-in"],
  ["/\\example.com", "/sign-in"],
]) {
  const response = await get(`/auth/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
  assert.equal(response.status, 307);
  const location = new URL(response.headers.get("location"), origin);
  assert.equal(location.origin, origin);
  assert.equal(`${location.pathname}${location.search}`, expected, `returnTo=${returnTo}`);
}
ok("/auth/sign-in: compat redirect, external returnTo dropped");

console.log("Auth smoke passed.");
