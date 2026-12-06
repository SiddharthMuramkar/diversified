import assert from 'node:assert/strict';
import test from 'node:test';
import { unstable_getResponseFromNextConfig } from 'next/experimental/testing/server';
import nextConfig from '../next.config';

test('bookmarked catalogue and Lesson addresses redirect permanently to their current paths', async () => {
  const origin = 'https://diversify.example';
  for (const [oldPath, newPath] of [
    ['/classes', '/topics'],
    ['/classes/basics-of-finance', '/topics/basics-of-finance'],
    ['/classes/basics-of-finance/present-value?from=bookmark', '/topics/basics-of-finance/present-value?from=bookmark'],
    ['/topics/numbers-and-stats/compound-growth?from=bookmark', '/topics/basics-of-finance/compound-growth?from=bookmark'],
    ['/topics/basics-of-finance/profit-and-cash', '/topics/numbers-and-stats/profit-and-cash'],
  ]) {
    const response = await unstable_getResponseFromNextConfig({ url: origin + oldPath, nextConfig });
    assert.equal(response.status, 308, oldPath);
    assert.equal(response.headers.get('location'), origin + newPath, oldPath);
  }
});
