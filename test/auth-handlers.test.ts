import assert from "node:assert/strict";
import { test } from "node:test";
import { configuredAuth, sessionCookie } from "../lib/auth/config";
import {
  RESEND_COOLDOWN_SECONDS,
  accountUser,
  createAuthHandlers,
  networkIdentity,
  type AuthDeps,
  type AuthLogEvent,
  type SavedSession,
  type WorkosAuthentication,
} from "../lib/auth/handlers";
import { sealFlow, unsealFlow } from "../lib/auth/sealed";

const ORIGIN = "https://learn.example.com";
const HOST = "learn.example.com";
const PASSWORD = "p".repeat(32);
const ENV = {
  WORKOS_CLIENT_ID: "client_test",
  WORKOS_API_KEY: "sk_test",
  WORKOS_COOKIE_PASSWORD: PASSWORD,
  NEXT_PUBLIC_WORKOS_REDIRECT_URI: `${ORIGIN}/auth/callback`,
  AUTH_SOCIAL_PROVIDERS: "google,apple,github",
};
const NOW = Date.parse("2026-12-07T10:00:00Z");
const USER = { id: "user_1", email: "asha@example.com", firstName: "Asha", lastName: "Rao", profilePictureUrl: null };
const AUTH: WorkosAuthentication = {
  user: USER,
  accessToken: "header.eyJzaWQiOiJzZXNzaW9uXzEifQ.signature",
  refreshToken: "refresh_1",
  authenticationMethod: "GoogleOAuth",
  organizationId: "org_1",
  oauthTokens: { accessToken: "provider-secret" },
};

type Calls = { [K in keyof AuthDeps["workos"]]: unknown[] } & { save: SavedSession[]; read: number; logs: AuthLogEvent[] };

function harness(overrides: { workos?: Partial<AuthDeps["workos"]>; session?: Partial<AuthDeps["session"]>; env?: object } = {}) {
  const calls: Calls = {
    authorizationUrl: [], authenticateWithCode: [], sendEmailCode: [], authenticateWithEmailCode: [],
    authenticateWithEmailVerification: [], revokeSession: [], save: [], read: 0, logs: [],
  };
  const record = <T>(key: keyof AuthDeps["workos"], value: T) => async (input: unknown) => {
    calls[key].push(input);
    return value;
  };
  const env = { ...ENV, ...overrides.env };
  const deps: AuthDeps = {
    config: (host) => {
      const config = configuredAuth(env);
      return config && host === config.callback.host ? config : null;
    },
    cookiePassword: () => PASSWORD,
    sessionCookie: () => sessionCookie({}),
    workos: {
      authorizationUrl: record("authorizationUrl", {
        url: "https://api.workos.com/user_management/authorize?provider=GoogleOAuth&code_challenge=c",
        state: "state_".padEnd(43, "s"),
        codeVerifier: "v".repeat(64),
      }),
      authenticateWithCode: record("authenticateWithCode", AUTH),
      sendEmailCode: record("sendEmailCode", { code: "424242", userId: "user_1" }),
      authenticateWithEmailCode: record("authenticateWithEmailCode", AUTH),
      authenticateWithEmailVerification: record("authenticateWithEmailVerification", AUTH),
      revokeSession: record("revokeSession", undefined),
      ...overrides.workos,
    },
    session: {
      save: async (session) => { calls.save.push(session); },
      read: async () => { calls.read += 1; return { user: USER, setCookies: [], cleared: false }; },
      id: async () => "session_1",
      ...overrides.session,
    },
    log: (event) => calls.logs.push(event),
    now: () => NOW,
  };
  return { handlers: createAuthHandlers(deps), calls };
}

function post(path: string, form: Record<string, string>, headers: Record<string, string> = {}): Request {
  return new Request(`${ORIGIN}${path}`, {
    method: "POST",
    body: new URLSearchParams(form).toString(),
    headers: { host: HOST, origin: ORIGIN, "content-type": "application/x-www-form-urlencoded", ...headers },
  });
}

function get(path: string, headers: Record<string, string> = {}): Request {
  return new Request(`${ORIGIN}${path}`, { headers: { host: HOST, ...headers } });
}

