import assert from 'node:assert/strict';
import test from 'node:test';
import { TUTOR_CORPUS } from '../lib/tutor/corpus';
import { checkClaimSupport, publicCitations, resolveCitations } from '../lib/tutor/citations';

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

test('a cash bridge citation supports each signed amount, but not an inverted sign', () => {
  const [inventory] = sent;
  const bridge = {
    ...inventory,
    id: 'cash-bridge-fixture',
    period: 'Year ended 31 March 2026',
    status: 'derived' as const,
    figureCentiCrore: undefined,
    filingLocator: 'Cash flow · PDF p. 215',
    text: 'For the year ended 31 March 2026, Trent reported operating cash flow of +₹2,667.62 crore, investing cash flow of −₹1,578.36 crore, financing cash flow of −₹1,147.61 crore and exchange effect of +₹1.24 crore. Net change in cash was −₹57.11 crore.',
  };
  const resolved = resolveCitations([bridge.id], [bridge]);
  assert.ok('citations' in resolved);
  assert.equal(checkClaimSupport(
    'For 2026, operating cash flow was +₹2,667.62 crore, investing cash flow −₹1,578.36 crore, financing cash flow −₹1,147.61 crore and exchange effect +₹1.24 crore. Net change in cash was −₹57.11 crore.',
    resolved.citations,
  ).ok, true);
  assert.equal(checkClaimSupport('The net cash change was +₹57.11 crore in 2026.', resolved.citations).ok, false);
  assert.equal(checkClaimSupport('Cash fell by ₹57.11 crore in 2026.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Financing cash flow was −₹1,578.36 crore in 2026.', resolved.citations).ok, false);
});

test('year and company must belong to the same evidence as the claimed amount', () => {
  const inventory2025 = TUTOR_CORPUS.find((p) => p.id === 'trent-inventories-2025')!;
  const inventory2026 = sent[0];
  const dmart = { ...inventory2026, id: 'dmart-fixture', company: 'DMart', issuer: 'Avenue Supermarts Limited',
    text: 'Inventories at 31 March 2026 for DMart were ₹5,900.64 crore.', figureCentiCrore: 590064 };
  const resolved = resolveCitations([inventory2025.id, inventory2026.id, dmart.id], [inventory2025, inventory2026, dmart]);
  assert.ok('citations' in resolved);
  assert.equal(checkClaimSupport('Trent inventory in FY 2024–25 was ₹2,045.05 crore.', resolved.citations.filter((citation) => citation.passageId === inventory2025.id)).ok, true);
  assert.equal(checkClaimSupport('Trent inventory in FY 2024–25 was ₹2,289.01 crore.', resolved.citations).ok, false);
  assert.equal(checkClaimSupport('DMart held ₹2,289.01 crore of inventory in 2026.', resolved.citations).ok, false);
  assert.equal(checkClaimSupport('Trent held ₹2,045.05 crore of inventory in 2025 and ₹2,289.01 crore in 2026.', resolved.citations.filter((citation) => citation.company === 'Trent')).ok, true);
  assert.equal(checkClaimSupport('Trent inventory in FY 2022–23 was ₹2,289.01 crore.', resolved.citations).ok, false);
});

test('unsupported unit, imprecise number or day of reporting cannot borrow a known figure', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  for (const answer of [
    'Trent held ₹2,289.01 lakh of inventory in 2026.',
    'Trent held ₹2,289.011 crore of inventory in 2026.',
    'Trent held $2,289.01 crore of inventory in 2026.',
    'Trent held USD 2,289.01 crore of inventory in 2026.',
    'Trent held ₹2,289.01 crore of inventory on 31 December 2026.',
    'Trent held ₹2,289.01 crore of inventory on March 30, 2026.',
    'Trent held ₹2,289.01 crore of inventory on 30 March 2026.',
  ]) {
    assert.equal(checkClaimSupport(answer, resolved.citations).ok, false, answer);
  }
});

