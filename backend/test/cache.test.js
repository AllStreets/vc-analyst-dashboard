const test = require('node:test');
const assert = require('node:assert/strict');
const { createCache } = require('../services/cache');

test('entries expire after the TTL and are removed', () => {
  let time = 0;
  const cache = createCache({ ttlMs: 10, maxEntries: 5, now: () => time });
  cache.set('a', 1);
  time = 9;
  assert.equal(cache.get('a'), 1);
  time = 10;
  assert.equal(cache.get('a'), undefined);
  assert.equal(cache.size, 0);
});

test('the least recently used entry is evicted when full', () => {
  const cache = createCache({ ttlMs: 1000, maxEntries: 2 });
  cache.set('a', 1);
  cache.set('b', 2);
  cache.get('a');
  cache.set('c', 3);
  assert.equal(cache.size, 2);
  assert.equal(cache.get('b'), undefined);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('c'), 3);
});
