import assert from 'node:assert/strict';
import test from 'node:test';
import { findTopic, findLesson } from '../lib/catalogue';
import { catalogueAvailability, topicMenuEntries, lessonAvailability } from '../lib/topic-menu';
import { topicHref, lessonHref, navCurrent } from '../lib/site-nav';

test('the Topics menu lists all five Topics in order, each with its link and how many Lessons are Available', () => {
  assert.deepEqual(topicMenuEntries(), [
    { number: 1, title: 'Numbers and stats', href: '/topics/numbers-and-stats', availability: '11 of 15 Lessons available' },
    { number: 2, title: 'Basics of finance', href: '/topics/basics-of-finance', availability: '1 of 5 Lessons available' },
    { number: 3, title: 'Corporate finance and valuation', href: '/topics/corporate-finance-and-valuation', availability: '0 of 7 Lessons available' },
    { number: 4, title: 'Diversification', href: '/topics/diversification', availability: '0 of 7 Lessons available' },
    { number: 5, title: 'Money in the real world', href: '/topics/money-in-the-real-world', availability: '0 of 6 Lessons available' },
  ]);
});

test('a link to the page being viewed is marked as the current page', () => {
  assert.equal(navCurrent('/topics', '/topics'), 'page');
  assert.equal(navCurrent('/about', '/about'), 'page');
  assert.equal(navCurrent('/', '/'), 'page');
  assert.equal(navCurrent('/topics/basics-of-finance', '/topics/basics-of-finance'), 'page');
  assert.equal(navCurrent('/about', '/about/'), 'page');
});

test('a link to the section that holds the page being viewed is marked current, but not as the page', () => {
  assert.equal(navCurrent('/topics', '/topics/basics-of-finance'), 'true');
  assert.equal(navCurrent('/topics', '/topics/basics-of-finance/present-value'), 'true');
  assert.equal(navCurrent('/topics/basics-of-finance', '/topics/basics-of-finance/present-value'), 'true');
});

test('a link is not current when the page is elsewhere, even if the addresses start alike', () => {
  assert.equal(navCurrent('/topics', '/'), undefined);
  assert.equal(navCurrent('/about', '/topics'), undefined);
  assert.equal(navCurrent('/', '/about'), undefined);
  assert.equal(navCurrent('/', '/topics/basics-of-finance/present-value'), undefined);
  assert.equal(navCurrent('/topics', '/topics-and-more'), undefined);
  assert.equal(navCurrent('/topics/diversification', '/topics/basics-of-finance'), undefined);
  assert.equal(navCurrent('/topics/basics-of-finance', '/topics'), undefined);
});

test('a Topic and a Lesson each have one address, built from their slugs', () => {
  const basics = findTopic('basics-of-finance');
  const presentValue = findLesson('basics-of-finance', 'present-value');
  const lastLesson = findLesson('money-in-the-real-world', 'reading-financial-news');
  assert.ok(basics && presentValue && lastLesson);
  assert.equal(topicHref(basics), '/topics/basics-of-finance');
  assert.equal(lessonHref(presentValue), '/topics/basics-of-finance/present-value');
  assert.equal(lessonHref(lastLesson), '/topics/money-in-the-real-world/reading-financial-news');
});

test('a Topic says how many of its Lessons are Available in one fixed wording', () => {
  const basics = findTopic('basics-of-finance');
  const diversification = findTopic('diversification');
  assert.ok(basics && diversification);
  assert.equal(lessonAvailability(basics), '1 of 5 Lessons available');
  assert.equal(lessonAvailability(diversification), '0 of 7 Lessons available');
});

test('the catalogue total is one sentence, counted from the catalogue', () => {
  assert.equal(catalogueAvailability(), '12 of 40 Lessons available across 5 Topics');
});