const JSON_ACCEPT = { accept: "application/json" };
const cookies = (response: Response) => response.headers.getSetCookie();
const cookieValue = (response: Response, name: string) =>
  cookies(response).find((cookie) => cookie.startsWith(`${name}=`))?.split(";")[0].slice(name.length + 1);
const location = (response: Response) => new URL(response.headers.get("location")!, ORIGIN);

// ---- Origin checks ----

test("every state-changing step refuses another origin", async () => {
  const { handlers, calls } = harness();
  const foreign = { origin: "https://evil.example" };
  for (const [handler, path] of [
    [handlers.socialStart, "/auth/social"],
    [handlers.emailSend, "/auth/email/send"],
    [handlers.emailVerify, "/auth/email/verify"],
    [handlers.signOut, "/auth/sign-out"],
  ] as const) {
    const response = await handler(post(path, { provider: "google", email: "a@example.com", code: "123456" }, foreign));
    assert.equal(response.status, 403, path);
  }
  const noOrigin = new Request(`${ORIGIN}/auth/email/send`, {
    method: "POST", body: "email=a%40example.com",
    headers: { host: HOST, "content-type": "application/x-www-form-urlencoded", "sec-fetch-site": "cross-site" },
  });
  assert.equal((await handlers.emailSend(noOrigin)).status, 403);
  assert.equal(calls.sendEmailCode.length + calls.authorizationUrl.length + calls.revokeSession.length, 0);
});

// ---- Social start ----

test("social sign-in seals a PKCE flow and goes straight to the provider", async () => {
  const { handlers, calls } = harness();
  const response = await handlers.socialStart(post("/auth/social", { provider: "google", returnTo: "/topics/x?y=1" }));
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("location"), "https://api.workos.com/user_management/authorize?provider=GoogleOAuth&code_challenge=c");
  assert.deepEqual(calls.authorizationUrl, [{ provider: "google", redirectUri: `${ORIGIN}/auth/callback` }]);

  const set = cookies(response).find((cookie) => cookie.startsWith("dv-oauth="))!;
  assert.match(set, /Path=\/auth\/callback; Max-Age=600; SameSite=Lax; HttpOnly; Secure/);
  const flow = await unsealFlow("oauth", cookieValue(response, "dv-oauth"), PASSWORD);
  assert.deepEqual(flow, {
    purpose: "oauth", state: "state_".padEnd(43, "s"), codeVerifier: "v".repeat(64), provider: "google", returnTo: "/topics/x?y=1",
  });
  assert.equal(response.headers.get("cache-control"), "no-store, private");
});

test("after a sign-out, Google is asked for its account chooser", async () => {
  const { handlers, calls } = harness();
  await handlers.socialStart(post("/auth/social", { provider: "google" }, { cookie: "dv-auth=0" }));
  assert.deepEqual(calls.authorizationUrl[0], {
    provider: "google", redirectUri: `${ORIGIN}/auth/callback`, providerQueryParams: { prompt: "select_account" },
  });
});

test("a provider that is not offered, or an unsafe return path, never reaches WorkOS", async () => {
  const { handlers, calls } = harness();
  const response = await handlers.socialStart(post("/auth/social", { provider: "microsoft", returnTo: "//evil.example" }));
  assert.equal(response.status, 303);
  assert.equal(location(response).pathname, "/sign-in");
  assert.equal(location(response).searchParams.get("error"), "unsupported_method");
  assert.equal(location(response).searchParams.get("returnTo"), null);
  assert.equal(calls.authorizationUrl.length, 0);
});

