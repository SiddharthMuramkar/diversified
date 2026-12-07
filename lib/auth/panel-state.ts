// The sign-in panel's state machine: choose a method, enter the emailed code,
// or verify a provider's address. Pure, so every transition is testable.
import { FAILURE_COPY, type AuthFailure } from "./failures";
import { CODE_LENGTH, cleanCode } from "./input";
import { isSignInMethod, type SignInMethod, type SocialProvider } from "./providers";

/** A started code step survives closing the dialog for as long as the code is valid. */
export const RESUME_WINDOW_MS = 10 * 60 * 1000;
export const LAST_METHOD_KEY = "dv-auth-last-method";

export type PanelStep = "choose" | "code" | "verify-email";
export type PanelBusy = null | "send" | "verify" | SocialProvider;
export type PanelError = Readonly<{ failure: AuthFailure; message: string }>;

export type PanelState = Readonly<{
  step: PanelStep;
  /** The email field. */
  email: string;
  /** Where the code went. */
  sentTo: string | null;
  code: string;
  busy: PanelBusy;
  error: PanelError | null;
  /** Epoch ms when "Resend code" unlocks. */
  resendAt: number;
  /** Epoch ms of the last code sent, for resuming the code step. */
  sentAt: number;
  /** A full code was just entered; the panel submits it once. */
  submitRequested: boolean;
}>;

export type PanelAction =
  | { type: "email-changed"; value: string }
  | { type: "send-started" }
  | { type: "send-succeeded"; email: string; resendAfter: number; now: number }
  | { type: "send-failed"; failure: AuthFailure; message?: string; retryAfter?: number; now: number }
  | { type: "code-changed"; value: string }
  | { type: "verify-started" }
  | { type: "verify-failed"; failure: AuthFailure; message?: string; retryAfter?: number; now: number }
  | { type: "verify-succeeded" }
  | { type: "social-started"; provider: SocialProvider }
  | { type: "social-reset" }
  | { type: "use-different-email" }
  | { type: "reopened"; now: number }
  | { type: "error-shown"; failure: AuthFailure };

export function panelError(failure: AuthFailure, message?: string): PanelError {
  return { failure, message: message || FAILURE_COPY[failure] };
}

export function initialPanelState(init: Partial<Pick<PanelState, "step" | "email" | "sentTo" | "error">> = {}): PanelState {
  return {
    step: init.step ?? "choose",
    email: init.email ?? "",
    sentTo: init.sentTo ?? null,
    code: "",
    busy: null,
    error: init.error ?? null,
    resendAt: 0,
    sentAt: 0,
    submitRequested: false,
  };
}

export function panelReducer(state: PanelState, action: PanelAction): PanelState {
  switch (action.type) {
    case "email-changed":
      return { ...state, email: action.value, error: state.error?.failure === "invalid_email" ? null : state.error };
    case "send-started":
      return { ...state, busy: "send", error: null };
    case "send-succeeded":
      return {
        ...state,
        step: "code",
        sentTo: action.email,
        email: action.email,
        code: "",
        busy: null,
        error: null,
        resendAt: action.now + action.resendAfter * 1000,
        sentAt: action.now,
        submitRequested: false,
      };
    case "send-failed":
      return {
        ...state,
        busy: null,
        error: panelError(action.failure, action.message),
        resendAt: action.retryAfter ? action.now + action.retryAfter * 1000 : state.resendAt,
      };
    case "code-changed": {
      const code = cleanCode(action.value);
      const complete = code.length === CODE_LENGTH && code !== state.code && state.busy === null;
      return { ...state, code, error: code === state.code ? state.error : null, submitRequested: complete };
    }
    case "verify-started":
      return { ...state, busy: "verify", error: null, submitRequested: false };
    case "verify-failed": {
      // Clear a rejected code so the next one is typed fresh and cannot resubmit itself.
      const clearCode = action.failure === "invalid_code" || action.failure === "rate_limited";
      const ended = action.failure === "expired";
      return {
        ...state,
        step: ended && state.step === "code" ? "choose" : state.step,
        code: clearCode || ended ? "" : state.code,
        busy: null,
        error: panelError(action.failure, action.message),
        resendAt: action.retryAfter ? action.now + action.retryAfter * 1000 : state.resendAt,
        submitRequested: false,
      };
    }
    case "verify-succeeded":
      return { ...initialPanelState(), email: state.email };
    case "social-started":
      return { ...state, busy: action.provider, error: null };
    case "social-reset":
      // Back from the provider through the browser's back button.
      return state.busy !== null && state.busy !== "send" && state.busy !== "verify" ? { ...state, busy: null } : state;
    case "use-different-email":
      return { ...state, step: "choose", code: "", error: null, sentTo: null, submitRequested: false };
    case "reopened":
      return state.step === "code" && action.now - state.sentAt > RESUME_WINDOW_MS
        ? { ...state, step: "choose", code: "", sentTo: null, busy: null, submitRequested: false }
        : { ...state, busy: state.busy === "send" || state.busy === "verify" ? state.busy : null };
    case "error-shown":
      return { ...state, error: panelError(action.failure) };
  }
}

/** Whole seconds until another code can be sent. */
export function resendSecondsLeft(state: PanelState, now: number): number {
  return Math.max(0, Math.ceil((state.resendAt - now) / 1000));
}

export function formatCountdown(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function parseLastMethod(value: string | null | undefined): SignInMethod | null {
  return isSignInMethod(value) ? value : null;
}

/**
 * In-app browsers (Instagram, Facebook, LinkedIn and others) that Google
 * refuses to sign in from. The panel hides Google there and points to email.
 */
export function isEmbeddedBrowser(userAgent: string): boolean {
  return /\b(FBAN|FBAV|FB_IAB|FBIOS|Instagram|LinkedInApp|MicroMessenger|Snapchat|Line\/|TikTok|musical_ly|BytedanceWebview)\b/i.test(userAgent);
}
