// Browser smoke test for the sign-in UI against a local build with dummy
// WorkOS settings (docs/workos-auth.md). WorkOS is never called: the email
// routes, session and Tutor are answered by page.route mocks; sign-out uses
// the real route. Requires Playwright and Chromium in the caller's environment.
//
//   node scripts/smoke-auth-ui.mjs http://localhost:3110
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = new URL(process.argv[2] ?? "");
assert(["localhost", "127.0.0.1"].includes(base.hostname), "Use an isolated loopback origin.");
const LESSON = "/topics/numbers-and-stats/company-accounts";
const USER = { name: "Test Learner", email: "learner@example.com", initials: "TL", avatarUrl: null };
const json = (body, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

async function mockAuth(page, { verifyFailures = 0 } = {}) {
  let signedIn = false;
  let failures = verifyFailures;
  const tutor = [];
  await page.route("**/auth/session", (route) => route.fulfill(json(signedIn ? { status: "signed-in", user: USER } : { status: "signed-out" })));
  await page.route("**/auth/email/send", (route) => route.fulfill(json({ status: "code_sent", email: USER.email, resendAfter: 30 })));
  await page.route("**/auth/email/verify", (route) => {
    if (failures-- > 0) return route.fulfill(json({ status: "error", error: "invalid_code", message: "That code didn’t match." }, 400));
    signedIn = true;
    return route.fulfill(json({ status: "signed_in", method: "email", returnTo: "/", user: USER }));
  });
  await page.route("**/api/tutor", (route) => {
    tutor.push(route.request().postDataJSON().question);
    return route.fulfill(json(signedIn ? { status: "completed", answer: "Mocked answer.", citations: [] } : { status: "sign_in_required" }, signedIn ? 200 : 401));
  });
  return { tutor, signOut: () => { signedIn = false; } };
}

async function signInWithCode(page) {
  const dialog = page.locator("dialog[open]");
  await dialog.getByLabel("Email").fill(USER.email);
  await dialog.getByRole("button", { name: /Continue with email/ }).click();
  const code = dialog.getByLabel("6-digit code");
  await code.waitFor();
  assert.equal(await code.evaluate((input) => input === document.activeElement), true, "focus moves to the code");
  return code;
}

const browser = await chromium.launch({ headless: true });
try {
  for (const theme of ["dark", "light"]) {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      const label = `${theme} ${viewport.width}px`;
      const page = await browser.newPage({ viewport });
      await page.addInitScript((value) => localStorage.setItem("diversify-theme", value), theme);
      const mocks = await mockAuth(page, { verifyFailures: 1 });
      await page.goto(new URL("/topics", base).href);

      // Open the dialog from the header, or from the menu on small screens.
      const wide = viewport.width >= 768;
      if (!wide) {
        await page.getByRole("button", { name: "Menu" }).click();
        await page.locator("#site-menu").getByRole("link", { name: "Sign in" }).click();
        assert.equal(await page.locator("#site-menu").evaluate((menu) => menu.open), false, "menu closes before the dialog");
      } else {
        await page.locator(".site-actions").getByRole("link", { name: "Sign in" }).click();
      }
      const dialog = page.locator("dialog[open]");
      await dialog.getByRole("heading", { name: "Sign in to Diversified" }).waitFor();
      assert.equal(await dialog.getByLabel("Email").evaluate((input) => input === document.activeElement), true, "email is focused");

      // Escape closes; the code step survives reopening.
      const code = await signInWithCode(page);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" }).catch(() => {});
      assert.equal(await page.locator("dialog[open]").count(), 0, "Escape closes the dialog");
      if (wide) await page.locator(".site-actions").getByRole("link", { name: "Sign in" }).click();
      else {
        await page.getByRole("button", { name: "Menu" }).click();
        await page.locator("#site-menu").getByRole("link", { name: "Sign in" }).click();
      }
      await page.locator("dialog[open]").getByRole("heading", { name: "Check your email" }).waitFor();

      // A pasted code with spaces submits itself; a wrong one is cleared with an inline error.
      await code.focus();
      await page.evaluate(() => {
        const input = document.querySelector("dialog[open] input[autocomplete='one-time-code']");
        const data = new DataTransfer();
        data.setData("text", "111 111");
        input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
      });
      await page.locator("dialog[open]").getByText("That code didn’t match.").waitFor();
      assert.equal(await code.inputValue(), "");
      assert.match(await page.locator("dialog[open]").getByRole("button", { name: /Resend code \(0:\d\d\)/ }).textContent(), /Resend/);
      await code.fill("222222");

      // Signed in on the same page, with no reload.
      await page.locator("dialog[open]").waitFor({ state: "detached" }).catch(() => {});
      await page.getByRole("status").getByText(`Signed in as ${USER.name}`).waitFor();
      assert.equal(new URL(page.url()).pathname, "/topics");
      if (wide) {
        await page.locator("[data-account-button]").click();
        await page.locator("#account-menu").getByText(USER.email).waitFor();
        await page.locator("#account-menu").getByRole("button", { name: "Sign out" }).click();
        await page.locator(".site-actions").getByRole("link", { name: "Sign in" }).waitFor();
      } else {
        await page.getByRole("button", { name: "Menu" }).click();
        await page.locator("#site-menu").getByRole("button", { name: "Sign out" }).click();
        await page.locator("#site-menu").getByRole("link", { name: "Sign in" }).waitFor();
      }
      mocks.signOut();
      await page.getByRole("status").getByText("Signed out").waitFor();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${label}: no sideways scroll`);
      console.log(`${label}: dialog, code step, sign-in and sign-out passed`);
      await page.close();
    }
  }

  // The Tutor keeps a signed-out question and sends it once after sign-in.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const mocks = await mockAuth(page);
    await page.goto(new URL(LESSON, base).href);
    await page.getByLabel("Ask the Tutor about this Lesson").fill("What stock did Trent hold?");
    await page.getByRole("button", { name: "Ask Tutor" }).click();
    await page.getByRole("button", { name: "Sign in to send" }).click();
    const code = await signInWithCode(page);
    await code.fill("123456");
    await page.getByText("Mocked answer.").waitFor();
    assert.deepEqual(mocks.tutor, ["What stock did Trent hold?"], "the kept question is sent once");
    assert.equal(await page.getByLabel("Ask the Tutor about this Lesson").evaluate((input) => input === document.activeElement), true, "focus returns to the composer");
    console.log("Tutor: signed-out question sent after in-page sign-in");
    await page.close();
  }

  // Two tabs: signing out in one updates the other.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const [first, second] = [await context.newPage(), await context.newPage()];
    const mocks = await Promise.all([mockAuth(first), mockAuth(second)]);
    for (const page of [first, second]) await page.goto(new URL("/topics", base).href);
    await first.locator(".site-actions").getByRole("link", { name: "Sign in" }).click();
    await (await signInWithCode(first)).fill("123456");
    await second.locator("[data-account-button]").waitFor();
    await first.locator("[data-account-button]").click();
    await first.locator("#account-menu").getByRole("button", { name: "Sign out" }).click();
    mocks.forEach((mock) => mock.signOut());
    await second.locator(".site-actions").getByRole("link", { name: "Sign in" }).waitFor();
    console.log("Two tabs: sign-in and sign-out shared");
    await context.close();
  }

  // A response that passed authentication before sign-out must not show private text after it.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const started = Promise.withResolvers();
    const release = Promise.withResolvers();
    await page.addInitScript(() => {
      const fetchResponse = window.fetch.bind(window);
      window.fetch = (url, init) => url === "/api/tutor"
        // Simulate a response that cannot be canceled at the network boundary.
        ? fetchResponse(url, { ...init, signal: undefined })
        : fetchResponse(url, init);
    });
    await page.route("**/auth/session", (route) => route.fulfill(json({ status: "signed-in", user: USER })));
    await page.route("**/api/tutor", async (route) => {
      started.resolve();
      await release.promise;
      await route.fulfill(json({ status: "completed", answer: "Late private answer.", citations: [] }));
    });
    await page.goto(new URL(LESSON, base).href);
    await page.locator("[data-account-button]").waitFor();
    const input = page.getByLabel("Ask the Tutor about this Lesson");
    await input.fill("Private question");
    await page.getByRole("button", { name: "Ask Tutor" }).click();
    await started.promise;
    await page.locator("[data-account-button]").click();
    await page.locator("#account-menu").getByRole("button", { name: "Sign out" }).click();
    await page.locator(".site-actions").getByRole("link", { name: "Sign in" }).waitFor();
    const reply = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/tutor");
    release.resolve();
    await (await reply).finished();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.getByText("Late private answer.").count(), 0, "late answer stays private after sign-out");
    assert.equal(await page.getByText("You · Private question").count(), 0, "the signed-out transcript is clear");
    console.log("Tutor: delayed reply discarded after sign-out");
    await page.close();
  }

  // Do not let a session refresh write a cookie or a signed-in snapshot after sign-out.
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const started = Promise.withResolvers();
    const release = Promise.withResolvers();
    const order = [];
    let checks = 0;
    await page.clock.install();
    await page.route("**/auth/session", async (route) => {
      if (checks++ > 0) {
        started.resolve();
        await release.promise;
        order.push("session");
      }
      await route.fulfill(json({ status: "signed-in", user: USER }));
    });
    await page.route("**/auth/sign-out", (route) => {
      order.push("sign-out");
      return route.fulfill(json({ status: "signed-out" }));
    });
    await page.goto(new URL("/topics", base).href);
    await page.locator("[data-account-button]").waitFor();
    await page.clock.fastForward(3_000);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
    await started.promise;
    await page.locator("[data-account-button]").click();
    await page.locator("#account-menu").getByRole("button", { name: "Sign out" }).click();
    try {
      await page.waitForFunction(async () => {
        const { pending } = await navigator.locks.query();
        return pending.some((lock) => lock.name === "dv-auth-session");
      }, undefined, { timeout: 5_000 });
    } finally {
      release.resolve();
    }
    await page.locator(".site-actions").getByRole("link", { name: "Sign in" }).waitFor();
    assert.deepEqual(order, ["session", "sign-out"], "the pending session refresh finishes before sign-out");
    console.log("Session: sign-out waits for a concurrent refresh");
    await page.close();
  }
  console.log("Auth UI smoke passed.");
} finally {
  await browser.close();
}