test("on an alias, sign-in steps report unavailable instead of starting", async () => {
  const { handlers, calls } = harness();
  const alias = (path: string, extra: Record<string, string> = {}) => new Request(`https://alias.example${path}`, {
    method: "POST", body: "provider=google&email=a%40example.com",
    headers: { host: "alias.example", origin: "https://alias.example", "content-type": "application/x-www-form-urlencoded", ...extra },
  });
  assert.equal(location(await handlers.socialStart(alias("/auth/social"))).searchParams.get("error"), "unavailable");
  const send = await handlers.emailSend(alias("/auth/email/send", JSON_ACCEPT));
  assert.equal(send.status, 503);
  const session = await handlers.session(new Request("https://alias.example/auth/session", { headers: { host: "alias.example", cookie: "wos-session=x" } }));
  assert.deepEqual(await session.json(), { status: "unavailable" });
  assert.equal(calls.authorizationUrl.length + calls.sendEmailCode.length + calls.read, 0);
});

// ---- Callback ----

async function oauthCookie(overrides: Partial<{ state: string; returnTo: string }> = {}) {
  const sealed = await sealFlow({
    purpose: "oauth", state: "s".repeat(43), codeVerifier: "v".repeat(64), provider: "google", returnTo: "/topics/x", ...overrides,
  }, PASSWORD);
  return `dv-oauth=${sealed}`;
}

function assertRedirectNotJson(response: Response) {
  assert.equal(response.status, 303);
  assert.notEqual(response.headers.get("content-type"), "application/json");
  assert.ok(cookies(response).some((cookie) => cookie.startsWith("dv-oauth=;") && cookie.includes("Max-Age=0")), "flow cookie cleared");
}

test("a cancelled provider sign-in returns to /sign-in with a notice", async () => {
  const { handlers } = harness();
  const response = await handlers.callback(get("/auth/callback?error=access_denied&state=x", { cookie: await oauthCookie() }));
  assertRedirectNotJson(response);
  assert.equal(location(response).pathname, "/sign-in");
  assert.equal(location(response).searchParams.get("notice"), "cancelled");
  assert.equal(location(response).searchParams.get("returnTo"), "/topics/x");
});

test("a missing, expired or mismatched flow is an expired sign-in, never an error page", async () => {
  const { handlers, calls } = harness();
  for (const request of [
    get(`/auth/callback?code=abc&state=${"s".repeat(43)}`),
    get("/auth/callback?code=abc&state=other", { cookie: await oauthCookie() }),
    get(`/auth/callback?state=${"s".repeat(43)}`, { cookie: await oauthCookie() }),
  ]) {
    const response = await handlers.callback(request);
    assertRedirectNotJson(response);
    assert.equal(location(response).searchParams.get("error"), "expired");
  }
  assert.equal(calls.authenticateWithCode.length, 0);
});

test("a finished social sign-in saves a trimmed session and returns to the page", async () => {
  const { handlers, calls } = harness();
  const response = await handlers.callback(get(`/auth/callback?code=abc&state=${"s".repeat(43)}`, {
    cookie: await oauthCookie(), "x-real-ip": "203.0.113.7", "user-agent": "Test Browser",
  }));
  assertRedirectNotJson(response);
  assert.equal(location(response).href, `${ORIGIN}/topics/x`);
  assert.deepEqual(calls.authenticateWithCode, [{ code: "abc", codeVerifier: "v".repeat(64), ipAddress: "203.0.113.7", userAgent: "Test Browser" }]);
  assert.deepEqual(calls.save, [{ accessToken: AUTH.accessToken, refreshToken: "refresh_1", user: USER, authenticationMethod: "GoogleOAuth" }]);
  assert.equal(cookieValue(response, "dv-auth"), "1");
  assert.equal(cookieValue(response, "dv-auth-flash"), "google");
  assert.doesNotMatch(cookies(response).find((c) => c.startsWith("dv-auth="))!, /HttpOnly/);
});

test("an unverified provider address continues with a code on /sign-in", async () => {
  const { handlers, calls } = harness({
    workos: {
      authenticateWithCode: async () => {
        throw Object.assign(new Error("Email verification required"), {
          name: "AuthenticationException", status: 403, code: "email_verification_required",
          pendingAuthenticationToken: "pat_1", rawData: { user: { email: "asha@example.com" } },
        });
      },
    },
  });
  const response = await handlers.callback(get(`/auth/callback?code=abc&state=${"s".repeat(43)}`, { cookie: await oauthCookie() }));
  assertRedirectNotJson(response);
  assert.equal(location(response).searchParams.get("step"), "verify-email");
  const pending = await unsealFlow("pending", cookieValue(response, "dv-auth-pending"), PASSWORD);
  assert.deepEqual(pending, { purpose: "pending", pendingToken: "pat_1", email: "asha@example.com", provider: "google", returnTo: "/topics/x" });
  assert.equal(calls.save.length, 0);
});

