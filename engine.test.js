import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  domainIn,
  addToMyList, applyEdit, blockSuggestions, compile, defaultPolicy, frozenRule, loosenings, matchApp, matchDomain, matchText, matchTitle, matchUrl,
  dnrRules, installWindow, listUrls, markerHit, newBlock, pageCheckHost, pageHit, parseBulk, parseSite, ruleActive, settle, SELF_DELAY_MS,
} from './engine.js';

// Wed 2026-11-04 22:30 local
const now = new Date(2026, 10, 4, 22, 30).getTime();
const base = () => ({ ...defaultPolicy(), categories: {}, guardInstalls: false });

test('adult category blocks domains, URL path keywords and search queries', () => {
  const c = compile({ ...base(), categories: { adult: true } });
  assert.ok(matchUrl(c, 'https://www.pornhub.com/view', now));
  assert.ok(matchUrl(c, 'https://cdn.xvideos.com/x', now), 'subdomains');
  assert.ok(matchUrl(c, 'https://www.google.com/search?q=hot+nude+pics', now), 'search query keyword');
  assert.ok(matchUrl(c, 'https://www.reddit.com/r/NSFW_gifs/', now), 'path keyword');
  assert.ok(matchUrl(c, 'https://duckduckgo.com/?q=free%20porn', now), 'percent-encoded');
  assert.equal(matchUrl(c, 'https://en.wikipedia.org/wiki/Essex', now), null, 'whole-word "sex" does not hit Essex');
  assert.equal(matchUrl(c, 'https://developer.mozilla.org/en-US/docs/Web/JavaScript', now), null, '"jav" is whole-word only');
  assert.equal(matchUrl(c, 'https://www.bbc.co.uk/news', now), null);
});

test('custom block: domain, path, wildcard, keyword, allow exception', () => {
  const b = newBlock('Mine', {
    sites: ['twitter.com', 'reddit.com/r/all', '*.tumblr.com/*nsfw*'],
    keywords: ['onlyfans', '"hot"'],
    allow: ['twitter.com/settings'],
  });
  const c = compile({ ...base(), blocks: [b] });
  assert.ok(matchUrl(c, 'https://mobile.twitter.com/home', now));
  assert.equal(matchUrl(c, 'https://twitter.com/settings/account', now), null, 'allow beats block');
  assert.ok(matchUrl(c, 'https://old.reddit.com/r/all/top', now));
  assert.equal(matchUrl(c, 'https://reddit.com/r/programming', now), null);
  assert.ok(matchUrl(c, 'https://foo.tumblr.com/post/1/my-nsfw-post', now));
  assert.ok(matchUrl(c, 'https://bing.com/search?q=onlyfans+leaks', now));
  assert.ok(matchUrl(c, 'https://x.com/search?q=hot girls', now));
  assert.equal(matchUrl(c, 'https://x.com/search?q=photography', now), null);
});

test('DNS layer sees hosts: domains, keyword hosts, blockAll with allowlist', () => {
  const c = compile({ ...base(), categories: { adult: true }, blocks: [newBlock('All', { blockAll: true, allow: ['github.com'] })] });
  assert.ok(matchDomain(c, 'example.com', now));
  assert.equal(matchDomain(c, 'api.github.com', now), null);
  const c2 = compile({ ...base(), categories: { adult: true } });
  assert.ok(matchDomain(c2, 'free-porn-site.net', now), 'keyword in host');
  assert.ok(matchDomain(c2, 'anything.xxx', now), '.xxx TLD');
  assert.equal(matchDomain(c2, 'proxy.golang.org', now), null);
  for (const h of ['redseries.net', 'www.redseries.to', 'yellowmovies.com', 'bluemovie.com']) assert.ok(matchDomain(c2, h, now), h);
  assert.equal(matchDomain(c2, 'redzone.com', now), null, 'colour + word sites stay open unless listed');
});

test('schedules, crossing midnight, quick block timer, pause, allowance', () => {
  const night = newBlock('Night', { sites: ['youtube.com'], schedule: [{ days: [3], start: '22:00', end: '06:00' }] });
  const c = compile({ ...base(), blocks: [night] });
  assert.ok(matchUrl(c, 'youtube.com', now), 'Wed 22:30');
  assert.ok(matchUrl(c, 'youtube.com', new Date(2026, 10, 5, 5, 0).getTime()), 'Thu 05:00 still in Wed window');
  assert.equal(matchUrl(c, 'youtube.com', new Date(2026, 10, 5, 7, 0).getTime()), null);

  const quick = newBlock('Quick', { sites: ['x.com'], until: now + 60_000 });
  const cq = compile({ ...base(), blocks: [quick] });
  assert.ok(matchUrl(cq, 'x.com', now));
  assert.equal(matchUrl(cq, 'x.com', now + 120_000), null);

  const paused = compile({ ...base(), blocks: [newBlock('P', { sites: ['x.com'], pausedUntil: now + 1000 })] });
  assert.equal(matchUrl(paused, 'x.com', now), null);

  const limited = newBlock('Limit', { apps: ['com.instagram.android'], limitMin: 30 });
  const cl = compile({ ...base(), blocks: [limited] });
  assert.equal(matchApp(cl, 'com.instagram.android', now, { [limited.id]: 10 }), null);
  assert.ok(matchApp(cl, 'com.instagram.android', now, { [limited.id]: 30 }));
});

test('apps, typed text, titles, frozen', () => {
  const c = compile({ ...base(), categories: { bypass: true, adult: true }, blocks: [newBlock('F', { frozen: true, until: now + 1000, titles: ['bikini'] })] });
  assert.ok(matchApp(c, 'com.nordvpn.android', now));
  assert.ok(matchApp(c, 'NordVPN', now), 'desktop app name, case-insensitive');
  assert.ok(matchText(c, 'onlyfans leaks', now));
  assert.equal(matchText(c, 'weather tomorrow', now), null);
  assert.ok(matchTitle(c, 'Beach bikini photos', now));
  assert.ok(frozenRule(c, now));
  assert.equal(frozenRule(c, now + 5000), null);
});

