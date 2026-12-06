import assert from 'node:assert/strict';
import test from 'node:test';
import { TUTOR_LIMITS, checkQuota, hashUserId } from '../lib/tutor/quota';

test('quota allows a fresh learner and blocks each exhausted budget', () => {
  const fresh = { accountToday: 0, globalToday: 0, accountActive: 0, globalActive: 0 };
  assert.deepEqual(checkQuota(fresh), { allowed: true });
  assert.deepEqual(
    checkQuota({ ...fresh, accountToday: TUTOR_LIMITS.perAccountDaily }),
    { allowed: false, reason: 'account_daily' },
  );
  assert.deepEqual(
    checkQuota({ ...fresh, globalToday: TUTOR_LIMITS.globalDaily }),
    { allowed: false, reason: 'global_daily' },
  );
  assert.deepEqual(
    checkQuota({ ...fresh, accountActive: TUTOR_LIMITS.perAccountConcurrent }),
    { allowed: false, reason: 'account_concurrent' },
  );
  assert.deepEqual(
    checkQuota({ ...fresh, globalActive: TUTOR_LIMITS.globalConcurrent }),
    { allowed: false, reason: 'global_concurrent' },
  );
});

test('request and output budgets are bounded constants', () => {
  assert.ok(TUTOR_LIMITS.maxQuestionChars > 0 && TUTOR_LIMITS.maxQuestionChars <= 4000);
  assert.ok(TUTOR_LIMITS.maxOutputTokens > 0 && TUTOR_LIMITS.maxOutputTokens <= 4000);
});

test('quota storage keys carry a hashed user id and no email or transcript', () => {
  const keyHash = hashUserId('user_123');
  assert.match(keyHash, /^[a-f0-9]{64}$/);
  assert.ok(!keyHash.includes('user_123'));
  assert.notEqual(hashUserId('user_123'), hashUserId('user_456'));
});
