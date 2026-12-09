// Nikao blocking engine. Plain ESM with JSDoc so the app (Metro), relay, desktop
// daemon, DNS server and browser extension all share one implementation.
//
// Policy (what the user edits, synced) → compile() → Compiled (what enforcers run).
// The compiled form uses only regex syntax valid in both JS and Java, because the
// Android services (Kotlin) consume the same JSON.

import { COMMUNITY_HOSTS, KEYWORD_FREE_HOSTS, RESULT_GUARD, ANDROID_BROWSERS, ANDROID_GUARD, CATEGORIES, CATEGORY_LISTS, INSTALL_GUARD, KNOWN_APPS, LIST_PRESETS, SAFE_SEARCH, SAFE_SEARCH_LOCK, YOUTUBE_HOSTS, DOH_RESOLVERS, UPSTREAMS } from './lists.js';

/**
 * @typedef {{ days: number[], start: string, end: string }} Window  days: 0=Sun..6=Sat, "HH:MM"
 * @typedef {{
 *   id: string, name: string, enabled: boolean,
 *   sites: string[], keywords: string[], titles: string[], apps: string[], allow: string[],
 *   blockAll: boolean, frozen: boolean,
 *   schedule: Window[], until: number, pausedUntil: number, limitMin: number,
 *   place?: Place | null, lock?: Lock,
 * }} Block
 * @typedef {{ lat: number, lng: number, radius: number, when: 'near' | 'away', name?: string }} Place
 *   near = only active within `radius` metres; away = only active outside it.
 * @typedef {{ type: 'none' } | { type: 'delay', minutes: number } | { type: 'until', until: number }
 *   | { type: 'random', length: number } | { type: 'partner' }} Lock
 * @typedef {{
 *   v: 1, updatedAt: number,
 *   categories: Record<string, boolean>, blocks: Block[], allow: string[], lists: string[],
 *   safeSearch: boolean, youtube: 'strict' | 'moderate' | 'off', upstream: string,
 *   blockBypass: boolean, blockUnsupportedBrowsers: boolean, strict: boolean,
 *   guardInstalls: boolean, installsOpenUntil: number, blockDevTools: boolean, lock: Lock, allowKeywords?: string[], pending: null | { policy: Policy, applyAt: number, reasons: string[] },
 * }} Policy
 */

/**
 * Everything a block decision depends on besides the user's own policy. The relay
 * serves this (GET /api/catalog) from its copy of lists.js, and every device swaps
 * it in with useCatalog(), so new sites, words, apps and browser ids reach phones,
 * computers and routers with a relay deploy instead of an app release.
 */
export const CATALOG = { KNOWN_APPS, COMMUNITY_HOSTS, KEYWORD_FREE_HOSTS, RESULT_GUARD, CATEGORIES, CATEGORY_LISTS, INSTALL_GUARD, ANDROID_BROWSERS, ANDROID_GUARD, SAFE_SEARCH, SAFE_SEARCH_LOCK, YOUTUBE_HOSTS, UPSTREAMS, LIST_PRESETS };

/**
 * Admin-managed lists for everyone, kept in the relay's redis and served with the
 * catalog: extra blocks, and approved false positives (sites and keywords) that
 * every device allows. Replaced as a whole on each catalog download (not add-only),
 * so the admin can also take an entry back.
 */
export const GLOBAL = { allow: [], allowKeywords: [], block: [], blockKeywords: [], blockApps: [] };
CATALOG.GLOBAL = GLOBAL;
const strList = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x.length <= 200).slice(0, 5000) : []);

/**
 * Merge a downloaded catalog into the built-in one, in place. Add-only: the relay can
 * add sites, words and apps but never remove a built-in one (a stale or tampered
 * relay can't weaken the filter). ponytail: removing a false positive needs an app update.
 */
