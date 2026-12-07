// Script-readable cookies that let static pages paint the right header
// before the session check returns. They hold no personal data, and nothing
// trusts them for access: the HttpOnly AuthKit session decides that.
import { isSignInMethod, type SignInMethod } from "./providers";

/** `1` after a sign-in, `0` after a sign-out (so providers offer an account chooser). */
export const AUTH_HINT_COOKIE = "dv-auth";
/** The method that just finished a redirect sign-in, read once by the page it lands on. */
export const AUTH_FLASH_COOKIE = "dv-auth-flash";

export const AUTH_HINT_MAX_AGE = 60 * 60 * 24 * 400;
export const SIGNED_OUT_HINT_MAX_AGE = 60 * 60 * 24 * 30;
export const AUTH_FLASH_MAX_AGE = 60;

export type AuthHint = "signed-in" | "signed-out" | "none";

export function parseAuthHint(value: string | undefined): AuthHint {
  return value === "1" ? "signed-in" : value === "0" ? "signed-out" : "none";
}

export function parseAuthFlash(value: string | undefined): SignInMethod | null {
  return isSignInMethod(value) ? value : null;
}

// Runs from <head> before first paint. With a likely session the header
// shows a placeholder where the account button will be instead of flashing
// "Sign in". Cookies can be blocked; the header then waits for the check.
export const AUTH_HINT_SCRIPT = `(function () {
  try {
    if (/(?:^|;\\s*)${AUTH_HINT_COOKIE}=1(?:;|$)/.test(document.cookie)) document.documentElement.dataset.auth = 'likely';
  } catch (error) {}
})();`;
