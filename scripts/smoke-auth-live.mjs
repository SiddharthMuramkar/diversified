// Real sign-in against WorkOS Staging (docs/workos-auth.md). WorkOS sends a
// code; a wrong code is refused; a fresh code signs in on the same page; the
// session survives a reload and passes the Tutor's check; sign-out clears it.
// With --refresh, it also waits for the 5-minute access token to expire and
// checks that the session refreshes. Needs Playwright and Chromium and a
// local server running with the same process-injected Staging credentials.
// Each run creates a throwaway Staging
// user at example.net; Staging's seeded test organization owns example.com
// and requires SSO there. The code is never printed.
//
//   node scripts/smoke-auth-live.mjs http://localhost:3000 [--refresh]
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { WorkOS } from "@workos-inc/node";

const args = process.argv.slice(2);
const base = new URL(args.find((arg) => !arg.startsWith("--")) ?? "http://localhost:3000");
const refresh = args.includes("--refresh");
assert(base.protocol === "http:" && base.hostname === "localhost" && !base.username && !base.password,
  "Run against the local http://localhost server.");

// Public identifiers of the diversify project's Staging client and seeded
// organization. Keys are opaque and scoped to one environment, so a lookup
// of this organization is a read-only proof before sending any email.
const STAGING_CLIENT_ID = "client_01M8ZCJW09D0S9J4BGYF2G5RF9";
const STAGING_ORGANIZATION_ID = "org_01M8ZCJVW3X6JEQSJDMHQW6WGC";
const { WORKOS_API_KEY: apiKey, WORKOS_CLIENT_ID: clientId } = process.env;
assert(clientId === STAGING_CLIENT_ID, "Inject WORKOS_CLIENT_ID from diversify Staging.");
assert(apiKey, "Inject WORKOS_API_KEY from diversify Staging.");
const workos = new WorkOS(apiKey, { clientId });
const organization = await workos.organizations.getOrganization(STAGING_ORGANIZATION_ID).catch(() => null);
assert(organization?.id === STAGING_ORGANIZATION_ID, "Could not verify WORKOS_API_KEY against diversify Staging; no email sent.");

const email = `dv-smoke-${Date.now()}@example.net`;
const LESSON = "/topics/numbers-and-stats/company-accounts";

let browser;
let phase = "launch Chromium";
try {
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const session = () => page.evaluate(() => fetch("/auth/session").then((response) => response.json()));
  const tutorStatus = () =>
    page.evaluate(() =>
      fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: "What is revenue?" }),
      }).then(async (response) => (await response.json()).status),
    );
  const sessionCookie = async () => (await context.cookies()).find((cookie) => cookie.name === "wos-session");

  phase = "open local sign-in and send an email code";
  await page.goto(new URL(LESSON, base).href);
  await page.locator(".site-actions").getByRole("link", { name: "Sign in" }).click();
  const dialog = page.locator("dialog[open]");
  await dialog.getByLabel("Email").fill(email);
  await dialog.getByRole("button", { name: /Continue with email/ }).click();
  await dialog.getByRole("heading", { name: "Check your email" }).waitFor();
  console.log("ok  WorkOS sent a code");

  phase = "refuse the wrong code inline";
  const code = dialog.getByLabel("6-digit code");
  await code.fill("000000");
  await dialog.getByRole("alert").getByText(/didn’t match/).waitFor();
  assert.equal(await code.inputValue(), "", "a wrong code is cleared");
  console.log("ok  a wrong code is refused inline");

  phase = "sign in on the same page";
  // A second code for the same address supersedes the emailed one.
  const magic = await workos.userManagement.createMagicAuth({ email });
  await code.fill(magic.code);
  await page.locator("[data-account-button]").waitFor({ timeout: 20_000 });
  assert.equal(new URL(page.url()).pathname, LESSON, "sign-in stays on the page");
  const signedIn = await session();
  assert.equal(signedIn.status, "signed-in", "session after sign-in");
  assert.equal(signedIn.user.email, email);
  assert.equal((await sessionCookie())?.httpOnly, true, "wos-session is HttpOnly");
  console.log("ok  the right code signs in on the same page");

  phase = "keep the session across a reload and accept it in the Tutor";
  await page.reload();
  await page.locator("[data-account-button]").waitFor();
  assert.notEqual(await tutorStatus(), "sign_in_required", "the Tutor accepts the session");
  console.log("ok  the session survives a reload and passes the Tutor's check");

  if (refresh) {
    phase = "refresh the expired access token";
    const before = (await sessionCookie())?.value;
    console.log("..  waiting 310 s for the access token to expire");
    await wait(310_000);
    const refreshed = await session();
    assert.equal(refreshed.status, "signed-in", "session after expiry");
    const after = (await sessionCookie())?.value;
    assert(before && after && after !== before, "the refreshed session is saved");
    assert.notEqual(await tutorStatus(), "sign_in_required", "the Tutor accepts the refreshed session");
    console.log("ok  an expired access token refreshes and the learner stays signed in");
  }

  phase = "sign out and clear the session";
  await page.locator("[data-account-button]").click();
  await page.locator("#account-menu").getByText(email).waitFor();
  await page.locator("#account-menu").getByRole("button", { name: "Sign out" }).click();
  await page.locator(".site-actions").getByRole("link", { name: "Sign in" }).waitFor();
  assert.equal((await session()).status, "signed-out");
  assert.equal(new URL(page.url()).pathname, LESSON, "sign-out stays on the page");
  console.log("ok  sign-out happens in place");
  console.log("Live auth smoke passed.");
} catch {
  // SDK and browser errors can include request fields or entered values.
  console.error(`Live auth smoke failed: ${phase}.`);
  process.exitCode = 1;
} finally {
  await browser?.close();
}