export function useCatalog(remote) {
  if (!remote || typeof remote !== 'object') return;
  for (const [k, cur] of Object.entries(CATALOG)) if (k !== 'GLOBAL') merge(cur, remote[k]);
  if (remote.GLOBAL && typeof remote.GLOBAL === 'object') for (const k of Object.keys(GLOBAL)) GLOBAL[k] = strList(remote.GLOBAL[k]);
}
function merge(cur, next) {
  if (Array.isArray(cur)) {
    if (!Array.isArray(next)) return;
    const seen = new Set(cur.map((x) => JSON.stringify(x)));
    for (const x of next) if (!seen.has(JSON.stringify(x))) cur.push(x);
  } else if (cur && typeof cur === 'object' && next && typeof next === 'object' && !Array.isArray(next)) {
    for (const [key, v] of Object.entries(next)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue; // JSON.parse keeps "__proto__" as a key
      const own = Object.hasOwn(cur, key);
      if (own && cur[key] && typeof cur[key] === 'object') merge(cur[key], v);
      // Scalars of the same type are replaced on purpose: admin knobs like RESULT_GUARD.hits.
      else if (!own || typeof v === typeof cur[key]) cur[key] = v;
    }
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** @returns {Policy} */
export function defaultPolicy() {
  return {
    v: 1,
    updatedAt: 0,
    categories: { adult: true, bypass: true, media: true },
    blocks: [],
    allow: [],
    lists: [],
    safeSearch: true,
    youtube: 'moderate',
    upstream: 'cloudflare-family',
    blockBypass: true,
    blockUnsupportedBrowsers: true,
    guardInstalls: true,
    installsOpenUntil: 0, // new store installs allowed until then (an install window)
    blockDevTools: false, // Chrome/Edge/Brave DevTools off: no digging media links out of a page
    strict: false,
    // Easy to block, hard to unblock: every loosening needs the partner's code.
    lock: { type: 'partner' },
    allowKeywords: [], // approved keyword exceptions (through Request an exception)
    pending: null,
  };
}

/**
 * Core protection: always on, whatever the policy, lock or partner says. Adult and
 * bypass filters, SafeSearch, YouTube Restricted Mode (strict), the install guard and the browser
 * guards can't be turned off from any device.
 */
export const CORE = { categories: ['adult', 'bypass', 'media'], flags: ['safeSearch', 'blockBypass', 'blockUnsupportedBrowsers', 'guardInstalls'] };
export function enforce(p) {
  const out = { ...p, categories: { ...p.categories }, youtube: 'strict' };
  for (const k of CORE.categories) out.categories[k] = true;
  for (const k of CORE.flags) out[k] = true;
  return out;
}

/** The person's own list: one block, filled from "Block something" and the phone's "Block this" tile. */
export const MY_LIST = 'onthego';

/**
 * What a typed text can block, best first: known apps by name (name, logo, all ids),
 * then the text itself as a website (it has a dot) or as a word (3 letters or more).
 * Empty text gives every known app.
 * @returns {{ kind: 'app' | 'site' | 'word', name: string, apps: string[], sites: string[], keywords: string[] }[]}
 */
export function blockSuggestions(text) {
  const t = String(text ?? '').trim().toLowerCase();
  const out = KNOWN_APPS.filter((a) => a.name.toLowerCase().includes(t)).map((a) => ({ kind: 'app', name: a.name, apps: [...a.android, ...a.ios], sites: a.sites, keywords: [] }));
  const host = t.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/.test(host)) out.push({ kind: 'site', name: host, apps: [], sites: [host], keywords: [] });
  else if (t.length >= 3 && !out.some((a) => a.name.toLowerCase() === t)) out.push({ kind: 'word', name: t, apps: [], sites: [], keywords: [t] });
  return out;
}

/** The policy with the entry in the person's own list. Only adds, so it is a tightening and applies at once. */
export function addToMyList(policy, entry) {
  const old = policy.blocks.find((b) => b.id === MY_LIST) ?? newBlock('My list', { id: MY_LIST });
  const both = (a, b) => [...new Set([...a, ...(b ?? [])])];
  const b = { ...old, enabled: true, pausedUntil: 0, apps: both(old.apps, entry.apps), sites: both(old.sites, entry.sites), keywords: both(old.keywords, entry.keywords) };
  return { ...policy, blocks: [...policy.blocks.filter((x) => x.id !== MY_LIST), b] };
}

/** @returns {Block} */
export function newBlock(name = 'New block', patch = {}) {
  return {
    id: uid(),
    name,
    enabled: true,
    sites: [],
    keywords: [],
    titles: [],
    apps: [],
    allow: [],
    blockAll: false,
    frozen: false,
    schedule: [],
    until: 0,
    pausedUntil: 0,
    limitMin: 0,
    ...patch,
  };
}

// ---------------------------------------------------------------- patterns

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** Lowercase, strip http(s):// and leading www. → "host/path?query". Other schemes stay (file://…). */
export function urlKey(url) {
  let u = String(url).trim().toLowerCase();
  u = u.replace(/^https?:\/\//, '').replace(/^www\./, '');
  return u;
}
export const hostOf = (url) => urlKey(url).split(/[/?#:]/)[0];

/** Decoded, separator-normalised text for keyword checks ("q=porn+videos" → "q=porn videos"). */
export function normText(s) {
  let t = String(s).toLowerCase();
  try {
    t = decodeURIComponent(t.replace(/\+/g, ' '));
  } catch {
    t = t.replace(/\+/g, ' ');
  }
  // "núde" → "nude": strip accents so they can't slip past keywords
  // NFC after: NFKD also splits Korean syllables into letters, which no keyword would match.
  return t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
}

/**
 * Site pattern → { domain } for a plain host (blocks it and all subdomains),
 * or { re } for paths / wildcards ("reddit.com/r/nsfw", "*.tumblr.com/*porn*").
 */
export function parseSite(p) {
  const raw = urlKey(p);
  if (!raw || /\s/.test(raw)) return null;
  if (raw === '*') return { re: '.*' };
  const bare = raw.replace(/^\*\./, '').replace(/\.$/, '');
  if (!/[*/?]/.test(bare)) return /^[a-z0-9.-]+\.[a-z0-9-]+$|^[a-z0-9-]+$/.test(bare) ? { domain: bare } : null;
  // "*.x.com/…" or "x.com/…" = this host or any subdomain; a bare leading "*" = anywhere.
  let body = raw;
  let prefix = '^(?:[^/]*\\.)?';
  if (body.startsWith('*.')) body = body.slice(2);
  else if (body.startsWith('*')) (body = body.slice(1)), (prefix = '');
  const re = body.split('*').map(esc).join('.*');
  return { re: prefix + re };
}

/** Keyword → regex. Plain = substring; "quoted" = whole word. */
export function keywordRe(k) {
  const t = String(k).trim().toLowerCase();
  if (!t) return '';
  const q = /^"(.+)"$/.exec(t);
  // no "|" here: the network rules split terms on it. A space in a keyword also matches "-", "_", "+", "." or "%20" ("adult video" → "adult-videos")
  const re = (x) => esc(x).replace(/ +/g, '(?:[\\s_+.%-](?:20)?)+');
  return q ? `\\b${re(q[1])}\\b` : re(t);
}

const join = (parts) => parts.filter(Boolean).join('|');
/** A keyword's identity for exceptions: lowercase, trimmed, quotes off. */
export const kwKey = (k) => String(k).trim().toLowerCase().replace(/^"(.+)"$/, '$1');

// ---------------------------------------------------------------- schedule

const toMin = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Compiled window: [dayMask, startMin, endMin]; end <= start crosses midnight. */
export const compileWindow = (w) => [w.days.reduce((m, d) => m | (1 << d), 0), toMin(w.start), toMin(w.end)];

export function inWindows(windows, now) {
  const d = new Date(now);
  const day = d.getDay();
  const t = d.getHours() * 60 + d.getMinutes();
  const prev = (day + 6) % 7;
  return windows.some(([mask, s, e]) =>
    s < e ? mask & (1 << day) && t >= s && t < e : (mask & (1 << day) && t >= s) || (mask & (1 << prev) && t < e),
  );
}

/**
 * A compiled rule is live when enabled, not paused, and either always-on, inside a
 * schedule window, or inside a quick-block timer. Usage limits flip it on only after
 * today's minutes are used up.
 */
export function ruleActive(r, now, usage = {}, here = null) {
  if (r.pausedUntil > now) return false;
  if (r.place && here && near(r.place, here) !== (r.place.when === 'near')) return false; // unknown location → stays on
  const timed = r.windows.length > 0 || r.until > 0;
  const on = !timed || inWindows(r.windows, now) || r.until > now;
  if (!on) return false;
  return r.limitMin > 0 ? (usage[r.id] ?? 0) >= r.limitMin : true;
}

/** Within place.radius metres of here ({lat, lng}). */
export function near(place, here) {
  const rad = Math.PI / 180;
  const x = (here.lng - place.lng) * rad * Math.cos(((here.lat + place.lat) / 2) * rad);
  const y = (here.lat - place.lat) * rad;
  return Math.sqrt(x * x + y * y) * 6_371_000 <= place.radius;
}

/** Subscribed lists plus the lists bundled with each enabled category. */
export const listUrls = (policy) =>
  mergeList(policy.lists, Object.entries(policy.categories ?? {}).flatMap(([k, on]) => (on ? CATEGORY_LISTS[k] ?? [] : [])));

// ---------------------------------------------------------------- compile

/**
 * @param {Policy} policy
 * @param {{ listDomains?: string[], alwaysAllow?: string[] }} [extra]
 *   listDomains: domains fetched from subscribed lists; alwaysAllow: hosts the
 *   enforcer itself needs (sync relay, upstream resolver).
 */
export function compile(policy, extra = {}) {
  policy = enforce(policy);
  const rules = [];
  // Keyword exceptions (the user's approved ones and the admin's global ones) drop that exact term.
  const okWords = new Set([...(policy.allowKeywords ?? []), ...GLOBAL.allowKeywords].map(kwKey));
  const notAllowed = (k) => !okWords.has(kwKey(k));
  const ruleOf = (id, name, src, always) => {
    const sites = (src.sites ?? []).map(parseSite).filter(Boolean);
    const allow = (src.allow ?? []).map(parseSite).filter(Boolean);
    const kw = (src.keywords ?? []).filter(notAllowed).map(keywordRe);
    // words, patterns and except are catalog-only: a user block can't carry them (except would hide its own keywords).
    if (!always) src = { ...src, words: [], patterns: [], except: [] };
    const words = (src.words ?? []).filter(notAllowed).map((w) => `\\b${esc(w.toLowerCase())}\\b`);
    return {
      id,
      name,
      windows: always ? [] : (src.schedule ?? []).map(compileWindow),
      until: always ? 0 : src.until ?? 0,
      pausedUntil: always ? 0 : src.pausedUntil ?? 0,
      limitMin: always ? 0 : src.limitMin ?? 0,
      place: always ? null : src.place ?? null,
      frozen: !!src.frozen,
      blockAll: !!src.blockAll,
      domains: [...new Set(sites.filter((s) => s.domain).map((s) => s.domain))],
      url: join(sites.filter((s) => s.re).map((s) => s.re)),
      // Keywords hit in searches: search URLs (searchText), typed searches, search results.
      text: join([...kw, ...words]),
      // Guards (SafeSearch switch "safe=off", install guard ".apk") check the whole URL instead.
      wholeUrl: id.startsWith('guard:'),
      // Raw regex terms from the catalog (e.g. "steamy … scenes" with words between). Kept
      // apart from `text` so enforcers that split `text` on "|" (DNR, Safari) stay correct.
      pattern: join((src.patterns ?? []).map((p) => `(?:${p})`)),
      patterns: [...(src.patterns ?? [])],
      // Phrases removed from the text before the keyword check ("chicken breasts", "cum laude").
      except: join((src.except ?? []).map(keywordRe)),
      title: join((src.titles ?? []).filter(notAllowed).map(keywordRe)),
      apps: [...new Set((src.apps ?? []).map((a) => String(a).trim()).filter(Boolean))],
      allowDomains: allow.filter((s) => s.domain).map((s) => s.domain),
      allowUrl: join(allow.filter((s) => s.re).map((s) => s.re)),
    };
  };

  // First, so a SafeSearch switch shows as that, not as a bypass hit from an old cached catalog.
  if (policy.safeSearch) rules.push(ruleOf('guard:safesearch', 'SafeSearch lock', { sites: SAFE_SEARCH_LOCK.domains, keywords: SAFE_SEARCH_LOCK.keywords }, true));
  for (const [key, on] of Object.entries(policy.categories ?? {})) {
    const cat = CATEGORIES[key];
    if (on && cat) rules.push(ruleOf(`cat:${key}`, cat.name, { sites: cat.domains, keywords: cat.keywords, words: cat.words, patterns: cat.patterns, except: cat.except, apps: cat.apps }, true));
  }
  if (policy.guardInstalls) rules.push(ruleOf('guard:installs', 'Install guard', { sites: INSTALL_GUARD.domains, keywords: INSTALL_GUARD.keywords }, true));
  if (extra.listDomains?.length) rules.push(ruleOf('lists', 'Subscribed lists', { sites: extra.listDomains }, true));
  if (GLOBAL.block.length || GLOBAL.blockKeywords.length || GLOBAL.blockApps.length) rules.push(ruleOf('global', 'Nikao list', { sites: GLOBAL.block, keywords: GLOBAL.blockKeywords, apps: GLOBAL.blockApps }, true));
  for (const b of policy.blocks ?? []) if (b.enabled) rules.push(ruleOf(b.id, b.name, b, false));

  const allow = [...(policy.allow ?? []), ...GLOBAL.allow, ...(extra.alwaysAllow ?? [])].map(parseSite).filter(Boolean);
  const yt = policy.youtube === 'strict' ? 'restrict.youtube.com' : policy.youtube === 'moderate' ? 'restrictmoderate.youtube.com' : '';
  const safe = {};
  if (policy.safeSearch) for (const [target, hosts] of Object.entries(SAFE_SEARCH)) for (const h of hosts) safe[h] = target;
  if (yt) for (const h of YOUTUBE_HOSTS) safe[h] = yt;

  return {
    v: 1,
    rules,
    allowDomains: allow.filter((s) => s.domain).map((s) => s.domain),
    allowUrl: join(allow.filter((s) => s.re).map((s) => s.re)),
    safe, // host → safe host (DNS CNAME-style rewrite)
    upstream: UPSTREAMS[policy.upstream] ?? UPSTREAMS['cloudflare-family'],
    blockUnsupportedBrowsers: !!policy.blockUnsupportedBrowsers,
    guardInstalls: !!policy.guardInstalls,
    strict: !!policy.strict,
    browsers: ANDROID_BROWSERS,
    // Smart store: store pages for bypass apps and for apps in blocked categories close;
    // other new installs wait for an install window (opened through the lock).
    androidGuard: { ...ANDROID_GUARD, storeWords: storeWords(policy), blockPrivate: policy.privateTabs ? [] : ANDROID_GUARD.blockPrivate },
    installsOpenUntil: policy.installsOpenUntil ?? 0,
    resultHits: resultHits(policy),
  };
}

function storeWords(policy) {
  const words = Object.entries(policy.categories ?? {}).flatMap(([k, on]) => (on ? (CATEGORIES[k]?.store ?? []) : []));
  return words.length ? `${ANDROID_GUARD.storeWords}|\\b(${words.join('|')})\\b` : ANDROID_GUARD.storeWords;
}

/** The install window to ask for: 15 minutes from the partner's yes. */
export function installWindow(policy, now = Date.now()) {
  return now + 15 * 60_000;
}

// ---------------------------------------------------------------- matching

const reCache = new Map();
const re = (src) => {
  if (!src) return null;
  let r = reCache.get(src);
  if (!r) reCache.set(src, (r = new RegExp(src)));
  return r;
};

// Array → Set, built once: a new Set of a 100k-domain list on every DNS query took ~15 ms
// and stalled the desktop DNS filter. Rebuilt when the length changes: useCatalog() adds
// to catalog arrays (COMMUNITY_HOSTS…) in place, and they only ever grow.
const domainSets = new WeakMap();
export function domainIn(host, domains) {
  if (!domains.length) return false;
  let set = domains;
  if (!(domains instanceof Set)) {
    set = domainSets.get(domains);
    if (set?.len !== domains.length) domainSets.set(domains, (set = Object.assign(new Set(domains), { len: domains.length })));
  }
  let h = host.toLowerCase().replace(/\.$/, '');
  for (;;) {
    if (set.has(h)) return true;
    const i = h.indexOf('.');
    if (i < 0) return false;
    h = h.slice(i + 1);
  }
}

const allowed = (c, r, host, key) =>
  domainIn(host, c.allowDomains) || !!re(c.allowUrl)?.test(key) || domainIn(host, r.allowDomains) || !!re(r.allowUrl)?.test(key);

const reAll = (src) => {
  const k = `g:${src}`;
  let r = reCache.get(k);
  if (!r) reCache.set(k, (r = new RegExp(src, 'g')));
  return r;
};
/** Keyword or pattern hit in normalised text, after removing the rule's exception phrases. */
export function textHit(r, t) {
  if (!r.text && !r.pattern) return null;
  const s = r.except ? t.replace(reAll(r.except), ' ') : t;
  return re(r.text)?.exec(s) ?? re(r.pattern)?.exec(s) ?? null;
}

/** Query parameters that carry what someone searched for ("?q=", YouTube "?search_query="). */
export const SEARCH_PARAMS = ['q', 'oq', 'as_q', 'as_epq', 'as_oq', 'as_eq', 'query', 'p', 'search', 'search_query', 'text', 'wd', 'k', 'keyword', 'keywords', 'term', 's'];
const SEARCH_SET = new Set(SEARCH_PARAMS);
/**
 * What a URL searches for: its search parameter values and a "/search/<words>" path. Keywords
 * check only this (and the host): an ordinary page with an adult word in its path, a title or a
 * random token ("jizz" in a sign-in link) is not a search and must not close or report.
 */
export function searchText(url) {
  const s = String(url);
  // Names decoded first: "%71=porn" is "q=porn" to the server.
  const name = (n) => { try { return decodeURIComponent(n).toLowerCase(); } catch { return n.toLowerCase(); } };
  const parts = [...s.matchAll(/[?&#;]([^=&#;]*)=([^&#;]*)/g)].filter((m) => SEARCH_SET.has(name(m[1]))).map((m) => m[2]);
  const path = /\/search\/([^?#]*)/i.exec(s);
  if (path) parts.push(path[1]);
  return parts.join(' ');
}

/** @returns {null | { rule: string, name: string, why: string }} */
export function matchUrl(c, url, now = Date.now(), usage) {
  const key = urlKey(url);
  const host = key.split(/[/?#:]/)[0];
  const search = normText(`${host} ${searchText(url)}`);
  const whole = normText(key);
  const community = domainIn(host, COMMUNITY_HOSTS);
  const freeOfKeywords = KEYWORD_FREE_HOSTS.some((h) => (h.includes('/') ? key.startsWith(h) : host === h));
  for (const r of c.rules) {
    if (!ruleActive(r, now, usage) || allowed(c, r, host, key)) continue;
    if (r.blockAll) return hit(r, 'Whole internet blocked');
    if (domainIn(host, r.domains)) return hit(r, host);
    if (re(r.url)?.test(key)) return hit(r, 'Blocked page');
    if (freeOfKeywords) continue;
    const m = textHit(r, r.wholeUrl || community ? whole : search);
    if (m) return hit(r, `Keyword "${m[0]}"`);
  }
  return null;
}

/** DNS layer: domains only (no paths), but keywords still apply to the host name. */
export function matchDomain(c, host, now = Date.now(), usage) {
  const h = host.toLowerCase().replace(/\.$/, '');
  for (const r of c.rules) {
    if (!ruleActive(r, now, usage) || allowed(c, r, h, h)) continue;
    if (r.blockAll || domainIn(h, r.domains) || re(r.url)?.test(h) || textHit(r, h)) return hit(r, h);
  }
  return null;
}

/** Typed text (search boxes in any app) and page text snippets. */
export function matchText(c, text, now = Date.now(), usage) {
  const t = normText(text);
  for (const r of c.rules) {
    if (!ruleActive(r, now, usage)) continue;
    const m = textHit(r, t);
    if (m) return hit(r, `Keyword "${m[0]}"`);
  }
  return null;
}

export function matchTitle(c, title, now = Date.now(), usage) {
  const t = normText(title);
  for (const r of c.rules) {
    if (!ruleActive(r, now, usage)) continue;
    const m = re(r.title)?.exec(t) ?? textHit(r, t);
    if (m) return hit(r, `Title has "${m[0]}"`);
  }
  return null;
}

/** Results on a search page (title + snippet each): blocks when c.resultHits of them hit a keyword. */
export function matchResults(c, results, now = Date.now(), usage) {
  const hits = results.map((t) => matchText(c, t, now, usage)).filter(Boolean);
  return hits.length >= (c.resultHits || RESULT_GUARD.hits) ? { ...hits[0], why: `${hits.length} adult search results (${hits[0].why})` } : null;
}
const resultHits = (p) => Math.max(1, p.resultHits || RESULT_GUARD.hits);

/** App id: Android package, macOS bundle id, or app/exe name. Case-insensitive. */
export function matchApp(c, appId, now = Date.now(), usage) {
  const id = String(appId).toLowerCase();
  for (const r of c.rules) {
    if (!ruleActive(r, now, usage)) continue;
    if (r.apps.some((a) => a.toLowerCase() === id)) return hit(r, appId);
  }
  return null;
}

/** Live "freeze the whole device" rule, if any (Frozen Turkey). */
export const frozenRule = (c, now = Date.now(), usage) => c.rules.find((r) => r.frozen && ruleActive(r, now, usage)) ?? null;

const hit = (r, why) => ({ rule: r.id, name: r.name, why });

/**
 * Android screen markers (ANDROID_GUARD.shorts, privateMarkers) against accessibility
 * nodes {id, text, desc, selected}: "id:x" = view id (after ":id/") starts with x,
 * "selected:X" = a selected node labelled X, "desc:X" / "text:X" = that exact label.
 * Same logic as LockService.markerHit(). @returns the marker that hit, or null.
 */
export function markerHit(markers, nodes) {
  const eq = (a, b) => !!a && a.trim().toLowerCase() === b.toLowerCase();
  for (const m of markers ?? []) {
    const i = m.indexOf(':');
    const kind = m.slice(0, i);
    const v = m.slice(i + 1);
    if (nodes.some((n) =>
      kind === 'id' ? !!n.id && n.id.replace(/^.*:id\//, '').startsWith(v)
      : kind === 'selected' ? n.selected && (eq(n.text, v) || eq(n.desc, v))
      : kind === 'desc' ? eq(n.desc, v)
      : kind === 'text' ? eq(n.text, v) : false)) return m;
  }
  return null;
}

/** A subdomain of a free host in ANDROID_GUARD.pageCheck (the bare host itself is not checked). */
export const pageCheckHost = (host, pc = ANDROID_GUARD.pageCheck) => pc.hosts.some((s) => host.endsWith('.' + s));

/**
 * Free-host page check on a page's raw HTML: the different pageCheck words found as whole
 * words, when there are at least `min`, else null. Same logic as PageCheck.hit() in FilterVpn.kt.
 * ponytail: raw HTML, no tag stripping; inline scripts and meta tags hold the words of script-only pages.
 */
export function pageHit(html, pc = ANDROID_GUARD.pageCheck) {
  const esc = pc.words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${esc.join('|')})(?![\\p{L}\\p{N}])`, 'gu');
  const t = String(html).slice(0, 512 * 1024).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
  const found = new Set(Array.from(t.matchAll(re), (m) => m[1]));
  return found.size >= pc.min ? [...found] : null;
}

// ---------------------------------------------------------------- bulk import

/**
 * Accepts anything people paste: one per line or comma separated, hosts files
 * ("0.0.0.0 example.com"), adblock ("||example.com^"), URLs, comments (# ! //).
 * Returns de-duplicated sites (domains / url patterns) and keywords (lines with
 * spaces or no dot, unless asKeywords forces everything to keywords).
 */
export function parseBulk(input, asKeywords = false) {
  const sites = new Set();
  const keywords = new Set();
  for (let line of String(input).split(/[\r\n,;]+/)) {
    line = line.replace(/\s(#|\/\/).*$/, '').trim();
    if (!line || /^(#|!|\/\/|\[)/.test(line)) continue;
    line = line.replace(/^(0\.0\.0\.0|127\.0\.0\.1|::1?)\s+/, '').replace(/^\|\|/, '').replace(/\^.*$/, '').replace(/^@@.*/, '');
    if (!line || line === 'localhost' || line.startsWith('localhost.')) continue;
    if (asKeywords) keywords.add(line.toLowerCase());
    else if (/\s/.test(line) || !/[.*/]/.test(line)) keywords.add(line.toLowerCase());
    else if (parseSite(line)) sites.add(urlKey(line).replace(/\/$/, ''));
  }
  return { sites: [...sites], keywords: [...keywords] };
}

/** Merge without duplicates, preserving order. */
export const mergeList = (a, b) => [...new Set([...(a ?? []), ...(b ?? [])])];

// ---------------------------------------------------------------- locks

const subset = (a = [], b = []) => {
  const s = new Set(b.map((x) => String(x).toLowerCase()));
  return a.every((x) => s.has(String(x).toLowerCase()));
};
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Lists every way `next` protects less than `prev`. Empty = only tightening or
 * neutral changes, which always apply at once. Anything here waits for the lock.
 * @returns {string[]}
 */
export function loosenings(prev, next, now = Date.now(), locks = []) {
  const out = [];
  for (const [k, on] of Object.entries(prev.categories ?? {})) if (on && !next.categories?.[k]) out.push(`Turn off ${CATEGORIES[k]?.name ?? k}`);
  if (!subset(next.allow, prev.allow)) out.push('Add allowed sites');
  if (!subset(next.allowKeywords, prev.allowKeywords)) out.push('Add allowed keywords');
  if (!subset(prev.lists, next.lists)) out.push('Remove a subscribed list');
  if (prev.safeSearch && !next.safeSearch) out.push('Turn off SafeSearch');
  const ytRank = { strict: 2, moderate: 1, off: 0 };
  if (ytRank[next.youtube] < ytRank[prev.youtube]) out.push('Relax YouTube restriction');
  if (prev.upstream !== next.upstream) out.push('Change DNS filter');
  if (resultHits(next) > resultHits(prev)) out.push('Allow more adult search results');
  if (!prev.privateTabs && next.privateTabs) out.push('Allow private (incognito) tabs');
  if ((next.installsOpenUntil ?? 0) > Math.max(prev.installsOpenUntil ?? 0, now)) out.push('Open a window to install new apps');
  for (const k of ['blockBypass', 'blockUnsupportedBrowsers', 'guardInstalls', 'strict', 'blockDevTools']) if (prev[k] && !next[k]) out.push(`Turn off ${k}`);

  const nb = new Map((next.blocks ?? []).map((b) => [b.id, b]));
  for (const b of prev.blocks ?? []) {
    if (!b.enabled) continue;
    const n = nb.get(b.id);
    const before = out.length;
    const blocksSomething = b.blockAll || b.frozen || ['sites', 'keywords', 'titles', 'apps'].some((k) => b[k]?.length);
    const live = blocksSomething && !!compile({ ...defaultPolicy(), categories: {}, guardInstalls: false, blocks: [b] }).rules.find((r) => r.id === b.id && ruleActive({ ...r, limitMin: 0 }, now));
    const finished = b.until > 0 && b.until <= now && !b.schedule.length; // expired quick block
    if (!n || !n.enabled) {
      if (!finished) out.push(`Remove or turn off "${b.name}"`), locks.push(b.lock);
      continue;
    }
    for (const k of ['sites', 'keywords', 'titles', 'apps']) if (!subset(b[k], n[k])) out.push(`Remove ${k} from "${b.name}"`);
    if (!subset(n.allow, b.allow)) out.push(`Add exceptions to "${b.name}"`);
    if (b.blockAll && !n.blockAll) out.push(`Stop blocking the whole internet in "${b.name}"`);
    if (b.frozen && !n.frozen) out.push(`Unfreeze "${b.name}"`);
    if (!same(b.schedule, n.schedule) && (b.schedule.length || live)) out.push(`Change the schedule of "${b.name}"`);
    // An untimed block that gets an end date is shortened too (from forever).
    if ((n.until < b.until && b.until > now) || (!(b.until > 0) && n.until > 0 && live)) out.push(`Shorten "${b.name}"`);
    if (n.pausedUntil > now && n.pausedUntil > b.pausedUntil) out.push(`Pause "${b.name}"`);
    if ((b.limitMin === 0 && n.limitMin > 0) || n.limitMin > b.limitMin) out.push(`Raise the time allowance of "${b.name}"`);
    // Like schedules: giving a place to a block that blocks nothing yet is setup, not loosening.
    if (!same(b.place, n.place) && (b.place || live)) out.push(`Change where "${b.name}" applies`);
    if (lockStrength(n.lock, now) < lockStrength(b.lock, now)) out.push(`Weaken the lock of "${b.name}"`);
    if (out.length > before) locks.push(b.lock);
  }
  if (lockStrength(next.lock, now) < lockStrength(prev.lock, now)) out.push('Weaken the lock');
  return out;
}

const lockStrength = (l, now) =>
  !l || l.type === 'none' ? 0
  : l.type === 'random' ? 1 + l.length / 1000
  : l.type === 'delay' ? 2 + l.minutes / 1e6
  : l.type === 'until' ? (l.until > now ? 5 + l.until / 1e15 : 0) // partner's code and a date
  : l.type === 'partner' ? 4 : 0;

/**
 * Browser-extension network rules (declarativeNetRequest) for the rules live now:
 * a blocked site or a URL with a blocked word (search queries too) is stopped before
 * the request leaves, so the page never shows. Rebuilt on every policy refresh.
 * ponytail: per-block exceptions with paths and whole-internet blocks stay with the
 * navigation check. RE2 caps each regex's memory, so 4 terms per rule; the extension
 * splits any the browser still refuses.
 */
// Joins regex alternatives into rules of at most `max` characters: Chrome allows 1000 regex rules and
// rejects one that compiles past its memory limit, so short words share a rule and long patterns don't.
// ponytail: 300 chars stays under the limit seen so far (rules of 435 passed); isRegexSupported() is the real check.
/** Network-rule form of searchText(): a search parameter value or a "/search/" path, up to the word. */
// A parameter name with a percent sign ("%71=") is let through to the word: such names are only ever a trick.
const IN_SEARCH = `(?:[?&#;](?:${SEARCH_PARAMS.join('|')}|[^=&#;]*%[^=&#;]*)=[^&#;]*|/search/[^?#]*)`;

function pack(terms, max = 300) {
  const out = [];
  let cur = '';
  for (const t of terms) {
    if (cur && cur.length + 1 + t.length > max) out.push(cur), (cur = '');
    cur = cur ? `${cur}|${t}` : t;
  }
  if (cur) out.push(cur);
  return out;
}

export function dnrRules(c, now = Date.now(), usage) {
  const out = [];
  const add = (priority, action, cond) => out.push({ id: out.length + 1, priority, action, condition: { resourceTypes: ['main_frame', 'sub_frame'], ...cond } });
  const go = (r, why) => ({ type: 'redirect', redirect: { extensionPath: `/blocked.html?r=${encodeURIComponent(r.name)}&w=${encodeURIComponent(why)}` } });
  // Media, scripts and fetches from a blocked host are dropped too, so a raw CDN link
  // copied out of the HTML (or embedded on another page) doesn't load either.
  const SUB = ['image', 'media', 'xmlhttprequest', 'script', 'object', 'websocket', 'other'];
  if (c.allowDomains.length) add(3, { type: 'allow' }, { requestDomains: c.allowDomains, resourceTypes: ['main_frame', 'sub_frame', ...SUB] });
  const okPhrases = new Set();
  for (const r of c.rules) {
    if (!ruleActive(r, now, usage) || r.blockAll || r.allowUrl) continue;
    const except = r.allowDomains.length ? { excludedRequestDomains: r.allowDomains } : {};
    if (r.domains.length) add(1, go(r, 'Blocked site'), { requestDomains: r.domains, ...except });
    if (r.domains.length) add(1, { type: 'block' }, { requestDomains: r.domains, resourceTypes: SUB, ...except });
    // Site patterns with paths are anchored on "host/path"; give them the scheme back.
    const pages = (r.url ? r.url.split(/(?<!\\)\|/) : []).map((t) => t.replace(/^\^/, '^https?://(?:www\\.)?'));
    for (const g of pack(pages)) add(2, go(r, 'Blocked page'), { regexFilter: g, isUrlFilterCaseSensitive: false, ...except });
    // Split the joined regex on unescaped "|"; a space in a term matches how URLs encode it.
    const sep = (t) => t.replace(/ /g, '(?:\\+|%20|[ _-])');
    const terms = (r.text ? r.text.split(/(?<!\\)\|/) : []).map(sep);
    // Sign-in hosts are left out of word rules (random tokens in their URLs); path ones go to matchUrl only.
    const words = { ...except, excludedRequestDomains: [...(except.excludedRequestDomains ?? []), ...KEYWORD_FREE_HOSTS.filter((h) => !h.includes('/'))] };
    // Words count in a search only (searchText), in a page or an embedded frame.
    for (const g of pack(terms)) {
      add(2, go(r, 'Blocked word'), { regexFilter: r.wholeUrl ? g : `${IN_SEARCH}(?:${g})`, isUrlFilterCaseSensitive: false, ...words });
      if (!r.wholeUrl) add(2, go(r, 'Blocked word'), { regexFilter: g, isUrlFilterCaseSensitive: false, ...except, requestDomains: COMMUNITY_HOSTS });
    }
    // Raw patterns may contain "|" inside groups: one rule each, never split.
    for (const p of r.patterns ?? []) add(2, go(r, 'Blocked word'), { regexFilter: r.wholeUrl ? sep(p) : `${IN_SEARCH}(?:${sep(p)})`, isUrlFilterCaseSensitive: false, ...words });
    // Exception phrases ("chicken breasts") pass the network rules; the navigation check
    // (matchUrl, which removes them first) still blocks a URL with another blocked word.
    if (r.except) for (const t of r.except.split(/(?<!\\)\|/)) okPhrases.add(sep(t));
  }
  const ok = [...okPhrases];
  for (const g of pack(ok)) add(3, { type: 'allow' }, { regexFilter: g, isUrlFilterCaseSensitive: false });
  return out;
}

/** SafeSearch in the URL too (networks where the DNS rewrite doesn't apply). */
export const SAFE_URL_RULES = [
  [String.raw`^https?://(www\.)?google\.[a-z.]+/(search|images)`, 'safe', 'active'],
  [String.raw`^https?://(www\.)?bing\.com/(search|images|videos)`, 'adlt', 'strict'],
  [String.raw`^https?://(www\.|start\.)?duckduckgo\.com/`, 'kp', '1'],
  [String.raw`^https?://search\.brave\.com/(search|images|videos)`, 'safesearch', 'strict'],
].map(([regexFilter, key, value]) => ({ regexFilter, key, value }));

/** YouTube's own lock: this header forces strict Restricted Mode and hides its switch. */
export const YOUTUBE_HEADER_RULE = {
  priority: 1,
  action: { type: 'modifyHeaders', requestHeaders: [{ header: 'YouTube-Restrict', operation: 'set', value: 'Strict' }] },
  condition: { requestDomains: ['youtube.com', 'youtubei.googleapis.com', 'youtube.googleapis.com', 'youtube-nocookie.com'], resourceTypes: ['main_frame', 'sub_frame', 'xmlhttprequest', 'media', 'script', 'other'] },
};

/**
 * Older policies (and older app versions) carry self-serve locks: none, a delay or
 * random text. Every loosening now needs the partner, so those become the partner
 * lock. A date lock that is still running stays: it is stronger (partner and date).
 * Returns the same object when nothing changes.
 */
export function migrate(policy, now = Date.now()) {
  const l = policy?.lock;
  if (l?.type === 'partner' || (l?.type === 'until' && l.until > now)) return policy;
  return { ...policy, lock: { type: 'partner' } };
}

/** Apply a due pending change (a self-approved loosening, or one from the old delay lock). */
export function settle(policy, now = Date.now()) {
  return migrate(policy.pending && policy.pending.applyAt <= now ? { ...policy.pending.policy, pending: null, updatedAt: now } : policy, now);
}

/** No partner: the user may loosen by typing this sentence, and the change waits SELF_DELAY_MS. */
export const SELF_SENTENCE = 'I choose this change with a clear mind and I will tell someone about it';
export const SELF_DELAY_MS = 24 * 3600_000;

/**
 * The one entry point for saving an edit, used by the app and enforced again by
 * the relay. Tightening applies at once. Every loosening needs the accountability
 * partner's yes (`proof.partner`, checked by the relay). With no partner linked
 * (`proof.hasPartner === false`) the user may approve it: they type SELF_SENTENCE
 * (`proof.self`), and the change waits 24 hours as `pending`, one at a time. Any
 * later edit cancels a waiting change, so it never undoes a newer block. A running
 * date lock refuses loosening even with the partner. Core protection is never
 * loosened by anyone: enforce() puts it back.
 * @param {Policy} prev @param {Policy} next
 * @param {{ partner?: boolean, hasPartner?: boolean, self?: boolean }} [proof]
 * @returns {{ status: 'applied' | 'pending' | 'rejected' | 'needs-random' | 'needs-partner' | 'needs-self' | 'busy', policy: Policy, reasons: string[] }}
 */
export function applyEdit(prev, next, now = Date.now(), proof = {}) {
  prev = settle(prev, now);
  const clean = migrate(enforce({ ...next, pending: null, updatedAt: now }), now);
  const blockLocks = [];
  const reasons = loosenings(prev, clean, now, blockLocks);
  if (!reasons.length) return { status: 'applied', policy: clean, reasons };
  if ([prev.lock, ...blockLocks].some((l) => l?.type === 'until' && l.until > now)) return { status: 'rejected', policy: prev, reasons };
  if (proof.partner) return { status: 'applied', policy: clean, reasons };
  if (proof.hasPartner !== false) return { status: 'needs-partner', policy: prev, reasons };
  if (prev.pending) return { status: 'busy', policy: prev, reasons };
  if (!proof.self) return { status: 'needs-self', policy: prev, reasons };
  return { status: 'pending', policy: { ...prev, pending: { policy: clean, applyAt: now + SELF_DELAY_MS, reasons, self: true } }, reasons };
}

const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*';
export const randomText = (n) => Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');

export { ANDROID_BROWSERS, KNOWN_APPS, CATEGORIES, CATEGORY_LISTS, LIST_PRESETS, SAFE_SEARCH, YOUTUBE_HOSTS, DOH_RESOLVERS, UPSTREAMS };
