import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, defaultPolicy } from './engine.js';
import { buildQuery, filterQuery, question, records } from './dns.js';

const c = compile({ ...defaultPolicy(), categories: { adult: true } });
const fakeUpstream = async (q) => {
  // Echo the query back as a response with one A record 1.2.3.4.
  const { end } = question(q);
  const head = Buffer.from(q.subarray(0, end));
  head[2] = 0x81; head[3] = 0x80; head.writeUInt16BE(1, 6);
  return Buffer.concat([head, Buffer.from([0xc0, 0x0c, 0, 1, 0, 1, 0, 0, 0, 60, 0, 4, 1, 2, 3, 4])]);
};

test('blocked domain answers 0.0.0.0', async () => {
  const r = await filterQuery(buildQuery('www.pornhub.com', 1), c, fakeUpstream);
  assert.ok(r.blocked);
  assert.deepEqual([...records(r.answer)[0][1]], [0, 0, 0, 0]);
});

test('blocked domain AAAA answers ::, other types NXDOMAIN', async () => {
  const r = await filterQuery(buildQuery('xvideos.com', 28), c, fakeUpstream);
  assert.equal(records(r.answer)[0][1].length, 16);
  const mx = await filterQuery(buildQuery('xvideos.com', 15), c, fakeUpstream);
  assert.equal(mx.answer[3] & 0x0f, 3);
});

test('google is rewritten to SafeSearch, keeping the asked name', async () => {
  let asked;
  const r = await filterQuery(buildQuery('www.google.com', 1), c, async (q) => ((asked = question(q).name), fakeUpstream(q)));
  assert.equal(asked, 'forcesafesearch.google.com');
  assert.equal(question(r.answer).name, 'www.google.com');
  assert.deepEqual([...records(r.answer)[0][1]], [1, 2, 3, 4]);
});

test('normal domains are forwarded', async () => {
  const r = await filterQuery(buildQuery('example.org', 1), c, fakeUpstream);
  assert.equal(r.blocked, null);
  assert.deepEqual([...records(r.answer)[0][1]], [1, 2, 3, 4]);
});
