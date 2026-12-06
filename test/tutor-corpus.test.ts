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
    assert.equal(passage.lessonId, 'company-accounts', passage.id);
    assert.equal(passage.company, 'Trent', passage.id);
    assert.equal(passage.issuer, 'Trent Limited', passage.id);
    assert.match(passage.filingUrl, /^https:\/\/docs\.trent-tata\.com\/.+#page=\d+$/, passage.id);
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
