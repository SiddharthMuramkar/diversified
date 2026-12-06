import assert from 'node:assert/strict';
import test from 'node:test';
import { safeReturnPath, signInHref, signUpHref } from '../lib/return-path';

test('a plain same-site path is kept as the place to return to after signing in', () => {
  assert.equal(safeReturnPath('/topics/basics-of-finance/present-value'), '/topics/basics-of-finance/present-value');
  assert.equal(safeReturnPath('/about'), '/about');
  assert.equal(safeReturnPath('/'), '/');
  assert.equal(safeReturnPath('/topics?from=menu#lessons'), '/topics?from=menu#lessons');
});

test('a missing or empty return path falls back to the home page', () => {
  assert.equal(safeReturnPath(null), '/');
  assert.equal(safeReturnPath(undefined), '/');
  assert.equal(safeReturnPath(''), '/');
});

test('anything that could leave the site falls back to the home page', () => {
  const hostile = [
    'https://evil.example/',
    'http://evil.example',
    '//evil.example',
    '//evil.example/topics',
    '///evil.example',
    '/\\evil.example',
    '\\\\evil.example',
    '/\\/evil.example',
    '/topics\\..\\evil',
    '/topics//evil.example',
    'javascript:alert(1)',
    'data:text/html,hello',
    'evil.example',
    'topics/basics-of-finance',
    ' /topics',
    '/topics\n//evil.example',
    '/\t/evil.example',
    '/topics\u0000',
    '/redirect?to=https://evil.example',
    '/%2F%2Fevil.example',
    '/%5Cevil.example',
    '/%09/evil.example',
    '/@evil.example:80//x',
  ];
  for (const value of hostile) assert.equal(safeReturnPath(value), '/', JSON.stringify(value));
});

test('the sign-in routes are never a place to return to', () => {
  assert.equal(safeReturnPath('/auth/sign-in'), '/');
  assert.equal(safeReturnPath('/auth/callback?code=1'), '/');
  assert.equal(safeReturnPath('/api/progress'), '/');
});

test('a very long return path falls back to the home page', () => {
  assert.equal(safeReturnPath(`/${'a'.repeat(600)}`), '/');
});

test('the sign in and sign up links carry the page the visitor is on', () => {
  assert.equal(
    signInHref('/topics/basics-of-finance/present-value'),
    '/auth/sign-in?returnTo=%2Ftopics%2Fbasics-of-finance%2Fpresent-value',
  );
  assert.equal(signUpHref('/about'), '/auth/sign-in?mode=signup&returnTo=%2Fabout');
});

test('the sign in and sign up links carry nothing from the home page or from an unsafe path', () => {
  assert.equal(signInHref('/'), '/auth/sign-in');
  assert.equal(signUpHref('/'), '/auth/sign-in?mode=signup');
  assert.equal(signInHref('//evil.example'), '/auth/sign-in');
});

test('a return path read back from a sign-in link is the path it was built from', () => {
  const href = signInHref('/topics/basics-of-finance/present-value');
  const returnTo = new URL(href, 'https://diversify.example').searchParams.get('returnTo');
  assert.equal(safeReturnPath(returnTo), '/topics/basics-of-finance/present-value');
});
