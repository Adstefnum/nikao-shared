// Blocked tries per local day (shared by the desktop daemon and the browser extension;
// LockService/Tracker.kt and the iOS shield keep the same rules). A "try" is any block
// hit; hits within 60 s of the last counted try are the same try, so one page load
// with many blocked requests counts once. From the 2nd try of the day the block screen
// shows "Call <partner> now"; on every try the relay WhatsApps the partner.
export const COLLAPSE_MS = 60_000;
export const CALL_FROM = 2;

const pad = (n) => String(n).padStart(2, '0');
/** The local calendar day, "yyyy-mm-dd". */
export const localDay = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Counts one hit. `prev` is {day, n, last}. Returns the new state and whether it was a new try. */
export function countTry(prev, now = Date.now()) {
  const day = localDay(now);
  const p = prev?.day === day ? prev : { day, n: 0, last: 0 };
  if (p.n > 0 && now - p.last >= 0 && now - p.last < COLLAPSE_MS) return { tries: p, counted: false };
  return { tries: { day, n: p.n + 1, last: now }, counted: true };
}

/** Tries today from {day, n} states (this device, the synced account): the highest wins. */
export const triesToday = (now = Date.now(), ...states) =>
  Math.max(0, ...states.map((s) => (s?.day === localDay(now) ? Number(s.n) || 0 : 0)));

/** Block-screen text for the n-th try today, or null before the 2nd try. */
export function callText(n, partnerName) {
  if (n < CALL_FROM) return null;
  const nth = n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`;
  return partnerName
    ? `This is your ${nth} try today. Call ${partnerName} now, before anything else.`
    : `This is your ${nth} try today. Add an accountability partner, so you have someone to call.`;
}
