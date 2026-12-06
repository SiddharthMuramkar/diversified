import { createHash } from 'node:crypto';

/** Paid-work budgets enforced before any provider call. */
export const TUTOR_LIMITS = {
  perAccountDaily: 20,
  globalDaily: 500,
  perAccountConcurrent: 1,
  globalConcurrent: 4,
  maxQuestionChars: 1000,
  maxHistoryTurns: 6,
  maxOutputTokens: 1200,
} as const;

export type QuotaSnapshot = {
  readonly accountToday: number;
  readonly globalToday: number;
  readonly accountActive: number;
  readonly globalActive: number;
};

export type QuotaDecision =
  | { allowed: true }
  | { allowed: false; reason: 'account_daily' | 'global_daily' | 'account_concurrent' | 'global_concurrent' };

export function checkQuota(snapshot: QuotaSnapshot, limits: typeof TUTOR_LIMITS = TUTOR_LIMITS): QuotaDecision {
  if (snapshot.accountToday >= limits.perAccountDaily) return { allowed: false, reason: 'account_daily' };
  if (snapshot.globalToday >= limits.globalDaily) return { allowed: false, reason: 'global_daily' };
  if (snapshot.accountActive >= limits.perAccountConcurrent) return { allowed: false, reason: 'account_concurrent' };
  if (snapshot.globalActive >= limits.globalConcurrent) return { allowed: false, reason: 'global_concurrent' };
  return { allowed: true };
}

/** Quota storage keys on this hash only — never the raw id, email or any chat text. */
export function hashUserId(userId: string): string {
  return createHash('sha256').update(userId).digest('hex');
}

export function quotaCounterKey(keyHash: string, windowStart: string) {
  return { scope: 'account' as const, keyHash, windowStart };
}
