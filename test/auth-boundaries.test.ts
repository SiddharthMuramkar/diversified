import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import test from "node:test";

// Guards for ADR 0003: one module talks to WorkOS, the hosted AuthKit paths
// stay unused, and nothing secret reaches a client bundle.

const ROOT = join(import.meta.dirname, "..");
const SDK_MODULE = "lib/auth/workos.ts";

function sourceFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx|mts|mjs)$/.test(entry.name) ? [path] : [];
  });
}

const files = [...sourceFiles("app"), ...sourceFiles("lib")].map((path) => ({
  path: relative(ROOT, join(ROOT, path)),
  text: readFileSync(join(ROOT, path), "utf8"),
}));

/** Module specifiers a file imports for their values (type-only imports are erased). */
function valueImports(text: string): string[] {
  const specifiers: string[] = [];
  const pattern = /^\s*(?:import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s+)?["']([^"']+)["']/gm;
  for (const match of text.matchAll(pattern)) if (!match[1]) specifiers.push(match[2]);
  for (const match of text.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) specifiers.push(match[1]);
  return specifiers;
}

test("only lib/auth/workos.ts imports a WorkOS SDK", () => {
  const importers = files.filter(({ text }) => /["']@workos-inc\//.test(text)).map(({ path }) => path);
  assert.deepEqual(importers, [SDK_MODULE]);
});

test("the hosted AuthKit flow and its proxy stay unused", () => {
  const hosted = /\b(withAuth|getSignInUrl|getSignUpUrl|handleAuth|authkitMiddleware|authkitProxy|AuthKitProvider|useAuth\s*\}\s*from\s*["']@workos)/;
  const users = files.filter(({ text }) => hosted.test(text)).map(({ path }) => path);
  assert.deepEqual(users, []);
  for (const name of ["proxy.ts", "middleware.ts"]) assert.equal(existsSync(join(ROOT, name)), false, name);
  // The SDK's own sign-out redirects through WorkOS; this app revokes in place.
  assert.doesNotMatch(readFileSync(join(ROOT, SDK_MODULE), "utf8"), /\bsignOut\b/);
});

test("client components import no server auth module", () => {
  const serverOnly = /^(@\/lib\/auth\/(workos|config|handlers|sealed)|iron-session|server-only|node:)/;
  const offenders = files
    .filter(({ text }) => /^\s*["']use client["']/.test(text))
    .flatMap(({ path, text }) => valueImports(text).filter((specifier) => serverOnly.test(specifier)).map((specifier) => `${path} → ${specifier}`));
  assert.deepEqual(offenders, []);
});

test("the API key and cookie password are never public", () => {
  const leaks = files.filter(({ text }) => /NEXT_PUBLIC_WORKOS_(API_KEY|COOKIE_PASSWORD)|NEXT_PUBLIC_.*SECRET/.test(text)).map(({ path }) => path);
  assert.deepEqual(leaks, []);
});
