// On-device image filter rules (extension now; Android ImageGuard.kt keeps the same
// numbers). The model is NSFWJS MobileNetV2: 5 softmax scores per image,
// {Drawing, Hentai, Neutral, Porn, Sexy}. Thresholds lean strict: a false positive
// only keeps one picture blurred, a miss shows it.
export const NSFW = {
  porn: 0.35, // Porn score at or above this: unsafe
  hentai: 0.4,
  sexy: 0.5, // swimwear, lingerie, "sexy" stock photos
  sum: 0.6, // Porn + Hentai + Sexy together, when no single class wins
  pageCount: 3, // unsafe images on one page before the page closes
  strong: 0.85, // only Porn or Hentai at or above this counts toward closing a page (blur uses the low limits above)
  minSide: 64, // smaller images (icons, avatars) are not classified
  frameMs: 2500, // a playing video is sampled this often
  // Video frames: higher limits (motion blur and stage light score Hentai ~0.65 on normal music videos).
  // Many frames are checked, and two unsafe in a row are needed to pause, so real porn is still caught.
  video: { porn: 0.5, hentai: 0.85, sexy: 0.7, sum: 0.9 },
  // Marqo (second model, asked only about video frames NSFWJS flags): below `veto` it overrules NSFWJS's
  // weaker calls (normal music videos scored 0.07 at most). Near-certain NSFWJS (strong) always counts.
  veto: 0.15,
};

export const CLASSES = ['Drawing', 'Hentai', 'Neutral', 'Porn', 'Sexy'];

/** Scores as an array in CLASSES order, or an object keyed by class. */
const asObj = (s) => (Array.isArray(s) || ArrayBuffer.isView(s) ? Object.fromEntries(CLASSES.map((c, i) => [c, s[i] ?? 0])) : s ?? {});

/** Why an image (or a video frame, with video=true) is unsafe ('porn' | 'hentai' | 'sexy' | 'mixed'), or null when safe. */
export function verdict(scores, video = false) {
  const s = asObj(scores), t = video ? NSFW.video : NSFW;
  const p = s.Porn ?? 0, h = s.Hentai ?? 0, x = s.Sexy ?? 0;
  if (p >= t.porn) return 'porn';
  if (h >= t.hentai) return 'hentai';
  if (x >= t.sexy) return 'sexy';
  if (p + h + x >= t.sum) return 'mixed';
  return null;
}

/** The page closes (block page + try count) once this many images on it were unsafe. */
export const pageBlocked = (unsafeCount) => unsafeCount >= NSFW.pageCount;

/** Near-certain explicit: may count toward closing the page. A lower score only blurs the picture. */
export function strong(scores) {
  const s = asObj(scores);
  return (s.Porn ?? 0) >= NSFW.strong || (s.Hentai ?? 0) >= NSFW.strong;
}

/** A video frame: NSFWJS scores plus Marqo's NSFW probability (undefined when Marqo could not run). */
export function videoVerdict(scores, marqo) {
  const why = verdict(scores, true);
  if (!why || strong(scores)) return why ?? (strong(scores) ? 'porn' : null);
  return marqo < NSFW.veto ? null : why;
}
