// Cleaning what a learner types or pastes into the sign-in form. Client-safe;
// the server runs the same rules on whatever arrives.

export const CODE_LENGTH = 6;
export const MAX_EMAIL_LENGTH = 254;

// One @, something on each side, a dot in the domain, no spaces. WorkOS is the
// real judge; this only catches typos before a round trip.
const EMAIL_SHAPE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= MAX_EMAIL_LENGTH && EMAIL_SHAPE.test(email) ? email : null;
}

/**
 * The digits of a pasted or typed code, at most six. Handles "123 456",
 * "123-456", full-width digits and "Your code is 123456".
 */
export function cleanCode(value: string): string {
  return value.normalize("NFKC").replace(/\D/g, "").slice(0, CODE_LENGTH);
}

/** A complete code, or null. */
export function normalizeCode(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 64) return null;
  const code = cleanCode(value);
  return code.length === CODE_LENGTH ? code : null;
}
