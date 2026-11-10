import { test } from 'node:test';
import assert from 'node:assert/strict';
import { callText, countTry, localDay, triesToday } from './tries.js';

test('hits within 60 s are one try; a new day starts at 0', () => {
  const t0 = new Date(2026, 10, 7, 10, 0).getTime();
  let s = countTry(null, t0);
  assert.deepEqual([s.tries.n, s.counted], [1, true]);
  s = countTry(s.tries, t0 + 5_000);
  assert.deepEqual([s.tries.n, s.counted], [1, false], 'same page load');
  s = countTry(s.tries, t0 + 59_000);
  assert.equal(s.counted, false);
  s = countTry(s.tries, t0 + 61_000);
  assert.deepEqual([s.tries.n, s.counted], [2, true]);
  s = countTry(s.tries, new Date(2026, 10, 8, 0, 0, 30).getTime());
  assert.deepEqual([s.tries.n, s.counted], [1, true], 'next day resets');
});

test('the highest count for today wins; call text from the 2nd try', () => {
  const now = Date.now();
  assert.equal(triesToday(now, { day: localDay(now), n: 1 }, { day: localDay(now), n: 3 }, null), 3);
  assert.equal(triesToday(now, { day: '2000-01-01', n: 9 }), 0);
  assert.equal(callText(1, 'Tolu'), null);
  assert.match(callText(2, 'Tolu'), /2nd try today\. Call Tolu now/);
  assert.match(callText(3, ''), /Add an accountability partner/);
});
