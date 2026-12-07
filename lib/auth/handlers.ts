// The sign-in HTTP boundary: every /auth route is one of these handlers with
// real dependencies (lib/auth/workos.ts). Tests run them with plain Requests
// and fakes, so no handler imports the WorkOS SDK or Next.js.
//
// Every POST must come from the canonical origin. A handler answers JSON when
// the browser asks for it (the in-app panel) and a 303 otherwise, so each
// step also works as a plain HTML form without JavaScript.
import { timingSafeEqual } from "node:crypto";
import type { AuthConfig, SessionCookie } from "./config";
import {
  FAILURE_COPY,
  classifyAuthError,
  emailVerificationRequired,
  type AuthFailure,
  type AuthStep,
} from "./failures";
import {
  AUTH_FLASH_COOKIE,
  AUTH_FLASH_MAX_AGE,
  AUTH_HINT_COOKIE,
  AUTH_HINT_MAX_AGE,
  SIGNED_OUT_HINT_MAX_AGE,
  parseAuthHint,
} from "./hint";
import { normalizeCode, normalizeEmail } from "./input";
import { isSocialProvider, providerQueryParams, type SignInMethod, type SocialProvider } from "./providers";
import { safeReturnTo, signInHref } from "./return-to";
import {
  FLOW_COOKIES,
  cookieNames,
  expireCookie,
  expireFlowCookie,
  flowCookie,
  readCookie,
  sealFlow,
  serializeCookie,
  unsealFlow,
} from "./sealed";

/** Seconds before another code can go to the same address. */
export const RESEND_COOLDOWN_SECONDS = 30;
const MAX_FORM_BYTES = 8_192;
const PKCE_COOKIE_PREFIX = "wos-auth-verifier";

/** What the browser learns about the signed-in learner. No ids, no tokens. */
export type AccountUser = Readonly<{
  name: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
}>;

/** The fields of a WorkOS user this app reads. */
export type WorkosUser = Readonly<{
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profilePictureUrl: string | null;
}>;

/** A WorkOS authentication response, by shape. */
export type WorkosAuthentication = Readonly<{
  user: WorkosUser;
  accessToken: string;
  refreshToken: string;
  impersonator?: unknown;
  authenticationMethod?: string;
  organizationId?: string;
  oauthTokens?: unknown;
  sealedSession?: string;
}>;

/** What goes into the AuthKit session cookie: enough to refresh, nothing else. */
export type SavedSession = Readonly<{
  accessToken: string;
  refreshToken: string;
  user: WorkosUser;
  impersonator?: unknown;
  authenticationMethod?: string;
}>;

export type NetworkIdentity = Readonly<{ ipAddress?: string; userAgent?: string }>;

export type SessionRead = Readonly<{
  user: WorkosUser | null;
  /** `Set-Cookie` values for a refreshed or cleared session cookie. */
  setCookies: readonly string[];
  /** The SDK found the session dead and expired its cookie. */
  cleared: boolean;
}>;

export type AuthLogEvent = Readonly<{
  step: AuthStep | "legacy_sign_in";
  outcome: string;
  provider?: SocialProvider;
  code?: string;
  requestId?: string;
}>;

