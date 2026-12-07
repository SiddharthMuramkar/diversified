"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useReducer, useRef, useState, type FormEvent, type MouseEvent } from "react";
import BrandMark from "@/app/_frame/brand-mark";
import { BRAND_NAME } from "@/lib/brand";
import { FAILURE_COPY, isAuthFailure, type AuthFailure } from "@/lib/auth/failures";
import type { AccountUser } from "@/lib/auth/handlers";
import { CODE_LENGTH, MAX_EMAIL_LENGTH, normalizeEmail } from "@/lib/auth/input";
import {
  LAST_METHOD_KEY,
  formatCountdown,
  initialPanelState,
  isEmbeddedBrowser,
  panelError,
  panelReducer,
  parseLastMethod,
  type PanelStep,
} from "@/lib/auth/panel-state";
import { PROVIDERS, isSignInMethod, isSocialProvider, type SignInMethod, type SocialProvider } from "@/lib/auth/providers";
import { signInHref } from "@/lib/auth/return-to";
import { useAuth } from "./auth-provider";
import OtpInput from "./otp-input";
import { ProviderMark } from "./provider-buttons";
import styles from "./sign-in.module.css";

type PostResult = { status: number; body: Record<string, unknown> };

async function postForm(path: string, fields: Record<string, string>): Promise<PostResult> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(fields),
      credentials: "same-origin",
    });
    const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    return { status: response.status, body };
  } catch {
    return { status: 0, body: {} };
  }
}

function failureOf({ body }: PostResult): { failure: AuthFailure; message?: string; retryAfter?: number } {
  const failure = isAuthFailure(body.error) ? body.error : "unavailable";
  return {
    failure,
    ...(typeof body.message === "string" && { message: body.message }),
    ...(typeof body.retryAfter === "number" && { retryAfter: body.retryAfter }),
  };
}

function isAccountUser(value: unknown): value is AccountUser {
  const user = value as AccountUser | null;
  return !!user && typeof user.name === "string" && typeof user.email === "string" && typeof user.initials === "string";
}

