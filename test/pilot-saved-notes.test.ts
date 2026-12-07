// Saved notes storage, through a storage stub: what is written under which key,
// what comes back after a reload, and what is ignored.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SAVED_NOTES,
  mergeSavedNotes,
  readSavedNotes,
  savedNote,
  savedNotesKey,
  writeSavedNotes,
  type NotesStorage,
} from '../lib/pilot/saved-notes';

const statement = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', preset }) as const;
const sale = (preset: string) => ({ kind: 'prepared', widgetId: 'trent-sale-cutoff-order', scenarioId: 'hypothetical-100-cutoff', preset }) as const;

/** A browser storage stand-in that keeps strings, as localStorage does. */
function stubStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const storage: NotesStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => { items.set(key, String(value)); },
  };
  return { storage: () => storage, items };
}

test('notes are written per Lesson under a versioned key and come back after a reload', () => {
  assert.equal(savedNotesKey('company-accounts'), 'diversify-pilot-notes:company-accounts:v1');
  assert.equal(savedNotesKey('when-a-sale-counts'), 'diversify-pilot-notes:when-a-sale-counts:v1');

  const { storage, items } = stubStorage();
  const notes = [
    savedNote(statement('balance') as never, { statement: 'balance', compareYears: false }),
    savedNote(statement('balance') as never, { statement: 'cash', compareYears: true }, 'Cash fell although profit rose'),
  ];
  assert.equal(writeSavedNotes('company-accounts', notes, storage), 'local');
  assert.deepEqual([...items.keys()], ['diversify-pilot-notes:company-accounts:v1']);
  assert.deepEqual(JSON.parse(items.get('diversify-pilot-notes:company-accounts:v1')!), {
    version: 1,
    notes: [
      { selection: statement('balance'), inputs: { statement: 'balance', compareYears: false }, line: '' },
      { selection: statement('balance'), inputs: { statement: 'cash', compareYears: true }, line: 'Cash fell although profit rose' },
    ],
  });

  const reloaded = readSavedNotes('company-accounts', storage);
  assert.equal(reloaded.status, 'local');
  assert.deepEqual(reloaded.notes, notes);
  assert.ok(Object.isFrozen(reloaded.notes[0].inputs) && Object.isFrozen(reloaded.notes[0].selection), 'a note read back is frozen like a fresh Pinned view');
  assert.deepEqual(readSavedNotes('when-a-sale-counts', storage), { status: 'local', notes: [] }, "another Lesson's notes stay apart");
});