test('parseSite', () => {
  assert.deepEqual(parseSite('https://www.Example.com/'), { re: '^(?:[^/]*\\.)?example\\.com\\/' });
  assert.deepEqual(parseSite('example.com'), { domain: 'example.com' });
  assert.deepEqual(parseSite('*.example.com'), { domain: 'example.com' });
  assert.equal(parseSite('not a site'), null);
});

test('bulk import handles hosts, adblock, urls, keywords and comments', () => {
  const r = parseBulk(`# my list
0.0.0.0 bad.com
127.0.0.1 worse.net # trailing
||adblock.org^
https://www.site.io/path/
keyword one
naughty
a.com, b.com; c.com
! comment
localhost`);
  assert.deepEqual(r.sites, ['bad.com', 'worse.net', 'adblock.org', 'site.io/path', 'a.com', 'b.com', 'c.com']);
  assert.deepEqual(r.keywords, ['keyword one', 'naughty']);
  assert.deepEqual(parseBulk('a.com\nfoo', true).keywords, ['a.com', 'foo']);
});

test('tightening applies at once; every loosening needs the partner', () => {
  const b = newBlock('B', { sites: ['x.com'] });
  const p = { ...base(), categories: { adult: true, gambling: true }, blocks: [b], lock: { type: 'partner' } };

  const tighter = { ...p, blocks: [{ ...b, sites: ['x.com', 'y.com'] }] };
  assert.equal(applyEdit(p, tighter, now).status, 'applied');
  assert.equal(applyEdit(p, tighter, now, { hasPartner: false }).status, 'applied', 'tightening needs no partner');

  const looser = { ...p, categories: { adult: true, gambling: false } };
  const r = applyEdit(p, looser, now);
  assert.equal(r.status, 'needs-partner');
  assert.deepEqual(r.reasons, ['Turn off Gambling']);
  assert.equal(r.policy.categories.gambling, true, 'still protected');
  assert.equal(applyEdit(p, looser, now, { partner: true }).status, 'applied');
  assert.equal(applyEdit(p, looser, now, { hasPartner: false }).status, 'needs-self', 'no partner: type the sentence');

  // Self-serve locks are gone: none, delay and random all need the partner now.
  for (const lock of [{ type: 'none' }, { type: 'delay', minutes: 60 }, { type: 'random', length: 50 }, { type: 'until', until: now - 1 }]) {
    assert.equal(applyEdit({ ...p, lock }, looser, now).status, 'needs-partner', lock.type);
    assert.equal(applyEdit({ ...p, lock }, looser, now, { random: true }).status, 'needs-partner', 'random text no longer unlocks');
  }
  // A running date lock refuses even with the code; setting one is tightening.
  assert.equal(applyEdit({ ...p, lock: { type: 'until', until: now + 1000 } }, looser, now, { partner: true }).status, 'rejected');
  assert.equal(applyEdit(p, { ...p, lock: { type: 'until', until: now + 86_400_000 } }, now).status, 'applied');
  const none = applyEdit(p, { ...p, lock: { type: 'none' } }, now);
  assert.equal(none.status, 'applied', 'an old client sending "none" changes nothing');
  assert.deepEqual(none.policy.lock, { type: 'partner' });
});

test('no partner: the user approves a loosening, it waits 24 h, one at a time; core stays on', () => {
  const p = { ...base(), categories: { adult: true, gambling: true, social: true }, lock: { type: 'partner' } };
  const looser = { ...p, categories: { ...p.categories, gambling: false } };
  const r = applyEdit(p, looser, now, { hasPartner: false, self: true });
  assert.equal(r.status, 'pending');
  assert.equal(r.policy.categories.gambling, true, 'still blocked while it waits');
  assert.equal(r.policy.pending.applyAt, now + SELF_DELAY_MS);
  assert.ok(r.policy.pending.self);
  assert.equal(applyEdit(r.policy, { ...p, categories: { ...p.categories, social: false } }, now + 1000, { hasPartner: false, self: true }).status, 'busy', 'one at a time');
  assert.equal(settle(r.policy, now + SELF_DELAY_MS - 1).categories.gambling, true);
  assert.equal(settle(r.policy, now + SELF_DELAY_MS).categories.gambling, false, 'applies after 24 h');
  // A later block cancels the waiting change, so it never undoes the new block.
  const tighter = applyEdit(r.policy, { ...r.policy, blocks: [newBlock('B', { sites: ['x.com'] })] }, now + 1000, { hasPartner: false });
  assert.equal(tighter.status, 'applied');
  assert.equal(tighter.policy.pending, null);
  // Core protection: nobody turns it off, the partner included.
  for (const proof of [{ partner: true }, { hasPartner: false, self: true }]) {
    const off = applyEdit(p, { ...p, categories: { adult: false, bypass: false, media: false }, safeSearch: false, blockBypass: false, guardInstalls: false }, now, proof);
    const out = settle(off.policy, now + SELF_DELAY_MS);
    assert.ok(out.categories.adult && out.categories.bypass && out.categories.media && out.safeSearch && out.blockBypass && out.guardInstalls, JSON.stringify(proof));
  }
});