export type AuthDeps = Readonly<{
  /** The configuration for a request's Host, or null on an alias or when unconfigured. */
  config: (host: string | null) => AuthConfig | null;
  cookiePassword: () => string;
  sessionCookie: () => SessionCookie;
  workos: Readonly<{
    authorizationUrl(input: Readonly<{
      provider: SocialProvider;
      redirectUri: string;
      providerQueryParams?: Record<string, string>;
    }>): Promise<{ url: string; state: string; codeVerifier: string }>;
    authenticateWithCode(input: Readonly<{ code: string; codeVerifier: string }> & NetworkIdentity): Promise<WorkosAuthentication>;
    /** Asks WorkOS to email a sign-in code. Whatever it resolves to stays on the server. */
    sendEmailCode(input: Readonly<{ email: string }> & NetworkIdentity): Promise<unknown>;
    authenticateWithEmailCode(input: Readonly<{ email: string; code: string }> & NetworkIdentity): Promise<WorkosAuthentication>;
    authenticateWithEmailVerification(input: Readonly<{ pendingToken: string; code: string }> & NetworkIdentity): Promise<WorkosAuthentication>;
    revokeSession(sessionId: string): Promise<void>;
  }>;
  session: Readonly<{
    /** Writes the AuthKit session cookie for the origin of `originUrl`. */
    save(session: SavedSession, originUrl: string): Promise<void>;
    /** Verifies, and if needed refreshes, the session in the request's cookie. */
    read(request: Request, config: AuthConfig): Promise<SessionRead>;
    /** The WorkOS session id inside a sealed session cookie, without refreshing it. */
    id(sealedCookie: string): Promise<string | null>;
  }>;
  log: (event: AuthLogEvent) => void;
  now: () => number;
}>;

export type AuthHandlers = ReturnType<typeof createAuthHandlers>;

// ---- Small pure helpers, exported for tests ----

export function accountUser(user: WorkosUser): AccountUser {
  const first = user.firstName?.trim() ?? "";
  const last = user.lastName?.trim() ?? "";
  const name = [first, last].filter(Boolean).join(" ");
  const initial = (text: string) => Array.from(text)[0]?.toUpperCase() ?? "";
  const initials = name ? `${initial(first || last)}${first && last ? initial(last) : ""}` : initial(user.email);
  const avatar = user.profilePictureUrl;
  return {
    name: name || user.email.split("@")[0],
    email: user.email,
    initials: initials || "?",
    avatarUrl: avatar && avatar.startsWith("https://") && avatar.length <= 2048 ? avatar : null,
  };
}

/** Drops OAuth provider tokens, organization ids and anything else the cookie does not need. */
export function sessionToSave(auth: WorkosAuthentication): SavedSession {
  const { accessToken, refreshToken, user, impersonator, authenticationMethod } = auth;
  return {
    accessToken,
    refreshToken,
    user,
    ...(impersonator ? { impersonator } : {}),
    ...(authenticationMethod ? { authenticationMethod } : {}),
  };
}

/** The learner's address and browser, so WorkOS rate limits and Radar see people, not the server. */
export function networkIdentity(headers: Headers): NetworkIdentity {
  const forwarded = headers.get("x-real-ip")?.trim() || headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ipAddress = forwarded && /^[0-9a-fA-F:.]{2,45}$/.test(forwarded) ? forwarded : undefined;
  const userAgent = headers.get("user-agent")?.slice(0, 512) || undefined;
  return { ...(ipAddress && { ipAddress }), ...(userAgent && { userAgent }) };
}

/** A state-changing request from this origin. Browsers send Origin on every POST. */
export function isSameOrigin(request: Request, origin: string): boolean {
  const sent = request.headers.get("origin");
  if (sent !== null) return sent === origin;
  return request.headers.get("sec-fetch-site") === "same-origin";
}

function wantsJson(request: Request): boolean {
  return request.headers.get("accept")?.includes("application/json") ?? false;
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

async function readForm(request: Request): Promise<URLSearchParams | null> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) return null;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_FORM_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return new URLSearchParams();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_FORM_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
  try {
    return new URLSearchParams(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    return null;
  }
}

const NO_STORE = { "Cache-Control": "no-store, private" } as const;

function withCookies(headers: Headers, cookies: readonly string[]): Headers {
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return headers;
}

function seeOther(location: string | URL, cookies: readonly string[] = []): Response {
  const headers = withCookies(new Headers({ ...NO_STORE, Location: String(location), "Referrer-Policy": "no-referrer" }), cookies);
  return new Response(null, { status: 303, headers });
}

function json(body: unknown, status: number, cookies: readonly string[] = [], extra: Record<string, string> = {}): Response {
  const headers = withCookies(new Headers({ ...NO_STORE, ...extra }), cookies);
  return Response.json(body, { status, headers });
}

