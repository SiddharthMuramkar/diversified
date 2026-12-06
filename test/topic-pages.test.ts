import assert from 'node:assert/strict';
import test from 'node:test';
import { findTopic, findLesson } from '../lib/catalogue';
import { topicTrail, topicsTrail, lessonPosition, lessonTrail } from '../lib/topic-pages';

test('a Lesson’s position reads "Topic N · Lesson M", from its place in the catalogue', () => {
  assert.equal(lessonPosition(findLesson('basics-of-finance', 'present-value')!), 'Topic 2 · Lesson 2');
  assert.equal(lessonPosition(findLesson('money-in-the-real-world', 'reading-financial-news')!), 'Topic 5 · Lesson 6');
  assert.equal(findTopic('diversification')!.lessons.map(lessonPosition).at(-1), 'Topic 4 · Lesson 7');
});

test('the breadcrumb trail steps down from the Topics index to the Topic, then to the Lesson', () => {
  assert.deepEqual(topicsTrail(), [{ label: 'Topics', href: '/topics' }]);
  assert.deepEqual(topicTrail(findTopic('diversification')!), [
    { label: 'Topics', href: '/topics' },
    { label: 'Diversification', href: '/topics/diversification' },
  ]);
  assert.deepEqual(lessonTrail(findLesson('basics-of-finance', 'present-value')!), [
    { label: 'Topics', href: '/topics' },
    { label: 'Basics of finance', href: '/topics/basics-of-finance' },
    { label: 'What is future money worth today?', href: '/topics/basics-of-finance/present-value' },
  ]);
});
