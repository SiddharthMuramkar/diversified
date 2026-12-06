import assert from 'node:assert/strict';
import test from 'node:test';
import {
  availableLessonCount, findTopic, findLesson, listTopics, nearestAvailableLesson, nextAvailableLesson, previousAndNext,
} from '../lib/catalogue';

const allLessons = () => listTopics().flatMap(({ lessons }) => lessons);

test('the catalogue lists the five Topics in the agreed order', () => {
  assert.deepEqual(listTopics().map(({ number, title, slug }) => [number, title, slug]), [
    [1, 'Numbers and stats', 'numbers-and-stats'],
    [2, 'Basics of finance', 'basics-of-finance'],
    [3, 'Corporate finance and valuation', 'corporate-finance-and-valuation'],
    [4, 'Diversification', 'diversification'],
    [5, 'Money in the real world', 'money-in-the-real-world'],
  ]);
});

test('"What is future money worth today?" is Topic 2 · Lesson 2, with id present-value and status Available', () => {
  const lesson = findLesson('basics-of-finance', 'present-value');
  assert.ok(lesson);
  assert.deepEqual(
    [lesson.title, lesson.id, lesson.status, lesson.topicNumber, lesson.number],
    ['What is future money worth today?', 'present-value', 'Available', 2, 2],
  );
});

test('each Topic holds its agreed number of Lessons', () => {
  assert.deepEqual(listTopics().map(({ title, lessons }) => [title, lessons.length]), [
    ['Numbers and stats', 15],
    ['Basics of finance', 5],
    ['Corporate finance and valuation', 7],
    ['Diversification', 7],
    ['Money in the real world', 6],
  ]);
});

test('Topic 1 starts with eleven accounting Lessons before the four statistics Lessons', () => {
  const topic = findTopic('numbers-and-stats');
  assert.ok(topic);
  assert.deepEqual(topic.lessons.map(({ slug }) => slug), [
    'company-accounts',
    'when-a-sale-counts',
    'reading-profit',
    'what-a-company-owns',
    'what-a-company-owes',
    'profit-and-cash',
    'where-cash-goes',
    'margins',
    'return-on-capital',
    'carrying-debt',
    'misleading-numbers',
    'probability',
    'averages',
    'spread-of-outcomes',
    'correlation',
  ]);
  for (const { slug, keyIdeas } of topic.lessons.slice(0, 11)) {
    assert.equal(keyIdeas.length, 4, slug);
    for (const idea of keyIdeas) assert.match(idea, /₹\d/, slug);
  }
});

test('the catalogue gives a time estimate to the accounting Lessons and present value only', () => {
  assert.deepEqual(allLessons().filter(({ minutes }) => minutes !== undefined).map(({ slug, minutes }) => [slug, minutes]), [
    ['company-accounts', 25],
    ['when-a-sale-counts', 30],
    ['reading-profit', 30],
    ['what-a-company-owns', 30],
    ['what-a-company-owes', 30],
    ['profit-and-cash', 30],
    ['where-cash-goes', 25],
    ['margins', 25],
    ['return-on-capital', 30],
    ['carrying-debt', 30],
    ['misleading-numbers', 30],
    ['present-value', 10],
  ]);
});

test('Topic 5 covers basis points, money, central banks, politics, governance and financial news', () => {
  assert.deepEqual(listTopics()[4].lessons.map(({ slug }) => slug), [
    'basis-points',
    'where-money-comes-from',
    'central-banks-and-interest-rates',
    'politics-and-markets',
    'corporate-governance',
    'reading-financial-news',
  ]);
});

test('Topic slugs and Lesson slugs are unique', () => {
  const topicSlugs = listTopics().map(({ slug }) => slug);
  const lessonSlugs = allLessons().map(({ slug }) => slug);
  assert.equal(new Set(topicSlugs).size, 5);
  assert.equal(new Set(lessonSlugs).size, 40);
});

