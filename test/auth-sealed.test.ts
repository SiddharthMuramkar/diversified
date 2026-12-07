import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cookieNames,
  expireCookie,
  flowCookie,
  readCookie,
  sealFlow,
  serializeCookie,
  unsealFlow,
  type OAuthFlow,
} from "../lib/auth/sealed";

const PASSWORD = "p".repeat(32);
const FLOW: OAuthFlow = {
  purpose: "oauth",
  state: "s".repeat(43),
  codeVerifier: "v".repeat(64),
  provider: "google",
  returnTo: "/topics",
};

test("a sealed flow round-trips for its own purpose", async () => {
  const sealed = await sealFlow(FLOW, PASSWORD);
  assert.ok(!sealed.includes(FLOW.codeVerifier), "the verifier is encrypted");
  assert.deepEqual(await unsealFlow("oauth", sealed, PASSWORD), FLOW);
});

test("a tampered, foreign, missing or wrong-purpose seal is refused", async () => {
  const sealed = await sealFlow(FLOW, PASSWORD);
  const tampered = sealed.slice(0, 40) + (sealed[40] === "a" ? "b" : "a") + sealed.slice(41);
  assert.equal(await unsealFlow("oauth", tampered, PASSWORD), null);
  assert.equal(await unsealFlow("oauth", sealed, "q".repeat(32)), null);
  assert.equal(await unsealFlow("email", sealed, PASSWORD), null);
  assert.equal(await unsealFlow("oauth", undefined, PASSWORD), null);
  assert.equal(await unsealFlow("oauth", "not-a-seal", PASSWORD), null);
  assert.equal(await unsealFlow("oauth", "x".repeat(5000), PASSWORD), null);
});

test("extra fields cannot ride along in a flow", async () => {
  const sealed = await sealFlow({ ...FLOW, admin: true } as OAuthFlow, PASSWORD);
  assert.equal(await unsealFlow("oauth", sealed, PASSWORD), null);
});

test("a flow expires after ten minutes", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-07T10:00:00Z") });
  const sealed = await sealFlow(FLOW, PASSWORD);
  t.mock.timers.tick(9 * 60 * 1000);
  assert.deepEqual(await unsealFlow("oauth", sealed, PASSWORD), FLOW);
  t.mock.timers.tick(3 * 60 * 1000);
  assert.equal(await unsealFlow("oauth", sealed, PASSWORD), null);
});

test("flow cookies are HttpOnly, scoped and Secure on https only", () => {
  const secure = flowCookie("oauth", "sealed", true);
  assert.match(secure, /^dv-oauth=sealed; Path=\/auth\/callback; Max-Age=600; SameSite=Lax; HttpOnly; Secure$/);
  const local = flowCookie("email", "sealed", false);
  assert.match(local, /^dv-auth-email=sealed; Path=\/; Max-Age=600; SameSite=Lax; HttpOnly$/);
});

test("expired and script-readable cookies serialize as browsers expect", () => {
  assert.equal(
    expireCookie("wos-session", { secure: true, domain: ".example.com" }),
    "wos-session=; Path=/; Max-Age=0; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Domain=.example.com; Secure",
  );
  assert.equal(serializeCookie("dv-auth", "1", { maxAge: 60, secure: false, httpOnly: false }), "dv-auth=1; Path=/; Max-Age=60; SameSite=Lax");
  assert.match(serializeCookie("x", "1", { maxAge: 1, secure: false, sameSite: "none" }), /Secure$/);
});

test("request cookies are read by exact name", () => {
  const header = "dv-auth=1; wos-session=abc=def; wos-auth-verifier-1a2b=z";
  assert.equal(readCookie(header, "wos-session"), "abc=def");
  assert.equal(readCookie(header, "dv-auth"), "1");
  assert.equal(readCookie(header, "wos"), undefined);
  assert.equal(readCookie(null, "dv-auth"), undefined);
  assert.deepEqual(cookieNames(header), ["dv-auth", "wos-session", "wos-auth-verifier-1a2b"]);
});
