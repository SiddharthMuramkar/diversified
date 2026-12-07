import "server-only";

// The real sign-in dependencies, and the only module that imports the WorkOS
// SDK. `@workos-inc/authkit-nextjs` is used for its session cookie alone
// (authkit, saveSession) and for its configured WorkOS client; every page
// and step of sign-in is this app's own. test/auth-boundaries.test.ts keeps
// it that way.
import { unsealData } from "iron-session";
import { NextRequest } from "next/server";
import { authForHost, sessionCookie } from "./config";
import { createAuthHandlers, type AuthDeps, type SessionRead } from "./handlers";
import { PROVIDERS } from "./providers";
import { readCookie } from "./sealed";

type AuthKit = typeof import("@workos-inc/authkit-nextjs");
type SdkSession = Parameters<AuthKit["saveSession"]>[0];

// Loaded on first use: the SDK pulls in `server-only` and next/headers, and
// public pages never need it.
let authKit: Promise<AuthKit> | undefined;
const loadAuthKit = () => (authKit ??= import("@workos-inc/authkit-nextjs"));

async function userManagement() {
  const { getWorkOS } = await loadAuthKit();
  return getWorkOS().userManagement;
}

function cookiePassword(): string {
  return process.env.WORKOS_COOKIE_PASSWORD ?? "";
}

function clientId(): string {
  return process.env.WORKOS_CLIENT_ID ?? "";
}

/** The `sid` claim of an access token. The token came out of our own seal, so it is not re-verified here. */
function sessionIdFromAccessToken(token: string): string | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sid?: unknown };
    return typeof claims.sid === "string" && claims.sid ? claims.sid : null;
  } catch {
    return null;
  }
}

async function readSession(request: Request, redirectUri: string): Promise<SessionRead> {
  const { authkit } = await loadAuthKit();
  // The SDK reads only the URL, headers and cookies. Next's own request comes
  // from another copy of `next/server`, so `instanceof` fails and wrapping it
  // fails undici's brand check; a fresh request from those parts is safe.
  const nextRequest = new NextRequest(request.url, { headers: request.headers });
  const { session, headers } = await authkit(nextRequest, { redirectUri });
  const name = sessionCookie().name;
  // Forward only the session cookie: the SDK can also queue a PKCE cookie for
  // its hosted sign-in, which this app never uses.
  const setCookies = headers.getSetCookie().filter((cookie) => cookie.startsWith(`${name}=`));
  const cleared = setCookies.some((cookie) => cookie.startsWith(`${name}=;`) && /max-age=0/i.test(cookie));
  return { user: session.user ?? null, setCookies, cleared };
}

const deps: AuthDeps = {
  config: (host) => authForHost(host),
  cookiePassword,
  sessionCookie: () => sessionCookie(),
  workos: {
    async authorizationUrl({ provider, redirectUri, providerQueryParams }) {
      const users = await userManagement();
      return users.getAuthorizationUrlWithPKCE({
        provider: PROVIDERS[provider].workosId,
        clientId: clientId(),
        redirectUri,
        ...(providerQueryParams && { providerQueryParams }),
      });
    },
    async authenticateWithCode({ code, codeVerifier, ipAddress, userAgent }) {
      const users = await userManagement();
      return users.authenticateWithCode({ clientId: clientId(), code, codeVerifier, ipAddress, userAgent });
    },
    async sendEmailCode({ email, ipAddress, userAgent }) {
      const users = await userManagement();
      // WorkOS emails the code. The response carries it in plain text, so it
      // is dropped here and never reaches a handler, a log or the browser.
      await users.createMagicAuth({ email, ipAddress, userAgent });
    },
    async authenticateWithEmailCode({ email, code, ipAddress, userAgent }) {
      const users = await userManagement();
      return users.authenticateWithMagicAuth({ clientId: clientId(), email, code, ipAddress, userAgent });
    },
    async authenticateWithEmailVerification({ pendingToken, code, ipAddress, userAgent }) {
      const users = await userManagement();
      return users.authenticateWithEmailVerification({
        clientId: clientId(),
        pendingAuthenticationToken: pendingToken,
        code,
        ipAddress,
        userAgent,
      });
    },
    async revokeSession(sessionId) {
      const users = await userManagement();
      await users.revokeSession({ sessionId });
    },
  },
  session: {
    async save(session, originUrl) {
      const { saveSession } = await loadAuthKit();
      // The user object is WorkOS's own, passed through untouched.
      await saveSession(session as unknown as SdkSession, originUrl);
    },
    read: (request, config) => readSession(request, config.callback.href),
    async id(sealed) {
      try {
        const data = await unsealData<{ accessToken?: unknown }>(sealed, { password: cookiePassword() });
        return typeof data.accessToken === "string" ? sessionIdFromAccessToken(data.accessToken) : null;
      } catch {
        return null;
      }
    },
  },
  // Outcome, step and WorkOS request id only: never an address, code or token.
  log: (event) => console.info(JSON.stringify({ event: "auth", ...event })),
  now: () => Date.now(),
};

export const authHandlers = createAuthHandlers(deps);

/**
 * The signed-in WorkOS user id for an API request, and any refreshed session
 * cookie to send back. Browser content cannot supply an identity.
 */
export async function requestUserId(request: NextRequest): Promise<{ userId: string | null; headers: Headers }> {
  const headers = new Headers();
  const config = authForHost(request.headers.get("host"));
  if (!config || !readCookie(request.headers.get("cookie"), sessionCookie().name)) return { userId: null, headers };
  const { user, setCookies } = await readSession(request, config.callback.href);
  for (const cookie of setCookies) headers.append("Set-Cookie", cookie);
  return { userId: user?.id ?? null, headers };
}
