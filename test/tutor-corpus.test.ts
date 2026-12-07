import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL,
  TUTOR_CORPUS,
  TUTOR_CORPUS_REVISION,
  validateCorpus,
} from '../lib/tutor/corpus';

test('corpus revision is stable and every passage carries full filing metadata', () => {
  assert.ok(TUTOR_CORPUS_REVISION.length > 0);
  assert.equal(EMBEDDING_MODEL, 'text-embedding-3-large');
  assert.equal(EMBEDDING_DIMENSIONS, 3072);
  for (const passage of TUTOR_CORPUS) {
    assert.equal(passage.revision, TUTOR_CORPUS_REVISION, passage.id);
    assert.ok(['company-accounts', 'when-a-sale-counts'].includes(passage.lessonId), passage.id);
    if (passage.company === 'Trent') {
      assert.equal(passage.issuer, 'Trent Limited', passage.id);
      assert.match(passage.filingUrl, /^https:\/\/docs\.trent-tata\.com\/.+#page=\d+$/, passage.id);
    } else {
      assert.equal(passage.company, 'DMart', passage.id);
      assert.equal(passage.issuer, 'Avenue Supermarts Limited', passage.id);
      assert.match(passage.filingUrl, /^https:\/\/(?:nsearchives\.nseindia\.com|api\.dmartindia\.com)\/.+#page=\d+$/, passage.id);
    }
    assert.ok(passage.filingLocator.length > 0, passage.id);
    assert.ok(passage.period.length > 0, passage.id);
    assert.equal(passage.units, '₹ crore', passage.id);
    assert.ok(passage.status === 'reported' || passage.status === 'derived', passage.id);
    // Permissions are reviewed separately; the seed only ships fully cleared notes.
    assert.deepEqual(passage.permissions, { link: true, index: true, sendToProvider: true, display: true }, passage.id);
    assert.ok(passage.text.length > 0 && passage.text.length <= 1200, passage.id);
  }
});

test('supported inventory passage states the audited closing figure', () => {
  const passage = TUTOR_CORPUS.find((entry) => entry.id === 'trent-inventories-2026');
  assert.ok(passage);
  assert.equal(passage.figureCentiCrore, 228901);
  assert.equal(passage.year, '2026');
  assert.equal(passage.scope, 'consolidated');
  assert.equal(passage.status, 'reported');
  assert.match(passage.text, /2,289\.01/);
  assert.match(passage.filingUrl, /#page=213$/);
});

test('validateCorpus accepts the shipped corpus and rejects broken revisions', () => {
  assert.deepEqual(validateCorpus(TUTOR_CORPUS), { ok: true });

  const duplicate = [...TUTOR_CORPUS, TUTOR_CORPUS[0]];
  assert.equal(validateCorpus(duplicate).ok, false);

  const unclear = TUTOR_CORPUS.map((p) =>
    p.id === 'trent-inventories-2026' ? { ...p, permissions: { ...p.permissions, sendToProvider: false } } : p,
  );
  assert.equal(validateCorpus(unclear).ok, false);

  const mixedRevision = TUTOR_CORPUS.map((p, i) => (i === 0 ? { ...p, revision: 'other-revision' } : p));
  assert.equal(validateCorpus(mixedRevision).ok, false);

  const badLink = TUTOR_CORPUS.map((p) =>
    p.id === 'trent-inventories-2026' ? { ...p, filingUrl: 'http://example.com/no-page' } : p,
  );
  assert.equal(validateCorpus(badLink).ok, false);
});


test('Lesson 1 notes explain the exact consolidated cash bridges, closing/opening link and both years', () => {
  const bridge2026 = TUTOR_CORPUS.find(({ id }) => id === 'trent-cash-bridge-2026');
  assert.ok(bridge2026);
  assert.equal(bridge2026.figureCentiCrore, -5711);
  assert.equal(bridge2026.period, 'Year ended 31 March 2026');
  assert.equal(bridge2026.scope, 'consolidated');
  assert.equal(bridge2026.status, 'derived');
  assert.match(bridge2026.filingUrl, /#page=215$/);
  for (const amount of ['₹338.47 crore', '+₹2,667.62 crore', '−₹1,578.36 crore', '−₹1,147.61 crore', '+₹1.24 crore', '−₹57.11 crore', '₹281.36 crore']) {
    assert.ok(bridge2026.text.includes(amount), amount);
  }
  assert.match(bridge2026.text, /31 March 2025/);
  const bridge2025 = TUTOR_CORPUS.find(({ id }) => id === 'trent-cash-bridge-2025');
  assert.ok(bridge2025);
  assert.equal(bridge2025.figureCentiCrore, 4352);
  assert.match(bridge2025.text, /\+₹0\.40 crore/);
  assert.match(bridge2025.text, /₹338\.47 crore/);
});

test('both Trent reporting years include notes for the three Lesson statements', () => {
  for (const year of ['2025', '2026']) {
    for (const measure of ['balance-sheet-snapshot', 'inventories', 'cash', 'profit', 'cash-bridge']) {
      const passage = TUTOR_CORPUS.find(({ id }) => id === `trent-${measure}-${year}`);
      assert.ok(passage, `${measure} ${year}`);
      assert.equal(passage.year, year);
    }
  }
  assert.match(TUTOR_CORPUS.find(({ id }) => id === 'trent-balance-sheet-snapshot-2025')!.text, /9,419\.64.+3,836\.28.+5,583\.36/);
  assert.match(TUTOR_CORPUS.find(({ id }) => id === 'trent-profit-2025')!.text, /17,134\.61.+1,534\.41/);
  assert.match(TUTOR_CORPUS.find(({ id }) => id === 'trent-profit-2026')!.text, /20,074\.21/);
});

test('Lesson 1 also supports same-day sale reasoning, historical limits and DMart filing evidence', () => {
  assert.match(TUTOR_CORPUS.find(({ id }) => id === 'trent-same-day-sale-2026')?.text ?? '', /hypothetical.+revenue.+cost.+inventory.+cash/i);
  assert.match(TUTOR_CORPUS.find(({ id }) => id === 'trent-statement-limits-2026')?.text ?? '', /individual.+market value.+future/i);
  const dmartEvidence = [
    ['dmart-inventories-2026', 590064, 15],
    ['dmart-profit-2026', 296986, 14],
    ['dmart-operating-cash-2026', 346674, 16],
  ] as const;
  for (const [id, figure, page] of dmartEvidence) {
    const note = TUTOR_CORPUS.find((p) => p.id === id);
    assert.ok(note, id);
    assert.equal(note.scope, 'consolidated');
    assert.equal(note.year, '2026');
    assert.equal(note.figureCentiCrore, figure);
    assert.match(note.filingUrl, new RegExp(`#page=${page}$`));
  }
});

test('an incomplete revision cannot activate and corrupted financial inputs or outputs fail validation', () => {
  const bridgeId = 'trent-cash-bridge-2026';
  assert.equal(validateCorpus(TUTOR_CORPUS.filter((passage) => passage.id !== bridgeId)).ok, false);
  for (const update of [
    { issuer: '' },
    { year: '' },
    { filingLocator: '   ' },
    { calculationInputs: ['Operating activities +₹2,667.62 crore'] },
    { figureCentiCrore: 5711 },
    { text: 'Cash changed by −₹57.11 crore.' },
  ]) {
    const malformed = TUTOR_CORPUS.map((p) => p.id === bridgeId ? { ...p, ...update } : p);
    assert.equal(validateCorpus(malformed).ok, false, JSON.stringify(update));
  }
  const inaccurateClose = TUTOR_CORPUS.map((p) =>
    p.id === bridgeId ? { ...p, text: p.text.replace('₹281.36 crore', '₹281.37 crore') } : p,
  );
  assert.equal(validateCorpus(inaccurateClose).ok, false);
});

test('Lesson 2 revision includes reviewed timing and merchandise evidence for both issuers', () => {
  const notes = TUTOR_CORPUS.filter(p => p.lessonId === 'when-a-sale-counts');
  for (const id of ['trent-sale-policy-2026','trent-receivables-2026','trent-advances-2026','trent-merchandise-cost-2026','dmart-goods-revenue-2026','dmart-receivables-2026','dmart-advances-2026','dmart-inventory-change-2026']) {
    assert.ok(notes.some(p => p.id === id), id);
  }
  assert.equal(notes.find(p => p.id === 'trent-merchandise-cost-2026')?.figureCentiCrore, 1126471);
  assert.deepEqual(validateCorpus(TUTOR_CORPUS), { ok: true });
});