test('stored policies migrate: old locks become the partner lock, due pending changes still apply', () => {
  const old = { ...base(), lock: { type: 'delay', minutes: 1440 } };
  assert.deepEqual(settle(old, now).lock, { type: 'partner' });
  const p = { ...base(), categories: { shorts: false }, lock: { type: 'partner' } };
  assert.equal(settle(p, now), p, 'unchanged policy keeps its identity');
  const pending = { ...old, pending: { policy: { ...old, categories: {} }, applyAt: now - 1, reasons: ['x'] } };
  const s = settle(pending, now);
  assert.equal(s.pending, null);
  assert.deepEqual(s.lock, { type: 'partner' });
  assert.deepEqual(defaultPolicy().lock, { type: 'partner' });
});

test('keyword exceptions and the admin\'s global lists', async () => {
  const { GLOBAL, useCatalog } = await import('./engine.js');
  const p = { ...base(), blocks: [newBlock('W', { keywords: ['sussex', 'bad'] })] };
  assert.ok(matchText(compile(p), 'sussex news', now));
  const allowed = { ...p, allowKeywords: ['Sussex'] };
  assert.equal(matchText(compile(allowed), 'sussex news', now), null);
  assert.ok(matchText(compile(allowed), 'bad', now));
  assert.deepEqual(applyEdit(p, allowed, now).reasons, ['Add allowed keywords']);

  useCatalog({ GLOBAL: { allow: ['ok.example'], allowKeywords: ['bad'], block: ['worse.example'], blockKeywords: ['newword'] } });
  try {
    const c = compile(p);
    assert.equal(matchText(c, 'bad', now), null, 'global keyword allow');
    assert.equal(matchUrl(c, 'https://worse.example/', now).name, 'Nikao list');
    assert.equal(matchText(c, 'a newword here', now).name, 'Nikao list');
    assert.equal(matchUrl(compile({ ...p, blocks: [newBlock('S', { sites: ['ok.example'] })] }), 'https://ok.example/', now), null, 'global site allow');
  } finally {
    useCatalog({ GLOBAL: {} });
  }
  assert.deepEqual(GLOBAL, { allow: [], allowKeywords: [], block: [], blockKeywords: [], blockApps: [] }, 'replaced, not merged');
});

test('loosenings catches each weakening', () => {
  const b = newBlock('B', { sites: ['x.com'], keywords: ['k'], apps: ['a'], until: now + 3600_000 });
  const p = { ...base(), blocks: [b] };
  const r = (patch) => loosenings(p, { ...p, blocks: [{ ...b, ...patch }] }, now);
  assert.deepEqual(r({ sites: [] }), ['Remove sites from "B"']);
  assert.deepEqual(r({ allow: ['x.com/ok'] }), ['Add exceptions to "B"']);
  assert.deepEqual(r({ until: now + 60_000 }), ['Shorten "B"']);
  assert.deepEqual(r({ pausedUntil: now + 60_000 }), ['Pause "B"']);
  assert.deepEqual(r({ limitMin: 30 }), ['Raise the time allowance of "B"']);
  assert.deepEqual(r({ until: now + 7200_000 }), [], 'extending is fine');
  assert.deepEqual(loosenings(p, { ...p, blocks: [] }, now), ['Remove or turn off "B"']);
  const expired = { ...p, blocks: [{ ...b, until: now - 1 }] };
  assert.deepEqual(loosenings(expired, { ...expired, blocks: [] }, now), [], 'finished quick block can be cleared');
});

test('Cold Turkey patterns work as site entries', () => {
  const c = compile({ ...base(), blocks: [newBlock('CT', { sites: ['*.*/*q=*porn*', '*corn*', 'youtube.*/*search_query=*milf*'], allow: ['file://*.*'] })] });
  assert.ok(matchUrl(c, 'https://www.google.com/search?q=free+porn', now));
  assert.ok(matchUrl(c, 'https://anything.net/corn-video', now));
  assert.ok(matchUrl(c, 'https://www.youtube.com/results?search_query=milf', now));
  assert.equal(matchUrl(c, 'https://www.google.com/search?q=weather', now), null);
});

test('zero setup: default policy carries HaGeZi lists and the partner lock', () => {
  const p = defaultPolicy();
  assert.ok(listUrls(p).some((u) => u.includes('nsfw')));
  assert.ok(listUrls(p).some((u) => u.includes('vpn-proxy-bypass')));
  assert.deepEqual(listUrls({ ...p, categories: {} }), []);
  // Core protection can't be turned off at all, not even after the wait.
  const off = { ...p, categories: {}, safeSearch: false, youtube: 'off', guardInstalls: false, blockBypass: false };
  const r = settle(applyEdit(p, off, now).policy, now + 2 * 86_400_000);
  assert.equal(r.categories.adult && r.categories.bypass && r.safeSearch && r.guardInstalls && r.blockBypass, true);
  assert.equal(r.youtube, 'strict');
  assert.ok(compile(off).rules.some((x) => x.id === 'cat:adult') && Object.keys(compile(off).safe).length > 0);
  assert.equal(applyEdit(p, { ...p, blocks: [newBlock('x', { apps: ['com.x'] })] }, now).status, 'applied', 'blocking is instant');
});

test('per-block partner lock beats a weaker global lock', () => {
  const b = newBlock('Installs', { apps: ['com.android.vending'], lock: { type: 'partner' } });
  const other = newBlock('Social', { apps: ['com.instagram.android'] });
  const p = { ...base(), lock: { type: 'delay', minutes: 10 }, blocks: [b, other] };
  assert.equal(applyEdit(p, { ...p, blocks: [other] }, now).status, 'needs-partner');
  assert.equal(applyEdit(p, { ...p, blocks: [b] }, now).status, 'needs-partner', 'other blocks need the partner too');
  assert.equal(applyEdit(p, { ...p, blocks: [{ ...b, lock: { type: 'none' } }, other] }, now).status, 'needs-partner');
  const dated = newBlock('Dated', { apps: ['com.x'], lock: { type: 'until', until: now + 1000 } });
  assert.equal(applyEdit({ ...p, blocks: [dated] }, { ...p, blocks: [] }, now, { partner: true }).status, 'rejected', 'a block date lock holds');
});