test("a rejected authorization code is an expired sign-in, logged without personal data", async () => {
  const { handlers, calls } = harness({
    workos: { authenticateWithCode: async () => { throw { name: "OauthException", status: 400, error: "invalid_grant", requestID: "req_9" }; } },
  });
  const response = await handlers.callback(get(`/auth/callback?code=abc&state=${"s".repeat(43)}`, { cookie: await oauthCookie() }));
  assert.equal(location(response).searchParams.get("error"), "expired");
  assert.deepEqual(calls.logs.at(-1), { step: "callback", outcome: "expired", provider: "google", code: "invalid_grant", requestId: "req_9" });
});

// ---- Email code ----

test("sending a code forwards the learner's network identity and never returns the code", async () => {
  const { handlers, calls } = harness();
  const response = await handlers.emailSend(post("/auth/email/send", { email: " Asha@Example.com ", returnTo: "/topics" }, {
    ...JSON_ACCEPT, "x-forwarded-for": "198.51.100.4, 10.0.0.1", "user-agent": "Test Browser",
  }));
  assert.equal(response.status, 200);
  const text = await response.text();
  assert.deepEqual(JSON.parse(text), { status: "code_sent", email: "asha@example.com", resendAfter: RESEND_COOLDOWN_SECONDS });
  assert.doesNotMatch(text + cookies(response).join(), /424242|user_1/);
  assert.deepEqual(calls.sendEmailCode, [{ email: "asha@example.com", ipAddress: "198.51.100.4", userAgent: "Test Browser" }]);
  const flow = await unsealFlow("email", cookieValue(response, "dv-auth-email"), PASSWORD);
  assert.deepEqual(flow, { purpose: "email", email: "asha@example.com", returnTo: "/topics", sentAt: NOW });
});

test("without JavaScript, sending a code moves the page to the code step", async () => {
  const { handlers } = harness();
  const response = await handlers.emailSend(post("/auth/email/send", { email: "asha@example.com", returnTo: "/topics" }));
  assert.equal(response.status, 303);
  assert.equal(location(response).pathname, "/sign-in");
  assert.equal(location(response).searchParams.get("step"), "code");
});

test("an invalid address, a honeypot and a too-soon resend do not reach WorkOS", async () => {
  const { handlers, calls } = harness();
  const invalid = await handlers.emailSend(post("/auth/email/send", { email: "not-an-email" }, JSON_ACCEPT));
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error, "invalid_email");

  const bot = await handlers.emailSend(post("/auth/email/send", { email: "bot@example.com", website: "spam" }, JSON_ACCEPT));
  assert.equal((await bot.json()).status, "code_sent");

  const recent = await sealFlow({ purpose: "email", email: "asha@example.com", returnTo: "/", sentAt: NOW - 10_000 }, PASSWORD);
  const soon = await handlers.emailSend(post("/auth/email/send", { email: "asha@example.com" }, { ...JSON_ACCEPT, cookie: `dv-auth-email=${recent}` }));
  assert.equal(soon.status, 429);
  assert.equal(soon.headers.get("retry-after"), "20");
  assert.equal((await soon.json()).retryAfter, 20);
  assert.equal(calls.sendEmailCode.length, 0);
});

test("a WorkOS rate limit reaches the panel with its wait", async () => {
  const { handlers } = harness({
    workos: { sendEmailCode: async () => { throw { name: "RateLimitExceededException", status: 429, retryAfter: 45 }; } },
  });
  const response = await handlers.emailSend(post("/auth/email/send", { email: "asha@example.com" }, JSON_ACCEPT));
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), {
    status: "error", error: "rate_limited", message: "Too many attempts. Wait a moment, then try again.", retryAfter: 45,
  });
});

