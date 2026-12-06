import { HOME_HREF, SIGN_IN_HREF, SIGN_UP_HREF } from './site-nav';

// Where a visitor goes back to after signing in.
//
// The sign in and sign up links carry the page the visitor is on, and the
// sign-in route hands it to the sign-in service. The value arrives in a URL,
// so anyone can write anything there. Only a plain path on this site is
// accepted; everything else becomes the home page.

const RETURN_TO_PARAM = 'returnTo';
const MAX_LENGTH = 512;
// A stand-in for this site's address, used only to see where a path resolves.
const SITE = 'https://site.invalid';

function isPlainSitePath(path: string) {
  // One leading slash, then no second slash anywhere in a row: "//host" and
  // "/\host" are other sites to a browser.
  if (!path.startsWith('/') || path.includes('//') || path.includes('\\')) return false;
  // No spaces, tabs, line breaks or other control characters. Browsers drop
  // some of them while reading a URL, which can turn "/\t/host" into "//host".
  if (/[\s\u0000-\u001f\u007f]/u.test(path)) return false;
  return true;
}

/** The path to return to after signing in: `value` if it is a plain path on this site, otherwise the home page. */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value || value.length > MAX_LENGTH || !isPlainSitePath(value)) return HOME_HREF;

  // The same checks again on the decoded text, so "%2F%2Fhost" and "%5Chost"
  // cannot slip a second slash or a backslash past them.
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return HOME_HREF;
  }
  if (!isPlainSitePath(decoded)) return HOME_HREF;

  // Last, ask the URL parser: the path must stay on the site it started from.
  let resolved: URL;
  try {
    resolved = new URL(value, SITE);
  } catch {
    return HOME_HREF;
  }
  if (resolved.origin !== SITE) return HOME_HREF;

  // The sign-in routes and the API are not pages to come back to.
  if (/^\/(?:auth|api)(?:[/?#]|$)/u.test(resolved.pathname)) return HOME_HREF;

  return value;
}

function withReturnPath(href: string, pathname: string) {
  const path = safeReturnPath(pathname);
  // The home page is where sign-in returns to anyway.
  if (path === HOME_HREF) return href;
  return `${href}${href.includes('?') ? '&' : '?'}${RETURN_TO_PARAM}=${encodeURIComponent(path)}`;
}

/** The sign-in link for a visitor on `pathname`, so signing in brings them back there. */
export function signInHref(pathname: string) {
  return withReturnPath(SIGN_IN_HREF, pathname);
}

/** The sign-up link for a visitor on `pathname`. */
export function signUpHref(pathname: string) {
  return withReturnPath(SIGN_UP_HREF, pathname);
}

/** The return path a sign-in request asks for, made safe. */
export function returnPathFrom(searchParams: URLSearchParams) {
  return safeReturnPath(searchParams.get(RETURN_TO_PARAM));
}