test('place: near home only, unknown location stays on', () => {
  const home = { lat: 6.5244, lng: 3.3792, radius: 300, when: 'near' };
  const r = compile({ ...base(), blocks: [newBlock('Home installs', { apps: ['com.android.vending'], place: home })] }).rules.find((x) => x.name === 'Home installs');
  assert.ok(ruleActive(r, now, {}, { lat: 6.5250, lng: 3.3795 }));
  assert.equal(ruleActive(r, now, {}, { lat: 6.60, lng: 3.40 }), false);
  assert.ok(ruleActive(r, now), 'no fix → fail closed');
  assert.ok(ruleActive({ ...r, place: { ...home, when: 'away' } }, now, {}, { lat: 6.60, lng: 3.40 }));

  // A place on a new, empty block is setup; on a block that already blocks, it loosens.
  const p = { ...base(), lock: { type: 'delay', minutes: 10 }, blocks: [newBlock('New', { id: 'n' })] };
  const placed = { ...p, blocks: [{ ...p.blocks[0], apps: ['com.android.vending'], place: home }] };
  assert.equal(applyEdit(p, placed, now).status, 'applied');
  const live = { ...p, blocks: [{ ...p.blocks[0], apps: ['com.android.vending'] }] };
  assert.equal(applyEdit(live, placed, now).status, 'needs-partner');
});

test('install guard: APK files and other browsers\' downloads', () => {
  const c = compile({ ...base(), guardInstalls: true });
  assert.ok(matchUrl(c, 'https://example.org/files/app-release.apk', now));
  assert.ok(matchUrl(c, 'https://www.opera.com/download', now));
  assert.ok(matchUrl(c, 'https://download.mozilla.org/?product=firefox-latest', now));
  assert.ok(matchUrl(c, 'https://www.google.com/search?q=proxy+browser', now));
  assert.equal(matchUrl(c, 'https://www.mozilla.org/en-US/about/', now), null);
  assert.ok(matchUrl(compile({ ...base(), guardInstalls: false }), 'https://www.opera.com/download', now), 'core: stays on');
});

test('catalog from the server swaps in without an app update', async () => {
  const { CATALOG, useCatalog, CATEGORIES } = await import('./engine.js');
  const saved = JSON.parse(JSON.stringify(CATALOG));
  try {
    const remote = JSON.parse(JSON.stringify(CATALOG));
    remote.CATEGORIES.adult.domains.push('brand-new-adult-site.example');
    remote.CATEGORIES.adult.keywords.push('newslangword');
    useCatalog({ ...remote, ANDROID_BROWSERS: 'garbage' });
    const c = compile({ ...base(), categories: { adult: true } });
    assert.ok(matchUrl(c, 'https://brand-new-adult-site.example/', now));
    assert.ok(matchUrl(c, 'https://x.com/search?q=newslangword', now));
    assert.ok(Object.keys(c.browsers).length > 10, 'malformed entries keep the built-in value');
    assert.ok(CATEGORIES.adult.domains.includes('brand-new-adult-site.example'), 'live binding updated');
    // Add-only: a stale or tampered catalog that drops entries removes nothing.
    useCatalog({ CATEGORIES: { adult: { domains: [], keywords: [] } }, SAFE_SEARCH: {} });
    assert.ok(matchUrl(compile(base()), 'https://pornhub.com/', now) && Object.keys(compile(base()).safe).length > 50);
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (Array.isArray(v)) CATALOG[k].splice(0, CATALOG[k].length, ...v);
      else (Object.keys(CATALOG[k]).forEach((x) => delete CATALOG[k][x]), Object.assign(CATALOG[k], v));
    }
  }
});

test('SafeSearch can\'t be turned off or blurred: settings pages and off-switch URLs blocked', () => {
  const c = compile({ ...base(), categories: {} });
  for (const u of ['https://www.google.com/safesearch', 'https://www.google.co.uk/safesearch?prev=x', 'https://www.google.com/search?q=cats&safe=off',
    'https://www.google.com/search?q=x&safe=images', 'https://www.bing.com/search?q=x&adlt=off', 'https://duckduckgo.com/settings', 'https://duckduckgo.com/?q=x&kp=-2'])
    assert.ok(matchUrl(c, u, now), u);
  assert.equal(matchUrl(c, 'https://www.google.com/search?q=cats&safe=active', now), null);
  assert.equal(matchUrl(c, 'https://www.google.com/search?q=cats&safe=off', now).name, 'SafeSearch lock');
  assert.ok(matchUrl(c, 'https://www.reddit.com/r/gonewild/top', now));
  assert.equal(matchUrl(c, 'https://www.reddit.com/r/cooking', now), null);
  assert.ok(matchUrl(c, 'https://1.1.1.1/dns-query?name=x', now));
});

test('extension network rules stop blocked words and pages before the request', () => {
  const c = compile({ ...base(), blocks: [newBlock('x', { keywords: ['step mom', '"tits"'], sites: ['a.com', 'b.com/r/nsfw'] })] });
  const rules = dnrRules(c, now);
  assert.ok(rules.every((r, i) => r.id === i + 1));
  const res = rules.filter((r) => r.condition.regexFilter).map((r) => new RegExp(r.condition.regexFilter, 'i'));
  const hit = (u) => res.some((r) => r.test(u));
  assert.ok(hit('https://www.google.com/search?q=step+mom'));
  assert.ok(hit('https://x.com/?q=step%20mom'));
  assert.ok(hit('https://www.google.com/search?q=tits'));
  assert.ok(hit('https://www.b.com/r/nsfw/top'));
  assert.ok(hit('https://www.google.com/safesearch'));
  assert.equal(hit('https://example.com/constitution'), false);
  assert.equal(hit('https://www.google.com/search?q=essex+weather'), false);
  assert.ok(rules.some((r) => r.condition.requestDomains?.includes('a.com')));
});