const FAILURE_STATUS: Readonly<Record<AuthFailure, number>> = {
  rate_limited: 429,
  invalid_email: 400,
  invalid_code: 400,
  expired: 400,
  cancelled: 400,
  unsupported_method: 403,
  unavailable: 503,
};

export type AuthErrorBody = Readonly<{ status: "error"; error: AuthFailure; message: string; retryAfter?: number }>;

function failureJson(failure: AuthFailure, cookies: readonly string[] = [], retryAfter?: number): Response {
  const body: AuthErrorBody = { status: "error", error: failure, message: FAILURE_COPY[failure], ...(retryAfter && { retryAfter }) };
  return json(body, FAILURE_STATUS[failure], cookies, retryAfter ? { "Retry-After": String(retryAfter) } : {});
}

function forbidden(): Response {
  return new Response("Forbidden", { status: 403, headers: NO_STORE });
}

// ---- Handlers ----

export function createAuthHandlers(deps: AuthDeps) {
  const secureFor = (config: AuthConfig) => config.callback.protocol === "https:";
  const onOrigin = (config: AuthConfig, path: string) => new URL(path, config.callback.origin);
  const hostOf = (request: Request) => request.headers.get("host");

  const hintCookie = (secure: boolean) =>
    serializeCookie(AUTH_HINT_COOKIE, "1", { maxAge: AUTH_HINT_MAX_AGE, secure, httpOnly: false });
  const flashCookie = (method: SignInMethod, secure: boolean) =>
    serializeCookie(AUTH_FLASH_COOKIE, method, { maxAge: AUTH_FLASH_MAX_AGE, secure, httpOnly: false });

  function logFailure(step: AuthStep, error: unknown, provider?: SocialProvider) {
    const classified = classifyAuthError(step, error);
    const { failure, code, requestId } = classified;
    deps.log({ step, outcome: failure, ...(provider && { provider }), ...(code && { code }), ...(requestId && { requestId }) });
    return classified;
  }

  /** Saves the session and returns the cookies every finished sign-in sets. */
  async function finishSignIn(config: AuthConfig, auth: WorkosAuthentication, method: SignInMethod): Promise<string[]> {
    await deps.session.save(sessionToSave(auth), config.callback.href);
    const secure = secureFor(config);
    return [hintCookie(secure), flashCookie(method, secure)];
  }

  return {
    /** POST /auth/social — seal a PKCE flow and send the browser straight to the provider. */
    async socialStart(request: Request): Promise<Response> {
      const config = deps.config(hostOf(request));
      if (!config) return seeOther(new URL(signInHref("/", { error: "unavailable" }), request.url));
      if (!isSameOrigin(request, config.callback.origin)) return forbidden();

      const form = await readForm(request);
      const returnTo = safeReturnTo(form?.get("returnTo"));
      const provider = form?.get("provider");
      if (!isSocialProvider(provider) || !config.providers.includes(provider)) {
        deps.log({ step: "social_start", outcome: "unsupported_method" });
        return seeOther(onOrigin(config, signInHref(returnTo, { error: "unsupported_method" })));
      }

      const afterSignOut = parseAuthHint(readCookie(request.headers.get("cookie"), AUTH_HINT_COOKIE)) === "signed-out";
      try {
        const query = providerQueryParams(provider, afterSignOut);
        const { url, state, codeVerifier } = await deps.workos.authorizationUrl({
          provider,
          redirectUri: config.callback.href,
          ...(query && { providerQueryParams: query }),
        });
        const sealed = await sealFlow({ purpose: "oauth", state, codeVerifier, provider, returnTo }, deps.cookiePassword());
        deps.log({ step: "social_start", outcome: "redirected", provider });
        return seeOther(url, [flowCookie("oauth", sealed, secureFor(config))]);
      } catch (error) {
        const { failure } = logFailure("social_start", error, provider);
        return seeOther(onOrigin(config, signInHref(returnTo, { error: failure })));
      }
    },

    /** GET /auth/callback — finish a social sign-in. Always a redirect, never an error page. */
    async callback(request: Request): Promise<Response> {
      const config = deps.config(hostOf(request));
      if (!config) return seeOther(new URL("/", request.url));
      const secure = secureFor(config);
      const cookies = [expireFlowCookie("oauth", secure)];
      const cookieHeader = request.headers.get("cookie");
      const flow = await unsealFlow("oauth", readCookie(cookieHeader, FLOW_COOKIES.oauth.name), deps.cookiePassword());
      const returnTo = safeReturnTo(flow?.returnTo);
      const toSignIn = (extra: Record<string, string>, more: readonly string[] = []) =>
        seeOther(onOrigin(config, signInHref(returnTo, extra)), [...cookies, ...more]);

      const params = new URL(request.url).searchParams;
      const providerError = params.get("error");
      if (providerError) {
        const cancelled = providerError === "access_denied";
        deps.log({
          step: "callback",
          outcome: cancelled ? "cancelled" : "provider_error",
          code: providerError.slice(0, 64),
          ...(flow && { provider: flow.provider }),
        });
        return toSignIn(cancelled ? { notice: "cancelled" } : { error: "unavailable" });
      }

      const state = params.get("state");
      const code = params.get("code");
      if (!flow || !state || !code || code.length > 512 || !safeEqual(state, flow.state)) {
        deps.log({ step: "callback", outcome: "expired", ...(flow && { provider: flow.provider }) });
        return toSignIn({ error: "expired" });
      }

      try {
        const auth = await deps.workos.authenticateWithCode({
          code,
          codeVerifier: flow.codeVerifier,
          ...networkIdentity(request.headers),
        });
        const signedIn = await finishSignIn(config, auth, flow.provider);
        deps.log({ step: "callback", outcome: "signed_in", provider: flow.provider });
        return seeOther(onOrigin(config, returnTo), [...cookies, ...signedIn]);
      } catch (error) {
        // GitHub and Microsoft can return an address WorkOS has not verified;
        // WorkOS emails a code, and the learner finishes on /sign-in.
        const verification = emailVerificationRequired(error);
        if (verification) {
          const sealed = await sealFlow(
            { purpose: "pending", ...verification, provider: flow.provider, returnTo },
            deps.cookiePassword(),
          );
          deps.log({ step: "callback", outcome: "verification_required", provider: flow.provider });
          return toSignIn({ step: "verify-email" }, [flowCookie("pending", sealed, secure)]);
        }
        const { failure } = logFailure("callback", error, flow.provider);
        return toSignIn({ error: failure });
      }
    },

    /** POST /auth/email/send — email a 6-digit code. The code itself never leaves the server. */
    async emailSend(request: Request): Promise<Response> {
      const config = deps.config(hostOf(request));
      const asJson = wantsJson(request);
      if (!config) return asJson ? failureJson("unavailable") : seeOther(new URL(signInHref("/", { error: "unavailable" }), request.url));
      if (!isSameOrigin(request, config.callback.origin)) return forbidden();

      const form = await readForm(request);
      const returnTo = safeReturnTo(form?.get("returnTo"));
      const fail = (failure: AuthFailure, retryAfter?: number) =>
        asJson ? failureJson(failure, [], retryAfter) : seeOther(onOrigin(config, signInHref(returnTo, { error: failure })));
      const sent = (email: string, cookies: readonly string[] = []) =>
        asJson
          ? json({ status: "code_sent", email, resendAfter: RESEND_COOLDOWN_SECONDS }, 200, cookies)
          : seeOther(onOrigin(config, signInHref(returnTo, { step: "code" })), cookies);

      const email = normalizeEmail(form?.get("email"));
      if (!email) return fail("invalid_email");
      // A filled honeypot is a bot: answer as if the code went out.
      if (form?.get("website")) {
        deps.log({ step: "email_send", outcome: "honeypot" });
        return sent(email);
      }

      const password = deps.cookiePassword();
      const previous = await unsealFlow("email", readCookie(request.headers.get("cookie"), FLOW_COOKIES.email.name), password);
      const now = deps.now();
      if (previous?.email === email) {
        const wait = Math.ceil((previous.sentAt + RESEND_COOLDOWN_SECONDS * 1000 - now) / 1000);
        if (wait > 0) return fail("rate_limited", wait);
      }

      try {
        // Discard the response: it holds the plaintext code and the user id.
        await deps.workos.sendEmailCode({ email, ...networkIdentity(request.headers) });
      } catch (error) {
        const { failure, retryAfter } = logFailure("email_send", error);
        return fail(failure, retryAfter);
      }
      const sealed = await sealFlow({ purpose: "email", email, returnTo, sentAt: now }, password);
      deps.log({ step: "email_send", outcome: "code_sent" });
      return sent(email, [flowCookie("email", sealed, secureFor(config))]);
    },

    /** POST /auth/email/verify — finish an email code or a provider's email verification. */
    async emailVerify(request: Request): Promise<Response> {
      const config = deps.config(hostOf(request));
      const asJson = wantsJson(request);
      if (!config) return asJson ? failureJson("unavailable") : seeOther(new URL(signInHref("/", { error: "unavailable" }), request.url));
      if (!isSameOrigin(request, config.callback.origin)) return forbidden();

      const secure = secureFor(config);
      const form = await readForm(request);
      const intent = form?.get("intent") === "verify-email" ? "pending" : "email";
      const password = deps.cookiePassword();
      const cookieHeader = request.headers.get("cookie");
      const flow = intent === "pending"
        ? await unsealFlow("pending", readCookie(cookieHeader, FLOW_COOKIES.pending.name), password)
        : await unsealFlow("email", readCookie(cookieHeader, FLOW_COOKIES.email.name), password);
      const returnTo = safeReturnTo(flow?.returnTo ?? form?.get("returnTo"));
      const step = intent === "pending" ? "verify-email" : "code";

      const fail = (failure: AuthFailure, retryAfter?: number) => {
        // A wrong code keeps the flow for another try; anything else ends it.
        const cookies = failure === "invalid_code" || failure === "rate_limited" ? [] : [expireFlowCookie(intent, secure)];
        if (asJson) return failureJson(failure, cookies, retryAfter);
        const extra: Record<string, string> = cookies.length ? { error: failure } : { step, error: failure };
        return seeOther(onOrigin(config, signInHref(returnTo, extra)), cookies);
      };

      if (!flow) return fail("expired");
      const code = normalizeCode(form?.get("code"));
      if (!code) return fail("invalid_code");

      let auth: WorkosAuthentication;
      try {
        const identity = networkIdentity(request.headers);
        auth = flow.purpose === "pending"
          ? await deps.workos.authenticateWithEmailVerification({ pendingToken: flow.pendingToken, code, ...identity })
          : await deps.workos.authenticateWithEmailCode({ email: flow.email, code, ...identity });
      } catch (error) {
        const { failure, retryAfter } = logFailure("email_verify", error, flow.purpose === "pending" ? flow.provider : undefined);
        return fail(failure, retryAfter);
      }

      const method: SignInMethod = flow.purpose === "pending" ? flow.provider : "email";
      const cookies = [expireFlowCookie(intent, secure), ...(await finishSignIn(config, auth, method))];
      deps.log({ step: "email_verify", outcome: "signed_in", ...(flow.purpose === "pending" && { provider: flow.provider }) });
      return asJson
        ? json({ status: "signed_in", user: accountUser(auth.user), method, returnTo }, 200, cookies)
        : seeOther(onOrigin(config, returnTo), cookies);
    },

    /** GET /auth/session — who is signed in, refreshing the session when it is close to expiry. */
    async session(request: Request): Promise<Response> {
      const vary = { Vary: "Cookie" };
      const config = deps.config(hostOf(request));
      if (!config) return json({ status: "unavailable" }, 200, [], vary);

      const secure = secureFor(config);
      const cookieHeader = request.headers.get("cookie");
      const hint = parseAuthHint(readCookie(cookieHeader, AUTH_HINT_COOKIE));
      const clearHint = hint === "signed-in" ? [expireCookie(AUTH_HINT_COOKIE, { secure, httpOnly: false })] : [];
      // No session cookie, no SDK call: the common signed-out visit stays cheap.
      if (!readCookie(cookieHeader, deps.sessionCookie().name)) return json({ status: "signed-out" }, 200, clearHint, vary);

      let read: SessionRead;
      try {
        read = await deps.session.read(request, config);
      } catch (error) {
        logFailure("session", error);
        return json({ status: "unknown" }, 503, [], vary);
      }
      if (read.user) {
        const setHint = hint === "signed-in" ? [] : [hintCookie(secure)];
        return json({ status: "signed-in", user: accountUser(read.user) }, 200, [...read.setCookies, ...setHint], vary);
      }
      if (read.cleared) {
        deps.log({ step: "session", outcome: "ended" });
        return json({ status: "signed-out" }, 200, [...read.setCookies, ...clearHint], vary);
      }
      // The cookie is intact but could not be checked (a WorkOS blip): keep
      // the learner's state and let the browser ask again.
      deps.log({ step: "session", outcome: "unknown" });
      return json({ status: "unknown" }, 503, read.setCookies, vary);
    },

    /** POST /auth/sign-out — revoke the WorkOS session and clear every sign-in cookie, in place. */
    async signOut(request: Request): Promise<Response> {
      const config = deps.config(hostOf(request));
      if (config && !isSameOrigin(request, config.callback.origin)) return forbidden();
      const form = await readForm(request);
      const returnTo = safeReturnTo(form?.get("returnTo"));
      const secure = config ? secureFor(config) : new URL(request.url).protocol === "https:";
      const cookieHeader = request.headers.get("cookie");
      const session = deps.sessionCookie();

      const sealed = readCookie(cookieHeader, session.name);
      if (config && sealed) {
        try {
          const sessionId = await deps.session.id(sealed);
          if (sessionId) await deps.workos.revokeSession(sessionId);
          deps.log({ step: "sign_out", outcome: sessionId ? "revoked" : "no_session_id" });
        } catch (error) {
          // The cookie is cleared regardless; an unrevoked session expires on its own.
          logFailure("sign_out", error);
        }
      }

      const cookies = [
        expireCookie(session.name, { secure, sameSite: session.sameSite, ...(session.domain && { domain: session.domain }) }),
        expireFlowCookie("oauth", secure),
        expireFlowCookie("email", secure),
        expireFlowCookie("pending", secure),
        expireCookie(AUTH_FLASH_COOKIE, { secure, httpOnly: false }),
        serializeCookie(AUTH_HINT_COOKIE, "0", { maxAge: SIGNED_OUT_HINT_MAX_AGE, secure, httpOnly: false }),
        // Left behind by the AuthKit proxy this app no longer runs.
        ...cookieNames(cookieHeader)
          .filter((name) => name === PKCE_COOKIE_PREFIX || name.startsWith(`${PKCE_COOKIE_PREFIX}-`))
          .map((name) => expireCookie(name, { secure })),
      ];
      return wantsJson(request)
        ? json({ status: "signed-out" }, 200, cookies)
        : seeOther(config ? onOrigin(config, returnTo) : new URL(returnTo, request.url), cookies);
    },

    /** GET /auth/sign-in — old links and the WorkOS "initiate login" URI land on /sign-in. */
    legacySignIn(request: Request): Response {
      const returnTo = new URL(request.url).searchParams.get("returnTo");
      deps.log({ step: "legacy_sign_in", outcome: "redirected" });
      return new Response(null, {
        status: 307,
        headers: { ...NO_STORE, Location: new URL(signInHref(safeReturnTo(returnTo)), request.url).href },
      });
    },
  };
}
