import assert from "node:assert/strict";
import { test } from "node:test";
import { authForHost, configuredAuth, publicAuthConfig, sessionCookie } from "../lib/auth/config";
import { parseSocialProviders, providerQueryParams } from "../lib/auth/providers";

const ORIGIN = "https://learn.example.com";
const CALLBACK = `${ORIGIN}/auth/callback`;
const ENV = {
  WORKOS_CLIENT_ID: "client_test",
  WORKOS_API_KEY: "sk_test",
  WORKOS_COOKIE_PASSWORD: "x".repeat(32),
  NEXT_PUBLIC_WORKOS_REDIRECT_URI: CALLBACK,
  AUTH_SOCIAL_PROVIDERS: "google,apple",
};

test("sign-in runs on the configured origin and never on an alias", () => {
  assert.equal(configuredAuth(ENV)?.callback.href, CALLBACK);
  assert.equal(authForHost("LEARN.EXAMPLE.COM", ENV)?.callback.href, CALLBACK);
  assert.equal(authForHost("alias.example.com", ENV), null);
  assert.equal(authForHost(null, ENV), null);
});

test("sign-in is unavailable with missing or invalid WorkOS configuration", () => {
  const without = (key: keyof typeof ENV) => ({ ...ENV, [key]: undefined });
  assert.equal(configuredAuth(without("WORKOS_CLIENT_ID")), null);
  assert.equal(configuredAuth(without("WORKOS_API_KEY")), null, "the API key sends codes and completes sign-in");
  assert.equal(configuredAuth(without("NEXT_PUBLIC_WORKOS_REDIRECT_URI")), null);
  assert.equal(configuredAuth({ ...ENV, WORKOS_COOKIE_PASSWORD: "too-short" }), null);

  for (const uri of [`${CALLBACK}?extra=1`, `${ORIGIN}/auth/sign-in`, "http://learn.example.com/auth/callback", "not a url"]) {
    assert.equal(configuredAuth({ ...ENV, NEXT_PUBLIC_WORKOS_REDIRECT_URI: uri }), null, uri);
  }
});

test("local development runs on http://localhost only, at its exact host and port", () => {
  const local = { ...ENV, NEXT_PUBLIC_WORKOS_REDIRECT_URI: "http://localhost:3109/auth/callback" };
  assert.equal(configuredAuth(local)?.callback.href, "http://localhost:3109/auth/callback");
  assert.equal(authForHost("localhost:3109", local)?.callback.origin, "http://localhost:3109");
  assert.equal(authForHost("127.0.0.1:3109", local), null);
  assert.equal(authForHost("localhost:3000", local), null);
});

test("the browser learns only the origin and the buttons to show", () => {
  assert.deepEqual(publicAuthConfig(ENV), { origin: ORIGIN, providers: ["google", "apple"] });
  assert.equal(publicAuthConfig({ ...ENV, WORKOS_API_KEY: "" }), null);
});

test("social providers keep the panel order, drop unknown names and default to none", () => {
  assert.deepEqual(parseSocialProviders("github, Google ,apple,twitter,google"), ["google", "apple", "github"]);
  assert.deepEqual(parseSocialProviders("microsoft"), ["microsoft"]);
  assert.deepEqual(parseSocialProviders(""), []);
  assert.deepEqual(parseSocialProviders(undefined), []);
});

test("after a sign-out, Google and Microsoft offer an account chooser", () => {
  assert.deepEqual(providerQueryParams("google", true), { prompt: "select_account" });
  assert.deepEqual(providerQueryParams("microsoft", true), { prompt: "select_account" });
  assert.equal(providerQueryParams("google", false), undefined);
  assert.equal(providerQueryParams("apple", true), undefined);
  assert.equal(providerQueryParams("github", true), undefined);
});

test("sign-out expires the session cookie the SDK wrote", () => {
  assert.deepEqual(sessionCookie({}), { name: "wos-session", domain: undefined, sameSite: "lax" });
  assert.deepEqual(
    sessionCookie({ WORKOS_COOKIE_NAME: "custom", WORKOS_COOKIE_DOMAIN: ".example.com", WORKOS_COOKIE_SAMESITE: "Strict" }),
    { name: "custom", domain: ".example.com", sameSite: "strict" },
  );
});
