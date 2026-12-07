import assert from 'node:assert/strict';
import test from 'node:test';
import { landingCalls, landingWidgetSlots } from '../lib/landing';
import { BRAND_NAME, BRAND_TAGLINE_SENTENCES, NOT_ADVICE_NOTE } from '../lib/brand';
import { BRAND_MARK } from '../lib/brand-mark';

test('the landing page starts a visitor at Topic 1 and offers its first Lesson', () => {
  assert.deepEqual(landingCalls(), {
    firstTopic: { number: 1, title: 'Numbers and stats', href: '/topics/numbers-and-stats' },
    availableLesson: {
      position: 'Topic 1 · Lesson 1',
      title: "What do a company's accounts tell you?",
      href: '/topics/numbers-and-stats/company-accounts',
    },
    total: '12 of 40 Lessons available across 5 Topics',
  });
});

test('the landing page has four Widget slots, each tied to its Topic', () => {
  assert.deepEqual(landingWidgetSlots(), [
    { id: 'present-value', topicLink: { number: 2, title: 'Basics of finance', href: '/topics/basics-of-finance' } },
    { id: 'basis-points', topicLink: { number: 5, title: 'Money in the real world', href: '/topics/money-in-the-real-world' } },
    { id: 'compound-growth', topicLink: { number: 2, title: 'Basics of finance', href: '/topics/basics-of-finance' } },
    { id: 'diversification', topicLink: { number: 4, title: 'Diversification', href: '/topics/diversification' } },
  ]);
});

test('the tagline splits into its two sentences, one per line', () => {
  assert.deepEqual(BRAND_TAGLINE_SENTENCES, ['Learn how money works.', 'Then learn to diversify.']);
});

test('brand constants reflect Diversified and the unified four-bar mark', () => {
  assert.equal(BRAND_NAME, 'Diversified');
  assert.ok(NOT_ADVICE_NOTE.startsWith('Diversified '));
  assert.equal(BRAND_MARK.barOrigins.length, 4);
  assert.equal(BRAND_MARK.highlightIndex, 3);
});
