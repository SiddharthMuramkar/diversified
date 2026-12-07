// What can go wrong in a sign-in, in words a learner can act on. Client-safe.
//
// WorkOS errors are matched by shape (name, status, code) rather than by
// class, so this module never imports the SDK and its mapping survives an
// SDK upgrade that moves classes around.

export const AUTH_FAILURES = [
  "rate_limited",
  "invalid_email",
  "invalid_code",
  "expired",
  "cancelled",
  "unsupported_method",
  "unavailable",
] as const;

export type AuthFailure = (typeof AUTH_FAILURES)[number];

export const FAILURE_COPY: Readonly<Record<AuthFailure, string>> = {
  rate_limited: "Too many attempts. Wait a moment, then try again.",
  invalid_email: "Enter a valid email address, like name@example.com.",
  invalid_code: "That code didn’t match. Check the latest email and try again.",
  expired: "That sign-in expired. Start again — it only takes a moment.",
  cancelled: "Sign-in was cancelled. Choose a way to continue.",
  unsupported_method: "That sign-in method isn’t available. Try another way.",
  unavailable: "Sign-in is unavailable right now. Try again in a minute.",
};

export function isAuthFailure(value: unknown): value is AuthFailure {
  return typeof value === "string" && (AUTH_FAILURES as readonly string[]).includes(value);
}

/** The sign-in step that called WorkOS; the same error means different things in each. */
export type AuthStep = "social_start" | "callback" | "email_send" | "email_verify" | "session" | "sign_out";

export type ClassifiedError = Readonly<{
  failure: AuthFailure;
  /** WorkOS error code, when it sent one. Safe to log: it names a condition, not a person. */
  code?: string;
  requestId?: string;
  /** Seconds to wait, for `rate_limited`. */
  retryAfter?: number;
}>;

type ErrorShape = {
  name?: unknown;
  status?: unknown;
  code?: unknown;
  error?: unknown;
  requestID?: unknown;
  retryAfter?: unknown;
};

function text(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

export function classifyAuthError(step: AuthStep, error: unknown): ClassifiedError {
  if (typeof error !== "object" || error === null) return { failure: "unavailable" };
  const shape = error as ErrorShape;
  const status = typeof shape.status === "number" ? shape.status : undefined;
  const code = text(shape.code) ?? text(shape.error);
  const requestId = text(shape.requestID);
  const base = { ...(code && { code }), ...(requestId && { requestId }) };

  if (shape.name === "RateLimitExceededException" || status === 429) {
    const retryAfter = typeof shape.retryAfter === "number" && shape.retryAfter > 0 ? Math.ceil(shape.retryAfter) : 30;
    return { failure: "rate_limited", retryAfter, ...base };
  }
  const lower = code?.toLowerCase() ?? "";
  // AuthKit-only steps (MFA, organization choice, SSO) and methods turned off
  // in the WorkOS dashboard.
  if (shape.name === "AuthenticationException" || status === 403 || /not_(allowed|enabled|supported)|disabled|sso_required/.test(lower)) {
    return { failure: "unsupported_method", ...base };
  }
  // A network failure, a timeout, a WorkOS outage or a rejected API key:
  // nothing the learner did.
  if (status === undefined || status >= 500 || status === 401) return { failure: "unavailable", ...base };
  if (lower.includes("expired")) return { failure: "expired", ...base };

  switch (step) {
    case "email_send":
      return { failure: status === 422 || status === 400 ? "invalid_email" : "unavailable", ...base };
    case "email_verify":
      // WorkOS answers a wrong, used or superseded code with a 4xx.
      return { failure: "invalid_code", ...base };
    case "callback":
      // An authorization code that was already used or never matched this verifier.
      return { failure: "expired", ...base };
    default:
      return { failure: "unavailable", ...base };
  }
}

/** The pending token and address WorkOS returns when a provider's email still needs verifying. */
export function emailVerificationRequired(error: unknown): { pendingToken: string; email: string } | null {
  if (typeof error !== "object" || error === null) return null;
  const shape = error as { code?: unknown; pendingAuthenticationToken?: unknown; rawData?: { user?: { email?: unknown } } };
  if (shape.code !== "email_verification_required") return null;
  const pendingToken = text(shape.pendingAuthenticationToken);
  const email = text(shape.rawData?.user?.email);
  return pendingToken && email ? { pendingToken, email } : null;
}