/** Whole seconds until `until` (epoch ms), ticking once a second, before paint. */
function useSecondsUntil(until: number): number {
  const [left, setLeft] = useState(0);
  useLayoutEffect(() => {
    const update = () => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(seconds);
      return seconds;
    };
    if (!update()) return;
    const timer = setInterval(() => {
      if (!update()) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  return left;
}

export type SignInPanelProps = Readonly<{
  mode: "dialog" | "page";
  titleId: string;
  providers: readonly SocialProvider[];
  returnTo: string;
  /** Changes each time the dialog opens. */
  openedAt?: number;
  initialStep?: PanelStep;
  /** The address a code already went to (the no-JavaScript code step, or a provider's verification). */
  initialEmail?: string;
  pendingProvider?: SocialProvider;
  notice?: "cancelled" | null;
  initialError?: AuthFailure | null;
}>;

// The one sign-in surface, in the dialog and on /sign-in. Every step is a
// real form that posts to a route handler, so it works before JavaScript
// loads; with JavaScript the email steps run in place.
export default function SignInPanel({
  mode, titleId, providers, returnTo, openedAt = 0, initialStep = "choose", initialEmail, pendingProvider, notice, initialError,
}: SignInPanelProps) {
  const router = useRouter();
  const { auth, completeSignIn, announceRedirect } = useAuth();
  const root = useRef<HTMLDivElement>(null);
  const finished = useRef(false);
  const [state, dispatch] = useReducer(panelReducer, undefined, () => initialPanelState({
    step: initialStep,
    email: initialEmail ?? "",
    sentTo: initialStep === "choose" ? null : initialEmail ?? null,
    error: initialError ? panelError(initialError) : null,
  }));
  const [lastUsed, setLastUsed] = useState<SignInMethod | null>(null);
  const [embedded, setEmbedded] = useState(false);
  const [showNotice, setShowNotice] = useState(notice === "cancelled");
  const ids = useId();
  const emailId = `${ids}-email`;
  const codeId = `${ids}-code`;
  const hintId = `${ids}-hint`;
  const errorId = `${ids}-error`;

  const secondsLeft = useSecondsUntil(state.resendAt);
  const visibleProviders = embedded ? providers.filter((provider) => provider !== "google") : providers;
  const busy = state.busy;

  useEffect(() => {
    try {
      setLastUsed(parseLastMethod(localStorage.getItem(LAST_METHOD_KEY)));
    } catch {
      // No "Last used" label.
    }
    setEmbedded(isEmbeddedBrowser(navigator.userAgent));
    // Back from a provider through the browser's back button: the page may
    // come from the back/forward cache with a button still "Opening…".
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) dispatch({ type: "social-reset" });
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // Reopening the dialog resumes a recent code step, or starts over.
  useEffect(() => {
    if (openedAt) {
      dispatch({ type: "reopened", now: Date.now() });
      setShowNotice(false);
    }
  }, [openedAt]);

  // A new step moves focus to its first field, where the label and hint are read out.
  // The dialog focuses its first field when it opens; the page, on load.
  const firstStep = useRef(true);
  useEffect(() => {
    const first = firstStep.current;
    firstStep.current = false;
    if (first && mode === "dialog") return;
    root.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [state.step, mode]);

  function finish(user: AccountUser, method: SignInMethod) {
    finished.current = true;
    dispatch({ type: "verify-succeeded" });
    completeSignIn(user, method);
    if (mode === "page") router.replace(returnTo);
  }

  async function sendCode(email: string) {
    dispatch({ type: "send-started" });
    const result = await postForm("/auth/email/send", { email, returnTo });
    if (result.status === 200 && result.body.status === "code_sent") {
      const resendAfter = typeof result.body.resendAfter === "number" ? result.body.resendAfter : 30;
      dispatch({ type: "send-succeeded", email: typeof result.body.email === "string" ? result.body.email : email, resendAfter, now: Date.now() });
    } else {
      dispatch({ type: "send-failed", ...failureOf(result), now: Date.now() });
    }
  }

  async function verify() {
    if (state.code.length !== CODE_LENGTH || (busy !== null && busy !== "verify")) return;
    dispatch({ type: "verify-started" });
    const intent = state.step === "verify-email" ? "verify-email" : "magic";
    const result = await postForm("/auth/email/verify", { code: state.code, intent, returnTo });
    const { body } = result;
    if (result.status === 200 && body.status === "signed_in" && isAccountUser(body.user)) {
      finish(body.user, isSignInMethod(body.method) ? body.method : "email");
    } else {
      dispatch({ type: "verify-failed", ...failureOf(result), now: Date.now() });
    }
  }

  // A complete code submits itself once, typed, pasted or autofilled.
  // `verify` reads the state this effect runs with.
  useEffect(() => {
    if (state.submitRequested) void verify();
  }, [state.submitRequested]);

  // Already signed in (another tab, or Back to this page): carry on.
  useEffect(() => {
    if (mode === "page" && auth.status === "signed-in" && !finished.current) router.replace(returnTo);
  }, [mode, auth.status, returnTo, router]);

  function onEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy !== null) return;
    setShowNotice(false);
    const email = normalizeEmail(state.email);
    if (!email) {
      dispatch({ type: "error-shown", failure: "invalid_email" });
      root.current?.querySelector<HTMLInputElement>(`#${CSS.escape(emailId)}`)?.focus();
      return;
    }
    void sendCode(email);
  }

  function onCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verify();
  }

  function onResend(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (secondsLeft > 0 || busy !== null || !state.sentTo) return;
    void sendCode(state.sentTo);
  }

  function onUseDifferentEmail(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    dispatch({ type: "use-different-email" });
  }

  function onSocialSubmit(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const provider = submitter?.value;
    if (busy !== null || !isSocialProvider(provider)) {
      event.preventDefault();
      return;
    }
    // The browser posts the form and leaves for the provider. Let the page
    // keep anything it wants back (an unsent Tutor question) first.
    dispatch({ type: "social-started", provider });
    announceRedirect();
  }

  const title = state.step === "choose" ? `Sign in to ${BRAND_NAME}` : state.step === "code" ? "Check your email" : "Verify your email";
  const errorMessage = state.error?.message;
  const fieldError = state.error && (state.step === "choose" ? state.error.failure === "invalid_email" : state.error.failure === "invalid_code");

  return (
    <div ref={root} className={styles.panel} data-mode={mode} aria-busy={busy !== null || undefined}>
      <header className={styles.head}>
        <span className={styles.mark}><BrandMark /></span>
        <h1 id={titleId} className={styles.title}>{title}</h1>
        {state.step === "choose" && <p className={styles.lede}>New here? Continuing creates your account.</p>}
      </header>

      {showNotice && state.step === "choose" && !state.error && (
        <p className={styles.notice} role="status">{FAILURE_COPY.cancelled}</p>
      )}
      {errorMessage && !fieldError && (
        <p className={styles.error} role="alert"><span aria-hidden="true">! </span>{errorMessage}</p>
      )}

      {state.step === "choose" ? (
        <>
          {visibleProviders.length > 0 && (
            <form className={styles.providers} method="post" action="/auth/social" onSubmit={onSocialSubmit}>
              <input type="hidden" name="returnTo" value={returnTo} />
              {visibleProviders.map((provider) => {
                const label = PROVIDERS[provider].label;
                const pending = busy === provider;
                return (
                  <button
                    key={provider}
                    className={`button ${styles.provider}`}
                    type="submit"
                    name="provider"
                    value={provider}
                    disabled={busy !== null && !pending}
                    aria-busy={pending || undefined}
                  >
                    <ProviderMark provider={provider} />
                    <span className={styles.providerLabel}>{pending ? `Opening ${label}…` : `Continue with ${label}`}</span>
                    {lastUsed === provider && !pending && <span className={styles.lastUsed}>Last used</span>}
                  </button>
                );
              })}
            </form>
          )}
          {embedded && providers.includes("google") && (
            <p className={styles.hint}>Google sign-in doesn’t work inside this app’s browser. Use email, or open this page in Safari or Chrome.</p>
          )}
          {visibleProviders.length > 0 && <p className={styles.divider}><span>or</span></p>}

          <form className={styles.emailForm} method="post" action="/auth/email/send" onSubmit={onEmailSubmit} noValidate>
            <input type="hidden" name="returnTo" value={returnTo} />
            <label className={styles.label} htmlFor={emailId}>Email</label>
            <input
              id={emailId}
              className={styles.field}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={MAX_EMAIL_LENGTH}
              placeholder="you@example.com"
              required
              value={state.email}
              onChange={(event) => dispatch({ type: "email-changed", value: event.target.value })}
              aria-invalid={fieldError || undefined}
              aria-describedby={fieldError ? errorId : undefined}
              readOnly={busy === "send"}
              data-autofocus=""
            />
            {fieldError && <p id={errorId} className={styles.fieldError} role="alert">{errorMessage}</p>}
            {/* Left empty by people; bots fill it. */}
            <div className={styles.honeypot} aria-hidden="true">
              <label>Website <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
            </div>
            <button className={`button primary ${styles.submit}`} type="submit" disabled={busy !== null && busy !== "send"} aria-busy={busy === "send" || undefined}>
              <span>{busy === "send" ? "Sending code…" : "Continue with email"}</span>
              {lastUsed === "email" && busy !== "send" && <span className={styles.lastUsed}>Last used</span>}
            </button>
          </form>
        </>
      ) : (
        <form className={styles.codeForm} method="post" action="/auth/email/verify" onSubmit={onCodeSubmit}>
          <input type="hidden" name="intent" value={state.step === "verify-email" ? "verify-email" : "magic"} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <label className={styles.label} htmlFor={codeId}>6-digit code</label>
          <p id={hintId} className={styles.hint}>
            {state.step === "verify-email" && pendingProvider
              ? <>To finish signing in with {PROVIDERS[pendingProvider].label}, enter the code we sent to </>
              : <>We sent a code to </>}
            <strong className={styles.address}>{state.sentTo ?? "your email"}</strong>. It expires in 10 minutes.
          </p>
          <OtpInput
            id={codeId}
            value={state.code}
            onChange={(code) => dispatch({ type: "code-changed", value: code })}
            describedBy={fieldError ? `${hintId} ${errorId}` : hintId}
            invalid={!!fieldError}
            busy={busy === "verify"}
            autoFocus
          />
          {fieldError && <p id={errorId} className={styles.fieldError} role="alert">{errorMessage}</p>}
          <button className={`button primary ${styles.submit}`} type="submit" disabled={busy !== null && busy !== "verify"} aria-busy={busy === "verify" || undefined}>
            {busy === "verify" ? "Signing in…" : "Continue"}
          </button>
          {state.step === "code" && (
            <div className={styles.codeActions}>
              {/* Without JavaScript this posts the address back to send a new code. */}
              <button
                className={`button quiet ${styles.textButton}`}
                type="submit"
                formAction="/auth/email/send"
                formNoValidate
                name="email"
                value={state.sentTo ?? ""}
                onClick={onResend}
                disabled={secondsLeft > 0 || busy !== null}
              >
                {busy === "send" ? "Sending…" : secondsLeft > 0 ? `Resend code (${formatCountdown(secondsLeft)})` : "Resend code"}
              </button>
              <a className={`button quiet ${styles.textButton}`} href={signInHref(returnTo)} onClick={onUseDifferentEmail}>
                Use a different email
              </a>
            </div>
          )}
          <p className={styles.fine}>Can’t find it? Check spam, or wait a minute and resend.</p>
        </form>
      )}
    </div>
  );
}
