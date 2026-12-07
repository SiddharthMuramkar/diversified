// Where a finished sign-in lands. Client-safe.
//
// A return path is untrusted input: it arrives in query strings and form
// fields. It may only name a page on this origin, and never a sign-in step,
// so a crafted link cannot bounce a learner off-site or into a loop.

const SENTINEL_ORIGIN = "https://return-to.invalid";
const MAX_LENGTH = 2048;
// Backslashes (browsers read them as slashes), whitespace and control characters.
const UNSAFE = /[\\\s\u0000-\u001f\u007f-\u009f]/;
const LOOPING_PATHS = ["/auth", "/sign-in", "/api"];

export const DEFAULT_RETURN_TO = "/";

export function safeReturnTo(value: unknown): string {
  if (typeof value !== "string" || value.length < 1 || value.length > MAX_LENGTH) return DEFAULT_RETURN_TO;
  if (!value.startsWith("/") || value.startsWith("//") || UNSAFE.test(value)) return DEFAULT_RETURN_TO;

  // `new URL` rather than `URL.parse`: this also runs in older Safari.
  let url: URL;
  try {
    url = new URL(value, SENTINEL_ORIGIN);
  } catch {
    return DEFAULT_RETURN_TO;
  }
  if (url.origin !== SENTINEL_ORIGIN) return DEFAULT_RETURN_TO;

  // Dot segments are resolved here, so `/a/..//x` cannot become `//x`.
  const path = `${url.pathname}${url.search}${url.hash}`;
  if (!path.startsWith("/") || path.startsWith("//")) return DEFAULT_RETURN_TO;
  const loops = LOOPING_PATHS.some((prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`));
  return loops ? DEFAULT_RETURN_TO : path;
}

/** The `/sign-in` page address that returns to `returnTo`, plus any extra query parameters. */
export function signInHref(returnTo: string, extra: Readonly<Record<string, string>> = {}): string {
  const params = new URLSearchParams(extra);
  const safe = safeReturnTo(returnTo);
  if (safe !== DEFAULT_RETURN_TO) params.set("returnTo", safe);
  const query = params.toString();
  return query ? `/sign-in?${query}` : "/sign-in";
}
