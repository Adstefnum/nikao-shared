import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NSFW, pageBlocked, verdict, videoVerdict } from './nsfw.js';

test('verdict: each class over its threshold is unsafe; neutral and drawings pass', () => {
  assert.equal(verdict({ Neutral: 0.95, Drawing: 0.05 }), null);
  assert.equal(verdict([0.9, 0.02, 0.05, 0.01, 0.02]), null, 'array in CLASSES order');
  assert.equal(verdict({ Porn: 0.4, Neutral: 0.6 }), 'porn');
  assert.equal(verdict({ Hentai: 0.45, Drawing: 0.55 }), 'hentai');
  assert.equal(verdict(new Float32Array([0, 0, 0.45, 0, 0.55])), 'sexy');
  assert.equal(verdict({ Porn: 0.25, Sexy: 0.25, Hentai: 0.15, Neutral: 0.35 }), 'mixed');
  assert.equal(verdict(null), null);
});

test('the page closes from the 3rd unsafe image', () => {
  assert.equal(pageBlocked(NSFW.pageCount - 1), false);
  assert.equal(pageBlocked(NSFW.pageCount), true);
});

test('video frames use higher limits: a music video frame passes, a porn frame does not', () => {
  const musicFrame = [0.066, 0.661, 0.078, 0.179, 0.016]; // Hentai 0.66 on a normal YouTube frame
  assert.equal(verdict(musicFrame), 'hentai', 'as a picture it is blurred');
  assert.equal(verdict(musicFrame, true), null, 'as a video frame it plays');
  assert.equal(verdict([0, 0, 0.3, 0.7, 0], true), 'porn');
});

test('video frames: Marqo vetoes weak NSFWJS calls, never near-certain ones', () => {
  const weak = [0, 0, 0.4, 0.55, 0.05]; // NSFWJS video verdict 'porn'
  assert.equal(videoVerdict(weak, 0.05), null, 'Marqo sure it is safe: vetoed');
  assert.equal(videoVerdict(weak, 0.3), 'porn', 'Marqo unsure: NSFWJS stands');
  assert.equal(videoVerdict(weak, undefined), 'porn', 'no Marqo: NSFWJS stands');
  assert.equal(videoVerdict([0, 0, 0.05, 0.9, 0.05], 0.02), 'porn', 'near-certain is never vetoed');
  assert.equal(videoVerdict([0, 0, 1, 0, 0], 0.7), null, 'Marqo only vetoes; it never flags alone');
});