test('each note is captioned with company, statement or scenario, year or years, and source page', () => {
  const composed = {
    kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', year: '2026',
    blocks: [{ kind: 'balance-check' }, { kind: 'group', children: [{ kind: 'cash-walk' }, { kind: 'statement-lines', statement: 'income', lines: ['revenue'], years: ['2025'] }] }],
  };
  const lines = { kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', blocks: [{ kind: 'year-compare', statement: 'income', lines: ['revenue', 'total-profit'] }] };
  const breakdown = { ...sale('delivery-31-mar-payment-2-apr'), kind: 'composed', blocks: [{ kind: 'event-order', input: 'scenarioId', action: 'select-scenario' }, { kind: 'readout', output: 'receivable', unit: '₹' }] };
  const captions = [
    savedNote(statement('balance') as never, { statement: 'balance', compareYears: false }),
    savedNote(statement('balance') as never, { statement: 'balance', compareYears: true }),
    savedNote(statement('balance') as never, { statement: 'income', compareYears: false }),
    savedNote(statement('cash') as never, { statement: 'cash', compareYears: true }),
    savedNote(composed as never, { year: '2025' }),
    savedNote(lines as never, { year: null }),
    savedNote(sale('delivery-31-mar-payment-2-apr') as never, { scenarioId: 'delivery-2-apr-payment-30-mar' }),
    savedNote(breakdown as never, { scenarioId: 'delivery-31-mar-payment-30-mar' }),
  ].map((note) => note.caption);
  assert.deepEqual(captions, [
    'Trent Limited · Balance sheet · 31 March 2026 · PDF p. 213',
    'Trent Limited · Balance sheet · 31 March 2025 and 31 March 2026 · PDF p. 213',
    'Trent Limited · Income statement · FY 2025–26 · PDF p. 213',
    'Trent Limited · Cash flow statement · FY 2024–25 and FY 2025–26 · PDF p. 215',
    'Trent Limited · Composed view: balance check, cash walk and income statement lines · FY 2024–25 · PDF pp. 213 and 215',
    'Trent Limited · Composed view: income statement year compare · FY 2024–25 and FY 2025–26 · PDF p. 213',
    'Trent Limited · Hypothetical ₹100 order: 2 April delivery / 30 March payment · FY 2025–26 · PDF p. 217',
    'Trent Limited · Composed view of the hypothetical ₹100 order: 31 March delivery / 30 March payment · FY 2025–26 · PDF p. 217',
  ]);
});

test('a note is one view: the same selection and inputs make the same note, whatever their order', () => {
  const a = savedNote(statement('balance') as never, { statement: 'cash', compareYears: true });
  const b = savedNote(statement('balance') as never, { compareYears: true, statement: 'cash' } as never);
  const c = savedNote(statement('cash') as never, { statement: 'cash', compareYears: true });
  assert.equal(a.id, b.id);
  assert.notEqual(a.id, c.id, 'a different opening statement is a different Widget view');
});

const key = 'diversify-pilot-notes:company-accounts:v1';
const stored = (notes: unknown[], extra: object = {}) => JSON.stringify({ version: 1, notes, ...extra });
const balanceNote = { selection: statement('balance'), inputs: { statement: 'balance', compareYears: false }, line: '' };
const cashNote = { selection: statement('cash'), inputs: { statement: 'cash', compareYears: true }, line: 'Opening cash is last year’s closing cash' };

test('legacy or malformed stored data is ignored without failing', () => {
  const ignored = [
    'not json',
    'null',
    '[]',
    JSON.stringify({ notes: [balanceNote] }),
    JSON.stringify({ version: 2, notes: [balanceNote] }),
    JSON.stringify({ version: '1', notes: [balanceNote] }),
    stored([balanceNote], { pinnedViews: [] }),
    JSON.stringify({ version: 1, notes: { 0: balanceNote } }),
  ];
  for (const raw of ignored) {
    assert.deepEqual(readSavedNotes('company-accounts', stubStorage({ [key]: raw }).storage), { status: 'local', notes: [] }, raw);
  }
  const otherVersion = stubStorage({ 'diversify-pilot-notes:company-accounts:v0': stored([balanceNote]) });
  assert.deepEqual(readSavedNotes('company-accounts', otherVersion.storage).notes, [], 'another version of the key is never read');
});

test('a stored note that no longer fits the Lesson is dropped and the others are kept', () => {
  // Each unfit note is a view not otherwise kept, so only its own check can drop it.
  const incomeNote = { selection: statement('income'), inputs: { statement: 'income', compareYears: false }, line: '' };
  const unfit = [
    { ...incomeNote, line: 'x'.repeat(141) },
    { ...incomeNote, comment: 'extra' },
    { ...incomeNote, inputs: { statement: 'income', compareYears: false, amount: 1 } },
    { ...incomeNote, selection: { ...statement('income'), preset: 'profit' } },
    { ...incomeNote, selection: { ...statement('income'), scenarioId: 'trent-fy25-fy24' } },
    { selection: sale('delivery-31-mar-payment-2-apr'), inputs: { scenarioId: 'delivery-31-mar-payment-2-apr' }, line: '' },
    { ...incomeNote, inputs: { year: '2026' } },
    { selection: { kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', year: '2026', blocks: [{ kind: 'balance-check' }] }, inputs: { year: null }, line: '' },
    { ...incomeNote, line: null },
    'a string',
  ];
  const { storage } = stubStorage({ [key]: stored([balanceNote, ...unfit, cashNote, balanceNote]) });
  const read = readSavedNotes('company-accounts', storage);
  assert.equal(read.status, 'local');
  assert.deepEqual(read.notes.map(({ selection, inputs, line }) => ({ selection, inputs, line })), [balanceNote, cashNote], 'one note per view, in stored order');
  assert.equal(readSavedNotes('company-accounts', stubStorage({ [key]: stored([{ ...balanceNote, line: 'x'.repeat(140) }]) }).storage).notes[0].line.length, 140);
});

/** Distinct Lesson 1 views: Composed Widgets of two balance sheet lines in one or both years. */
function manyViews(count: number) {
  const balanceLines = ['inventory', 'cash-and-equivalents', 'other-assets', 'total-assets', 'total-liabilities', 'total-equity', 'total-liabilities-and-equity'];
  const views = balanceLines.flatMap((first, index) => balanceLines.slice(index + 1).flatMap((second) => [['2026'], ['2025'], ['2025', '2026']].map((years) => ({
    selection: { kind: 'composed', widgetId: 'trent-accounts-statement', scenarioId: 'trent-fy26-fy25', blocks: [{ kind: 'statement-lines', statement: 'balance', lines: [first, second], years }] },
    inputs: { year: null },
    line: '',
  }))));
  assert.ok(views.length >= count);
  return views.slice(0, count);
}

test(`${MAX_SAVED_NOTES} notes round trip, and storage never drops a note it can read`, () => {
  assert.equal(MAX_SAVED_NOTES, 50);
  const fifty = manyViews(50).map(({ selection, inputs }) => savedNote(selection as never, inputs));
  const { storage, items } = stubStorage();
  assert.equal(writeSavedNotes('company-accounts', fifty, storage), 'local');
  assert.deepEqual(readSavedNotes('company-accounts', storage).notes, fifty, 'fifty notes round trip');

  // Only a two-tab race or tampering can store more; reading never drops a note it can parse.
  items.set(key, stored(manyViews(52)));
  const read = readSavedNotes('company-accounts', storage).notes;
  assert.equal(read.length, 52, 'a longer stored list is read whole');
  assert.deepEqual(read.slice(0, 50), fifty, 'newest first, in stored order');
});

test('merging two tabs that each pinned at forty-nine notes keeps every note, even past fifty', () => {
  const views = manyViews(51).map(({ selection, inputs }) => savedNote(selection as never, inputs));
  const base = views.slice(2);
  const tabA = [views[0], ...base];
  const tabB = [views[1], ...base];
  const merged = mergeSavedNotes(tabB, tabA, base);
  assert.deepEqual(merged.map((note) => note.id), [views[1], views[0], ...base].map((note) => note.id), 'no note is silently dropped');
});

test('without browser storage, reading and writing report memory-only and never throw', () => {
  const refused: NotesStorage = {
    getItem: () => { throw new DOMException('denied', 'SecurityError'); },
    setItem: () => { throw new DOMException('full', 'QuotaExceededError'); },
  };
  const note = savedNote(statement('balance') as never, { statement: 'balance', compareYears: false });
  assert.deepEqual(readSavedNotes('company-accounts', () => refused), { status: 'memory-only', notes: [] });
  assert.equal(writeSavedNotes('company-accounts', [note], () => refused), 'memory-only');
  const unreachable = () => { throw new DOMException('blocked', 'SecurityError'); };
  assert.deepEqual(readSavedNotes('company-accounts', unreachable), { status: 'memory-only', notes: [] });
  assert.equal(writeSavedNotes('company-accounts', [note], unreachable), 'memory-only');
});