test('every Lesson belongs to exactly one Topic', () => {
  const ids = allLessons().map(({ id }) => id);
  assert.equal(new Set(ids).size, 40);
  for (const { slug, title, lessons } of listTopics()) {
    for (const lesson of lessons) {
      assert.deepEqual([lesson.topicSlug, lesson.topicTitle], [slug, title]);
      assert.equal(findLesson(slug, lesson.slug), lesson);
    }
  }
  assert.equal(findLesson('numbers-and-stats', 'present-value'), undefined);
});

test('Topic and Lesson numbers come from position in the catalogue', () => {
  listTopics().forEach((entry, topicIndex) => {
    assert.equal(entry.number, topicIndex + 1);
    entry.lessons.forEach((lesson, lessonIndex) => {
      assert.deepEqual([lesson.topicNumber, lesson.number], [topicIndex + 1, lessonIndex + 1]);
    });
  });
  const last = findLesson('money-in-the-real-world', 'reading-financial-news');
  assert.deepEqual([last?.topicNumber, last?.number], [5, 6]);
});

test('a Topic is found by its slug, with its number and Lessons', () => {
  const diversification = findTopic('diversification');
  assert.deepEqual(
    [diversification?.number, diversification?.title, diversification?.lessons.length],
    [4, 'Diversification', 7],
  );
  assert.equal(diversification, listTopics()[3]);
  assert.equal(findTopic('present-value'), undefined);
});

test('previous and next walk the whole path, crossing from one Topic into the next', () => {
  const slugsAround = (topicSlug: string, lessonSlug: string) => {
    const lesson = findLesson(topicSlug, lessonSlug);
    assert.ok(lesson);
    const { previous, next } = previousAndNext(lesson);
    return [previous?.slug, next?.slug];
  };
  assert.deepEqual(slugsAround('basics-of-finance', 'bonds'), ['risk-and-return', 'project-decisions']);
  assert.deepEqual(slugsAround('numbers-and-stats', 'correlation'), ['spread-of-outcomes', 'compound-growth']);
  assert.deepEqual(slugsAround('basics-of-finance', 'present-value'), ['compound-growth', 'many-payments']);
  assert.deepEqual(slugsAround('money-in-the-real-world', 'basis-points'), ['building-a-mix', 'where-money-comes-from']);
});

test('the first Lesson has no previous Lesson and the last Lesson has no next Lesson', () => {
  const first = findLesson('numbers-and-stats', 'company-accounts');
  const last = findLesson('money-in-the-real-world', 'reading-financial-news');
  assert.ok(first && last);
  assert.deepEqual(previousAndNext(first), { previous: undefined, next: findLesson('numbers-and-stats', 'when-a-sale-counts') });
  assert.deepEqual(previousAndNext(last), { previous: findLesson('money-in-the-real-world', 'corporate-governance'), next: undefined });
});

test('the next Available Lesson skips previews and never points backwards', () => {
  const path = allLessons();
  let next: (typeof path)[number] | undefined;
  for (const lesson of path.toReversed()) {
    assert.equal(nextAvailableLesson(lesson), next, lesson.slug);
    if (lesson.status === 'Available') next = lesson;
  }
});

test('the Available accounting Lessons lead along the path', () => {
  const accountingPath = [
    'company-accounts',
    'when-a-sale-counts',
    'reading-profit',
    'what-a-company-owns',
    'what-a-company-owes',
    'profit-and-cash',
    'where-cash-goes',
    'margins',
    'return-on-capital',
    'carrying-debt',
    'misleading-numbers',
  ];

  accountingPath.forEach((id, index) => {
    const lesson = findLesson('numbers-and-stats', id);
    assert.ok(lesson, id);
    assert.equal(lesson.status, 'Available', id);
    assert.equal(previousAndNext(lesson).previous?.id, accountingPath[index - 1], id);
    assert.equal(nextAvailableLesson(lesson)?.id, accountingPath[index + 1] ?? 'present-value', id);
  });
});

