"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { PublicAuthConfig } from "@/lib/auth/config";
import type { AccountUser } from "@/lib/auth/handlers";
import { AUTH_FLASH_COOKIE, parseAuthFlash } from "@/lib/auth/hint";
import { LAST_METHOD_KEY } from "@/lib/auth/panel-state";
import type { SignInMethod, SocialProvider } from "@/lib/auth/providers";
import SignInDialog, { type SignInDialogState } from "./sign-in-dialog";
import styles from "./sign-in.module.css";

export type AuthSnapshot =
  | { readonly status: "unavailable" | "checking" | "signed-out" }
  | { readonly status: "signed-in"; readonly user: AccountUser };

export type OpenSignInOptions = Readonly<{
  /** Runs after an in-page sign-in, for example to send the Tutor's waiting question. */
  onSignedIn?: () => void;
  /** Where focus goes after an in-page sign-in. Defaults to the account button. */
  focusAfter?: () => HTMLElement | null;
}>;

type SignOutReason = "explicit" | "expired";

type AuthApi = Readonly<{
  auth: AuthSnapshot;
  providers: readonly SocialProvider[];
  openSignIn: (options?: OpenSignInOptions) => void;
  signOut: () => Promise<void>;
  refresh: (options?: { force?: boolean }) => Promise<AuthSnapshot>;
  /** Resolves once no session check is in flight, so a send can wait out a token refresh. */
  whenSettled: () => Promise<AuthSnapshot>;
  completeSignIn: (user: AccountUser, method: SignInMethod) => void;
  /** Subscribes to sign-outs in this tab or another; returns the unsubscribe. */
  onSignedOut: (listener: (reason: SignOutReason) => void) => () => void;
  /** Subscribes to a sign-in that leaves the page for a provider; returns the unsubscribe. */
  onRedirect: (listener: () => void) => () => void;
  /** Tells listeners the page is about to leave for a provider. */
  announceRedirect: () => void;
  notify: (message: string) => void;
}>;

const CHANNEL = "dv-auth";
const SESSION_LOCK = "dv-auth-session";
/** A session check this recent, in this tab or another, is reused. */
const FRESH_MS = 2_000;
/** Returning to a tab re-checks after this long away. */
const RECHECK_MS = 60_000;
const RETRY_MS = [5_000, 15_000, 60_000];
const TOAST_MS = 4_000;

type ChannelMessage =
  | { type: "snapshot"; snapshot: AuthSnapshot; at: number }
  | { type: "signed-out"; at: number };

const unavailable: AuthSnapshot = { status: "unavailable" };
const noop = () => {};
let localSessionQueue = Promise.resolve();

/** Do not let a session refresh write its cookie after sign-out. */
async function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  // If Web Locks are unavailable, still serialize requests within this tab.
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks) return locks.request(SESSION_LOCK, task);
  const run = localSessionQueue.then(task);
  localSessionQueue = run.then(noop, noop);
  return run;
}

const FALLBACK: AuthApi = {
  auth: unavailable,
  providers: [],
  openSignIn: noop,
  signOut: async () => {},
  refresh: async () => unavailable,
  whenSettled: async () => unavailable,
  completeSignIn: noop,
  onSignedOut: () => noop,
  onRedirect: () => noop,
  announceRedirect: noop,
  notify: noop,
};

const AuthContext = createContext<AuthApi>(FALLBACK);

export function useAuth(): AuthApi {
  return useContext(AuthContext);
}

function isAccountUser(value: unknown): value is AccountUser {
  if (!value || typeof value !== "object") return false;
  const user = value as Record<string, unknown>;
  return typeof user.name === "string" && typeof user.email === "string" && typeof user.initials === "string" &&
    (user.avatarUrl === null || typeof user.avatarUrl === "string");
}