test('smart store: blocked-category and bypass apps never install, others wait for an install window', () => {
  const p = { ...defaultPolicy(), categories: { adult: true, bypass: true, dating: true }, lock: { type: 'delay', minutes: 60 } };
  const words = new RegExp(compile(p).androidGuard.storeWords, 'i');
  for (const t of ['Tinder Dating App', 'NordVPN', 'Opera browser']) assert.ok(words.test(t), t);
  for (const t of ['WhatsApp Messenger', 'Calculator']) assert.ok(!words.test(t), t);
  const now = Date.now();
  const open = { ...p, installsOpenUntil: installWindow(p, now) };
  const r = applyEdit(p, open, now);
  assert.equal(r.status, 'needs-partner');
  assert.deepEqual(r.reasons, ['Open a window to install new apps']);
  const ok = applyEdit(p, open, now, { partner: true });
  assert.equal(ok.policy.installsOpenUntil, now + 15 * 60_000);
  assert.equal(compile(ok.policy).installsOpenUntil, now + 15 * 60_000);
});

test('raw media links: blocked hosts are dropped as images, video and fetches too', () => {
  const rules = dnrRules(compile({ ...defaultPolicy(), categories: { adult: true } }));
  const sub = rules.find((r) => r.action.type === 'block' && r.condition.requestDomains?.includes('phncdn.com'));
  assert.ok(sub, 'CDN host blocked');
  assert.ok(['media', 'image', 'xmlhttprequest'].every((t) => sub.condition.resourceTypes.includes(t)));
  // Turning DevTools blocking off again goes through the lock.
  const p = { ...defaultPolicy(), blockDevTools: true, lock: { type: 'delay', minutes: 60 } };
  assert.equal(applyEdit(p, { ...p, blockDevTools: false }).status, 'needs-partner');
});

