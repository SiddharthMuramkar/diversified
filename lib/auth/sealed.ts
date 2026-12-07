// Short-lived, encrypted cookies that carry a sign-in between requests.
//
// Each flow is sealed with WORKOS_COOKIE_PASSWORD (iron-session), expires
// after ten minutes, and names its purpose, so one flow's cookie can never be
// replayed as another's.
import { sealData, unsealData } from "iron-session";
import { z } from "zod";
import { SOCIAL_PROVIDERS } from "./providers";

export const FLOW_TTL_SECONDS = 600;

export const FLOW_COOKIES = {
  /** PKCE verifier and state for a social sign-in; sent only to the callback. */
  oauth: { name: "dv-oauth", path: "/auth/callback" },
  /** The address an email code went to. The browser never supplies it again. */
  email: { name: "dv-auth-email", path: "/" },
  /** A provider sign-in that needs its email address verified first. */
  pending: { name: "dv-auth-pending", path: "/" },
} as const;

const returnTo = z.string().min(1).max(2048);
const email = z.string().min(3).max(254);

const OAuthFlow = z.strictObject({
  purpose: z.literal("oauth"),
  state: z.string().min(16).max(512),
  codeVerifier: z.string().min(43).max(128),
  provider: z.enum(SOCIAL_PROVIDERS),
  returnTo,
});

const EmailFlow = z.strictObject({
  purpose: z.literal("email"),
  email,
  returnTo,
  /** When the last code was sent, in epoch milliseconds, for the resend cooldown. */
  sentAt: z.number().int().nonnegative(),
});

const PendingFlow = z.strictObject({
  purpose: z.literal("pending"),
  pendingToken: z.string().min(1).max(512),
  email,
  provider: z.enum(SOCIAL_PROVIDERS),
  returnTo,
});

const FLOWS = { oauth: OAuthFlow, email: EmailFlow, pending: PendingFlow } as const;

export type FlowPurpose = keyof typeof FLOWS;
export type Flow<P extends FlowPurpose> = z.infer<(typeof FLOWS)[P]>;
export type OAuthFlow = Flow<"oauth">;
export type EmailFlow = Flow<"email">;
export type PendingFlow = Flow<"pending">;

export async function sealFlow<P extends FlowPurpose>(flow: Flow<P>, password: string): Promise<string> {
  return sealData(flow, { password, ttl: FLOW_TTL_SECONDS });
}

/** The flow, or null when the seal is missing, tampered with, expired or for another purpose. */
export async function unsealFlow<P extends FlowPurpose>(
  purpose: P,
  sealed: string | undefined,
  password: string,
): Promise<Flow<P> | null> {
  if (!sealed || sealed.length > 4096) return null;
  try {
    const data = await unsealData<unknown>(sealed, { password, ttl: FLOW_TTL_SECONDS });
    const parsed = FLOWS[purpose].safeParse(data);
    return parsed.success ? (parsed.data as Flow<P>) : null;
  } catch {
    return null;
  }
}

export type CookieOptions = Readonly<{
  path?: string;
  /** Seconds; 0 expires the cookie now. */
  maxAge: number;
  secure: boolean;
  httpOnly?: boolean;
  sameSite?: "lax" | "strict" | "none";
  domain?: string;
}>;

const EPOCH = new Date(0).toUTCString();

/** One `Set-Cookie` header value. Values here are seals or fixed tokens, never raw user input. */
export function serializeCookie(name: string, value: string, options: CookieOptions): string {
  const sameSite = options.sameSite ?? "lax";
  const parts = [
    `${name}=${value}`,
    `Path=${options.path ?? "/"}`,
    `Max-Age=${options.maxAge}`,
    `SameSite=${sameSite[0].toUpperCase()}${sameSite.slice(1)}`,
  ];
  if (options.maxAge === 0) parts.push(`Expires=${EPOCH}`);
  if (options.httpOnly ?? true) parts.push("HttpOnly");
  if (options.domain) parts.push(`Domain=${options.domain}`);
  if (options.secure || sameSite === "none") parts.push("Secure");
  return parts.join("; ");
}

export function expireCookie(name: string, options: Omit<CookieOptions, "maxAge">): string {
  return serializeCookie(name, "", { ...options, maxAge: 0 });
}

export function flowCookie(purpose: FlowPurpose, sealed: string, secure: boolean): string {
  return serializeCookie(FLOW_COOKIES[purpose].name, sealed, {
    path: FLOW_COOKIES[purpose].path,
    maxAge: FLOW_TTL_SECONDS,
    secure,
  });
}

export function expireFlowCookie(purpose: FlowPurpose, secure: boolean): string {
  return expireCookie(FLOW_COOKIES[purpose].name, { path: FLOW_COOKIES[purpose].path, secure });
}

/** Reads one cookie from a `Cookie` request header. */
export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return undefined;
}

/** Every cookie name in a `Cookie` request header. */
export function cookieNames(header: string | null): string[] {
  if (!header) return [];
  return header.split(";").map((part) => part.split("=", 1)[0].trim()).filter(Boolean);
}
