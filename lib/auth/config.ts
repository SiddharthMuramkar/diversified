// Server-side sign-in configuration. Auth runs only on the one canonical
// origin named by NEXT_PUBLIC_WORKOS_REDIRECT_URI; every alias stays public.
import { parseSocialProviders, type SocialProvider } from "./providers";

type Env = Readonly<Record<string, string | undefined>>;

export type AuthConfig = Readonly<{
  /** `<origin>/auth/callback` on the canonical origin. */
  callback: URL;
  clientId: string;
  providers: readonly SocialProvider[];
}>;

/** What the browser may know: where sign-in runs and which buttons to show. */
export type PublicAuthConfig = Readonly<{
  origin: string;
  providers: readonly SocialProvider[];
}>;

export function configuredAuth(env: Env = process.env): AuthConfig | null {
  const uri = env.NEXT_PUBLIC_WORKOS_REDIRECT_URI;
  const clientId = env.WORKOS_CLIENT_ID;
  // The API key sends email codes and completes every sign-in; without it
  // the site is public-only rather than half signed in.
  if (!clientId || !env.WORKOS_API_KEY || (env.WORKOS_COOKIE_PASSWORD?.length ?? 0) < 32 || !uri) return null;

  const callback = URL.parse(uri);
  if (!callback || uri !== `${callback.origin}/auth/callback`) return null;
  const isLocal = callback.protocol === "http:" && callback.hostname === "localhost";
  if (callback.protocol !== "https:" && !isLocal) return null;

  return { callback, clientId, providers: parseSocialProviders(env.AUTH_SOCIAL_PROVIDERS) };
}

/**
 * The configuration for a request's `Host`, or null on an alias. The host can
 * only opt out: an alias cannot share cookies or browser state with the
 * canonical origin, so it never starts or finishes a sign-in.
 */
export function authForHost(host: string | null, env: Env = process.env): AuthConfig | null {
  const config = configuredAuth(env);
  return config && host?.toLowerCase() === config.callback.host ? config : null;
}

export function publicAuthConfig(env: Env = process.env): PublicAuthConfig | null {
  const config = configuredAuth(env);
  return config && { origin: config.callback.origin, providers: config.providers };
}

export type SessionCookie = Readonly<{
  name: string;
  domain: string | undefined;
  sameSite: "lax" | "strict" | "none";
}>;

/**
 * The AuthKit session cookie's name and scope, read the way
 * `@workos-inc/authkit-nextjs` reads them, so sign-out expires exactly the
 * cookie the SDK wrote.
 */
export function sessionCookie(env: Env = process.env): SessionCookie {
  const sameSite = env.WORKOS_COOKIE_SAMESITE?.toLowerCase();
  return {
    name: env.WORKOS_COOKIE_NAME || "wos-session",
    domain: env.WORKOS_COOKIE_DOMAIN || undefined,
    sameSite: sameSite === "strict" || sameSite === "none" ? sameSite : "lax",
  };
}