test('only a claim-free boundary reply may omit filing citations', () => {
  const options = { allowUncitedBoundary: true };
  assert.equal(checkClaimSupport('I do not have reviewed standalone figures. Try the consolidated balance sheet instead.', [], options).ok, true);
  assert.equal(checkClaimSupport('I cannot recommend a stock. Would you like to explore the cash flow statement?', [], options).ok, true);
  assert.equal(checkClaimSupport('I do not have reviewed standalone figures.', []).ok, false);
  assert.equal(checkClaimSupport('I cannot recommend a stock. Trent earned ₹1,721.33 crore.', [], options).ok, false);
  assert.equal(checkClaimSupport('I cannot recommend a stock. Trent is profitable.', [], options).ok, false);
  assert.equal(checkClaimSupport('Trent earned a profit.', [], options).ok, false);
});

test('the actual reviewed passages support a beginner explanation of the 2026 bridge and the prior close', () => {
  const ids = ['trent-profit-2026', 'trent-cash-bridge-2026'];
  const resolved = resolveCitations(ids, TUTOR_CORPUS);
  assert.ok('citations' in resolved);
  const answer = 'In Trent’s consolidated year ended 31 March 2026, total profit was ₹1,721.33 crore. Profit tracks earnings, while cash flow tracks money moving. Closing cash at 31 March 2025 was ₹338.47 crore. Opening cash for 2026 was ₹338.47 crore. Operating cash flow was +₹2,667.62 crore; investing cash flow was −₹1,578.36 crore; financing cash flow was −₹1,147.61 crore; exchange effect was +₹1.24 crore. The four lines give a net change of −₹57.11 crore. Closing cash was ₹281.36 crore. Even though the business earned profit, its investing and financing outflows used cash.';
  assert.deepEqual(checkClaimSupport(answer, resolved.citations), { ok: true });
});

test('a citation unrelated to the claim is rejected even alongside a correct one', () => {
  const resolved = resolveCitations(['trent-inventories-2026', 'trent-cash-2026'], sent);
  assert.ok('citations' in resolved);
  assert.equal(checkClaimSupport('Trent held ₹2,289.01 crore of inventories at 31 March 2026.', resolved.citations).ok, false);
});

test('concept-only teaching needs relevant note support, not merely a company match', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  assert.equal(checkClaimSupport('Inventory is the unsold merchandise held on a particular date, not everything purchased during the year.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Trent paid out a dividend during the year.', resolved.citations).ok, false);
});


test('a clearly labelled hypothetical rupee example may accompany a supported explanation', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  assert.equal(checkClaimSupport('Inventory is the snapshot of merchandise left at closing time. In a hypothetical shop, imagine you hold goods worth ₹100.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Inventory measures goods held at closing time. Trent held goods worth ₹100.', resolved.citations).ok, false);
});

test('citations require display permission and only expose public filing metadata', () => {
  const [inventory] = sent;
  const denied = { ...inventory, permissions: { ...inventory.permissions, display: false } };
  assert.ok('error' in resolveCitations([inventory.id], [denied]));
  const resolved = resolveCitations([inventory.id], [inventory]);
  assert.ok('citations' in resolved);
  assert.ok(!JSON.stringify(publicCitations(resolved.citations)).includes(inventory.text));
  assert.equal(publicCitations(resolved.citations)[0].filingUrl, inventory.filingUrl);
});

test('a figure cannot be relabelled as an unsupported issuer or another statement measure', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  for (const answer of [
    'Reliance held ₹2,289.01 crore of inventory at 31 March 2026.',
    'Trent held ₹2,289.01 crore of cash at 31 March 2026.',
    'Trent held ₹2,289.01 crore of inventory in its stand-alone accounts.',
  ]) assert.equal(checkClaimSupport(answer, resolved.citations).ok, false, answer);
});

test('unsupported integer and metadata-only filing claims do not bypass validation', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  for (const answer of [
    'Trent inventories were 1000.',
    'DMart held inventory at 31 March 2026.',
    'Trent reported positive cash flow. DMart reported inventory.',
    'Trent held inventory in 2023.',
  ]) assert.equal(checkClaimSupport(answer, resolved.citations).ok, false, answer);
});

