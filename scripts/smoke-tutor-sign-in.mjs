import assert from "node:assert/strict";

const [base, canonical = base] = process.argv.slice(2);
assert.ok(base, "Usage: node scripts/smoke-tutor-sign-in.mjs <site-origin> [canonical-origin]");

const first = "/topics/numbers-and-stats/company-accounts";
const second = "/topics/numbers-and-stats/when-a-sale-counts";

for (const [path, returnTo] of [["/", first], [first, first], [second, second]]) {
  const response = await fetch(new URL(path, base));
  assert.equal(response.status, 200, `${path}: Lesson access must stay public`);
  const html = await response.text();
  const header = html.match(/<header class="site-header">([\s\S]*?)<\/header>/)?.[1] ?? "";
  const desktop = header.match(/<div class="site-actions">([\s\S]*?)<\/div>/)?.[1] ?? "";
  const mobile = header.match(/<dialog\b[^>]*\bid="site-menu"[^>]*>([\s\S]*?)<\/dialog>/)?.[1] ?? "";
  const expected = new URL("/auth/sign-in", canonical);
  expected.searchParams.set("returnTo", returnTo);

  for (const [layout, fragment] of [["desktop", desktop], ["mobile", mobile]]) {
    const href = fragment.match(/<a\b[^>]*\bhref="([^"]+)"[^>]*>Sign in to the Tutor<\/a>/)?.[1];
    assert.equal(href, expected.href, `${path}: ${layout} Tutor sign-in must point to ${expected.href}`);
  }
  console.log(`${path}: desktop and mobile sign-in links verified`);
}