async function emailCookie() {
  return `dv-auth-email=${await sealFlow({ purpose: "email", email: "asha@example.com", returnTo: "/topics", sentAt: NOW }, PASSWORD)}`;
}

test("verifying uses the address the code went to, never one from the form", async () => {
  const { handlers, calls } = harness();
  const response = await handlers.emailVerify(post("/auth/email/verify", { code: "123 456", email: "mallory@example.com" }, {
    ...JSON_ACCEPT, cookie: await emailCookie(),
  }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: "signed_in", user: { name: "Asha Rao", email: "asha@example.com", initials: "AR", avatarUrl: null }, method: "email", returnTo: "/topics",
  });
  assert.equal((calls.authenticateWithEmailCode[0] as { email: string }).email, "asha@example.com");
  assert.equal((calls.authenticateWithEmailCode[0] as { code: string }).code, "123456");
  assert.equal(calls.save.length, 1);
  assert.ok(cookies(response).some((cookie) => cookie.startsWith("dv-auth-email=;")), "the flow ends");
  assert.equal(cookieValue(response, "dv-auth"), "1");
});

test("a wrong code keeps the flow for another try; a lost flow is expired", async () => {
  const { handlers } = harness({
    workos: { authenticateWithEmailCode: async () => { throw { name: "OauthException", status: 400, error: "invalid_grant" }; } },
  });
  const wrong = await handlers.emailVerify(post("/auth/email/verify", { code: "000000" }, { ...JSON_ACCEPT, cookie: await emailCookie() }));
  assert.equal(wrong.status, 400);
  assert.equal((await wrong.json()).error, "invalid_code");
  assert.equal(cookies(wrong).length, 0);

  const short = await handlers.emailVerify(post("/auth/email/verify", { code: "123" }, { ...JSON_ACCEPT, cookie: await emailCookie() }));
  assert.equal((await short.json()).error, "invalid_code");

  const lost = await handlers.emailVerify(post("/auth/email/verify", { code: "123456" }, JSON_ACCEPT));
  assert.equal((await lost.json()).error, "expired");
});

test("a provider's email verification completes with the pending token", async () => {
  const { handlers, calls } = harness();
  const pending = await sealFlow({ purpose: "pending", pendingToken: "pat_1", email: "asha@example.com", provider: "github", returnTo: "/topics" }, PASSWORD);
  const response = await handlers.emailVerify(post("/auth/email/verify", { code: "654321", intent: "verify-email" }, { cookie: `dv-auth-pending=${pending}` }));
  assert.equal(response.status, 303);
  assert.equal(location(response).href, `${ORIGIN}/topics`);
  assert.deepEqual(calls.authenticateWithEmailVerification, [{ pendingToken: "pat_1", code: "654321" }]);
  assert.equal(cookieValue(response, "dv-auth-flash"), "github");
});

// ---- Session ----

test("a visitor without a session cookie costs no WorkOS call", async () => {
  const { handlers, calls } = harness();
  const response = await handlers.session(get("/auth/session", { cookie: "dv-auth=1" }));
  assert.deepEqual(await response.json(), { status: "signed-out" });
  assert.equal(calls.read, 0);
  assert.equal(response.headers.get("cache-control"), "no-store, private");
  assert.equal(response.headers.get("vary"), "Cookie");
  assert.ok(cookies(response).some((cookie) => cookie.startsWith("dv-auth=;")), "a stale hint is cleared");
});

test("a signed-in session returns the account and forwards a refreshed cookie", async () => {
  const { handlers } = harness({
    session: { read: async () => ({ user: USER, setCookies: ["wos-session=new; Path=/; HttpOnly"], cleared: false }) },
  });
  const response = await handlers.session(get("/auth/session", { cookie: "wos-session=old" }));
  assert.deepEqual(await response.json(), {
    status: "signed-in", user: { name: "Asha Rao", email: "asha@example.com", initials: "AR", avatarUrl: null },
  });
  assert.ok(cookies(response).includes("wos-session=new; Path=/; HttpOnly"));
  assert.equal(cookieValue(response, "dv-auth"), "1");
});