test('each Topic counts how many of its Lessons are Available', () => {
  assert.deepEqual(listTopics().map((entry) => [entry.title, availableLessonCount(entry)]), [
    ['Numbers and stats', 11],
    ['Basics of finance', 1],
    ['Corporate finance and valuation', 0],
    ['Diversification', 0],
    ['Money in the real world', 0],
  ]);
});

test('from every Lesson, the nearest Available Lesson is found', () => {
  const path = allLessons();
  path.forEach((lesson, position) => {
    const nearest = nearestAvailableLesson(lesson);
    assert.ok(nearest, `${lesson.slug} leads to no Available Lesson`);
    assert.equal(nearest.status, 'Available');
    const nearestPosition = path.indexOf(nearest);
    const distance = Math.abs(nearestPosition - position);
    path.forEach((other, otherPosition) => {
      if (other.status !== 'Available') return;
      const otherDistance = Math.abs(otherPosition - position);
      assert.ok(otherDistance >= distance, `${other.slug} is nearer to ${lesson.slug} than ${nearest.slug}`);
      assert.ok(otherDistance > distance || otherPosition >= nearestPosition, `${lesson.slug} is tied and should lead back to ${other.slug}`);
    });
  });
});

test('Available Lessons are their own nearest and the last Lesson leads to present value', () => {
  for (const [topicSlug, lessonSlug, expected] of [
    ['numbers-and-stats', 'company-accounts', 'company-accounts'],
    ['numbers-and-stats', 'when-a-sale-counts', 'when-a-sale-counts'],
    ['basics-of-finance', 'present-value', 'present-value'],
    ['money-in-the-real-world', 'reading-financial-news', 'present-value'],
  ]) {
    const lesson = findLesson(topicSlug, lessonSlug);
    assert.ok(lesson);
    assert.equal(nearestAvailableLesson(lesson)?.id, expected);
  }
});

test('a Lesson that is not in the catalogue is refused instead of being given neighbours', () => {
  const lesson = findLesson('basics-of-finance', 'bonds');
  assert.ok(lesson);
  const stranger = { ...lesson, id: 'not-in-the-catalogue' };
  assert.throws(() => previousAndNext(stranger), /not in the Topic catalogue/);
  assert.throws(() => nearestAvailableLesson(stranger), /not in the Topic catalogue/);
});

test('every Lesson is Available or In progress, with exactly three goals and at least one key idea', () => {
  for (const lesson of allLessons()) {
    assert.ok(lesson.status === 'Available' || lesson.status === 'In progress', `${lesson.slug} has status ${lesson.status}`);
    assert.equal(lesson.goals.length, 3, `${lesson.slug} needs exactly three goals`);
    assert.ok(lesson.keyIdeas.length >= 1, `${lesson.slug} needs a key idea`);
    for (const line of [...lesson.goals, ...lesson.keyIdeas]) assert.match(line, /\S/, `${lesson.slug} has an empty line`);
  }
});

test('every Topic has a two or three sentence description and at least one outcome', () => {
  for (const { slug, description, outcomes } of listTopics()) {
    const sentences = description.match(/[.?!](?=\s|$)/g)?.length ?? 0;
    assert.ok(sentences === 2 || sentences === 3, `${slug} has a description of ${sentences} sentences`);
    assert.ok(outcomes.length >= 1, `${slug} needs an outcome`);
    for (const outcome of outcomes) assert.match(outcome, /\S/, `${slug} has an empty outcome`);
  }
});

test('catalogue copy keeps to the glossary: no class, course, module, session, WIP or coming soon', () => {
  const copy = listTopics().flatMap(({ title, description, outcomes, lessons }) => [
    title, description, ...outcomes,
    ...lessons.flatMap((lesson) => [lesson.title, ...lesson.goals, ...lesson.keyIdeas]),
  ]);
  for (const line of copy) assert.doesNotMatch(line, /\b(class(?:es)?|courses?|modules?|sessions?|wip|coming soon)\b/i);
});
