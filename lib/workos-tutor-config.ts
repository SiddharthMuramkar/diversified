export function configuredWorkosCallback(): URL | null {
  const uri = process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI;
  if (!process.env.WORKOS_CLIENT_ID || (process.env.WORKOS_COOKIE_PASSWORD?.length ?? 0) < 32 || !uri) {
    return null;
  }

  const callback = URL.parse(uri);
  if (!callback || uri !== `${callback.origin}/auth/callback`) return null;
  const isLocal = callback.protocol === "http:" && callback.hostname === "localhost";
  return callback.protocol === "https:" || isLocal ? callback : null;
}

// Redirects come from configuration. The request's host can only opt out:
// an alias cannot share the PKCE cookie or browser progress with this origin.
export function workosCallback(host: string | null): URL | null {
  const callback = configuredWorkosCallback();
  return callback && host?.toLowerCase() === callback.host ? callback : null;
}