test("a WorkOS blip keeps the learner's state; a dead session signs out", async () => {
  const blip = harness({ session: { read: async () => ({ user: null, setCookies: [], cleared: false }) } });
  assert.equal((await blip.handlers.session(get("/auth/session", { cookie: "wos-session=x" }))).status, 503);

  const thrown = harness({ session: { read: async () => { throw new TypeError("fetch failed"); } } });
  const failed = await thrown.handlers.session(get("/auth/session", { cookie: "wos-session=x" }));
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { status: "unknown" });

  const ended = harness({ session: { read: async () => ({ user: null, setCookies: ["wos-session=; Max-Age=0"], cleared: true }) } });
  const out = await ended.handlers.session(get("/auth/session", { cookie: "wos-session=x; dv-auth=1" }));
  assert.deepEqual(await out.json(), { status: "signed-out" });
  assert.ok(cookies(out).includes("wos-session=; Max-Age=0"));
});

// ---- Sign-out ----

test("sign-out clears every sign-in cookie even when revoking fails", async () => {
  const { handlers, calls } = harness({ workos: { revokeSession: async (id) => { calls.revokeSession.push(id); throw new TypeError("fetch failed"); } } });
  const response = await handlers.signOut(post("/auth/sign-out", {}, {
    ...JSON_ACCEPT, cookie: "wos-session=sealed; wos-auth-verifier-1a2b3c4d=x; dv-auth=1",
  }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "signed-out" });
  assert.deepEqual(calls.revokeSession, ["session_1"]);
  const set = cookies(response);
  for (const name of ["wos-session", "dv-oauth", "dv-auth-email", "dv-auth-pending", "dv-auth-flash", "wos-auth-verifier-1a2b3c4d"]) {
    assert.ok(set.some((cookie) => cookie.startsWith(`${name}=;`) && cookie.includes("Max-Age=0")), name);
  }
  assert.equal(cookieValue(response, "dv-auth"), "0");
  assert.equal(calls.logs.at(-1)?.outcome, "unavailable");
});

test("without JavaScript, sign-out returns to the page it came from", async () => {
  const { handlers } = harness();
  const response = await handlers.signOut(post("/auth/sign-out", { returnTo: "/topics" }, { cookie: "wos-session=sealed" }));
  assert.equal(response.status, 303);
  assert.equal(location(response).href, `${ORIGIN}/topics`);
});

test("old sign-in links land on /sign-in with a safe return path", () => {
  const { handlers } = harness();
  const ok = handlers.legacySignIn(get("/auth/sign-in?returnTo=%2Ftopics%2Fx"));
  assert.equal(ok.status, 307);
  assert.equal(ok.headers.get("location"), `${ORIGIN}/sign-in?returnTo=%2Ftopics%2Fx`);
  assert.equal(handlers.legacySignIn(get("/auth/sign-in?returnTo=https://example.com")).headers.get("location"), `${ORIGIN}/sign-in`);
});

// ---- Pure helpers ----

test("the account shown in the browser has a name, initials and a safe photo", () => {
  assert.deepEqual(accountUser(USER), { name: "Asha Rao", email: "asha@example.com", initials: "AR", avatarUrl: null });
  assert.deepEqual(accountUser({ ...USER, firstName: null, lastName: null, profilePictureUrl: "https://lh3.example/p.jpg" }),
    { name: "asha", email: "asha@example.com", initials: "A", avatarUrl: "https://lh3.example/p.jpg" });
  assert.equal(accountUser({ ...USER, profilePictureUrl: "http://insecure.example/p.jpg" }).avatarUrl, null);
  assert.equal(accountUser({ ...USER, firstName: "émile", lastName: null }).initials, "É");
});

test("the network identity prefers the platform's client address and ignores junk", () => {
  assert.deepEqual(networkIdentity(new Headers({ "x-real-ip": "2001:db8::1", "x-forwarded-for": "1.1.1.1" })), { ipAddress: "2001:db8::1" });
  assert.deepEqual(networkIdentity(new Headers({ "x-forwarded-for": "<script>, 1.1.1.1" })), {});
});