/** The session as the server sees it, or null when it could not say (keep what we have). */
async function fetchSession(): Promise<AuthSnapshot | null> {
  try {
    const response = await fetch("/auth/session", {
      headers: { Accept: "application/json" },
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { status?: unknown; user?: unknown };
    if (body.status === "signed-in" && isAccountUser(body.user)) return { status: "signed-in", user: body.user };
    if (body.status === "signed-out" || body.status === "unavailable") return { status: body.status };
    return null;
  } catch {
    return null;
  }
}

function readCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match?.[1];
}

function clearScriptCookie(name: string) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

export function rememberMethod(method: SignInMethod) {
  try {
    localStorage.setItem(LAST_METHOD_KEY, method);
  } catch {
    // Only the "Last used" label is lost.
  }
}

/** The first match that is on screen: the bar's control on wide screens, the menu's on small ones. */
function firstVisible(selector: string): HTMLElement | null {
  for (const element of document.querySelectorAll<HTMLElement>(selector)) {
    if (typeof element.checkVisibility === "function" ? element.checkVisibility() : element.offsetParent !== null) return element;
  }
  return null;
}

function focusAccount(selector: string) {
  (firstVisible(selector) ?? firstVisible(".menu-button"))?.focus();
}

export default function AuthProvider({ config, children }: { config: PublicAuthConfig | null; children: ReactNode }) {
  const [auth, setAuth] = useState<AuthSnapshot>(config ? { status: "checking" } : unavailable);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [dialog, setDialog] = useState<SignInDialogState>({ open: false, openedAt: 0, returnTo: "/" });
  const closeDialog = useCallback(() => setDialog((current) => (current.open ? { ...current, open: false } : current)), []);

  const authRef = useRef(auth);
  const revision = useRef(0);
  const checkedAt = useRef(0);
  const inFlight = useRef<Promise<AuthSnapshot> | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);
  const signedOutListeners = useRef(new Set<(reason: SignOutReason) => void>());
  const redirectListeners = useRef(new Set<() => void>());
  const dialogOptions = useRef<OpenSignInOptions>({});
  const flashMethod = useRef<SignInMethod | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const retries = useRef(0);

  const apply = useCallback((next: AuthSnapshot) => {
    revision.current++;
    authRef.current = next;
    setAuth(next);
  }, []);

  const notify = useCallback((message: string) => setToast({ id: Date.now(), message }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const emitSignedOut = useCallback((reason: SignOutReason) => {
    for (const listener of signedOutListeners.current) listener(reason);
  }, []);

  const refresh = useCallback(({ force = false } = {}): Promise<AuthSnapshot> => {
    if (authRef.current.status === "unavailable") return Promise.resolve(authRef.current);
    if (inFlight.current) return inFlight.current;

    const settled = withSessionLock(async (): Promise<AuthSnapshot> => {
      // Another tab may have just checked and shared the answer.
      if (!force && Date.now() - checkedAt.current < FRESH_MS && authRef.current.status !== "checking") return authRef.current;
      const startedAt = revision.current;
      const result = await fetchSession();
      // A local sign-in or newer cross-tab update superseded this check.
      if (revision.current !== startedAt) return authRef.current;
      clearTimeout(retryTimer.current);
      if (!result) {
        // The server could not answer: try again shortly, keeping the page as it is.
        if (authRef.current.status === "checking") {
          const delay = RETRY_MS[Math.min(retries.current++, RETRY_MS.length - 1)];
          retryTimer.current = setTimeout(() => void refresh(), delay);
        }
        return authRef.current;
      }
      retries.current = 0;
      checkedAt.current = Date.now();
      channel.current?.postMessage({ type: "snapshot", snapshot: result, at: checkedAt.current } satisfies ChannelMessage);
      if (authRef.current.status === "signed-in" && result.status === "signed-out") emitSignedOut("expired");
      apply(result);
      return result;
    }).finally(() => {
      inFlight.current = null;
    });
    inFlight.current = settled;
    return settled;
  }, [apply, emitSignedOut]);

  // First check, cross-tab updates and re-checks when the tab comes back.
  useEffect(() => {
    if (!config) return;
    if (location.origin !== config.origin) {
      apply(unavailable);
      return;
    }

    flashMethod.current = parseAuthFlash(readCookie(AUTH_FLASH_COOKIE));
    if (flashMethod.current) {
      clearScriptCookie(AUTH_FLASH_COOKIE);
      rememberMethod(flashMethod.current);
    }

    const bc = typeof BroadcastChannel === "function" ? new BroadcastChannel(CHANNEL) : null;
    channel.current = bc;
    if (bc) {
      bc.onmessage = (event: MessageEvent<ChannelMessage>) => {
        const message = event.data;
        if (!message || message.at < checkedAt.current) return;
        if (message?.type === "snapshot") {
          checkedAt.current = message.at;
          if (authRef.current.status === "signed-in" && message.snapshot.status === "signed-out") emitSignedOut("expired");
          apply(message.snapshot);
        } else if (message?.type === "signed-out") {
          checkedAt.current = message.at;
          if (authRef.current.status === "signed-in") emitSignedOut("explicit");
          apply({ status: "signed-out" });
        }
      };
    }

    void refresh();

    const recheck = () => {
      if (document.visibilityState === "visible" && Date.now() - checkedAt.current > RECHECK_MS) void refresh();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void refresh();
    };
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      bc?.close();
      channel.current = null;
      clearTimeout(retryTimer.current);
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [config, apply, refresh, emitSignedOut]);

  // A provider sign-in lands back here: greet the learner once.
  useEffect(() => {
    if (auth.status === "signed-in" && flashMethod.current) {
      flashMethod.current = null;
      notify(`Signed in as ${auth.user.name}`);
    }
  }, [auth, notify]);

  const whenSettled = useCallback(async () => (inFlight.current ? inFlight.current : authRef.current), []);

  const openSignIn = useCallback((options: OpenSignInOptions = {}) => {
    if (authRef.current.status === "unavailable") return;
    dialogOptions.current = options;
    setDialog({ open: true, openedAt: Date.now(), returnTo: `${location.pathname}${location.search}${location.hash}` });
  }, []);

  const completeSignIn = useCallback((user: AccountUser, method: SignInMethod) => {
    const snapshot: AuthSnapshot = { status: "signed-in", user };
    checkedAt.current = Date.now();
    apply(snapshot);
    channel.current?.postMessage({ type: "snapshot", snapshot, at: checkedAt.current } satisfies ChannelMessage);
    rememberMethod(method);
    notify(`Signed in as ${user.name}`);
    const { onSignedIn, focusAfter } = dialogOptions.current;
    dialogOptions.current = {};
    closeDialog();
    // After React has swapped "Sign in" for the account button.
    requestAnimationFrame(() => {
      const target = focusAfter?.();
      if (target) target.focus();
      else focusAccount("[data-account-button]");
      onSignedIn?.();
    });
  }, [apply, notify, closeDialog]);

  const signOut = useCallback(async () => {
    let ok = false;
    try {
      ok = await withSessionLock(async () => {
        const response = await fetch("/auth/sign-out", {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
          body: "",
          credentials: "same-origin",
        });
        if (!response.ok) return false;
        checkedAt.current = Date.now();
        apply({ status: "signed-out" });
        channel.current?.postMessage({ type: "signed-out", at: checkedAt.current } satisfies ChannelMessage);
        emitSignedOut("explicit");
        return true;
      });
    } catch {
      ok = false;
    }
    if (!ok) {
      notify("Couldn’t sign out. Check your connection and try again.");
      return;
    }
    notify("Signed out");
    requestAnimationFrame(() => focusAccount("[data-account-sign-in]"));
  }, [apply, emitSignedOut, notify]);

  const onSignedOut = useCallback((listener: (reason: SignOutReason) => void) => {
    signedOutListeners.current.add(listener);
    return () => void signedOutListeners.current.delete(listener);
  }, []);

  const onRedirect = useCallback((listener: () => void) => {
    redirectListeners.current.add(listener);
    return () => void redirectListeners.current.delete(listener);
  }, []);

  const announceRedirect = useCallback(() => {
    for (const listener of redirectListeners.current) listener();
  }, []);

  const api = useMemo<AuthApi>(() => ({
    auth,
    providers: config?.providers ?? [],
    openSignIn,
    signOut,
    refresh,
    whenSettled,
    completeSignIn,
    onSignedOut,
    onRedirect,
    announceRedirect,
    notify,
  }), [auth, config, openSignIn, signOut, refresh, whenSettled, completeSignIn, onSignedOut, onRedirect, announceRedirect, notify]);

  return (
    <AuthContext.Provider value={api}>
      {children}
      {config && (
        <SignInDialog
          state={dialog}
          providers={config.providers}
          onClose={() => {
            dialogOptions.current = {};
            closeDialog();
          }}
        />
      )}
      <div className={styles.toastRegion} role="status" aria-live="polite">
        {toast && <p key={toast.id} className={styles.toast}>{toast.message}</p>}
      </div>
    </AuthContext.Provider>
  );
}
