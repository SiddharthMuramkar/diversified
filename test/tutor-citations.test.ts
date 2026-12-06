import assert from 'node:assert/strict';
import test from 'node:test';
import { TUTOR_CORPUS } from '../lib/tutor/corpus';
import { checkClaimSupport, resolveCitations } from '../lib/tutor/citations';

const sent = TUTOR_CORPUS.filter((p) => ['trent-inventories-2026', 'trent-cash-2026'].includes(p.id));

test('citations resolve only from passage IDs actually sent', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  assert.equal(resolved.citations[0].passageId, 'trent-inventories-2026');
  assert.match(resolved.citations[0].filingUrl, /#page=213$/);

  const borrowed = resolveCitations(['trent-profit-2026'], sent);
  assert.ok('error' in borrowed);
});

test('an answer figure must be supported by a cited passage in the same units and scope', () => {
  const cited = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in cited);
  assert.deepEqual(
    checkClaimSupport('Trent held ₹2,289.01 crore of inventories on 31 March 2026.', cited.citations),
    { ok: true },
  );
  assert.equal(
    checkClaimSupport('Trent held ₹281.36 crore of inventories on 31 March 2026.', cited.citations).ok,
    false,
  );
  assert.equal(
    checkClaimSupport('Trent held ₹2,289.01 crore of inventories (standalone).', cited.citations).ok,
    false,
  );
});

test('a stated date must match the cited passage date', () => {
  const cited = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in cited);
  assert.equal(
    checkClaimSupport('Trent held ₹2,289.01 crore of inventories on 31 March 2025.', cited.citations).ok,
    false,
  );
});

test('an unrelated citation cannot support the inventory claim', () => {
  const cited = resolveCitations(['trent-cash-2026'], sent);
  assert.ok('citations' in cited);
  assert.equal(
    checkClaimSupport('Trent held ₹2,289.01 crore of inventories on 31 March 2026.', cited.citations).ok,
    false,
  );
});
