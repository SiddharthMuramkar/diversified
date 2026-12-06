import assert from 'node:assert/strict';
import test from 'node:test';
import { marginCast } from '../lib/accounting/margin-cast';

test('Hindustan Unilever pairs continuing sales with continuing net profit', () => {
  for (const variant of ['ratio', 'net'] as const) {
    const company = marginCast(variant).companies.find(({ name }) => name === 'Hindustan Unilever');
    assert.ok(company);
    assert.equal(company.numerator, 10_652);
    assert.equal(company.denominator, 64_468);
    assert.deepEqual(company.source?.pages, [184]);
    assert.match(company.note ?? '', /continuing operations/i);
  }
});

test('HDFC Bank uses bank income for operating and net comparisons and is omitted from gross', () => {
  const operating = marginCast('operating');
  assert.equal(operating.bank?.name, 'HDFC Bank');
  assert.equal(operating.bank?.numerator, 128_798);
  assert.equal(operating.bank?.denominator, 309_972);
  assert.deepEqual(operating.bank?.source?.pages, [472]);
  assert.match(operating.bankNote, /before provisions and tax/i);

  const net = marginCast('net');
  assert.equal(net.bank?.numerator, 79_219);
  assert.equal(net.bank?.denominator, 309_972);
  assert.equal(marginCast('ratio').bank?.numerator, 79_219);
  assert.match(net.bankNote, /net interest income.*other income/i);

  const gross = marginCast('gross');
  assert.equal(gross.bank, undefined);
  assert.match(gross.bankNote, /no comparable gross margin/i);
  assert.deepEqual(gross.bankSource.pages, [472]);
});

test('the six non-bank Cast companies have sourced inputs for each margin', () => {
  const names = [
    'Swiggy', 'Trent', 'Hindustan Unilever', 'Tata Steel',
    'Oil and Natural Gas Corporation', 'Sun Pharmaceutical Industries',
  ];
  for (const variant of ['ratio', 'gross', 'operating', 'net'] as const) {
    const { companies } = marginCast(variant);
    assert.deepEqual(companies.map(({ name }) => name), names);
    assert.ok(companies.every(({ source }) => source?.url.startsWith('https://') && source.pages.length));
  }
  const { companies: gross } = marginCast('gross');
  const tata = gross.find(({ name }) => name === 'Tata Steel');
  assert.deepEqual([tata?.numerator, tata?.denominator, tata?.source?.pages], [104_583, 232_140, [422, 496]]);
  const { companies: operating } = marginCast('operating');
  assert.equal(operating.find(({ name }) => name === 'Swiggy')?.numerator, -4_448);
});