test('stock is a closing position, not the sum of purchases during the year', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  assert.equal(checkClaimSupport('Trent inventories on 31 March 2026 represent all purchases across the year.', resolved.citations).ok, false);
  assert.equal(checkClaimSupport('Trent inventory is all the goods bought during 2026.', resolved.citations).ok, false);
  assert.equal(checkClaimSupport('Trent inventories on 31 March 2026 do not represent all purchases across the year.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Inventory records the remaining goods, not all purchases during the year.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Do inventories represent all purchases during the year? Inventory is the stock left at close.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Inventory is all goods bought that are still unsold at closing time.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Inventory represents all purchases during the year, not cash.', resolved.citations).ok, false);
});

test('an affirmative cash flow direction needs matching cash flow evidence', () => {
  const inventory = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in inventory);
  const correctInventory = 'Trent held ₹2,289.01 crore of inventories at 31 March 2026.';
  assert.equal(checkClaimSupport(correctInventory + ' Its operating activities lost money during the year.', inventory.citations).ok, false);
  assert.equal(checkClaimSupport('Trent held ₹2,289.01 crore of inventories and its operating cash flow was negative.', inventory.citations).ok, false);
  const bridge = resolveCitations(['trent-cash-bridge-2026'], TUTOR_CORPUS);
  assert.ok('citations' in bridge);
  assert.equal(checkClaimSupport('Trent’s operating activities generated cash in 2026.', bridge.citations).ok, true);
  assert.equal(checkClaimSupport('Trent’s operating cash flow was negative in 2026.', bridge.citations).ok, false);
  assert.equal(checkClaimSupport('Trent’s investing cash flow was an outflow in 2026.', bridge.citations).ok, true);
  assert.equal(checkClaimSupport('Trent’s financing cash flow was positive in 2026.', bridge.citations).ok, false);
  assert.equal(checkClaimSupport('Trent held ₹2,289.01 crore of inventories and its operating cash flow was positive.', [...inventory.citations, ...bridge.citations]).ok, true);
});

test('an explicit hypothetical can continue across adjacent example sentences, but cannot hide a filing claim', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  assert.equal(checkClaimSupport('Imagine a shop holds ₹100 of goods on Monday. On Tuesday it sells ₹20. Inventory is the goods left unsold.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Imagine a shop holds ₹100 of goods. Trent held stock of ₹20. Inventory is the goods left unsold.', resolved.citations).ok, false);
  assert.equal(checkClaimSupport('Imagine a shop holds ₹100 of goods. In the actual filing it reports ₹20 of inventory. Inventory is the goods left unsold.', resolved.citations).ok, false);
});

test('a bare year range requires both years while a fiscal-year range identifies the ending year', () => {
  const resolved = resolveCitations(['trent-inventories-2026'], sent);
  assert.ok('citations' in resolved);
  assert.equal(checkClaimSupport('Trent inventories in 2025–2026 were ₹2,289.01 crore.', resolved.citations).ok, false);
  assert.equal(checkClaimSupport('Trent inventories at the end of FY 2025–2026 were ₹2,289.01 crore.', resolved.citations).ok, true);
});

test('Lesson 2 citations distinguish advances, receivables and merchandise cost', () => {
  const resolved = resolveCitations(['trent-advances-2026', 'trent-merchandise-cost-2026'], TUTOR_CORPUS);
  assert.ok('citations' in resolved);
  if (!('citations' in resolved)) return;
  assert.equal(checkClaimSupport('Trent’s consolidated income received in advance at 31 March 2026 was ₹6.69 crore. For the year ended 31 March 2026, Trent’s derived merchandise-cost subtotal was ₹11,264.71 crore.', resolved.citations).ok, true);
  assert.equal(checkClaimSupport('Trent’s consolidated trade receivables at 31 March 2026 were ₹6.69 crore.', resolved.citations).ok, false);
  assert.equal(checkClaimSupport('Trent’s customer advances are revenue as soon as cash is received. Paying a supplier first creates cost of sales immediately.', resolved.citations).ok, false);
});