test('adult words: slang, body terms, other languages; ordinary words stay open', () => {
  const c = compile(base());
  const g = (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
  for (const q of ['jizz', 'JIZZ videos', 'breasts', 'big breasts', 'hot girls bikini', 'p0rn', 'n00ds', 'boobies', 'nudity', 'bokep', 'chudai',
    'mujeres desnudas', 'gostosas', 'голые девушки', 'big ass', 'tits'])
    assert.ok(matchUrl(c, g(q), now), q);
  assert.ok(matchText(c, 'jizz', now), 'typed in an app search box');
  for (const q of ['breast cancer', 'breastfeeding', 'chicken breast', 'Sussex', 'Essex', 'Middlesex', 'analysis', 'scunthorpe', 'cocktail',
    'title', 'therapist', 'assassin', 'classic', 'bass', "Dick's Sporting Goods", 'petits fours', 'big assignment', 'screenshot video',
    'in brazil', 'hidden camera detector', 'watch anime', 'young adult novel', 'thirst for God'])
    assert.equal(matchUrl(c, g(q), now), null, q);
  assert.equal(matchUrl(c, 'https://www.dickssportinggoods.com/', now), null);
});

test('close-enough material: steamy scenes, mature comics, combo phrases', () => {
  const c = compile(base());
  const g = (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
  for (const q of ['mature scenes', 'steamy scenes netflix', 'toomics', 'kissing scenes', 'bed scene compilation', 'spicy manhwa', '18+ movies',
    'r rated scenes', 'hot scenes', 'love scenes', 'intimate scenes kdrama', 'asmr girlfriend', 'unrated version', 'harem anime', 'try on haul'])
    assert.ok(matchUrl(c, g(q), now), q);
  assert.ok(matchText(c, 'mature scenes', now), 'YouTube / Netflix search box');
  assert.ok(matchUrl(c, 'https://toomics.com/en/webtoon/ranking', now));
  assert.ok(matchUrl(c, 'https://archiveofourown.org/works/1?view_adult=true', now));
  for (const q of ['hot dog recipe', 'scene of the crime', 'premature baby', 'democracy video', 'love song video', 'spicy chicken', 'mature student'])
    assert.equal(matchUrl(c, g(q), now), null, q);
});

test('media category: wallpapers, AI companions, people in image search; always on', () => {
  const c = compile(base());
  assert.ok(compile({ ...base(), categories: {} }).rules.some((r) => r.id === 'cat:media'), 'core: cannot be turned off');
  for (const u of ['https://www.shutterstock.com/search/woman', 'https://www.pexels.com/search/beach%20girl/', 'https://pixabay.com/images/search/woman/',
    'https://wallhaven.cc/', 'https://www.pinterest.co.uk/pin/1', 'https://character.ai/', 'https://civitai.com/models',
    'https://openverse.org/search/image?q=tree', 'https://www.flickriver.com/', 'https://fist.toolforge.org/', 'https://picryl.com/', 'https://prnt.sc/abc',
    'https://en.wikipedia.org/w/index.php?search=tree&ns6=1', 'https://en.wiktionary.org/w/index.php?search=tree&profile=images'])
    assert.ok(matchUrl(c, u, now), u);
  for (const u of ['https://pixabay.com/', 'https://www.pexels.com/search/office/', 'https://images.pexels.com/photos/1.jpeg', 'https://unsplash.com/s/photos/laptop',
    'https://en.wikipedia.org/wiki/Tree', 'https://en.wikipedia.org/w/index.php?search=tree', 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Tree.jpg'])
    assert.equal(matchUrl(c, u, now), null, `stock sites stay open for things: ${u}`);
  assert.ok(matchUrl(c, 'https://www.google.com/search?q=girl+at+beach&udm=2', now), 'Google Images');
  assert.ok(matchUrl(c, 'https://www.bing.com/images/search?q=actress', now), 'Bing Images');
  assert.ok(matchUrl(c, 'https://duckduckgo.com/?q=women+running&ia=images&iax=images', now), 'DDG Images');
  assert.ok(matchApp(c, 'com.pinterest', now));
  assert.equal(matchUrl(c, 'https://www.google.com/search?q=girl+scouts+cookies', now), null, 'web search stays open');
  assert.equal(matchUrl(c, 'https://www.google.com/search?q=sunset&udm=2', now), null, 'image search for things stays open');
  assert.equal(matchUrl(c, 'https://www.canva.com/design/abc/edit', now), null, 'Canva editor stays open');
});

test('category patterns and exception phrases: engine, network rules', () => {
  const c = compile(base());
  const g = (q) => `https://www.google.com/search?q=${encodeURIComponent(q).replace(/%20/g, '+')}`;
  for (const q of ['steamy netflix kdrama scenes', 'intimate scenes from the show', 'hot video', 'kissing scenes', '18+ movies'])
    assert.ok(matchUrl(c, g(q), now) && matchText(c, q, now), q);
  for (const q of ['chicken breasts recipe', 'magna cum laude', 'spicy food challenge video', 'top 18 movies', 'hot dog recipe'])
    assert.equal(matchUrl(c, g(q), now) ?? matchText(c, q, now), null, q);
  assert.ok(matchUrl(c, g('chicken breasts and big tits'), now), 'an exception only removes its own phrase');
  const rules = dnrRules(c, now);
  const rx = (t) => rules.filter((r) => r.condition.regexFilter && (r.action.type === 'allow') === t).map((r) => new RegExp(r.condition.regexFilter, 'i'));
  const [blocks, allows] = [rx(false), rx(true)];
  const net = (q) => blocks.some((r) => r.test(g(q))) && !allows.some((r) => r.test(g(q)));
  assert.ok(net('steamy netflix kdrama scenes'), 'pattern network rule');
  assert.ok(!net('chicken breasts recipe') && !net('top 18 movies'));
  assert.ok(rules.filter((r) => r.condition.regexFilter).length < 600, 'well under Chrome\'s 1000 regex rules');
});

test('social apps: adult-post labels are caught, normal posts are not', () => {
  const re = new RegExp(compile(defaultPolicy()).androidGuard.nsfwLabels, 'i');
  for (const t of ['NSFW', 'r/something · 18+', 'This post may contain sensitive content', 'Age-restricted', 'This channel is NSFW', 'Sensitive media']) assert.ok(re.test(t), t);
  for (const t of ['Home', 'Ages 18-25 survey', 'Grace for Christian men', 'nsfwlegend']) assert.ok(!re.test(t), t);
});

test('shorts and reels: off by default; when on, browser paths blocked, apps and DNS stay open, off needs the partner', () => {
  assert.equal(defaultPolicy().categories.shorts, undefined, 'off by default');
  assert.equal(matchUrl(compile(defaultPolicy()), 'https://www.youtube.com/shorts/abc', now), null);
  const p = { ...defaultPolicy(), categories: { ...defaultPolicy().categories, shorts: true } };
  const c = compile(p);
  for (const u of ['https://www.youtube.com/shorts/abc', 'https://m.youtube.com/shorts/abc', 'https://www.instagram.com/reels/xyz/', 'https://www.instagram.com/reel/xyz', 'https://m.facebook.com/reel/123'])
    assert.equal(matchUrl(c, u, now)?.rule, 'cat:shorts', u);
  assert.equal(matchUrl(c, 'https://www.youtube.com/watch?v=abc', now), null);
  assert.equal(matchDomain(c, 'www.youtube.com', now), null, 'DNS never blocks all of YouTube for this');
  assert.equal(settle({ ...p, categories: { adult: true } }).categories.shorts, undefined, 'old policies are not given it');
  assert.equal(settle({ ...p, categories: { shorts: true } }).categories.shorts, true, 'on stays on');
  assert.equal(applyEdit(p, { ...p, categories: { ...p.categories, shorts: false } }, now).status, 'needs-partner');
  // In-app players, by screen markers from the catalog.
  const yt = c.androidGuard.shorts['com.google.android.youtube'];
  assert.ok(markerHit(yt, [{ id: 'com.google.android.youtube:id/reel_watch_player' }]));
  assert.ok(markerHit(c.androidGuard.shorts['com.instagram.android'], [{ desc: 'Reels', selected: true }]));
  assert.equal(markerHit(yt, [{ desc: 'Shorts', selected: false }, { id: 'com.google.android.youtube:id/watch_player' }, { text: 'Shorts' }]), null, 'Shorts tab not selected, normal video');
  assert.ok(markerHit(c.androidGuard.privateMarkers['com.android.chrome'], [{ id: 'com.android.chrome:id/location_bar_incognito_badge', desc: 'Incognito mode' }]));
  assert.equal(markerHit(c.androidGuard.privateMarkers['com.android.chrome'], [{ id: 'com.android.chrome:id/url_bar', text: 'example.org' }]), null);
});

test('social media: one hour a day, then blocked; a schedule still applies; raising it needs the partner', () => {
  const b = newBlock('Social hour', { apps: ['com.instagram.android'], sites: ['instagram.com'], limitMin: 60 });
  const c = compile({ ...base(), blocks: [b] });
  assert.equal(matchApp(c, 'com.instagram.android', now, { [b.id]: 59 }), null);
  assert.ok(matchApp(c, 'com.instagram.android', now, { [b.id]: 60 }));
  assert.ok(matchUrl(c, 'https://instagram.com/', now, { [b.id]: 60 }), 'the site closes too');
  const night = newBlock('Night', { apps: ['com.instagram.android'], schedule: [{ days: [3], start: '22:00', end: '06:00' }] });
  const cn = compile({ ...base(), blocks: [night] });
  assert.ok(matchApp(cn, 'com.instagram.android', now));
  assert.equal(matchApp(cn, 'com.instagram.android', new Date(2026, 10, 5, 12, 0).getTime()), null);
  const p = { ...base(), blocks: [b] };
  assert.equal(applyEdit(p, { ...p, blocks: [{ ...b, limitMin: 90 }] }, now).status, 'needs-partner');
});

test('accents and separators do not slip past keywords', () => {
  const c = compile({ ...base(), categories: { adult: true } });
  assert.ok(matchUrl(c, 'https://www.google.com/search?q=n%C3%BAde'));
  assert.ok(matchUrl(c, 'https://archive.org/details/adult-videos'));
  assert.ok(matchDomain(c, 'thisvid.com'));
  assert.equal(matchUrl(c, 'https://www.google.com/search?q=adulting+tips'), null);
});

test('lock bypasses: an end date on a forever block, and catalog-only fields on a user block', () => {
  const b = newBlock('Mine', { keywords: ['porn'] });
  const prev = { ...base(), blocks: [b] };
  assert.ok(loosenings(prev, { ...prev, blocks: [{ ...b, until: now + 60_000 }] }, now).some((x) => x.startsWith('Shorten')), 'forever → timed is loosening');
  const c = compile({ ...base(), categories: {}, blocks: [{ ...b, except: ['porn'] }] });
  assert.ok(matchUrl(c, 'https://example.com/?q=porn', now), 'a user block cannot hide its own keyword with except');
});

test('sign-in pages: a keyword inside a random token does not block; site blocks still do', () => {
  const c = compile(defaultPolicy());
  const login = 'https://accounts.google.com/signin/oauth/v3/consent?as=sC9XCAOp9oSMI00NX3xxxFXuigysjUQ2JJezxp&part=AJi8hAMzlewdcHd-6nqOFvuK0IfCP5';
  assert.equal(matchUrl(c, login, now), null);
  assert.ok(matchUrl(c, 'https://example.com/?q=xxx', now), 'a search on another site still checks words');
  const rules = dnrRules(c, now);
  assert.ok(rules.filter((r) => r.action.redirect && r.condition.regexFilter && !r.condition.requestDomains && /xxx/.test(r.condition.regexFilter)).every((r) => r.condition.excludedRequestDomains.includes('accounts.google.com')));
});

test('search results guard: adult results close a clean-looking search, normal ones stay', async () => {
  const { compile, defaultPolicy, matchResults, loosenings } = await import('./engine.js');
  const c = compile(defaultPolicy());
  const adult = [
    'Sexy Moaning Sound Effects Get 245 sexy moaning sound effects on AudioJungle',
    'Female Intense Sex Moaning by Gfx Sounds Studios A SFX set of women moaning and breathing heavily',
    'Orgasm sound effects A series of cries of pleasure and orgasm as a free download',
    'Free woman experiencing pleasure sound effects Capture intimate audio',
  ];
  assert.ok(matchResults(c, adult), 'she is tight sfx results');
  const normal = [
    'Tightening sound effect - free download from Pixabay',
    'Bolt tightening SFX pack for games',
    "Gender reveal ideas: 30 fun ways to share your baby's sex",
    'Sex education curriculum guide for schools',
    'Rope tightening and creaking foley',
  ];
  assert.equal(matchResults(c, normal), null, 'one keyword result alone does not close the page');
  assert.equal(matchResults({ ...c, resultHits: 2 }, adult.slice(0, 1)), null);
  const p = defaultPolicy();
  assert.ok(loosenings({ ...p, resultHits: 3 }, { ...p, resultHits: 5 }).includes('Allow more adult search results'));
  assert.equal(loosenings({ ...p, resultHits: 3 }, { ...p, resultHits: 2 }).length, 0, 'stricter is free');
});

test('android: incognito tabs close unless the account allows them (loosening)', async () => {
  const { compile, defaultPolicy, loosenings } = await import('./engine.js');
  const p = defaultPolicy();
  assert.deepEqual(compile(p).androidGuard.blockPrivate, ['id:location_bar_incognito']);
  assert.deepEqual(compile({ ...p, privateTabs: true }).androidGuard.blockPrivate, []);
  assert.ok(loosenings(p, { ...p, privateTabs: true }).includes('Allow private (incognito) tabs'));
});

test('catalog merge ignores __proto__ and friends (no prototype pollution)', async () => {
  const { useCatalog } = await import('./engine.js');
  useCatalog(JSON.parse('{"__proto__":{"polluted":1},"CATEGORIES":{"__proto__":{"polluted":2},"constructor":{"prototype":{"polluted":3}}}}'));
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.polluted, undefined);
});

test('korean and other composed scripts still match after accents are stripped', async () => {
  const { compile, defaultPolicy, matchUrl, normText } = await import('./engine.js');
  const c = compile(defaultPolicy());
  assert.ok(matchUrl(c, 'https://www.google.com/search?q=' + encodeURIComponent('야동')), 'korean');
  assert.equal(normText('núde'), 'nude', 'accents still go');
});

test('"Block something": a name, a website or a word goes into the own list with no lock', () => {
  const [tg] = blockSuggestions('telegr');
  assert.equal(tg.kind, 'app');
  assert.ok(tg.apps.includes('org.telegram.messenger') && tg.apps.includes('ph.telegra.Telegraph') && tg.sites.includes('t.me'));
  assert.deepEqual(blockSuggestions('https://www.Example.com/').map((s) => [s.kind, s.name]), [['site', 'example.com']]);
  assert.deepEqual(blockSuggestions('soundboard').map((s) => s.kind), ['word']);
  assert.deepEqual(blockSuggestions('ab'), []); // too short for a word
  assert.ok(blockSuggestions('').length > 30);

  const p = defaultPolicy();
  const next = addToMyList(addToMyList(p, tg), blockSuggestions('example.com')[0]);
  assert.equal(next.blocks.length, 1); // one list, however many entries
  assert.equal(loosenings(p, next).length, 0);
  const c = compile(next);
  assert.ok(matchApp(c, 'org.telegram.messenger') && matchDomain(c, 'example.com') && matchDomain(c, 't.me'));
  assert.equal(addToMyList(next, tg).blocks[0].apps.length, next.blocks[0].apps.length); // no doubles
});

test('free-host page check: subdomains of free hosts only', () => {
  assert.ok(pageCheckHost('abc123.vercel.app'));
  assert.ok(pageCheckHost('d1a2b3c4.cloudfront.net'));
  assert.ok(!pageCheckHost('vercel.app'));
  assert.ok(!pageCheckHost('myvercel.app'));
  assert.ok(!pageCheckHost('example.com'));
});

test('free-host page check: two different strong words in the HTML block the page', () => {
  const ad = '<html><head><title>AI Undress – free</title><meta name="description" content="Upload any photo, get nudes in seconds. 18+ only"></head><body><div id="root"></div></body></html>';
  assert.deepEqual(pageHit(ad)?.sort(), ['18+', 'nudes', 'undress']);
  // Text a script page builds only in JavaScript still counts: the raw HTML holds it.
  assert.ok(pageHit('<script>window.__DATA__={"h":"Nudify app","s":"NSFW results"}</script>'));
  // Accents don't hide a word.
  assert.ok(pageHit('<p>Núde photos, naked AI</p>'));
});

test('free-host page check: normal pages stay open', () => {
  assert.equal(pageHit('<h1>My portfolio</h1><p>React, Next.js and Vercel. Contact me.</p>'), null);
  // One word alone is not enough (a news story).
  assert.equal(pageHit('<p>Lawmakers move to ban deepfake nude apps.</p>'), null);
  // Whole words only: "Titsworth", "pornography" law text, "118+" and "xxxl" do not count.
  assert.equal(pageHit('<p>Dr. Titsworth sells shirts in size XXXL; 118+ stores; pornography law review</p>'), null);
  assert.equal(pageHit(''), null);
});

test('AI video maker from an Instagram ad is blocked by DNS, landing page too', () => {
  const c = compile({ ...base(), categories: { adult: true } });
  assert.ok(matchDomain(c, 'reels.pink', now));
  assert.ok(matchDomain(c, 'dfexsjr1w5mn4.cloudfront.net', now));
  assert.equal(matchDomain(c, 'd111111abcdef8.cloudfront.net', now), null);
});

test('keywords: searches and community paths only, never an ordinary page', () => {
  const c = compile({ ...base(), categories: { adult: true }, blocks: [newBlock('K', { keywords: ['jizz'] })] });
  // Ordinary sites: a word in the path, a card title or a token is not a search.
  assert.equal(matchUrl(c, 'https://trello.com/c/AbC123xy/42-couples-retreat-booty-camp-planning', now), null);
  assert.equal(matchUrl(c, 'https://mail.example.com/u/0?token=AFQjCNHjizz8Kq2LmP0xYz', now), null);
  assert.equal(matchUrl(c, 'https://example.com/free-jizz-videos', now), null);
  // Searches, anywhere.
  assert.ok(matchUrl(c, 'https://www.google.com/search?q=jizz', now));
  assert.ok(matchUrl(c, 'https://www.youtube.com/results?search_query=hot+nude+pics', now));
  assert.ok(matchUrl(c, 'https://example.com/search/jizz', now));
  assert.ok(matchUrl(c, 'https://trello.com/search?q=porn', now));
  // Community paths and adult host names still count.
  assert.ok(matchUrl(c, 'https://www.reddit.com/r/gonewild/', now));
  assert.ok(matchUrl(c, 'https://free-porn-tube.example/', now));
  // A hidden search: an encoded parameter name, Google's other search fields.
  assert.ok(matchUrl(c, 'https://www.google.com/search?%71=jizz', now));
  assert.ok(matchUrl(c, 'https://www.google.com/search?as_q=jizz', now));
  // WordPress search (?s=), e.g. sound-effect sites.
  assert.ok(matchUrl(c, 'https://www.zapsplat.com/?s=jizz', now));
  // Network rules: words only in a search (or a community site).
  const words = dnrRules(c, now).filter((r) => /r=(Adult%20content|K)&w=Blocked%20word/.test(r.action.redirect?.extensionPath ?? ''));
  assert.ok(words.length > 2);
  assert.ok(words.every((r) => r.condition.requestDomains || r.condition.regexFilter.startsWith('(?:[?&#;]')));
});

test('domainIn on a big list is fast after the first call (DNS filter per query)', () => {
  const list = Array.from({ length: 100_000 }, (_, i) => `d${i}.example`);
  domainIn('warm.up', list);
  const t = performance.now();
  for (let i = 0; i < 1000; i++) assert.equal(domainIn(`x${i}.not.listed`, list), false);
  assert.ok(performance.now() - t < 100, 'about 15 ms per call when the Set was rebuilt each time');
  assert.equal(domainIn('a.d5.example', list), true);
  list.push('added.example'); // useCatalog() grows catalog arrays in place
  assert.equal(domainIn('www.added.example', list), true, 'a domain added later still matches');
});
