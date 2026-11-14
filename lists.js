// Built-in block lists. Domains block the domain and every subdomain. Keywords are
// substrings checked in URLs (paths and search queries too), typed text and titles;
// `words` match whole words only (short or ambiguous terms like "sex" vs "essex").
// Broad adult coverage comes from the family DNS upstream (Cloudflare 1.1.1.3 by
// default); these lists catch what DNS cannot see: paths, queries, typed searches.

const GOOGLE_TLDS = [
  'com', 'co.uk', 'ca', 'com.au', 'co.in', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'lt', 'lv', 'ee', 'ie', 'be', 'ch', 'at',
  'se', 'no', 'dk', 'fi', 'pt', 'gr', 'ru', 'ua', 'com.br', 'com.mx', 'com.ar', 'co.za', 'com.ng', 'com.gh', 'co.ke',
  'co.nz', 'co.jp', 'co.kr', 'com.sg', 'com.ph', 'com.pk', 'com.tr', 'ae', 'com.sa', 'com.eg', 'cz', 'hu', 'ro', 'bg',
];

/**
 * Search results guard: a search page closes when this many results (title + snippet)
 * hit adult keywords, even if the search words themselves look clean ("she is tight sfx").
 * Admin default for everyone (relay catalog); a policy's resultHits sets it per account.
 */
export const RESULT_GUARD = { hits: 3 };

/** Safe host → hosts rewritten to it at the DNS layer (CNAME-style). */
export const SAFE_SEARCH = {
  'forcesafesearch.google.com': GOOGLE_TLDS.flatMap((t) => [`google.${t}`, `www.google.${t}`]),
  'strict.bing.com': ['bing.com', 'www.bing.com'],
  'safe.duckduckgo.com': ['duckduckgo.com', 'www.duckduckgo.com', 'start.duckduckgo.com'],
  'safesearch.pixabay.com': ['pixabay.com', 'www.pixabay.com'],
  'forcesafe.search.brave.com': ['search.brave.com'],
  'familysearch.yandex.ru': ['yandex.com', 'www.yandex.com', 'yandex.ru', 'www.yandex.ru'],
};
export const YOUTUBE_HOSTS = ['www.youtube.com', 'm.youtube.com', 'youtubei.googleapis.com', 'youtube.googleapis.com', 'www.youtube-nocookie.com'];

/** DNS upstreams. All are DoH so the ISP sees nothing; `ip` is the plain-DNS fallback. */
export const UPSTREAMS = {
  'cloudflare-family': { name: 'Cloudflare Family (adult + malware)', doh: 'https://family.cloudflare-dns.com/dns-query', ip: '1.1.1.3' },
  'cloudflare-security': { name: 'Cloudflare Security (malware only)', doh: 'https://security.cloudflare-dns.com/dns-query', ip: '1.1.1.2' },
  'cleanbrowsing-adult': { name: 'CleanBrowsing Adult', doh: 'https://doh.cleanbrowsing.org/doh/adult-filter/', ip: '185.228.168.10' },
  'cleanbrowsing-family': { name: 'CleanBrowsing Family (adult + VPN/proxy + mixed)', doh: 'https://doh.cleanbrowsing.org/doh/family-filter/', ip: '185.228.168.168' },
  'adguard-family': { name: 'AdGuard Family', doh: 'https://family.adguard-dns.com/dns-query', ip: '94.140.14.15' },
  'opendns-familyshield': { name: 'OpenDNS FamilyShield', doh: 'https://doh.familyshield.opendns.com/dns-query', ip: '208.67.222.123' },
};

/** Public DoH/DoT resolvers. Browsers can use them to skip our DNS filter. */
export const DOH_RESOLVERS = [
  'dns.google', 'dns.google.com', 'cloudflare-dns.com', 'one.one.one.one', '1dot1dot1dot1.cloudflare-dns.com', 'mozilla.cloudflare-dns.com',
  'chrome.cloudflare-dns.com', 'dns.quad9.net', 'dns9.quad9.net', 'dns10.quad9.net', 'dns11.quad9.net', 'doh.opendns.com',
  'dns.adguard.com', 'dns.adguard-dns.com', 'unfiltered.adguard-dns.com', 'dns.nextdns.io', 'nextdns.io', 'doh.cleanbrowsing.org',
  'dns.controld.com', 'freedns.controld.com', 'doh.mullvad.net', 'dns.mullvad.net', 'adblock.dns.mullvad.net', 'doh.dns.sb',
  'dns.alidns.com', 'doh.pub', 'dns.twnic.tw', 'doh.libredns.gr', 'dns.switch.ch', 'doh.applied-privacy.net',
  'dns0.eu', 'open.dns0.eu', 'dns.digitale-gesellschaft.ch', 'resolver2.dns.watch', 'doh.xfinity.com', 'private.canadianshield.cira.ca',
  // Unfiltered resolvers reached by IP (family resolvers like 1.1.1.3 stay open).
  '1.1.1.1/dns-query', '1.0.0.1/dns-query', '8.8.8.8/dns-query', '8.8.4.4/dns-query', '9.9.9.9/dns-query', '149.112.112.112/dns-query',
  '94.140.14.14/dns-query', '208.67.222.222/dns-query', '1.1.1.1/resolve', '8.8.8.8/resolve',
];

const ADULT_DOMAINS = [
  'pornhub.com', 'thisvid.com', 'fikfap.com', 'xvideos.com', 'xnxx.com', 'xhamster.com', 'xhamster.desi', 'xhamster2.com', 'redtube.com', 'youporn.com', 'tube8.com',
  'spankbang.com', 'eporner.com', 'tnaflix.com', 'porn.com', 'porntrex.com', 'hqporner.com', 'beeg.com', 'txxx.com', 'hclips.com',
  'motherless.com', 'thumbzilla.com', 'youjizz.com', 'drtuber.com', 'nuvid.com', 'sunporno.com', 'porn300.com', 'pornone.com',
  'fapello.com', 'thothub.to', 'coomer.su', 'coomer.party', 'kemono.su', 'kemono.party', 'erome.com', 'nudostar.com', 'fapopedia.net',
  'onlyfans.com', 'fansly.com', 'manyvids.com', 'clips4sale.com', 'iwantclips.com', 'justfor.fans', 'loyalfans.com', 'fancentro.com',
  'chaturbate.com', 'stripchat.com', 'bongacams.com', 'livejasmin.com', 'cam4.com', 'camsoda.com', 'myfreecams.com', 'flirt4free.com',
  'imlive.com', 'xlovecam.com', 'camster.com', 'streamate.com', 'jerkmate.com', 'sexcam.com',
  'brazzers.com', 'realitykings.com', 'bangbros.com', 'naughtyamerica.com', 'mofos.com', 'digitalplayground.com', 'vixen.com',
  'blacked.com', 'tushy.com', 'teamskeet.com', 'evilangel.com', 'kink.com', 'metart.com', 'playboy.com', 'penthouse.com', 'hustler.com',
  'rule34.xxx', 'rule34.paheal.net', 'rule34video.com', 'gelbooru.com', 'danbooru.donmai.us', 'e621.net', 'nhentai.net', 'hentaihaven.xxx',
  'hanime.tv', 'hentai2read.com', 'e-hentai.org', 'exhentai.org', 'luscious.net', 'pururin.to', 'tsumino.com', 'hitomi.la', 'f95zone.to',
  'literotica.com', 'donmai.us', 'weasyl.com', 'sofurry.com', 'f-list.net', 'allthefallen.moe', 'simpcity.su', 'camcaps.io', 'fanleaks.club', 'onlyleaks.cc', 'kemono.st', 'cherry.tv', 'unlockd.me', 'fanhouse.app', 'mym.fans', 'feeld.co', 'pure.app', 'pure.dating', 'sugardaddy.com', 'bedpage.com', 'doublelist.com', 'rubratings.com', 'characterhub.org', 'ullu.app', 'kooku.app', 'primeshots.in', 'hotx.vip', 'vivamax.net', 'antarvasna.com', 'fc2ppv.stream', 'animeh.to', 'gifdeliverynetwork.com', 'pandamovie.info', 'adult.contents.fc2.com', 'video.fc2.com/a/*', 'erocast.me', 'emjoy.app', 'bloom-stories.com', 'fanza.com', 'chathouse3d.com', 'redlightcenter.com', 'fuckdolls.com', 'scruff.com', 'jackd.com', 'snapsext.com', 'benaughty.com', 'iwantu.com', 'cougarlife.com', '3fun.com', '3somer.com', 'kasidie.com', 'sdc.com', 'skipthegames.eu', 'slixa.ca', 'cityxguide.com', '6profis.de', 'punterplanet.com', 'whatsyourprice.com', 'seekingarrangement.com', 'charstar.ai', 'xchar.ai', 'promptchan.com', 'undressai.tools', 'justfor.fans', 'admireme.vip', '4based.com', 'loverslab.com', 'adameve.com', 'lovehoney.com', 'lovehoney.co.uk', 'erotube.org', 'cyberdrop.me', 'cyberdrop.cr', 'cyberdrop.to', 'f95zone.to', 'nutaku.net', 'dlsite.com', 'fakku.net', 'seeking.com', 'soundsnap.com/tags/mature*', 'soundsnap.com/tags/sex*', 'soundboard.com/*mature*', 'quinn.app', 'ferly.com', 'itch.io/*tag-adult*', 'itch.io/*tag-erotic*', 'sexstories.com', 'asstr.org', 'lushstories.com', 'xxxstories.net',
  'imagefap.com', 'pornpics.com', 'sex.com', 'porngifs.com', 'redgifs.com', 'gifsauce.com', 'scrolller.com', 'reddxxx.com', 'nsfw.xxx',
  'adultfriendfinder.com', 'ashleymadison.com', 'fling.com', 'skipthegames.com', 'eros.com', 'tryst.link', 'listcrawler.com', 'megapersonals.eu',
  'xxx', 'porn', 'sex', 'adult', // TLDs
  // From the Cold Turkey list this replaces.
  '18videosz.com', '24porn.com', '3movs.com', '4tube.com', 'adulttime.com', 'alljapanesepass.com', 'allofgfs.com', 'alohatube.com',
  'alotporn.com', 'alphaporno.com', 'anon-v.com', 'anyshemale.com', 'arabianchicks.com', 'avn.com', 'baberotica.com', 'babes.com',
  'badoinkvr.com', 'bang.com', 'bangbrosnetwork.com', 'bdsmstreak.com', 'beeg.com', 'best-paypornsites.com', 'bestpornbabes.com',
  'besttrannypornsites.com', 'bestxxxsites.com', 'bigtits.com', 'blacked.com', 'bobs-tube.com', 'boysfood.com', 'braincash.com',
  'brazzers.com', 'brokestraightboys.com', 'camhub.cc', 'cams.com', 'cliphunter.com', 'clips4sale.com', 'czechvr.com', 'dansmovies.com',
  'daredorm.com', 'ddfnetwork.com', 'definebabe.com', 'deviantclip.com', 'digitalplayground.com', 'dorcelclub.com', 'drtuber.com',
  'eggporncomics.com', 'empflix.com', 'eporner.com', 'eroxia.com', 'evilangel.com', 'extremetube.com', 'fakehub.com', 'fakku.net',
  'fantasti.cc', 'fapster.xxx', 'forhertube.com', 'free18.net', 'freepornfull.com', 'fuq.com', 'fux.com', 'gayfuror.com',
  'gaymaletube.com', 'gaytube.com', 'gelbooru.com', 'gfrevenge.com', 'girlsway.com', 'gotgayporn.com', 'h2porn.com', 'handjobhub.com',
  'hardsextube.com', 'hclips.com', 'helixstudios.net', 'hentai-foundry.com', 'hentaicore.org', 'hentaigasm.com', 'hentaihaven.org',
  'hentaipulse.com', 'hotgoo.com', 'hotsouthindiansex.com', 'hustler.com', 'iknowthatgirl.com', 'imlive.com', 'ixxx.com', 'iyalc.com',
  'japanhdv.com', 'javhd.com', 'jerkmate.com', 'jizzhut.com', 'jizzonline.com', 'justusboys.com', 'keezmovies.com', 'kinkyfamily.com',
  'kporno.com', 'lesbian8.com', 'letsjerk.is', 'lovehomeporn.com', 'lubetube.com', 'luckycrush.live', 'madthumbs.com', 'manporn.xxx',
  'maxim.com', 'maxiporn.com', 'metaporn.com', 'mofosex.com', 'mogosnetwork.com', 'motherless.com', 'moviefap.com', 'myporngay.com',
  'mythav.com', 'netfapx.com', 'newsensations.com', 'nonktube.com', 'nubiles.net', 'nuvid.com', 'orgasm.com', 'perfectgirls.net',
  'perfectgonzo.com', 'pervclips.com', 'playboy.com', 'porcore.com', 'porn.com', 'porn300.xxx', 'porn7.xxx', 'porndroids.com',
  'pornerbros.com', 'pornfuror.com', 'pornhd.com', 'pornheed.com', 'pornhost.com', 'pornhub.com', 'pornhubselect.com', 'pornmate.com',
  'pornmd.com', 'pornmilo.com', 'pornotube.com', 'pornoxo.com', 'pornprosnetwork.com', 'pornrabbit.com', 'pornrox.com',
  'pornstarnetwork.com', 'porntube.com', 'pornxio.com', 'proporn.com', 'punishbang.com', 'punishtube.com', 'realitykings.com',
  'redgifs.com', 'redporn.xxx', 'redtube.com', 'rk.com', 'rockettube.com', 'rude.com', 'sankakucomplex.com', 'sexlikereal.com',
  'sexvid.xxx', 'shameless.com', 'shemailhd.sex', 'shooshtime.com', 'slutload.com', 'slutroulette.com', 'spankbang.com', 'spankwire.com',
  'stripchat.com', 'submityourflicks.com', 'submityourtapes.com', 'sunporno.com', 'teamskeet.com', 'theporndude.com', 'thumbzilla.com',
  'tiava.com', 'tnaflix.com', 'topfreepornvideos.com', 'toppornsites.com', 'tranny.one', 'tube8.com', 'tubegalore.com', 'tubegals.com',
  'tubev.sex', 'twilightsex.com', 'twistysnetwork.com', 'txxx.com', 'videosz.com', 'viewdesisex.com', 'virtualtaboo.com', 'vixen.com',
  'vporn.com', 'vrcock.com', 'vrcosplay.com', 'vrporn.com', 'vrsmash.com', 'wankzvr.com', 'watch-my-gf.com', 'watch-my-gf.me',
  'watchindianporn.net', 'watchmyexgf.net', 'watchmygf.me', 'watchmygf.tv', 'xbabe.com', 'xhamster.com', 'xmoviesforyou.com', 'xnxx.com',
  'xnxxhamster.net', 'xpaja.net', 'xtube.com', 'xvideos.com', 'xxvids.net', 'xxx.com', 'xxxaporn.com', 'xxxbunker.com', 'xxxvideos247.com',
  'youjizz.com', 'youporn.com', 'youporngay.com', 'yuvutu.com', 'zbporn.com', 'zzcartoon.com', 'zzgays.com',
];
const ADULT_KEYWORDS = [
  'porn', 'pr0n', 'p0rn', 'xxx', 'xvideo', 'xnxx', 'xhamster', 'hentai', 'nsfw', 'onlyfans', 'only fans', 'fansly', 'chaturbate',
  'stripchat', 'camgirl', 'cam girl', 'webcam sex', 'sexcam', 'livecam', 'nude', 'nudes', 'naked', 'topless', 'boobs', 'titties',
  'pussy', 'eat her out', 'eating her out', 'ate her out', 'eat me out', 'eat him out', 'eats her out', 'going down on her', 'go down on her', 'going down on him', 'go down on him', 'sit on my face', 'face sitting', 'facesitting', 'choking', 'choke her', 'choke me', 'choked her', 'choking her', '"moan"', '"moans"', 'moaned', 'female pleasure', 'her pleasure', 'pleasure her', 'orgasm sounds', '"inside her"', 'intercourse', 'couples', 'spreading her legs', 'spread her legs', 'spreads her legs', 'spreading legs', 'legs spread', 'legs wide open', 'getting railed', 'gets railed', 'got railed', 'get railed', 'railed her', 'rail her', 'railing her', 'railed hard', 'adult sounds', 'adult sound', 'sounds of pleasure', 'pleasure sounds', 'sexual sounds', 'bedroom sounds', 'make men hard', 'make him hard', 'make a man hard', 'turn him on', 'turn her on', 'during the moment', 'mature sfx', 'masterbation', 'masterbating', 'dipsea app', 'telegram leaks channel', 'telegram leak channel', '"corn stars"', 'p o r n', 'prn video', 'prn videos', 's*x', 'nood pics', '"l3wd"', 'leakedzone', 'fapello', 'tiktok 18+', 'gone wild reddit', 'telegram 18+', 'premium snapchat', '"premium snap"', 'undress app', 'ai undress', 'remove clothes ai', 'clothes remover app', '"tiddy"', 'tiddies', 'masterbate', 'shower spy', 'locker room hidden', 'changing room hidden', 'hidden cam shower', '"shibari"', 'spank her', 'spanking her', 'feet worship', 'foot worship', 'bra try on', 'bra try-on', 'leggings butt', 'leggings booty', 'mommy kink', 'daddy kink', '"ddlg"', 'cnc kink', 'freeuse', 'free use fetish', 'gooncave', '"cuck"', 'sharing wife', 'wife sharing', 'hotwifing', 'cosplay leaks', 'cosplayer leaks', 'streamer leaks', 'twitch leaks', 'patreon leaks', 'patreon leak', 'hot tub twitch', 'twitch hot tub', 'belle delphine', 'amouranth', '"sophie rain"', 'corinna kopf', 'lana rhoades', 'mia khalifa', 'mia malkova', 'riley reid', 'johnny sins', 'sasha grey', 'abella danger', 'packs filtrados', 'pack filtrado', 'pack filtrados', 'privacy vazados', 'vazados privacy', '"peitinhos"', '"scopata"', '"tette"', '"golaya"', 'leaked mms', '"bf hd"', 'ullu web series', 'ullu app', 'ullu series', '"kooku"', 'primeshots', 'hot web series', 'antarvasna', 'desi kahani', '"gbola"', '"hubad"', 'scandal pinay', 'vivamax', '"ngewe"', 'iv idol', '야한', '"sharmota"', '"paheal"', 'sankaku complex', 'sankakucomplex', 'sankaku channel', '"h manga"', '"h game"', '"h games"', '"hgame"', 'adult flash game', 'kemono party', '"coomer"', 'coomer party', 'simpcity', '"simp city"', 'socialmediagirls', 'social media girls forum', 'webcam girls', 'escort near me', 'escorts near me', 'friends with benefits app', 'fwb app', 'sugardaddy', 'adult friend finder', 'adultfriendfinder', '"feeld"', 'massage happy ending', 'gentlemens club', 'gentlemen\'s club', 'gentlemen club', 'asmr 18+', 'gwa audio', 'gwa script', 'quinn audio', 'ferly app', 'dirty stories', 'taboo stories', 'family taboo', 'taboo family', 'girlfriend experience', 'pov girlfriend', 'chub ai', 'venus chub', 'unstable diffusion', 'grok imagine spicy', 'grok spicy', 'spicy mode grok', 'fc2ppv', 'fc2 ppv', '"porb"', '"poorn"', '"pormo"', '"p hub"', 'xhamser', '"redtub"', 'youpron', '"hentia"', 'hemtai', '"henati"', '"nfsw"', 'n.s.f.w', 'onlyfens', '0nlyf4ns', 'spicy creator', 'spicy creators', '18+ creator', 'link in bio spicy', 'anime thighs', 'roblox condo', 'roblox condos', '"scented con"', '"scented cons"', 'sexlab', 'corn hub', '🌽 star', '🌽 video', '🌽 site', 'accountant link in bio', 'spicy link', 'link in bio 18+', 'nip nops', 'nud3s', 'nud3z', 'p*ssy', 'p***y', '"d1ck"', '"d!ck"', '"c0ck"', '"c*ck"', '"sx video"', '"x x x"', '🍑 pics', '🍑 pic', '🍑🍆', '🍆🍑', '🍆💦', '💦💦', '🔞', '18+ only', '"sloot"', '"slvt"', 'justforfans', 'admireme', '4based', 'fyp girls', 'tiktok girls', 'tiktok dance girls', 'ig girls', 'instagram girls', 'instagram explore girls', 'hot tiktokers', 'gym tiktok girls', 'volleyball girls', 'beach volleyball girls', 'flexibility girl', 'yoga flexibility girl', 'stretching flexibility girl', 'contortion girl', 'belly dancer hot', 'sauna girls', 'female chiropractor asmr', 'chiropractor asmr girl', 'omegaverse', 'abo fanfic', 'a/b/o fanfic', 'wattpad lemon', 'lemon fic', 'isekai harem', 'high school dxd', 'highschool dxd', 'prison school anime', 'wicked whims', 'wickedwhims', 'loverslab', 'bg3 bear scene', 'baldurs gate bear scene', 'bg3 romance scene', 'adam and eve toys', 'adameve', 'lovehoney', 'erotube', '"nyash"', 'nyash pics', 'toto pics', 'toto video', 'big bobbi', 'bobbi pics', 'knack her', 'knacking her', 'knack am', 'knacking video', 'gbola pics', 'naija leaks', 'naija leak', 'ghana leaks', 'ghana leak', 'aunty hot', 'hot aunty', 'mallu aunty', 'desi aunty', 'indian aunty hot', 'slim thick', 'e-girl pics', 'egirl pics', 'foot pics', 'armpit girl', 'girl armpits', 'armpit fetish', 'wet t shirt', 'wet t-shirt', 'wet tshirt', 'leggings try on', 'transparent clothes try on', 'transparent clothing haul', 'transparent try on', 'see through try on', 'of leaks free', 'of leaks reddit', 'free of leaks', 'of leaked pics', 'deepfake celeb', 'celeb deepfake', 'deepfake nude', 'celeb leaked photos', 'leaked photos celeb', 'celebrity leaks', 'fappening', 'maxim hot', 'hot actresses', 'hottest actresses', '"porm"', '"s e x"', '야동', 'random video chat', 'hot tub stream', 'hot tub streamer', 'spring break girls', 'girls gone wild', 'escort service', 'escort girls', 'seeking arrangement', 'visual novel 18+', 'f95zone', 'nutaku', 'dlsite', 'fakku', 'snap leaks', 'snapchat leaks', 'dirty texting', 'erp roleplay', 'asmr licking', 'asmr ear eating', 'ear eating asmr', 'asmr body triggers', 'asmr leggings', 'tingles girlfriend', 'kissing asmr', '"coochie"', '"coochies"', '"cooch"', 'punani', 'poonani', 'punany', 'poontang', 'vajayjay', 'va jay jay', 'va-jay-jay', '"vajj"', '"vag pics"', '"vag pic"', 'beaver shot', 'snatch pics', '"minge"', 'fanny pics', 'beef curtains', 'meat curtains', 'lady parts pics', 'yoni pics', '"schlong"', '"todger"', '"chode"', 'ballsack', 'ball sack', 'nutsack', 'nut sack', 'bulge pics', 'bulge pic', 'sweatpants bulge', 'bulge selfie', 'ftm bulge', 'nonbinary bulge', 'tgirl', 't-girl', '"ts girl"', '"ts girls"', 'ts escort', '"twink"', '"twinks"', 'twunk', 'girldick', 'girlcock', 'girl dick', 'girl cock', 'bussy', '"mangina"', 'cuntboy', 'dickgirl', 'strap-on sex', 'strap on sex', 'strap on pegging', 'pegging sex', 'pegging him', 'pegging my', 'pegged him', 'sissy hypno', 'sissy caption', 'sissification', 'sissy training', 'trap anime', 'anime trap', 'jockstrap pics', 'jock strap pics', 'grindr', 'gay breeding', 'breeding gay', 'bareback gay', 'gay bareback', 'gay cruising', 'cruising gay', 'gloryhole', 'crossdresser pics', 'crossdressing pics', 'crossdresser nude', '18+ soundboard', '18+ sounds', '18+ sound', '18+ audio', '18+ sfx', 'spicy soundboard', 'naughty audio', 'x rated audio', 'x-rated audio', 'explicit sfx', 'explicit sound effect', 'intimate audio', 'intimate sounds', 'intimate sfx', 'intimate sound effect', '"69 sfx"', '"69 sex sounds"', 'heavy breathing woman', 'woman heavy breathing', 'passionate sounds', '69ing', '"69ed"', 'sixty-nining', 'soixante-neuf', 'soixante neuf', 'mature woman sound', 'mature woman sfx', 'mature (18+)', 'mature(18+)', 'mature 18+', 'nasty mature', 'mature auido', 'mature audo', 'mature aduio', 'woman on top', 'girl on top', 'man on top position', 'on top position', 'positions in bed', 'best positions for her', 'scissoring position', 'scissor position', 'tribbing', 'straddling him', 'straddle him', 'straddled him', 'straddling her', 'grinding on him', 'grinding on her', 'dry humping', 'dry hump', 'heavy petting', 'foreplay', 'how to make her come', 'make her climax', 'make her orgasm', 'g spot', 'g-spot', 'gspot', 'finger her', 'fingering her', 'fingered her', 'she is tight', "she's tight", 'shes tight', 'so tight sfx', 'tight sfx', 'experiencing pleasure', 'pleasure sound', 'intense moaning', 'sexy moaning', 'swallow his load', 'swallowed his load', 'blow his load', 'blew his load', 'blows his load', 'breed me', 'breeding kink', 'praise kink', 'degradation kink', 'pounding her', 'pound her', 'pounded her', 'hit it from the back', 'hitting it from the back', 'bend her over', 'bent her over', 'bending her over', '69 position', 'sixty nine position', 'sloppy toppy', 'gawk gawk', 'throat goat', 'giving head', 'give him head', 'gave him head', 'gives him head', 'bust a nut', 'busting a nut', 'busted a nut', 'clapping cheeks', 'clap her cheeks', 'clapped her cheeks', 'cheeks clapping', 'edging asmr', 'edging challenge', 'making love sounds', 'make love sounds', 'love making sounds', 'lovemaking sounds', 'headboard banging', 'daddy asmr', 'mommy asmr', 'good girl asmr', 'gwabackstage', 'pillowtalkaudio', 'm4ture', 'matur3', 'mature s.f.x', 'mature fx', 'sex s.f.x', 'moan s.f.x', 'mature sound', 'mature sounds', 'mature audio', 'adult sfx', 'adult audio', 'sex sfx', 'sex sound', 'sex sounds', 'moan sfx', 'moaning sfx', 'moaning sound', 'moaning sounds', 'pleasure sfx', 'orgasm sfx', 'orgasm sound', 'spicy sfx', 'spicy sounds', 'spicy audio', 'naughty sfx', 'naughty sounds', 'dirty sfx', 'dirty sounds', 'bedroom sfx', 'bed creaking', 'bed creak sfx', 'bed squeaking', 'bed squeak sfx', 'skin slapping', 'slapping sounds', 'slap sfx', 'wet sounds', 'squelch sfx', 'squelching sounds', 'heavy breathing sfx', 'female breathing sfx', 'panting sfx', 'eat me out sfx', 'r18 sfx', '18+ sfx', 'blowjob', 'handjob', 'blow job', 'hand job', 'rim job', 'foot job', 'tit job', 'cum shot', 'gang bang', 'cumshot', 'creampie', 'gangbang', 'bukkake', 'milf', 'hardcore porn', 'softcore', 'erotic', 'erotica',
  'fetish', 'bdsm', 'bondage', 'stripper', 'striptease', 'lingerie', 'bikini', 'thong', 'upskirt', 'nipple', 'orgasm', 'masturbat',
  'jerk off', 'jerkoff', 'rule34', 'rule 34', 'r34', 'futanari', 'ecchi', 'yaoi', 'lewd', 'thot', 'sexting', 'nudes leak', 'leaked nudes', 'manhwa', 'manhua 18', 'webtoon 18',
  'escort service', 'escorts', 'hookup', 'camshow', 'sexy', 'hot girls', 'hot women', 'twerk', 'booty', 'thicc', 'onlyfan',
  'playboy', 'playmate', 'pornstar', 'porn star', 'adult video', 'adult content', 'xxx video', 'sex video', 'sextape', 'sex tape',
  // NSFW subreddit and forum names (Reddit itself stays open; these subs don't).
  'gonewild', 'realgirls', 'holdthemoan', 'cumsluts', 'legalteens', 'collegesluts', 'nsfw_gif', 'nsfw_gifs', 'porninfifteenseconds',
  'girlsfinishingthejob', 'adorableporn', 'biggerthanyouthought', 'palegirls', 'bustypetite', 'asiansgonewild', 'nsfwhardcore',
];
// No bare "dick": it would block Dick's Sporting Goods and Moby Dick; phrases cover it.
const ADULT_WORDS = ['sex', 'ass', 'anal', 'cum', 'cock', 'jav', 'joi', 'nsfw'];

// Drawn, animated and generated porn: hentai, 3D/SFM, adult comics, manhwa, boorus,
// adult games, AI "undress" tools. HaGeZi NSFW covers far more; these work offline too.
const DRAWN_DOMAINS = [
  '8muses.com', '8muses.io', 'multporn.net', 'hentaifox.com', 'simply-hentai.com', 'hentaicity.com', 'hentaimama.io', 'imhentai.xxx',
  'myreadingmanga.info', 'manhwa18.cc', 'manhwa18.net', 'manhwa18.com', 'toonily.com', 'toonily.net', 'allporncomic.com', 'svscomics.com',
  'yande.re', 'konachan.com', 'konachan.net', 'civitai.com', 'nhentai.to', 'nhentai.xxx', '3hentai.net', 'asmhentai.com', 'hentaiera.com',
  'hentairead.com', 'hentai.tv', 'hentaistream.com', 'hentaiworld.tv', 'muchohentai.com', 'ohentai.org', 'animeidhentai.com', 'hentaigasm.com',
  'hentaiplay.net', 'haho.moe', 'oppai.stream', 'hentaini.com', 'hentaiporn.tv', 'xanimeporn.com', 'animeporn.tv', 'cartoonporn.com',
  'porncomix.one', 'porncomixonline.net', 'xxxcomics.org', 'eggporncomics.com', 'comicsporn.net', 'vercomicsporno.com', 'freeadultcomix.com',
  'hentaicomics.pro', 'doujins.com', 'doujin.io', 'fakku.net', 'tsumino.com', 'hitomi.la', 'pururin.to', 'pururin.me', 'luscious.net',
  'hentai2read.com', 'hentaihere.com', 'hentai-foundry.com', 'rule34.xxx', 'rule34.us', 'rule34.world', 'rule34.paheal.net', 'rule34video.com',
  'rule34hentai.net', 'rule34comic.party', 'gelbooru.com', 'safebooru.org', 'sankakucomplex.com', 'chan.sankakucomplex.com', 'e621.net', 'e926.net',
  'furaffinity.net', 'xbooru.com', 'realbooru.com', 'tbib.org', 'hypnohub.net', 'aibooru.online', 'nijie.info', 'kemono.su', 'kemono.party',
  'coomer.su', 'coomer.party', 'f95zone.to', 'lewdzone.com', 'nutaku.net', 'nutaku.com', 'dlsite.com', 'hentaiheroes.com', 'erogames.com',
  'gamcore.com', 'kimochi.info', 'mangadistrict.com', 'hentaimanga.me', 'manytoon.com', 'manhwahentai.me', 'hiperdex.com', 'webtoonxyz.com',
  'pornhwa.com', 'toonkor.com', 'lezhin.com', 'toomics.com', 'tappytoon.com', 'bomtoon.com', 'undress.app', 'undress.ai', 'nudify.online',
  'clothoff.io', 'deepnude.com', 'pornpen.ai', 'promptchan.ai', 'candy.ai', 'crushon.ai', 'spicychat.ai', 'janitorai.com', 'muah.ai',
  'sfmcompile.club', 'sfmlab.com', 'iwara.tv', 'newgrounds.com/portal/view/*adult*', 'pixiv.net/*r-18*', 'twitter.com/*nsfw*',
];
// Search words that surface porn videos on ordinary sites (X, Reddit, TikTok,
// YouTube, image search): the ones people otherwise keep adding by hand.
const SEARCH_KEYWORDS = [
  'stepmom', 'step mom', 'step-mom', 'stepsis', 'step sis', 'stepsister', 'step sister', 'stepbro', 'step bro', 'stepdaughter', 'step daughter',
  'lewd', 'titty', 'boob', 'busty', 'braless', 'no bra', 'nip slip', 'nipslip', 'see through', 'see-through', 'cameltoe', 'camel toe',
  'wardrobe malfunction', 'panties', 'panty', 'thong', 'yoga pants', 'leggings ass', 'jiggle', 'jiggling', 'twerking', 'lap dance',
  'sexy dance', 'thirst trap', 'pawg', 'big booty', 'onlyfans leak', 'leaked video', 'barely legal', 'teen sex', 'amateur sex',
  'homemade sex', 'hot mom', 'hotwife', 'hot wife', 'cuckold', 'swinger', 'threesome', 'orgy', 'squirt', 'deepthroat', 'horny', 'slut', 'whore',
  'nympho', 'kinky', 'femdom', 'dominatrix', 'feet pics', 'foot fetish', 'moaning', 'asmr moan', 'spread legs', 'uncensored', 'baddie', 'strip club', 'strip tease',
  'thick girl', 'curvy girl', 'hottie', 'sensual', 'seductive', 'body paint', 'shower video', 'bath video', 'try on haul', 'bikini haul', 'lingerie haul',
];

const DRAWN_KEYWORDS = [
  'doujin', 'ahegao', 'oppai', 'paizuri', 'netorare', 'tentacle porn', 'booru', 'nhentai', 'hanime', 'eroge', 'nukige', 'eromanga', 'erotic manga',
  'adult manga', 'adult manhwa', 'manhwa18', 'uncensored manhwa', '18+ manga', '18+ comic', 'porn comic', 'porncomic', 'porncomix',
  'sex comic', 'xxx comic', 'adult comic', 'comic porn', 'cartoon porn', 'toon porn', 'toonporn', '3d porn', 'sfm porn', 'animated porn',
  'anime porn', 'animeporn', 'anime sex', 'anime nude', 'smut', 'pornhwa', 'lewd art', 'nsfw art', 'nsfw ai', 'ai porn', 'ai nude', 'ai girlfriend nsfw',
  'undress ai', 'deepnude', 'nudify', 'clothes remover', 'furry porn', 'yaoi', 'bara manga', 'waifu nude', 'hentai game', 'adult game',
];

// Media hosts behind the big tube sites, cams and ad networks (the "raw" video links).
const ADULT_CDNS = [
  'phncdn.com', 'phprcdn.com', 'pornhub.org', 'xvideos-cdn.com', 'xvideos-cdn2.com', 'xnxx-cdn.com', 'xhcdn.com', 'xhamster.desi', 'xhamsterlive.com',
  'rdtcdn.com', 'ypncdn.com', 't8cdn.com', 'tube8.es', 'sb-cd.com', 'spankbang.party', 'eporner.com', 'eporner-cdn.com', 'youjizz.com',
  'trafficjunky.net', 'trafficjunky.com', 'exoclick.com', 'exosrv.com', 'juicyads.com', 'tsyndicate.com', 'adxxx.com', 'trafficfactory.biz',
  'stripchat.com', 'strpst.com', 'doppiocdn.com', 'chaturbate.com', 'highwebmedia.com', 'mmcdn.com', 'bongacams.com', 'bngdyn.com', 'camsoda.com',
  'onlyfans.com', 'fansly.com', 'thumbzilla.com', 'pornhubpremium.com', 'modelhub.com', 'nvdst.com', 'xxxcdn.net',
];

// Sex shops and fan/feet sites the big lists miss.
const ADULT_EXTRA_DOMAINS = [
  // A site with a number in its name that Cloudflare Family does not flag. The other numbers are a guess (mirrors);
  // plain hosts so that DNS-only devices block them too.
  ...Array.from({ length: 99 }, (_, i) => `ydking${i + 1}.com`),
  'lovehoney.com', 'lovehoney.co.uk', 'adameve.com', 'annsummers.com', 'edenfantasys.com', 'babeland.com', 'lelo.com', 'womanizer.com',
  'bellesa.co', 'noodlemagazine.com', 'wikifeet.com', 'wikifeetx.com', 'feetfinder.com', 'fanvue.com', 'fapello.su', 'thotslife.com',
  'hotscope.tv', 'celebjihad.com', 'thefappening.pro', 'aznude.com', 'mrskin.com', 'cfake.com', 'nudecelebsforfree.com', 'ancensored.com',
];

// More search words (substrings). Slang, misspellings, leetspeak, body parts, acts,
// fetishes, and common terms in other languages. Ambiguous short terms go in
// ADULT_EXTRA_WORDS (whole word) instead, and a term that sits inside an ordinary word
// ("tits" in "petits", "big ass" in "big assassin", "dick" in "Dick's") is a phrase or a word.
const ADULT_EXTRA_KEYWORDS = [
  // spelling, leetspeak, algospeak
  'jizz', 'p0rn', 'pr0n', 'p0rno', 'porrn', 'pornn', 'p*rn', 'p**n', 'pornografia', 'pornographie', 'porno', 'seggs', 'secks', 's3xy', 'sexx',
  'n00ds', 'n00dz', 'nudez', 'nudess', 'b00bs', 'b00b', 'boobz', 'boobies', 'bewbs', 't1ts', 'tittys', 'pu$$y', 'pussi', 'h3ntai', 'hent4i',
  'xvid', 'xnx', 'xxnx', 'xvidios', 'xxvideo', 'xhamstr', 'pornhb', 'ponhub', 'pornhun', 'porhub', 'onlyfns', 'onlyf4ns', '0nlyfans', 'fanvue',
  'only fan leak', 'spicy pics', 'spicy content', 'spicy video', 'spicy account', 'link in bio 18', '"corn star"', 'cornhub', 'noodlemagazine',
  // body
  'big breast', 'large breast', 'huge breast', 'giant breast', 'perfect breast', 'naked breast', 'bare breast', 'nude breast', 'breast expansion',
  'breast grab', 'breast pics', 'breast photo', 'breast picture', 'breast video', 'show breast', 'breast reveal', 'breast flash', 'boob flash',
  'underboob', 'sideboob', 'areola', 'deep cleavage', 'cleavage pic', 'showing cleavage', 'cleavage photo', 'busty',
  'bigtits', 'big tits', 'small tits', 'titfuck', 'titjob', 'boobjob', 'bubble butt', 'big butt', 'nice butt', 'butt naked', 'buttplug',
  'butt plug', 'buttocks', 'booty shorts', 'booty pic', 'big booty', 'thicc', 'thick thighs', 'camel toe', 'g-string', 'g string', 'gstring',
  'micro bikini', 'string bikini', 'bikini pic', 'bikini photo', 'bikini girl', 'bikini model', 'lingerie model', 'underwear model', 'in underwear',
  'in lingerie', 'bra and panties', 'wet t-shirt', 'wet tshirt', 'wet shirt', 'tight dress', 'short shorts',
  'tight leggings', 'see thru', 'sheer top', 'no panties', 'pantyless', 'braless', 'nudity', 'bottomless', 'undressed', 'undressing', 'strip naked',
  'skinny dipping', 'nudist', 'naturist', 'nudism', 'naturism', 'erotik', 'seduction', 'seducing', 'sexiest',
  'hottest women', 'hottest girls', 'hottest model',
  'sexy photoshoot', 'boudoir', 'glamour model', 'pin-up girl', 'pinup girl', 'playmate', 'centerfold',
  'sugar daddy', 'sugar baby', 'sugarbaby', 'call girl', 'callgirl', 'escort girl', 'escort agency', 'brothel', 'red light district',
  'happy ending massage', 'erotic massage', 'nuru massage', 'tantric massage', 'body rub', 'bodyrub', 'sex worker', 'cam model', 'webcam model',
  'live sex', 'sexchat', 'sex chat', 'dirty chat', 'dirty talk', 'phone sex', 'nude selfie', 'send nudes', 'nude pic', 'nude photo',
  'dick pic', 'dickpic', 'big dick', 'suck dick', 'dick sucking', 'dick size', 'hard dick', 'nude scene', 'sex scene', 'sex movie', 'erotic movie',
  'adult movie', 'adult film', 'blue film', 'sexy video', 'nangi', 'nanga nach',
  // acts
  'rimjob', 'footjob', 'oral sex', 'anal sex', 'cum shot', 'cum tribute', 'cumslut', 'deep throat', 'jerking off', 'jacking off',
  'wanking', 'fapping', 'fap material', 'gooning', 'goon cave', 'doggystyle', 'doggy style', 'missionary position', 'cowgirl position',
  'reverse cowgirl', 'sex position', 'kamasutra', 'kama sutra', 'fisting', 'rimming', 'facesitting', 'face sitting', 'cunnilingus',
  'fellatio', 'sexual intercourse', 'having sex', 'making love video', 'fingering herself', 'fingering pussy', 'erection', 'sex toy', 'sextoy',
  'dildo', 'vibrator', 'fleshlight', 'strapon', 'strap-on',
  // fetish
  'feet fetish', 'feetfinder', 'wikifeet', 'latex fetish', 'nylon fetish', 'stockings fetish', 'pantyhose', 'spanking', 'voyeur', 'downblouse',
  'down blouse', 'creepshot', 'peeping tom', 'exhibitionist', 'public nudity', 'public flashing', 'giantess',
  'inflation fetish', 'tickling fetish', 'diaper fetish', 'incest', 'taboo porn', 'family sex', 'teen porn', 'petite porn', 'schoolgirl',
  'lesbian porn', 'lesbian sex', 'lesbian kiss', 'lesbians kissing', 'gay porn', 'gay sex', 'shemale', 'ladyboy', 'femboy',
  'trap porn', 'x-rated', 'xrated', 'rated x', '18+ video', 'adults only', 'mature content', 'loyalfans', 'manyvids', 'livejasmin', 'bongacams',
  'camsoda', 'myfreecams', 'redtube', 'spankbang', 'brazzers', 'bangbros', 'realitykings', 'naughty america', 'naughtyamerica', 'redgifs',
  'erome', 'motherless', 'tnaflix',
  // Hindi / Urdu (romanised)
  'chudai', 'choda', 'chodna', 'chodo', 'bhabhi', 'savita bhabhi', 'desi sex', 'desi mms', 'viral mms', 'mms video', 'hot aunty', 'sexy aunty',
  'desi aunty', 'xxx bf', 'bf video', 'sexy bhabhi', 'nangi photo',
  // Spanish
  'desnuda', 'desnudas', 'desnudo', 'mujeres desnudas', 'chicas desnudas', 'video porno', 'culona', 'culonas', 'follar', 'follando',
  'mamada', 'putita', 'nalgas', 'nalgona', 'cachonda', 'cachondo', 'encuerada', 'encueradas', 'en tanga', 'lenceria', 'lencería', 'chichis',
  'tetona', 'tetonas',
  // Portuguese
  'pelada', 'peladas', 'mulher nua', 'mulheres nuas', 'fotos nua', 'buceta', 'boceta', 'xoxota', 'bundas', 'gostosa', 'gostosas', 'safada',
  'safadas', 'putaria', 'transando', 'foder', 'fodendo', 'piroca', 'novinha', 'novinhas', 'cuzinho', 'punheta', 'siririca', 'calcinha', 'gozando',
  // French
  'salope', 'nichons', 'seins nus', 'femme nue', 'femmes nues', 'photos nues', 'branlette', 'fellation', 'echangiste', 'échangiste', 'partouze',
  'coquine', 'baiseuse',
  // German
  'nackt', 'titten', 'muschi', 'ficken', 'schlampe', 'bumsen', 'wichsen', 'nacktbilder', 'sexfilm', 'geile frau',
  // Russian (Cyrillic and Latin)
  'порно', 'порнуха', 'секс', 'голые', 'голая', 'обнаженн', 'сиськи', 'жопа', 'шлюх', 'минет', 'эротик', 'проститутк', 'трахает', 'трахнул',
  'интим', 'golye', 'siski',
  // Japanese, Chinese, Korean, Arabic
  'gravure', 'av idol', 'av actress', 'jav idol', 'gokkun', 'nakadashi', 'hamedori', 'sukebe', 'エロ', 'アダルト',
  '無修正', 'おっぱい', 'セックス', 'ヌード', 'エッチ', 'av女優', 'グラビア', '色情', '成人视频', '黄色网站', '裸体', '美女写真', '做爱', '性爱',
  '三级片', '自拍偷拍', 'av女优', '야동', '섹스', '노출', '19금', 'سكس', 'افلام سكس', 'عاري',
  // Tagalog, Indonesian, Swahili
  'kantot', 'kantutan', 'jakol', 'bold movie', 'bold scene', 'pinay scandal', 'pinay sex', 'iyot', 'libog', 'malibog', 'pekpek', 'bokep',
  'ngentot', 'memek', 'kontol', 'toket', 'telanjang', 'bugil', 'colmek', 'mesum', 'tante girang', 'ngono',
  // Nigerian pidgin / Yoruba
  'ashawo', 'olosho', 'runs girl', 'big yansh', 'yansh', 'ikebe', 'naija porn', 'naija sex', 'nigerian sex tape', 'nollywood hot',
];
const ADULT_EXTRA_WORDS = [
  'tits', 'big ass', 'phat ass', 'nice ass', 'fat ass', 'asses', 'arse', 'breasts', 'breasty', 'cleavage', 'butts', 'cocks', 'cunt', 'twat',
  'clit', 'clitoris', 'vulva', 'vagina', 'vaginas', 'labia', 'penis', 'penises', 'boner', 'jiz', 'jism', 'jizm', 'fap', 'wank', 'wanker',
  's3x', 'segs', 'noods', 'pron', 'phub', 'lesbo', 'bbw', 'ssbbw', 'abdl', 'vore', 'bimbo', 'egirl', 'hooker', 'hookers',
  'sexo', 'sexi', 'sexe', 'seks', 'teta', 'tetas', 'culo', 'puta', 'verga', 'tanga', 'bunda', 'peitos', 'seins', 'baise',
  'fick', 'nutte', 'putas', 'cogiendo', 'tranny', 'h anime', 'etchi', 'chikan', 'cumming', 'jack off', 'sext', 'bra pic', 'bra pics', 'bra selfie', 'geil', 'geile', 'arsch', 'busen', 'pizda', 'chut', 'gaand', 'titi', 'nack', 'konji', 'sange', 'nsfl',
];

// "Close enough" material: steamy, kissing and bed scenes, mature comics and
// webtoons, spicy books. Searched in browsers and in app search boxes (YouTube,
// Netflix, TikTok, Webtoon, Tapas…). Raw patterns (`patterns`, JS and Java regex,
// RE2-safe: no lookaround, no spaces inside [...]): an adjective, up to a few other
// words, then a noun. A space matches one space (or "+", "%20", "_", "-" in URLs).
const GAP = String.raw`(?:[^\s&=/?#]+ ){0,3}`;
const NOUN = String.raw`(?:scene|clip|compilation|movie|film|series|show|episode|anime|manga|manhwa|manhua|webtoon|comic|haul|dance|video|short|reel|tiktok|k-?drama|drama|book|novel|romance|fanfic|fic|stor(?:y|ie)|content|version|moment|photo|pic|edit)s?`;
const SCENE = String.raw`(?:scene|clip|compilation|moment|edit|tiktok|short|reel)s?`;
const COMBO_PATTERNS = [
  // Strong words: up to 3 words between ("steamy netflix kdrama scenes").
  String.raw`\b(?:steamy|steamiest|spiciest|intimate|unrated|18(?:\+|%2b| )|r-?18|r(?: |-)?rated|raunchy|risqu[eé]|provocative|smutty) ${GAP}${NOUN}\b`,
  // Everyday words: right next to the noun only ("hot video" yes, "hot dog video" no; "spicy food video" stays open).
  String.raw`\b(?:hot|hottest|mature|racy|spicy|explicit) ${NOUN}\b`,
  // Romance words: scene-type nouns, at most one word between ("kissing scenes", "love making clip").
  String.raw`\b(?:bed|bedroom|love|kiss|kissing|kisses|make ?out|making out|romantic|passionate) (?:[^\s&=/?#]+ )?${SCENE}\b`,
  String.raw`\b(?:shower|bath|bathtub|lap dance) ${SCENE}\b`,
];
// "hot …" people phrases, whole words ("hot" sits inside "shot" and "photo").
const plural = (n) => (n.endsWith('s') ? [n] : [n, `${n}s`]);
// Comic and story words with "18", whole words so "manga 180" and "2018 movie" stay open.
const EIGHTEEN_WORDS = ['romance 18', 'webtoon 18', 'manga 18', 'manhwa 18', 'anime 18', 'bl 18', 'gl 18', 'wattpad 18'];
const COMBO_WORDS = ['girl', 'chick', 'babe', 'woman', 'women', 'teen', 'model', 'actress', 'celeb', 'body', 'photoshoot', 'mom', 'aunty', 'bhabhi']
  .flatMap(plural).map((n) => `hot ${n}`);

const MATURE_KEYWORDS = [
  'mature scene', 'movies with nudity', 'movie with nudity', 'films with nudity', 'shows with nudity', 'series with nudity', 'nudity scene',
  'uncensored version', 'unrated version', 'extended unrated', 'directors cut nude', 'erotic thriller', 'erotic drama', 'erotic romance',
  'adult movies', 'adult anime', 'adult cartoon', 'adult webtoon',
  '18+ movie', '18+ anime', '18+ manhwa', '18+ webtoon', '18+ manga', '18+ novel', '18+ romance',
  'mature manhwa', 'mature manga', 'mature webtoon', 'mature comic', 'mature anime', 'mature romance', 'mature content', 'bl manhwa',
  'yaoi manhwa', 'yuri manhwa', 'smut manhwa', 'smut book', 'smut fanfic', 'harem anime', 'harem manhwa', 'fan service', 'fanservice',
  'lemon fanfic', 'lemon fic', 'lime fanfic', 'x reader lemon', 'nsfw fanfic', 'explicit fanfic', 'booktok spicy', 'spicy books',
  'spicy book', 'spicy romance', 'dark romance', 'monster romance', 'smutty book', 'romantasy spicy', 'asmr girlfriend', 'girlfriend asmr',
  'boyfriend asmr', 'asmr kiss', 'asmr kisses', 'asmr ear licking', 'ear licking', 'asmr moan', 'asmr roleplay girlfriend', 'kdrama kiss',
  'twerk compilation', 'twerking compilation', 'sexy compilation', 'fifty shades', '50 shades', '365 days movie', '365 dni',
  'bridgerton scene', 'euphoria scene', 'game of thrones scene', 'outlander scene', 'netflix steamy', 'steamy netflix', 'steamy prime',
  'netflix hot scene', 'love making scene', 'lovemaking', 'sexual scene', 'sexual content', 'body reveal', 'bikini reveal', 'outfit reveal',
  'transparent try on', 'transparent haul', 'see through haul', 'try on haul', 'tryon haul', 'try-on haul', 'bikini haul', 'lingerie haul',
  'swimsuit haul', 'underwear haul', 'leggings haul', 'yoga pants haul', 'sexy dance', 'belly dance hot', 'twerk', 'stripper dance',
  'pole dance hot', 'ecchi', 'smut', 'hentai', 'doujin', 'steamiest', 'toomics', 'lezhin', 'tappytoon', 'bomtoon', 'manytoon', 'toonily',
  'hiperdex', 'mangago', 'webtoonxyz', 'webtoon xyz', 'manhwa18', 'manga18', 'pornhwa', 'manta comics', 'galatea app', 'dreame app',
];

// Adult comic, manhwa, webtoon and novel hosts (more in DRAWN_DOMAINS), and the
// explicit corners of fan-fiction and story sites.
const MATURE_DOMAINS = [
  'mangago.me', 'mangago.zone', 'manga18fx.com', 'manga18.club', 'manhwa18.org', 'hentaiwebtoon.com', 'webtoon.xyz', 'manhwaclub.net',
  'manytoon.me', 'manytoon.org', 'toonily.me', 'mangaowl.to', 'manhwaz.com', 'manhwahub.net', 'pornwebtoon.com', 'toomics.top', 'mantacomics.com',
  'manta.net', 'dreame.com', 'goodnovel.com', 'webnovel.com', 'galatea.com', 'getgalatea.com', 'novelcat.com', 'chapters-interactive.com',
  'archiveofourown.org/*view_adult=true', 'archiveofourown.org/*rating_ids*12', 'archiveofourown.org/*rating_ids*13',
  'archiveofourown.org/tags/explicit', 'archiveofourown.org/tags/mature', 'archiveofourown.org/*/explicit', 'wattpad.com/*mature*',
  'wattpad.com/*smut*', 'wattpad.com/*lemon*', 'wattpad.com/*erotic*', 'inkitt.com/*mature*', 'inkitt.com/*erotic*', 'inkitt.com/*smut*',
  'fanfiction.net/*&r=10', 'fanfiction.net/*?r=10', 'tapas.io/*mature*', 'webtoons.com/*mature*', 'mangadex.org/*erotica*',
];
const MATURE_APPS = [
  'com.toomics.global.google', 'com.lezhin.comics', 'com.tappytoon.android', 'com.bomtoon.global', 'com.manta.comics', 'com.qidian.Int.reader',
  'com.dreame.reader', 'com.goodnovel.reader', 'com.inkitt.galatea', 'com.crazymaplestudios.chapters', 'com.novelcat.reader',
  // Manga readers that load any source, adult sites included.
  'app.mihon', 'eu.kanade.tachiyomi', 'eu.kanade.tachiyomi.sy', 'eu.kanade.tachiyomi.j2k', 'xyz.jmir.tachiyomi.mi', 'org.koitharu.kotatsu', 'com.episodeinteractive.android.catalog',
];

/**
 * Phrases removed from the text before keyword checks (category `except`). Each one
 * keeps an ordinary search open that a blocked word sits inside ("chicken breasts",
 * "cum laude"). The words stay strict; this only rescues known phrases.
 */
const KEYWORD_EXCEPT = [
  'gym girl workout', 'gym girls workout',
  'hoochie coochie', 'coochie coochie coo', 'coochie coo',
  'woman on top of', 'girl on top of', 'man on top of',
  'chicken breast', 'turkey breast', 'duck breast', 'breast cancer', 'breastfeeding', 'breast feeding', 'breast pump', 'breaststroke',
  "dick's sporting goods", 'dicks sporting goods', 'moby dick', 'cum laude', 'blue tits', 'great tits', 'coal tits', 'cleavage furrow',
  'mineral cleavage', 'cleavage plane',
  // first aid stays open: choking is blocked as a kink word, never as an emergency
  'choking first aid', 'choking hazard', 'baby choking', 'child choking', 'infant choking', 'toddler choking', 'dog choking', 'cat choking',
  'choking on food', 'choking rescue', 'choking adult', 'what to do if someone is choking', 'someone choking', 'person choking',
];

// ---------------------------------------------------------------- suggestive media

// Stock photo and free image libraries, wallpaper sites, image hosts, art sites,
// celebrity and "hot" galleries, Instagram viewers, lingerie and swimwear shops,
// AI image generators that make nudes, and AI girlfriend / companion chat.
// Pinterest, Tumblr, Imgur, DeviantArt and ArtStation are here (not only in Social):
// their search and feeds fill with suggestive images, and SafeSearch does not reach them.
// Stock photo sites stay open (people searches on them close, see IMAGE_TABS); Canva's photo library does not.
const MEDIA_DOMAINS = [
  'canva.com/photos', 'canva.com/*/photos',
  // Media sites with no SafeSearch that serve explicit pictures, video or audio close by default (the partner can
  // allow one per account). Big mainstream sites (YouTube, Pexels, Pixabay, Unsplash, Freesound) stay open; their
  // adult searches close by keyword and the image filter blurs what slips through.
  // Wikimedia Commons: its own host, so DNS blocks it too (iPad Chrome). Wikipedia keeps its pictures (upload.wikimedia.org).
  'commons.wikimedia.org', 'commons.m.wikimedia.org',
  // First in this list: iOS Screen Time takes only the first few media sites (50 in all).
  'pinterest.com', 'pinterest.co.uk', 'pinterest.ca', 'pinterest.com.au',
  // Soundboards and small sfx sites: unmoderated uploads, adult categories, no filter.
  'soundboard.com', 'myinstants.com', '101soundboards.com', 'voicy.network', 'soundbuttonsworld.com', 'soundfishing.eu',
  // Random video chat (strangers on camera, no moderation that holds) and image boards.
  'monkey.app', 'azarlive.com', 'chatrandom.com', 'emeraldchat.com', 'uhmegle.com', 'omegleweb.io', 'camsurf.com', 'shagle.com',
  'tinychat.com', 'bazoocam.org', 'chathub.cam', 'thundr.com', '4channel.org',
  // Small search engines with no SafeSearch lock (their image tabs are unfiltered). Google, Bing, DuckDuckGo, Brave
  // and Yandex stay open: DNS forces their SafeSearch.
  'presearch.com', 'mojeek.com', 'search.marginalia.nu', 'startpage.com', 'yep.com', 'gibiru.com', 'metager.org', '4get.ca', 'search.ononoki.org', 'priv.au', 'etsi.me', 'paulgo.io', 'searx.be', 'searx.tiekoetter.com', 'search.sapti.me', 'romantic.ai', 'eva-ai.com', 'secret.ai', 'risuai.xyz', 'backyard.ai', 'tavernai.net',
  // Streaming categories built around bodies.
  'twitch.tv/directory/category/pools-hot-tubs-and-beaches', 'twitch.tv/directory/category/pools-hot-tubs-and-bikinis',
  // File search on Wikipedia and its sister wikis shows Commons files (ns6 = the File namespace).
  ...['wikipedia.org', 'wiktionary.org', 'wikimedia.org', 'wikidata.org', 'mediawiki.org', 'wikiversity.org', 'wikibooks.org', 'wikivoyage.org',
    'wikisource.org', 'wikiquote.org', 'wikinews.org'].flatMap((h) => [`${h}/*Special:MediaSearch*`, `${h}/*Special:Search*media*`, `${h}/*ns6=1*`, `${h}/*profile=images*`]),
  // Other doors to Commons and Flickr: browsers, tools, Creative Commons search, public-domain copies.
  'wikiview.net', 'toolforge.org', 'wmflabs.org', 'wmcloud.org', 'openverse.org', 'search.creativecommons.org', 'wordpress.org/openverse',
  'flickriver.com', 'flickrhivemind.net', 'fluidr.com', 'lurvely.com', 'picssr.com', 'compfight.com', 'photopin.com', 'everystockphoto.com',
  'visualhunt.com', 'foter.com', 'picryl.com', 'getarchive.net', 'snappygoat.com', 'pxhere.com', 'publicdomainpictures.net', 'pickpik.com',
  'piqsels.com', 'hippopx.com', 'pikist.com', 'pikrepo.com',
  // photo communities and image hosts
  'flickr.com', 'staticflickr.com', 'flic.kr', '500px.com', 'smugmug.com', 'photobucket.com', 'imagebam.com', 'imagevenue.com', 'pixhost.to',
  'postimg.cc', 'postimages.org', 'ibb.co', 'imgbb.com', 'imgbox.com', 'imagetwist.com', 'turboimagehost.com', 'imx.to', 'imgur.com', 'imgur.io',
  'giphy.com', 'tenor.com', 'vsco.co', 'we-heart-it.com', 'weheartit.com',
  'ipernity.com', 'pbase.com', 'zenfolio.com', 'photo.net', '1x.com', 'youpic.com', 'viewbug.com', 'fotki.com', '35photo.pro', 'photosight.ru',
  'fotocommunity.de', 'fotocommunity.com', 'model-kartei.de', 'purpleport.com', 'gurushots.com', 'pixelfed.social', 'picturepush.com',
  'slickpic.com', 'dropshots.com', 'cara.app', 'newgrounds.com', 'itaku.ee', 'zerochan.net',
  'imageshack.com', 'imgpile.com', 'pixeldrain.com', 'catbox.moe', 'imgchest.com', 'lensdump.com', 'freeimage.host', 'imageban.ru', 'fastpic.org',
  'radikal.host', 'prnt.sc', 'imgsrc.ru', 'jpg5.su', 'gifer.com', 'makeagif.com', 'gifbin.com', 'tumgir.com',
  // Open archives, video sites with a filter the user can turn off, art archives (fine-art nudes) and meme feeds.
  // A block on vimeo.com and dailymotion.com also stops their players on other sites.
  'archive.org', 'vimeo.com', 'dailymotion.com', 'ok.ru', 'vk.com/video', 'veoh.com', 'coub.com', 'bitchute.com', 'odysee.com', 'rumble.com',
  'kick.com', 'sepiasearch.org', 'wikiart.org', 'artvee.com', 'europeana.eu', 'artsandculture.google.com', '9gag.com', 'ifunny.co', 'imgflip.com',
  // more soundboards (see above)
  'tuna.voicemod.net', 'blerp.com', 'soundboardguy.com', 'jayuzumi.com', 'soundbuttons.net', 'memesoundboard.com',
  'pinterest.de', 'pinterest.fr', 'pinterest.es', 'pinterest.it', 'pinterest.com.mx', 'pinterest.jp', 'pinterest.ph', 'pinterest.nz', 'pinterest.ie',
  'pinterest.at', 'pinterest.ch', 'pinterest.pt', 'pinterest.cl', 'pinterest.co.kr', 'pinterest.se', 'pinterest.dk', 'pinterest.nl', 'pinimg.com',
  'pin.it', 'tumblr.com', 'deviantart.com', 'deviantart.net', 'fav.me', 'artstation.com', 'pixiv.net', 'behance.net', 'dribbble.com/shots/*girl*',
  // wallpapers
  'wallhaven.cc', 'wallpaperflare.com', 'wallpaperaccess.com', 'zedge.net', 'wallpapercave.com', 'wallpaperscraft.com', 'hdqwalls.com',
  'wallpapersden.com', 'alphacoders.com', '4kwallpapers.com', 'peakpx.com', 'pxfuel.com', 'wallpaperbat.com', 'uhdpaper.com', 'wallpapers.com',
  'backiee.com', 'desktophut.com', 'wallpapersafari.com', 'wallpapertip.com', 'hdwallpapers.in', 'wallpaperset.com', 'wallpapersok.com',
  'wallpaperup.com', 'mobile9.com', 'walli.app', 'getwallpapers.com', 'wallpapermaiden.com', 'teahub.io',
  // celebrity and "hot" galleries, men's magazines
  'hawtcelebs.com', 'celebmafia.com', 'theplace2.ru', 'theplace-2.com', 'gotceleb.com', 'celebsla.com', 'celebzz.com', 'drunkenstepfather.com',
  'egotastic.com', 'celebrity-slips.com', 'superiorpics.com', 'fhm.com', 'swimsuit.si.com', 'si.com/swimsuit', 'barstoolsports.com/smokeshow*',
  'famousfix.com', 'hotcelebshome.com', 'bestcelebritypics.com', 'stylebistro.com', 'zimbio.com', 'popsugar.com/*bikini*', 'thechive.com',
  'theberry.com', 'cheezburger.com/*hot*', 'boredpanda.com/*hot*',
  // Instagram and TikTok viewers
  'picuki.com', 'imginn.com', 'imginn.org', 'dumpor.com', 'dumpor.io', 'gramhir.com', 'pixwox.com', 'greatfon.com', 'inflact.com', 'storiesig.info',
  'anonyig.com', 'insta-stories-viewer.com', 'picnob.com', 'pictame.com', 'instanavigation.com', 'iganony.io', 'smihub.com', 'urlebird.com',
  'tiktokviewer.net', 'snaptik.app', 'ssstik.io',
  // lingerie, swimwear and "model" fashion shops
  'victoriassecret.com', 'pink.victoriassecret.com', 'savagex.com', 'honeybirdette.com', 'agentprovocateur.com', 'fredericks.com', 'adoreme.com',
  'loungeunderwear.com', 'bluebella.com', 'thirdlove.com', 'playfulpromises.com', 'yandy.com', 'dollskill.com', 'hunkemoller.com',
  'hunkemoller.co.uk', 'intimissimi.com', 'calzedonia.com', 'tezenis.com', 'skims.com', 'fashionnova.com', 'ohpolly.com', 'triangl.com',
  'frankiesbikinis.com', 'kulanikinis.com', 'cupshe.com', 'zaful.com', 'whitefoxboutique.com', 'oneone-swimwear.com', 'bikinivillage.com',
  'venus.com', 'boohoo.com/*bikini*', 'prettylittlething.com/*lingerie*', 'shein.com/*lingerie*', 'shein.com/*bikini*',
  // AI image generators known for NSFW output
  'civitai.com', 'civitai.green', 'tensor.art', 'seaart.ai', 'pixai.art', 'nightcafe.studio', 'perchance.org', 'mage.space', 'dezgo.com',
  'yodayo.com', 'moescape.ai', 'lexica.art', 'unstability.ai', 'getimg.ai', 'stablediffusionweb.com', 'arthub.ai', 'aiimagegenerator.org',
  'pornpen.ai', 'promptchan.ai', 'soulgen.ai', 'soulgen.net', 'pornjourney.ai', 'pornify.cc', 'seduced.ai', 'createporn.com',
  // AI girlfriend and companion chat
  'candy.ai', 'replika.com', 'replika.ai', 'character.ai', 'beta.character.ai', 'c.ai', 'janitorai.com', 'crushon.ai', 'spicychat.ai',
  'chai-research.com', 'chai.ml', 'talkie-ai.com', 'polybuzz.ai', 'kindroid.ai', 'nomi.ai', 'dreamgf.ai', 'gptgirlfriend.online', 'ourdream.ai',
  'nectar.ai', 'dittin.ai', 'sakura.fm', 'chub.ai', 'venus.chub.ai', 'agnai.chat', 'figgs.ai', 'myanima.ai', 'evaapp.ai', 'romanticai.com',
  'juicychat.ai', 'kupid.ai', 'muah.ai', 'girlfriend.ai', 'aigirlfriend.ai', 'herahaven.com', 'secrets.ai', 'joyland.ai', 'crushonai.com',
  'fantasy.ai', 'nastia.ai', 'anima.ai', 'saucy.ai', 'botify.ai', 'talkie.chat', 'linky.ai', 'genshin.ai',
];

// Image and video search tabs. People searches there show suggestive pictures even
// with SafeSearch on, so these words close the image/video tab (web search stays open).
const IMAGE_TABS = [
  ...['udm=2', 'tbm=isch', 'udm=7', 'tbm=vid'].flatMap((m) => [`google.*/search*%w*${m}`, `google.*/search*${m}*%w`]),
  ...['ia=images', 'ia=videos'].flatMap((m) => [`duckduckgo.com/*%w*${m}`, `duckduckgo.com/*${m}*%w`]),
  'images.google.*/*%w', 'bing.com/images/*%w', 'bing.com/videos/*%w', 'yandex.*/images/*%w', 'yandex.*/video/*%w',
  'search.brave.com/images*%w', 'search.brave.com/videos*%w', 'images.search.yahoo.com/*%w', 'video.search.yahoo.com/*%w',
  // Stock photo sites stay open for work (the image filter blurs what slips through), but people searches there close.
  'pexels.com/*search*%w', 'pixabay.com/*%w', 'unsplash.com/*%w', 'shutterstock.com/*search*%w', 'gettyimages.*/*search*%w',
  'istockphoto.com/*search*%w', 'stock.adobe.com/*%w', 'freepik.com/*%w', 'vecteezy.com/*%w', 'depositphotos.com/*%w', 'dreamstime.com/*%w',
  'alamy.com/*%w', '123rf.com/*%w', 'rawpixel.com/*%w',
];
const IMAGE_SEARCH_WORDS = [
  'girl', 'woman', 'women', 'lady', 'ladies', 'babe', 'model', 'actress', 'celeb', 'influencer', 'instagram', 'tiktok', 'swimsuit', 'swimwear',
  'beach', 'cosplay', 'waifu', 'legs', 'feet', 'yoga', 'fitness', 'dancer', 'wife', 'female', 'couple',
];
const IMAGE_SEARCH = IMAGE_SEARCH_WORDS.flatMap((w) => IMAGE_TABS.map((t) => t.replace('%w', w)));

const MEDIA_KEYWORDS = [
  'stock photo woman', 'stock photo girl', 'stock photos women', 'stock image woman', 'wallhaven',
  'wallpaperflare', 'wallpaper girl', 'wallpaper woman', 'girl wallpaper', 'girls wallpaper', 'anime girl wallpaper', 'waifu wallpaper',
  'hd wallpaper girl', 'wallpaper babe', 'celebrity bikini', 'celeb bikini', 'celebrity beach', 'celebs bikini', 'hot celebs', 'hottest celebs',
  'most beautiful women', 'beautiful women', 'beautiful girls', 'pretty girls', 'cute girls', 'gorgeous women', 'women in bikini', 'girls in bikini',
  'women in swimsuit', 'girls in swimsuit', 'swimsuit model', 'swimsuit edition', 'swimsuit issue', 'si swimsuit', 'sports illustrated swimsuit',
  'swimsuit photoshoot', 'swimwear model', 'swimsuit', 'swimwear', 'lingerie', 'bikini', 'instagram model', 'insta model', 'ig model',
  'fitness model', 'fitness girl', 'gym girl', 'yoga girl', 'yoga pants', 'model photoshoot', 'glamour photo', 'beach babe', 'beach girls',
  'victoria secret', "victoria's secret", 'victorias secret', 'vs fashion show', 'savage x fenty', 'savagex', 'honey birdette', 'fashion nova',
  'fashionnova', 'agent provocateur', 'ai girlfriend', 'ai gf', 'ai companion', 'ai waifu', 'virtual girlfriend', 'character ai', 'character.ai',
  'janitor ai', 'janitorai', 'crushon', 'spicychat', 'spicy chat', 'candy ai', 'replika', 'chai app', 'talkie ai', 'polybuzz', 'kindroid',
  'nomi ai', 'nsfw chat', 'ai chat nsfw', 'nsfw ai chat', 'uncensored ai', 'ai roleplay', 'roleplay ai', 'civitai', 'tensor.art', 'seaart',
  'pixai', 'perchance', 'ai art girl', 'ai girl', 'ai generated girl', 'ai woman', 'ai model girl', 'ai influencer', 'stable diffusion nsfw',
  'picuki', 'imginn', 'dumpor', 'instagram viewer', 'insta viewer', 'smokeshow', 'smoke show', 'hottie', 'baddie',
];
const MEDIA_WORDS = ['wallpapers girl', 'babes', 'chicks', 'pinup', 'pin-up'];
const MEDIA_APPS = [
  'com.pinterest', 'com.tumblr', 'com.deviantart.android.damobile', 'com.imgur.mobile', 'com.flickr.android', 'com.fivehundredpx.viewer',
  'net.zedge.android', 'com.wallpaperscraft.wallpaper', 'com.giphy.messenger', 'com.vsco.cam', 'com.shutterstock.consumer', 'com.pexels.app',
  'com.unsplash.android', 'com.artstation.mobile', 'com.weheartit', 'com.backdrops.wallpapers', 'com.walli.hd.wallpaper', 'com.wallpaperaccess',
  'ai.character.app', 'ai.replika.app', 'com.Beauchamp.Messenger.external', 'com.weaver.app.prod', 'ai.socialapps.speakmaster',
  'com.kindroid.app', 'ai.nomi.twa', 'com.talkie.chat', 'com.polybuzz.app', 'com.chai.app', 'com.myanima.anima', 'com.eva.ai',
  'com.romantic.ai', 'com.linkyai.app', 'com.civitai.app', 'com.seaart.app', 'com.pixai.app', 'com.nightcafe.creator',
  'com.victoriassecret.vsaa', 'com.fashionnova.android', 'com.savagex.android', 'com.zaful.android', 'com.cupshe.android',
];

/** SafeSearch's own off switch: the settings pages, and URLs that turn it off or blur. */
export const SAFE_SEARCH_LOCK = {
  domains: ['google.*/safesearch', 'bing.com/account/general', 'duckduckgo.com/settings', 'search.brave.com/settings', 'yandex.*/tune/search'],
  keywords: ['safe=off', 'safe=images', 'adlt=off', 'adlt=moderate', 'kp=-2', 'kp=-1', 'safesearch=off', 'safesearch=moderate'],
};

export const CATEGORIES = {
  adult: {
    store: ['adult', 'nsfw', 'porn\\w*', 'hentai', 'onlyfans', 'nude\\w*', 'sexy', 'hookups?', 'xxx', '18\\+'],
    name: 'Adult content',
    description: 'Porn, cams, OnlyFans, hentai and animated porn, adult comics and manhwa, AI nudes, erotic stories, explicit searches. Also checks keywords in URLs and searches.',
    // Video and image CDNs too: a link copied out of a page's HTML must fail as well.
    domains: [...new Set([...ADULT_DOMAINS, ...DRAWN_DOMAINS, ...ADULT_CDNS, ...ADULT_EXTRA_DOMAINS, ...MATURE_DOMAINS])],
    keywords: [...new Set([...ADULT_KEYWORDS, ...SEARCH_KEYWORDS, ...DRAWN_KEYWORDS, ...ADULT_EXTRA_KEYWORDS, ...MATURE_KEYWORDS])],
    patterns: COMBO_PATTERNS,
    except: KEYWORD_EXCEPT,
    words: [...ADULT_WORDS, ...ADULT_EXTRA_WORDS, ...COMBO_WORDS, ...EIGHTEEN_WORDS, 'ntr', 'ero', 'hmanga', 'yiff', 'loli', 'lolicon', 'shota', 'shotacon', 'futa', 'r18', 'r-18', 'h-game', 'h-manga', 'bj', 'hj', 'milf', 'gilf', 'dilf', 'bdsm', 'xxx'], // no bare "18+": in a URL "+" is a space, so it hit "top 18 movies"
    apps: ['com.onlyfans.android', 'com.fansly.android', 'com.chaturbate.app', 'com.redgifs.app', 'com.erome.app', ...MATURE_APPS],
  },
  media: {
    store: ['wallpapers?', 'stock photos?', 'ai (girlfriend|boyfriend|companion|chat|waifu|art|image generator)', 'girlfriend', 'waifu',
      'bikini', 'lingerie', 'swimwear', 'character ai', 'role ?play', 'manhwa', 'webtoons?', 'romance (novels?|stories)', 'spicy'],
    name: 'Stock photos and suggestive media',
    description: 'Stock photo and wallpaper sites, Pinterest, Tumblr, image hosts, celebrity galleries, lingerie and swimwear shops, AI image makers and AI girlfriends, and people searches in image and video search.',
    domains: [...new Set([...MEDIA_DOMAINS, ...IMAGE_SEARCH])],
    keywords: MEDIA_KEYWORDS,
    except: KEYWORD_EXCEPT,
    words: MEDIA_WORDS,
    apps: MEDIA_APPS,
  },
  bypass: {
    name: 'VPNs, proxies and private DNS',
    description: 'Stops tools that get around the filter: VPN apps and sites, web proxies, Tor, private DNS resolvers.',
    domains: [
      ...DOH_RESOLVERS,
      'nordvpn.com', 'expressvpn.com', 'surfshark.com', 'protonvpn.com', 'proton.me/vpn', 'cyberghostvpn.com', 'privateinternetaccess.com',
      'windscribe.com', 'tunnelbear.com', 'hotspotshield.com', 'mullvad.net', 'ipvanish.com', 'hide.me', 'vyprvpn.com', 'atlasvpn.com',
      'privadovpn.com', 'purevpn.com', 'strongvpn.com', 'zenmate.com', 'hola.org', 'urban-vpn.com', 'betternet.co', 'psiphon.ca',
      'psiphon3.com', 'lantern.io', 'getlantern.org', 'ultrasurf.us', 'browsec.com', 'setupvpn.com', 'veepn.com', 'planetvpn.com',
      'turbovpn.com', 'thundervpn.com', 'vpnsuper.com', 'x-vpn.com', 'vpnbook.com', 'freevpn.us', 'warp.plus', 'one.one.one.one',
      'torproject.org', 'tor2web.org', 'onion.ws', 'onion.ly', 'hidester.com', 'hide.me', 'kproxy.com', 'proxysite.com', 'croxyproxy.com',
      'croxyproxy.rocks', 'blockaway.net', 'proxyium.com', 'hidemyass.com', 'proxfree.com', 'whoer.net', 'filterbypass.me', '4everproxy.com',
      'vpn.ht', 'unblock-websites.com', 'unblocker.cc', 'genmirror.com', 'proxyscrape.com', 'free-proxy-list.net', 'translate.goog',
      'archive.ph', 'archive.today', 'archive.is', 'web.archive.org', 'cachedview.nl', '12ft.io', 'unblockit.ist', 'unblockvideos.com', 'videounblocker.net', 'proxysite.cloud', 'crossproxy.net', 'proxyfree.space', 'interstellar.network', 'doge-unblocker.com', 'anonymz.com', 'ghostarchive.org', 'removepaywall.com', 'translated.turbopages.org',
    ],
    keywords: ['free vpn', 'vpn apk', 'vpn download', 'web proxy', 'unblock site', 'unblocked', 'bypass filter', 'disable safe search', 'disable safesearch', 'turn off safe search', 'turn off safesearch', 'safesearch off', 'remove safesearch', 'bypass nikao', 'get around nikao', 'disable nikao', 'uninstall nikao', 'remove nikao', 'nikao bypass', 'tor browser', 'hagezi', 'blocklist', 'block list', 'mullvad', 'neuro browser'],
    words: [],
    apps: [
      'com.cloudflare.onedotonedotone', 'com.nordvpn.android', 'com.expressvpn.vpn', 'com.surfshark.vpnclient.android', 'ch.protonvpn.android',
      'de.mobileconcepts.cyberghost', 'com.privateinternetaccess.android', 'com.windscribe.vpn', 'com.tunnelbear.android', 'hotspotshield.android.vpn',
      'net.mullvad.mullvadvpn', 'com.ixolit.ipvanish', 'com.atlasvpn.free.android.proxy.secure', 'free.vpn.unblock.proxy.turbovpn',
      'free.vpn.unblock.proxy.vpnmonster', 'com.free.vpn.super.hotspot.open', 'com.fast.free.unblock.secure.vpn', 'com.vpn.free.hotspot.secure.vpnify',
      'com.psiphon3', 'com.psiphon3.subscription', 'org.getlantern.lantern', 'org.torproject.torbrowser', 'org.torproject.android', 'info.guardianproject.orfox',
      'com.opera.browser', 'com.opera.mini.native', 'com.opera.gx', 'com.aloha.browser', 'com.epicprivacybrowser', 'com.v2ray.ang', 'com.github.shadowsocks',
      'org.outline.android.client', 'com.wireguard.android', 'net.openvpn.openvpn', 'de.blinkt.openvpn', 'com.urbanvpn.android', 'com.hola.android',
      'com.betternet', 'com.hideme.android', 'com.vpn.hotspot', 'com.zenmate.android', 'com.anchorfree.hydravpn', 'app.intra', 'com.celzero.bravedns',
      'com.frostnerd.smokescreen', 'nextdns.app', 'com.nextdns.android', 'com.adguard.android', 'com.adguard.vpn', 'com.zhiliaoapp.tunnel',
      // macOS / Windows app names
      'NordVPN', 'ExpressVPN', 'Surfshark', 'ProtonVPN', 'Proton VPN', 'Tunnelblick', 'WireGuard', 'Mullvad VPN', 'Cloudflare WARP', 'Tor Browser', 'Psiphon', 'OpenVPN Connect', 'Windscribe',
    ],
  },
  installs: {
    name: 'App stores and APK sites',
    description: 'Stops installing new apps (and bypass browsers) from APK sites, mod sites and app stores. Turn off for a while when you need to install something.',
    domains: [
      'apkpure.com', 'apkpure.net', 'apkmirror.com', 'apkcombo.com', 'apkmonk.com', 'apkfab.com', 'apkgk.com', 'apk.support', 'apk4fun.com',
      'apksfull.com', 'apkdone.com', 'uptodown.com', 'aptoide.com', 'apk.cafe', 'apk.gold', 'happymod.com', 'an1.com', 'rexdl.com', 'revdl.com',
      'liteapks.com', 'modyolo.com', 'apkmody.com', 'apkmody.io', 'getmodsapk.com', 'f-droid.org', 'auroraoss.com', 'apkdl.in', 'apkpremier.com',
      'softonic.com', 'soft112.com', 'softpedia.com', 'filehippo.com', 'malavida.com', 'download.cnet.com', 'appgallery.huawei.com',
      'galaxystore.samsung.com', 'play.google.com', 'mediafire.com', 'mega.nz', 'sourceforge.net',
    ],
    keywords: ['.apk', 'apk download', 'mod apk', 'download apk'],
    words: ['apk'],
    apps: [
      'com.android.vending', 'com.sec.android.app.samsungapps', 'com.huawei.appmarket', 'com.xiaomi.mipicks', 'com.heytap.market', 'cm.aptoide.pt',
      'com.uptodown', 'com.apkpure.aegon', 'org.fdroid.fdroid', 'com.aurora.store', 'com.apkmirror.helper.prod', 'com.mediafire.android', 'mega.privacy.android.app',
    ],
  },
  social: {
    name: 'Social media',
    description: 'Instagram, TikTok, Snapchat, X, Facebook, Reddit, Tumblr, Pinterest, Threads, Discord.',
    domains: [
      'instagram.com', 'cdninstagram.com', 'tiktok.com', 'tiktokv.com', 'tiktokcdn.com', 'snapchat.com', 'twitter.com', 'x.com', 't.co', 'twimg.com',
      'facebook.com', 'fb.com', 'fbcdn.net', 'messenger.com', 'reddit.com', 'redd.it', 'redditmedia.com', 'redditstatic.com', 'tumblr.com',
      'pinterest.com', 'pinimg.com', 'threads.net', 'threads.com', 'discord.com', 'discord.gg', 'bsky.app', 'vk.com', 'telegram.org', 't.me',
      'linkedin.com', 'quora.com', '9gag.com', 'imgur.com', 'mastodon.social', 'likee.video', 'triller.co', 'lemon8-app.com',
    ],
    keywords: [],
    words: [],
    apps: [
      'com.instagram.android', 'com.instagram.lite', 'com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.zhiliaoapp.musically.go',
      'com.snapchat.android', 'com.twitter.android', 'com.facebook.katana', 'com.facebook.lite', 'com.facebook.orca', 'com.reddit.frontpage',
      'com.tumblr', 'com.pinterest', 'com.instagram.barcelona', 'com.discord', 'xyz.blueskyweb.app', 'org.telegram.messenger', 'com.linkedin.android',
      'com.quora.android', 'com.ninegag.android.app', 'com.imgur.mobile', 'video.like', 'com.bd.nproject',
    ],
  },
  video: {
    name: 'Video and streaming',
    description: 'YouTube, Netflix, Twitch, Prime Video, Disney+, Hulu, Kick, Vimeo, Dailymotion.',
    domains: [
      'youtube.com', 'youtu.be', 'googlevideo.com', 'ytimg.com', 'netflix.com', 'nflxvideo.net', 'twitch.tv', 'primevideo.com', 'disneyplus.com',
      'hulu.com', 'kick.com', 'vimeo.com', 'dailymotion.com', 'max.com', 'hbomax.com', 'crunchyroll.com', 'peacocktv.com', 'paramountplus.com',
      'rumble.com', 'bilibili.com', 'tubitv.com', 'pluto.tv',
    ],
    keywords: [],
    words: [],
    apps: [
      'com.google.android.youtube', 'com.google.android.apps.youtube.music', 'com.netflix.mediaclient', 'tv.twitch.android.app',
      'com.amazon.avod.thirdpartyclient', 'com.disney.disneyplus', 'com.hulu.plus', 'com.kick.mobile', 'com.vimeo.android.videoapp',
      'com.dailymotion.dailymotion', 'com.wbd.stream', 'com.crunchyroll.crunchyroid', 'com.rumble.battles', 'tv.danmaku.bili', 'com.tubitv',
      'app.revanced.android.youtube', 'com.vanced.android.youtube', 'org.schabi.newpipe', 'free.tube.premium.advanced.tuber',
    ],
  },
  // Short-video feeds only; the apps stay open. Inside the apps the Android blocker
  // finds the player on screen (ANDROID_GUARD.shorts); in browsers these paths do it.
  shorts: {
    name: 'Shorts and Reels',
    description: 'YouTube Shorts, Instagram and Facebook Reels, Snapchat Spotlight. The apps stay open; the endless short-video feeds close.',
    domains: ['youtube.com/shorts', 'instagram.com/reel', 'facebook.com/reel', 'facebook.com/watch/reels', 'snapchat.com/spotlight'],
    keywords: [],
    words: [],
    apps: [],
  },
  gaming: {
    name: 'Gaming',
    description: 'Game stores, browser games and popular mobile games.',
    domains: [
      'store.steampowered.com', 'steamcommunity.com', 'epicgames.com', 'roblox.com', 'miniclip.com', 'poki.com', 'crazygames.com', 'addictinggames.com',
      'kongregate.com', 'itch.io', 'chess.com', 'lichess.org', 'friv.com', 'coolmathgames.com', 'y8.com', 'armorgames.com', 'newgrounds.com',
    ],
    keywords: [],
    words: [],
    apps: [
      'com.roblox.client', 'com.supercell.clashofclans', 'com.supercell.clashroyale', 'com.supercell.brawlstars', 'com.king.candycrushsaga',
      'com.mojang.minecraftpe', 'com.activision.callofduty.shooter', 'com.tencent.ig', 'com.pubg.imobile', 'com.dts.freefireth', 'com.dts.freefiremax',
      'com.miHoYo.GenshinImpact', 'com.innersloth.spacemafia', 'com.chess', 'com.valvesoftware.android.steam.community', 'com.epicgames.fortnite',
      'Steam', 'Epic Games Launcher', 'Battle.net', 'Roblox', 'RobloxPlayer', 'Minecraft', 'League of Legends', 'Riot Client',
    ],
  },
  gambling: {
    store: ['casino', 'betting', 'bet', 'slots?', 'poker', 'sportsbook', 'roulette', 'blackjack', 'jackpot'],
    name: 'Gambling',
    description: 'Betting, casinos, poker and crypto casinos.',
    domains: [
      'bet365.com', 'betway.com', 'williamhill.com', 'paddypower.com', 'betfair.com', 'skybet.com', 'ladbrokes.com', 'coral.co.uk', 'unibet.com',
      'draftkings.com', 'fanduel.com', 'betmgm.com', 'caesars.com', 'pokerstars.com', '888casino.com', '888poker.com', 'stake.com', 'stake.us',
      'roobet.com', 'bc.game', 'rollbit.com', 'betking.com', 'bet9ja.com', 'sportybet.com', '1xbet.com', 'betano.com', 'bwin.com', 'topsport.lt',
      'optibet.lt', 'polymarket.com', 'kalshi.com', 'chumbacasino.com', 'luckyland.com',
    ],
    keywords: ['casino', 'betting', 'sportsbook', 'slot machine', 'free spins', 'roulette'],
    words: ['poker', 'slots'],
    apps: [
      'com.bet365.sportsbook', 'com.betway.android', 'com.draftkings.sportsbook', 'com.fanduel.sportsbook', 'com.pokerstars.android', 'com.sportybet.android',
      'com.bet9ja.app', 'com.betking.app', 'com.williamhill.sportsbook', 'com.paddypower.sportsbook',
    ],
  },
  dating: {
    store: ['dating', 'date', 'singles', 'hookups?', 'tinder', 'bumble', 'hinge', 'grindr', 'badoo', 'flirt\\w*'],
    name: 'Dating and hookups',
    description: 'Tinder, Bumble, Hinge, Grindr and similar.',
    domains: [
      'tinder.com', 'gotinder.com', 'bumble.com', 'hinge.co', 'grindr.com', 'okcupid.com', 'match.com', 'pof.com', 'badoo.com', 'feeld.co',
      'happn.com', 'zoosk.com', 'meetme.com', 'tagged.com', 'skout.com', 'hily.com', 'taimi.com', 'scruff.com', 'jackd.com', 'her.app',
      'coffeemeetsbagel.com', 'eharmony.com', 'lovoo.com', 'muzz.com', 'raya.app', 'pure.app', 'wingman.app', 'omegle.com', 'ome.tv', 'chatroulette.com',
      'monkey.app', 'azarlive.com', 'chatrandom.com', 'emeraldchat.com', 'yubo.live',
    ],
    keywords: ['hookup', 'hook up', 'one night stand', 'friends with benefits'],
    words: [],
    apps: [
      'com.tinder', 'com.bumble.app', 'co.hinge.app', 'com.grindrapp.android', 'com.okcupid.okcupid', 'com.match.android.matchmobile', 'com.pof.android',
      'com.badoo.mobile', 'co.feeld', 'com.ftw_and_co.happn', 'com.taggedapp', 'com.skout.android', 'com.hily.app', 'com.scruff.app', 'com.jackd.android',
      'com.weareher.her', 'com.coffeemeetsbagel', 'com.lovoo.android', 'com.azarlive.android', 'com.ome.tv', 'com.yubo.app', 'com.holla.app',
      'com.hitwe.android', 'ru.mamba.client', 'com.waplog.social',
    ],
  },
  news: {
    name: 'News',
    description: 'Major news sites and aggregators.',
    domains: [
      'cnn.com', 'bbc.com', 'bbc.co.uk', 'foxnews.com', 'nytimes.com', 'theguardian.com', 'washingtonpost.com', 'dailymail.co.uk', 'nbcnews.com',
      'news.google.com', 'news.yahoo.com', 'huffpost.com', 'buzzfeed.com', 'buzzfeednews.com', 'thesun.co.uk', 'nypost.com', 'tmz.com', 'news.ycombinator.com',
      'apnews.com', 'reuters.com', 'bloomberg.com', 'msn.com', 'drudgereport.com',
    ],
    keywords: [],
    words: [],
    apps: ['com.google.android.apps.magazines', 'bbc.mobile.news.ww', 'com.cnn.mobile.android.phone', 'com.foxnews.android', 'com.nytimes.android', 'com.guardian', 'flipboard.app', 'com.microsoft.amp.apps.bingnews'],
  },
  shopping: {
    name: 'Shopping',
    description: 'Amazon, eBay, AliExpress, Temu, Shein, Etsy.',
    domains: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'ebay.com', 'ebay.co.uk', 'aliexpress.com', 'temu.com', 'shein.com', 'etsy.com', 'wish.com', 'vinted.com', 'jumia.com.ng', 'zalando.com', 'asos.com'],
    keywords: [],
    words: [],
    apps: ['com.amazon.mShop.android.shopping', 'com.ebay.mobile', 'com.alibaba.aliexpresshd', 'com.einnovation.temu', 'com.zzkko', 'com.etsy.android', 'com.contextlogic.wish', 'fr.vinted', 'com.jumia.android'],
  },
};

/**
 * Android browsers whose URL bar the accessibility service can read
 * (package → candidate view ids, tried in order; a bare id like ADDRESSBAR_URL_BOX
 * is matched by walking the tree, and its URL may sit in contentDescription).
 * Browsers not listed are "unsupported" and can be blocked outright.
 */
const chromium = (p) => [`${p}:id/url_bar`];
const gecko = (p) => ['ADDRESSBAR_URL_BOX', `${p}:id/mozac_browser_toolbar_url_view`, `${p}:id/url_bar_title`];
export const ANDROID_BROWSERS = {
  ...Object.fromEntries(
    [
      'com.android.chrome', 'com.chrome.beta', 'com.chrome.dev', 'com.chrome.canary', 'org.chromium.chrome', 'com.microsoft.emmx',
      'com.microsoft.emmx.beta', 'com.microsoft.emmx.dev', 'com.microsoft.emmx.canary', 'com.brave.browser', 'com.brave.browser_beta',
      'com.brave.browser_nightly', 'com.vivaldi.browser', 'com.kiwibrowser.browser', 'org.cromite.cromite', 'app.vanadium.browser',
      'com.ecosia.android', 'mark.via.gp',
    ].map((p) => [p, chromium(p)]),
  ),
  ...Object.fromEntries(
    ['org.mozilla.firefox', 'org.mozilla.firefox_beta', 'org.mozilla.fenix', 'org.mozilla.fennec_fdroid', 'org.ironfoxoss.ironfox',
      'io.github.forkmaintainers.iceraven', 'org.mozilla.focus', 'org.mozilla.klar'].map((p) => [p, gecko(p)]),
  ),
  'com.sec.android.app.sbrowser': ['location_bar_edit_text', 'custom_tab_toolbar_url_bar_text', 'url_bar'].map((i) => `com.sec.android.app.sbrowser:id/${i}`),
  'com.sec.android.app.sbrowser.beta': ['location_bar_edit_text', 'custom_tab_toolbar_url_bar_text', 'url_bar'].map((i) => `com.sec.android.app.sbrowser.beta:id/${i}`),
  'com.duckduckgo.mobile.android': ['com.duckduckgo.mobile.android:id/omnibarTextInput', 'com.duckduckgo.mobile.android:id/omniboxTextInput'],
  'com.opera.browser': ['com.opera.browser:id/url_field', 'com.opera.browser:id/address_field'],
  'com.opera.browser.beta': ['com.opera.browser.beta:id/url_field', 'com.opera.browser.beta:id/address_field'],
  'com.opera.mini.native': ['com.opera.mini.native:id/url_field'],
  'com.opera.gx': ['com.opera.gx:id/url_field'],
  'com.yandex.browser': ['com.yandex.browser:id/bro_omnibar_address_title_text'],
  'com.mi.globalbrowser': ['com.mi.globalbrowser:id/url'],
  'com.android.browser': ['com.android.browser:id/url'],
};

/**
 * Words the Android blocker looks for on screen: store pages for bypass apps (only
 * while an Install/Get button shows) and Settings screens strict mode closes.
 */
export const ANDROID_GUARD = {
  storeWords: '\\b(\\w*vpn|proxy|proxies|tor|onion|unblock\\w*|private (dns|browser)|incognito|dns changer|tunnel|firewall|browser|anonymous|hide ip)\\b',
  settingsText: [
    // No bare 'Nikao': the Android service needs it together with a stop word (LockService.kt STOP_WORDS).
    'Private DNS', 'Always-on VPN', 'Safe mode', 'Reset app preferences', 'Developer options',
    // Second users, Private space, Secure Folder and app clones run apps where Nikao isn't.
    'Add user', 'Add guest', 'Multiple users', 'Allow multiple users', 'Private space', 'Secure Folder', 'Second space', 'Dual apps', 'Dual Messenger', 'Clone apps', 'App twin', 'Parallel apps',
  ],
  // Social apps can't be filtered by address: the blocker reads their adult-post labels
  // on screen and backs out of the post or community.
  feedApps: [
    'com.reddit.frontpage', 'com.twitter.android', 'com.twitter.android.lite', 'org.telegram.messenger', 'org.telegram.messenger.web',
    'org.thunderdog.challegram', 'com.discord', 'com.tumblr', 'com.bluesky.app', 'xyz.blueskyweb.app', 'com.instagram.android',
    'com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.pinterest', 'com.snapchat.android', 'com.lemon8.android',
    'com.vkontakte.android', 'com.mastodon.android', 'org.joinmastodon.android', 'com.quora.android', 'com.imgur.mobile',
    'com.naver.linewebtoon', 'com.tapastic', 'wp.wattpad', 'com.patreon.android',
  ],
  // Short-video players inside apps (category "shorts"), as screen markers (engine.js markerHit):
  // "id:x" = a view id that starts with x, "selected:X" = a selected tab named X, "desc:X" = that exact label.
  shorts: {
    'com.google.android.youtube': ['id:reel_watch', 'id:reel_recycler', 'id:reel_player', 'selected:Shorts'],
    'com.instagram.android': ['id:clips_viewer', 'id:clips_video', 'selected:Reels'],
    'com.facebook.katana': ['id:reels_', 'id:fb_shorts', 'selected:Reels'],
    'com.snapchat.android': ['id:spotlight', 'selected:Spotlight'],
  },
  // Private tabs, for "Time in private browsing" (Insights). Same marker syntax.
  privateMarkers: {
    'com.android.chrome': ['id:location_bar_incognito', 'id:incognito', 'desc:Incognito mode', 'desc:Incognito'], // seen on the emulator (Chrome, 2026)
    'com.chrome.beta': ['id:location_bar_incognito', 'id:incognito', 'desc:Incognito mode', 'desc:Incognito'],
    'com.microsoft.emmx': ['id:location_bar_incognito', 'id:incognito', 'desc:InPrivate', 'desc:Incognito mode'],
    'com.brave.browser': ['id:location_bar_incognito', 'id:incognito', 'desc:Private', 'desc:Incognito mode'],
    'com.kiwibrowser.browser': ['id:location_bar_incognito', 'id:incognito', 'desc:Incognito mode', 'desc:Incognito'],
    'com.vivaldi.browser': ['id:location_bar_incognito', 'id:incognito', 'desc:Private', 'desc:Incognito mode'],
    'com.sec.android.app.sbrowser': ['id:secret_mode', 'id:secret', 'desc:Secret mode', 'text:Secret mode'],
    'org.mozilla.firefox': ['desc:Private browsing', 'desc:Private tabs', 'selected:Private tabs'],
    'org.mozilla.firefox_beta': ['desc:Private browsing'],
    'org.mozilla.fenix': ['desc:Private browsing'],
    'com.opera.browser': ['desc:Private', 'desc:Private mode'],
  },
  // Private tabs that close: Chrome marks incognito windows secure (FLAG_SECURE), so the
  // image filter gets no screenshot there and pictures would pass unchecked. Empty = allow them.
  // ponytail: only the incognito toolbar id (not 'id:incognito', which also starts the normal tab switcher's toggle).
  blockPrivate: ['id:location_bar_incognito'],
  // Browsers that are private all the time.
  privateAlways: ['org.mozilla.focus', 'org.mozilla.klar', 'com.duckduckgo.mobile.android'],
  // Chat apps: only the adult labels on groups and channels. No keyword check here, so a
  // confession to the partner ("I looked at porn again") never closes the chat.
  labelApps: ['com.whatsapp', 'com.whatsapp.w4b', 'org.thoughtcrime.securesms', 'com.facebook.orca', 'com.viber.voip'],
  nsfwLabels: '(?<![\\w+])18\\+|\\b(nsfw|over 18|age[- ]restricted|mature content|adult content|sensitive (content|media)|contains? sensitive|may contain sensitive|explicit content|graphic content|nudity|this (channel|group|community|server) (is|may be|contains?) (nsfw|for adults|sensitive)|age-gated|you must be 18)\\b',
};

/**
 * Install guard (on by default): APK files, APK and mod sites, and the download
 * pages of other browsers, so a second, unfiltered browser can't be brought in.
 */
export const INSTALL_GUARD = {
  domains: [
    'apkpure.com', 'apkpure.net', 'apkmirror.com', 'apkcombo.com', 'apkmonk.com', 'apkfab.com', 'apkgk.com', 'apk.support', 'apk4fun.com',
    'apksfull.com', 'apkdone.com', 'uptodown.com', 'aptoide.com', 'apk.cafe', 'apk.gold', 'happymod.com', 'an1.com', 'rexdl.com', 'revdl.com',
    'liteapks.com', 'modyolo.com', 'apkmody.com', 'apkmody.io', 'getmodsapk.com', 'f-droid.org', 'auroraoss.com', 'apkdl.in', 'apkpremier.com',
    'download.mozilla.org', 'brave.com', 'laptop-updates.brave.com', 'opera.com', 'download.opera.com', 'vivaldi.com', 'downloads.vivaldi.com',
    'arc.net', 'releases.arc.net', 'librewolf.net', 'waterfox.net', 'mullvad.net', 'torproject.org', 'ungoogled-software.github.io', 'zen-browser.app',
    'floorp.app', 'thorium.rocks', 'yandex.com/browser', 'browser.yandex.com', 'ucweb.com', 'maxthon.com', 'palemoon.org', 'kiwibrowser.com',
    'cromite.org', 'duckduckgo.com/mac', 'duckduckgo.com/windows', 'google.com/chrome/beta', 'google.com/chrome/dev', 'google.com/chrome/canary',
    'chromium.woolyss.com', 'download-chromium.appspot.com', 'portableapps.com', 'ninite.com',
  ],
  keywords: ['.apk', '.xapk', '.apks', 'apk download', 'download apk', 'mod apk', 'download browser', 'browser download', 'proxy browser', 'private browser download', 'vpn download', 'download vpn'],
};

/**
 * Apps a person can block by name: "Block something" shows the name and the logo, and adds
 * the Android ids, the iPhone ids and the web addresses together. Ids checked against the
 * App Store and the Play Store (2026-11). The first site also gives the logo.
 */
export const KNOWN_APPS = [
  { name: 'Telegram', android: ['org.telegram.messenger', 'org.telegram.messenger.web', 'org.thunderdog.challegram'], ios: ['ph.telegra.Telegraph'], sites: ['telegram.org', 't.me', 'telegram.me'] },
  { name: 'WhatsApp', android: ['com.whatsapp', 'com.whatsapp.w4b'], ios: ['net.whatsapp.WhatsApp'], sites: ['whatsapp.com', 'whatsapp.net'] },
  { name: 'Instagram', android: ['com.instagram.android', 'com.instagram.lite'], ios: ['com.burbn.instagram'], sites: ['instagram.com', 'cdninstagram.com'] },
  { name: 'TikTok', android: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill', 'com.zhiliaoapp.musically.go'], ios: ['com.zhiliaoapp.musically'], sites: ['tiktok.com', 'tiktokv.com', 'tiktokcdn.com'] },
  { name: 'Snapchat', android: ['com.snapchat.android'], ios: ['com.toyopagroup.picaboo'], sites: ['snapchat.com'] },
  { name: 'X (Twitter)', android: ['com.twitter.android', 'com.twitter.android.lite'], ios: ['com.atebits.Tweetie2'], sites: ['x.com', 'twitter.com', 'twimg.com'] },
  { name: 'Facebook', android: ['com.facebook.katana', 'com.facebook.lite'], ios: ['com.facebook.Facebook'], sites: ['facebook.com', 'fb.com', 'fbcdn.net'] },
  { name: 'Messenger', android: ['com.facebook.orca', 'com.facebook.mlite'], ios: ['com.facebook.Messenger'], sites: ['messenger.com'] },
  { name: 'Reddit', android: ['com.reddit.frontpage'], ios: ['com.reddit.Reddit'], sites: ['reddit.com', 'redd.it', 'redditmedia.com'] },
  { name: 'Discord', android: ['com.discord'], ios: ['com.hammerandchisel.discord'], sites: ['discord.com', 'discord.gg', 'discordapp.com'] },
  { name: 'YouTube', android: ['com.google.android.youtube'], ios: ['com.google.ios.youtube'], sites: ['youtube.com', 'youtu.be'] },
  { name: 'Twitch', android: ['tv.twitch.android.app'], ios: ['tv.twitch'], sites: ['twitch.tv'] },
  { name: 'Pinterest', android: ['com.pinterest'], ios: ['pinterest'], sites: ['pinterest.com', 'pinimg.com'] },
  { name: 'Tumblr', android: ['com.tumblr'], ios: ['com.tumblr.tumblr'], sites: ['tumblr.com'] },
  { name: 'Threads', android: ['com.instagram.barcelona'], ios: ['com.burbn.barcelona'], sites: ['threads.net', 'threads.com'] },
  { name: 'Bluesky', android: ['xyz.blueskyweb.app'], ios: ['xyz.blueskyweb.app'], sites: ['bsky.app'] },
  { name: 'LinkedIn', android: ['com.linkedin.android'], ios: ['com.linkedin.LinkedIn'], sites: ['linkedin.com'] },
  { name: 'Quora', android: ['com.quora.android'], ios: ['com.quora.app.mobile'], sites: ['quora.com'] },
  { name: 'Signal', android: ['org.thoughtcrime.securesms'], ios: ['org.whispersystems.signal'], sites: ['signal.org'] },
  { name: 'WeChat', android: ['com.tencent.mm'], ios: ['com.tencent.xin'], sites: ['wechat.com'] },
  { name: 'Likee', android: ['video.like'], ios: ['video.like'], sites: ['likee.video'] },
  { name: 'BeReal', android: ['com.bereal.ft'], ios: ['AlexisBarreyat.BeReal'], sites: ['bereal.com'] },
  { name: 'Netflix', android: ['com.netflix.mediaclient'], ios: ['com.netflix.Netflix'], sites: ['netflix.com'] },
  { name: 'Prime Video', android: ['com.amazon.avod.thirdpartyclient'], ios: ['com.amazon.aiv.AIVApp'], sites: ['primevideo.com'] },
  { name: 'Disney+', android: ['com.disney.disneyplus'], ios: ['com.disney.disneyplus'], sites: ['disneyplus.com'] },
  { name: 'Tinder', android: ['com.tinder'], ios: ['com.cardify.tinder'], sites: ['tinder.com'] },
  { name: 'Bumble', android: ['com.bumble.app'], ios: ['com.moxco.bumble'], sites: ['bumble.com'] },
  { name: 'Hinge', android: ['co.hinge.app'], ios: ['co.hinge.mobile.ios'], sites: ['hinge.co'] },
  { name: 'Character.AI', android: ['ai.character.app'], ios: ['ai.character.app'], sites: ['character.ai'] },
  { name: 'ChatGPT', android: ['com.openai.chatgpt'], ios: ['com.openai.chat'], sites: ['chatgpt.com', 'chat.openai.com'] },
  { name: 'Roblox', android: ['com.roblox.client'], ios: ['com.roblox.robloxmobile'], sites: ['roblox.com'] },
  { name: 'Fortnite', android: ['com.epicgames.fortnite'], ios: ['com.epicgames.FortniteGame'], sites: ['fortnite.com'] },
  { name: 'Call of Duty Mobile', android: ['com.activision.callofduty.shooter'], ios: ['com.activision.callofduty.shooter'], sites: ['callofduty.com'] },
  { name: 'PUBG Mobile', android: ['com.tencent.ig'], ios: ['com.tencent.ig'], sites: ['pubgmobile.com'] },
  { name: 'Free Fire', android: ['com.dts.freefireth', 'com.dts.freefiremax'], ios: ['com.dts.freefireth'], sites: ['ff.garena.com'] },
  { name: 'Clash of Clans', android: ['com.supercell.clashofclans'], ios: ['com.supercell.magic'], sites: ['clashofclans.com'] },
  { name: 'Brawl Stars', android: ['com.supercell.brawlstars'], ios: ['com.supercell.laser'], sites: ['brawlstars.com'] },
  { name: 'Candy Crush', android: ['com.king.candycrushsaga'], ios: ['com.midasplayer.apps.candycrushsaga'], sites: ['candycrushsaga.com'] },
];

/**
 * Lists that come with a category: on by default, nothing for the user to add.
 * ponytail: HaGeZi gambling (~630k) is too big for phones, so it stays an opt-in preset.
 */
export const CATEGORY_LISTS = {
  adult: ['https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/nsfw-onlydomains.txt'],
  bypass: ['https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/doh-vpn-proxy-bypass-onlydomains.txt'],
};

/** One-tap list subscriptions (domain lists, fetched and cached by each device). */
export const LIST_PRESETS = [
  { name: 'HaGeZi gambling (~630k, desktop and router)', url: 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/gambling-onlydomains.txt' },
  { name: 'StevenBlack porn-only (~77k)', url: 'https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/porn-only/hosts' },
  { name: 'Anti-Porn HOSTS (~71k)', url: 'https://raw.githubusercontent.com/4skinSkywalker/Anti-Porn-HOSTS-File/master/HOSTS.txt' },
  { name: 'Sinfonietta pornography (~61k)', url: 'https://raw.githubusercontent.com/Sinfonietta/hostfiles/master/pornography-hosts' },
  { name: 'Pornaway (~31k)', url: 'https://raw.githubusercontent.com/mhxion/pornaway/master/hosts/porn_sites.txt' },
];

// Sign-in pages: their URLs carry long random tokens ("...MzcHd-6nq...") that can contain a short
// keyword by chance. They show no content to search, so keywords don't apply there (site blocks still do).
export const KEYWORD_FREE_HOSTS = [
  'accounts.google.com', 'accounts.youtube.com', 'myaccount.google.com', 'login.microsoftonline.com', 'login.live.com',
  'login.microsoft.com', 'appleid.apple.com', 'idmsa.apple.com', 'login.yahoo.com', 'auth.openai.com', 'id.atlassian.com',
  'login.salesforce.com', 'github.com/login', 'github.com/sessions',
];

/**
 * iOS apps the phone hides by bundle id (ManagedSettings blockedApplications): every browser
 * that is not Safari or Chrome, and VPN, proxy and DNS-changer apps. With no VPN app, the DNS
 * filter holds in Chrome too. From the App Store search API (US store, 2026-11), by app name.
 * ponytail: a snapshot; the install guard (denyAppInstallation) stops apps that come later.
 */
export const IOS_APPS = {
  browsers: [
    '.com.domainname.BrowserSecret', 'Aegis.Browser', 'BlackthorneGroupe.Blank-Browser', 'BoCoSoft.CoSurf', 'Colombo.Private-Browser---Ad-blocker',
    'Com.DarkBrowser.app', 'Fairy-Tools.Downloader-Deluxe', 'Falconsteps.Soar', 'Falconsteps.SoarPro', 'Ple.Browser',
    'RAPS.appstore.com.dolphin.browser.iphone', 'RAPS.appstore.com.dolphin.browser.iphone.ios12', 'ai.perplexity.comet.ios', 'app.blankbrowser.ios',
    'app.com.searchllq', 'app.kipzy.browser', 'app.offline.browser', 'app.plugco.path', 'app.privatebrowser', 'app.replit.starlightbrowser',
    'app.surfed.app', 'app.technicolorlife.elselet', 'app.wapps', 'app.youplay.YouPlay', 'appkonthai.browser', 'appkonthai.pure', 'apps15.SplitBrowser',
    'az.gram.browser', 'browser.web', 'cc.siliconnexus.su.lite.browser', 'ch.b-eng.tor', 'co.codecross.singletabbrowser', 'co.fukuyama.Ohajiki',
    'co.jp.vanillascript.BrowserApp', 'co.mysk.psylo', 'com.3ricGames.StrictBrowser', 'com.4lovingyou.SWeb', 'com.5skay.protectad', 'com.Akashbrowser',
    'com.JUNGLELABS.RelaxBrowser', 'com.JustKodding.TheOnionBrowser', 'com.Michael-Condo-and-Fadi-Jameel-INC..Incognito', 'com.Shield-Vpn',
    'com.SlayterDevelopment.RadiumBrowser', 'com.TapMediaLtd.Browser', 'com.aa.privatebrowser', 'com.abolition.abolla', 'com.action.browser.app',
    'com.actowise.browser', 'com.actowise.facebook', 'com.actowise.piptube', 'com.actowise.private', 'com.adblock.browser.vn',
    'com.adrianpatterson.nova-browser', 'com.adspower.mobile', 'com.agemarks.mySafariPro', 'com.ai.browser.copilot', 'com.aiapps.vpn',
    'com.aibrowse.app', 'com.aisiri.cn.aisafari', 'com.aj.nextbrowser', 'com.alarinv.shadowshield', 'com.alekseygerbyn.lion', 'com.alex.browser.dual',
    'com.alignapps.prb.prbrower', 'com.allconnected.turbovpn', 'com.allvideodownloader.videobrowser', 'com.alohabrowser.alohabrowser',
    'com.amazingbrowser.fastbrowser', 'com.amishaa.browser', 'com.angelakismax.browser', 'com.apgsolutionsllc.APGSOLUTIONSLLC0007',
    'com.apollo.ctrlweb.prod', 'com.app.OnionTorBrowser', 'com.app.space.vpn', 'com.appgeneration.PrivateBrowser', 'com.arandasoft.securebrowser',
    'com.ascendantgamesltd.starlight', 'com.asianturbo.vpntor', 'com.askpi.smartbrowser', 'com.atula.gobrowser', 'com.avast.ios.vpnbrowser',
    'com.awfulapp.Awful', 'com.axe1lyze.iXplorer', 'com.axio.axiobrowser', 'com.ayaroktay.WebmBrowser', 'com.bahir.xenor',
    'com.baklajan.private-browser', 'com.bdreemit.privatebrowser', 'com.beauflysky.PrivateBrowser', 'com.beautynova.browsers.fast',
    'com.bitwise.CloudGear', 'com.blue.amigo', 'com.bluerose.darkweb', 'com.bluesunrise.browser', 'com.boleStudio.safaridarkmode',
    'com.bose.meta.browser', 'com.br.private.browser', 'com.brackets.smartBrowser', 'com.brave.ios.browser', 'com.brilliance.browser',
    'com.broearn.broearn', 'com.browser.TitleLess', 'com.browser.fast.mix', 'com.browser.internet', 'com.browser.nex', 'com.browser.privatebrowser',
    'com.browser.tubesurf.offline.video.music', 'com.browser.xbrowser', 'com.browser.zoom.web', 'com.browserapp.ubrowser',
    'com.caibo-inc.onesearchinternational', 'com.card4kurd.nothingBrowser', 'com.celes.Restricted', 'com.chromium.chrome.ios.dev',
    'com.claudiosantonastaso.WebChat', 'com.cloudmosa.PuffinFree', 'com.cloudmosa.puffin', 'com.coccoc.browser', 'com.completeid.safebrowser',
    'com.componentstudios.FlvVideoPlayer', 'com.cookieshark.onionknight', 'com.coreAI.SecureBrowser', 'com.criptyque.PryvateOnionBrowser',
    'com.cyphergate.tubetor', 'com.designBrowserApp.tool.app', 'com.desktop.browser', 'com.desktopwebbrowser.ios', 'com.digitalhero.Teleport-Browser',
    'com.diigo.WebAnnotator', 'com.dje.wdekj', 'com.dogpile.Dogpile', 'com.domainname.BrowserPrivato', 'com.dormus.gramio',
    'com.dreamafar.desktopBrowser', 'com.dropletapps.browser', 'com.duckduckgo.mobile.ios', 'com.eastgatech.webbrowser', 'com.ecosia.ecosiaapp',
    'com.eddy.news', 'com.eedon.ebrowser', 'com.elinasoft.privacyvaultcalculator', 'com.epicbrowser.epic', 'com.essentialdevteam.olana',
    'com.example.Quantum-Browser', 'com.explore.internet', 'com.fastBrowser.tool.app', 'com.fastbrowser.vpnapp', 'com.fasterswift.browsers.app',
    'com.fend.ios.browser', 'com.fipu.brobrowser', 'com.fkeybrowser.fkeybrowser', 'com.florence.zuno', 'com.flyingnayeem.WebBrowser',
    'com.foxfort.nitefall', 'com.fridye.privora', 'com.fulldive.fulldivemobile', 'com.fullscreenbrowser.fullscreenbrowser', 'com.funsmate.browser',
    'com.fxbrowser.avilo', 'com.fxproxy.greenvpn', 'com.ganjing.ios.browser', 'com.gdg.privateguard', 'com.gear.app', 'com.goku.browser.app',
    'com.gometa.Metaverse', 'com.goodcraft.browser', 'com.gouza.morph', 'com.gowalk.torapp', 'com.gowalk.torbrowser', 'com.gplexdb.Firefox',
    'com.gplexdb.azulbrowse', 'com.gwhizzapps.gwhizzvoice', 'com.haladir.arcmobile', 'com.halalz.kahfbrowser', 'com.hanbang.Sunset-Browser',
    'com.hcloud.vpnbrowser', 'com.heartbrowser.app', 'com.heatherwright.tor', 'com.honghoa.safebrowserfree', 'com.hoverlay.coreApp',
    'com.idemfactor.NextBus', 'com.ihyatech.tahir', 'com.impervious.ios.Browser', 'com.incognitobrowser.incognitobrowserincognitobrowser',
    'com.inkriver.vidle', 'com.instabridge.ios.browser', 'com.instantbits.cast.webvideo', 'com.interfly.rivonbrowser.ios', 'com.internet.browser.search',
    'com.inturnex.SecretWebBrowser', 'com.involta.involtago', 'com.ioslinks.Jungo', 'com.ipc.webhubapp', 'com.isoolate.cyclops-browser',
    'com.jazzbrowser.app', 'com.jdtech.PrivateBrowser', 'com.jonah.browser', 'com.joogps.brim', 'com.joshua.proxybrowser', 'com.junctionseven.Favorites',
    'com.kagi.kagiiOS', 'com.kan.pian', 'com.karenmorley.Searchino-Lite', 'com.keepaware.browser.chrome.ios.dev', 'com.kineticbrowser.free',
    'com.kmorley.Searchino', 'com.kriskraw.veebrowser', 'com.lablinkbrowser', 'com.ld.TakeBrowser', 'com.leon.Lumo', 'com.lovebrowser.Love-Browser',
    'com.lucas.websy', 'com.lucky.incog', 'com.lucy.xok', 'com.lukashrabec.browser', 'com.lyh.browser', 'com.maximko.explorer', 'com.microsoft.msedge',
    'com.miketigas.OnionBrowser', 'com.mine.smart.browser', 'com.minimalapplications.link', 'com.mm.RBroswer', 'com.mo.sbrowser',
    'com.mobidom.MyanmarBrowser', 'com.mobilabs.watchbrowser', 'com.mohakmankani.Private', 'com.mqmedia.privatebrowsing', 'com.mqmedia.reddye',
    'com.mt.proxybrowser', 'com.mx.MxBrowser-iPhone', 'com.myfinancialexpert.safebrowser', 'com.myopenware.MogokBrowser', 'com.nationaledtech.spin',
    'com.naughtytime.Naughty-Privacy-Browser', 'com.naver.whalebrowser', 'com.netzilo.Netzilo-Secure-Browser', 'com.nextapps.nextBrowserVpn',
    'com.nicholas.purus', 'com.nomad5.Cloudy', 'com.norton.vpnbrowser', 'com.notavello.kogabrowser', 'com.oecoway.friendlyLite',
    'com.olsonify.modexclient', 'com.opera.OperaTouch', 'com.opera.gx', 'com.orgaboard.mobileapp', 'com.ourbrowser.ios', 'com.overdesigned.ShareBear',
    'com.papadakis.oniontor', 'com.passifloratech.privateBrowser', 'com.patrickadams.Lion-Browser', 'com.pauldavis.crest', 'com.pentaloop.torbrowser',
    'com.piebrowser.browser', 'com.popularSearch.browsers.fast', 'com.pporinge.browser', 'com.privacy.browser.app', 'com.private.browser.search.app',
    'com.privatebrowser.safebrowser.fastbrowser', 'com.privatebrowser.webbrowser', 'com.protube.video', 'com.proxy.video.browser',
    'com.psiphon3.browser', 'com.pumabrowser.pumabrowser', 'com.puree.browser', 'com.purity.mobile.ios', 'com.quantumquicksurf',
    'com.quick.search.web.browser', 'com.redbrowser.moonapp', 'com.remosoftware.remobrowser', 'com.rickybloomfield.googlewebapps', 'com.roam.app.ios',
    'com.rojao.PrivateBrowser', 'com.rorviv.rorvivbrowser', 'com.roundcherryapps.vpnTor', 'com.rusie1001.NinjaBrowser', 'com.s.kawano.sideBrowser',
    'com.safetoopen.SafeToOpenOnlineSecurityExtension', 'com.savefrom.net.browser.browsing.app', 'com.savysoda.PrivateBrowser',
    'com.savysoda.snowRabbit', 'com.savysoda.split', 'com.scorpio.browser', 'com.sd.blitzBrowser', 'com.sebabajar.TorVPN', 'com.secrete.browser',
    'com.sergdev.browsercalculator', 'com.sfmob.securebrowser', 'com.shakasafe.surf', 'com.sheildbrowser', 'com.showbrowser.sage',
    'com.sigmabrowser.chrome.ios.dev', 'com.simplexsolutionsinc.privatebrowser', 'com.sloopbrowser.www', 'com.slreinertson.avodek',
    'com.smart.global.ios.vpn', 'com.sobro', 'com.socialstech.torbrowser', 'com.solutioncat.proxy.vpn',
    'com.soulbrowser.soul.browser.ai.browser.ad.blocker.soulbrowser', 'com.speed.vpn.smart.vpnmaster.fast', 'com.spicyapps.desktopBrowser',
    'com.startpage.app', 'com.stealthshield', 'com.stevedylandev.Scout', 'com.stoicsoftwares.torvpn', 'com.streamer.torbrowserapp',
    'com.super.fast.security.freevpn', 'com.swipetrack.swipetrack', 'com.tabbrowser.app', 'com.taile.url15', 'com.talon-sec.work.ios',
    'com.talpa.holabrowser.fastweb', 'com.tangerinesoftwarehouse.SpeakingBrowser', 'com.tarvyne.broapp', 'com.techlogix.private.browser',
    'com.thebrowser.app', 'com.thienanstudio.web-browser', 'com.thinkletlabs.browser', 'com.tk.browser.client', 'com.touchberry.tbprivatebrowser',
    'com.toyinswift.chrome', 'com.trisapp.ios', 'com.tuyafeng.Via', 'com.uc.iphone.browser.international', 'com.umair.neutron',
    'com.ume.browser.international', 'com.v.browser', 'com.vbd.searchAi', 'com.vcoder.fast.hd.video.downloader', 'com.vectornest.privatebrowser',
    'com.vertolini.vanbrowser', 'com.vicegax.Web', 'com.vicegax.cookie', 'com.video.browser.pro.lite', 'com.vistepsystems.grombrowser',
    'com.vivaldi.browser', 'com.wavesorsoftware.WaveBrowser', 'com.web.browser.abody', 'com.web.quick.ai.browser', 'com.webbrowse.naviwave.explore',
    'com.webrowser', 'com.webspace.fastbrowser', 'com.webwildSearch.browsers.safe', 'com.wenjie.Browser', 'com.wios.WebBrowser',
    'com.wordouen.LinkBrowserPro', 'com.xprivate.video', 'com.yenpi.incog.browser', 'com.yibo.internet.browser.beam',
    'com.yidianbutong.ImmersiveBrowser', 'com.youssef.developer.Full-Browser', 'com.youxihenshao.browser', 'com.yuanjing.airsearch',
    'com.zachknox.StadiumBrowser', 'com.zhuatang.Blink2', 'com.zoho.primeum.chrome.ios.dev', 'company.thebrowser.ArcMobile2',
    'company.thetool.artmobile', 'con.pnn.ble-browser', 'cz.lycopan.silversecure', 'de.aploi.EyesOut', 'de.icab.iCabMobile', 'dev.eivil.mobile',
    'dk.mochasoft.textbrowser', 'draunt.internet.browser', 'fairy.tools.Browser', 'fastbrowser.privacysafe.search', 'fyi.terracraft.dovetail',
    'gen.atom.universevpn', 'ghost.private.browser', 'gimsotec.Gimso', 'green.flow.browser', 'hero.app.main', 'iSourceBrowser', 'io.arcblock.arcsphere',
    'io.friendly.Friendly-AI', 'io.island.Island', 'io.panyun.PolyshellBrowser.ios.dev', 'ios.gologin.browser', 'jp.airwire.mantaray',
    'jp.co.hde.HDE-Secure-Browser', 'jp.co.lunascape.iLunascape', 'jp.co.lunascape.iLunascape.iPhone.Lite', 'jp.co.techknowledge.Zoomer',
    'jp.cocoamix.web', 'jp.nextset.NextSetSSO', 'jp.tryxia.adblockbrowser', 'jp.urugworks.PrivateBrowserFree', 'ltd.nanairo.Ruru', 'me.bnfy.blanc',
    'miru.Miru-Browser', 'navigateur.web.browseri', 'net.decentr.ios.browser', 'net.midwestcompsol.net.No-History-Web-Browser', 'net.octobrowser.mobile',
    'net.quetta.browser', 'net.sonoda.wb', 'net.upxb.proxy', 'notypestudio.anonbrowser', 'org.cloudcity.webrecorder', 'org.dnite.secretbrowser',
    'org.freevpn.vpn.uk', 'org.herond.browser.app', 'org.lilo.browser.chrome.ios.herebedragons', 'org.mozilla.ios.Firefox', 'org.mozilla.ios.Focus',
    'org.quiche.Browser', 'org.santa.ios.browser', 'pankaj.webliox.browser', 'pi.browser', 'polar.bear.vpn', 'privatebrw.app', 'proxyx.private.browser',
    'quange.com.DTNet', 'ru.reactivephone.MobileSearch', 'ru.yandex.mobile.search', 'sd.qianye.com', 'shell.private.browser', 'site.mises.browser',
    'splitscreen.split.multitask', 'tech.baev.Safe-Browser-with-Auto-Refresh', 'timon.proxy.browser', 'top.linkfun.aweb', 'translatorforsafari',
    'uc.browser.pro', 'uk.co.branon.browserlite', 'vk.loc.loc.trinh.duyet.web.tieng.viet', 'vn.viettel.vbrowser.ios', 'yuce.bowser.mini',
  ],
  vpns: [
    'AdBlockVPNproplus.com', 'Ameo.AMEO-Clash', 'CatVPN.CatVPN', 'FEAL.BuckVPN', 'FEAL.WhaleVPN', 'FEAL.WindVPN', 'Generation-Z-Inc.VPN', 'KREO.Wrab',
    'Uiamau13', 'VPNOne.VPNOne', 'VVPN.amondoc', 'a74AL7RGNS.NetProxy', 'ac.rage.app', 'ai.bebra.ios.client', 'airlink.vpn', 'am.bessy.multi',
    'app.birdo.vpn', 'app.cubalibre.client', 'app.ddibox.ultra', 'app.guardex.vpn', 'app.hayvon.jamanwg', 'app.jumpjumpvpn.jumpjumpvpn', 'app.meduzavpn',
    'app.netvpn.proxy', 'app.nyx.vpn', 'app.rapidvpn.mobile', 'app.saluton.ios', 'app.settings.device', 'app.shieldflow.vpn', 'app.upvpn.apple',
    'app.v2', 'app.vexvpn.connect', 'app.vpnrice.fastandsecure', 'app.xlarva.apple', 'apple.hiddify.com', 'asyncdigital.vpnx', 'bernikovich.vpn',
    'booster.ltd', 'ca.inspiredtech.tigervpn', 'ca.moheektech.khoroosvpn', 'ca.psiphon.Psiphon', 'cc.galaxnet.mintflow', 'cc.shadowfoxSG.client',
    'ccwprl.x65smmPicn.JAJA', 'ch.icstyle.swissvpn', 'ch.protonmail.vpn', 'cn.matefox.app', 'co.allconnected.vpnmaster', 'co.hotspot.vpn.security',
    'co.infinitysoft.vpn360', 'co.jp.sensyusya.VPNGateViewer', 'co.octopus.myvpn', 'co.rocket-apps.ios.vpn', 'com.125471277.game10',
    'com.1964.orbyte.release', 'com.1964.vectron.release', 'com.2clcs1prc', 'com.3svpnfast', 'com.5vnetwork.x', 'com.BffnetworkVPnltco.BFFVpn',
    'com.Cloud.TurboFastVPN', 'com.CyberHaven', 'com.DenCom.NovaVPN', 'com.Dulce.Moose', 'com.Dulce.NetBox', 'com.Dulce.SSHUDPGW', 'com.EB-Suite.EBVPN',
    'com.FFNL.ShieldVPN', 'com.GhostGuardVPN', 'com.Inspaceoffree.app', 'com.MahsaNet.mahsaApp', 'com.Next.VPN', 'com.R3Studio.ChuteiOS',
    'com.ShanghaiDigateTechnologyCompanyLtd.RockNetVPN', 'com.Surf.S5Cloud', 'com.Surf.Saffron', 'com.Turbo.vpn', 'com.UbiVPN.jiasuqi',
    'com.V2Guard661bpk.app', 'com.VPN-Daily-Vault', 'com.VPN-Snake-Lite', 'com.VPNProxyMaster.proxymaster2', 'com.VPNova.cn',
    'com.Windmillaccelerator.vpn', 'com.XVPN.service.app', 'com.a3.planet.fast.vpn', 'com.actmobile.dashvpn', 'com.adguard.TrustTunnel',
    'com.adguard.ios.AdGuardVPN', 'com.aedison.lightningCatVpn', 'com.aegis.ios', 'com.aenth.vpn.AenthVPN', 'com.agentplux.voyager',
    'com.aiclickapp.vpnx', 'com.algoritmico.ios.Passepartout', 'com.alnysoft.proxymgr', 'com.alphacrypt.vpn', 'com.anchorfree.hss', 'com.anycast.bee',
    'com.aobai.aobai-mobile', 'com.apex.tiptop', 'com.apexflow.piavpn.pro', 'com.apna.amtunnellite', 'com.app.armorvpn', 'com.app.sweetsugar',
    'com.app.vpnMasterApp', 'com.app001.SpeedVPN', 'com.appcobber.ovpnspider', 'com.appcobber.ovpnspider-lite', 'com.appcobber.vpnappcobber',
    'com.appsverse.avvpn', 'com.appyogi.vpnapp', 'com.arcanest.app', 'com.argsment.Anywhere', 'com.arif.youplus', 'com.artapps.securewall',
    'com.artfiltersai.apps.vpn', 'com.askor.adblocker', 'com.asmo360.vpn', 'com.asnly.snitunnel', 'com.astrill.apple.iosapp', 'com.atrix.rusvpn',
    'com.audacityitvpn.turboSecureVpn', 'com.aura.apzie', 'com.auralite.apzie', 'com.avast.ios.secureline2', 'com.avg.ios.securevpn', 'com.avira.vpn',
    'com.aviris.app', 'com.bagsopedia.NovaVPN', 'com.banana.vpnapp', 'com.batvpn.app', 'com.bazimo.megavpn', 'com.beautiful.bird',
    'com.beautiful.bird.lite', 'com.beepassvpn.ios.client', 'com.beneera.encrivovpn', 'com.betafish.mobile.ios.AdBlock', 'com.betternet',
    'com.betterone.app', 'com.bigdev.hyper.Hyper', 'com.bitdefender.iosvpn', 'com.bjsmile.homecn', 'com.blancvpn.app', 'com.blessingHin.DiminutiveFly',
    'com.bloomfield.flower', 'com.bluelink.nexus.key.vpn', 'com.bluesunrise.PaperFly', 'com.bobr.vpn1pro', 'com.bofan.v2box', 'com.boltward.client',
    'com.bozi.client', 'com.britvpn.app.ios', 'com.broadpath.NetFreeVPN', 'com.browsec.vpnclient', 'com.btguard.vpn', 'com.buddev.matrix',
    'com.burakgon.dnschanger', 'com.bvpn2', 'com.bvv.bvvddark', 'com.catgirlinnovations.pinkray', 'com.cheezteam.org', 'com.chuanyue.ChuanYueSpace',
    'com.claudvpn.app', 'com.cleanupfree.foxrayvpn', 'com.cloudflare.1dot1dot1dot1', 'com.cobwebvpn.securitynet', 'com.coco.neon.vpn.fly',
    'com.codelio.unlimitedvpn', 'com.coldplay.yellow', 'com.confirmed.lockdown', 'com.connect.vpn.fast.vpn.hotspot', 'com.convertvpn.speedtest',
    'com.cop.CopVPN', 'com.corgi.VPNStart', 'com.corgi.VpnBee', 'com.criticaldyn.simplvpn', 'com.cuebytesvpn.app.macos', 'com.cumulusvpn.app',
    'com.cyberghostsrl.cyberghostvpn', 'com.cyborgate.freevpn.vpnpro.vshield', 'com.cyborgate.vpnmaxpro', 'com.dada.vpn.tunnel', 'com.dafeipeng',
    'com.dajia.vpn', 'com.dancy.FastVPN', 'com.darkmattervpn.darkmatteripk', 'com.dashvpn.mac', 'com.db.FastVPN', 'com.db.connect.free.fire.vpn',
    'com.db.speedVPN', 'com.debotoshdey.vpnproxy', 'com.debugsy.stormdnsios', 'com.departures.connection', 'com.devpool.openvpnFlutterExample',
    'com.deweex.vpn', 'com.dgoodgo.securevpnclient', 'com.diablo.vpn', 'com.didsoft.MyIPHide', 'com.digiport.smartdnsproxyvpn',
    'com.digitalrootstech.private.browser.secure.vpn.proxy', 'com.digitstudios.securezonevpn', 'com.ditouchmediavpn.go', 'com.dusk.veil.DuskVeil',
    'com.dustmediavpn.secureproxy', 'com.earth.free.vpn.earthvpn', 'com.efortnetwork.daddyvpn', 'com.ekhovpn.client.EkhoVpnClient',
    'com.ellevenstudio.EllevenVPN', 'com.embassy6826.another', 'com.emmavpn.vpn', 'com.endorvpn.client', 'com.ethalabs.ethavpn', 'com.eventur.Hide.me',
    'com.evpn', 'com.expressvpn.iosvpn', 'com.f-secure.freedome', 'com.facevpn.lhlh', 'com.famtech.configbox', 'com.fansup.vpn1', 'com.fast.and.furious',
    'com.fast.free.unblock.secure.vpn', 'com.fast.free.unblock.thunder.vpn', 'com.fastex.vpnApps', 'com.fastsecurevpn.app', 'com.fastsurfing.vm',
    'com.fastway.vpn.sable.proxy', 'com.felixvpn', 'com.ffnl.lumo', 'com.findyltd', 'com.flarislabs.openv2ray', 'com.flowvpnlite.wind',
    'com.fluxflux.fluxflux', 'com.fly.ultra.free.vpn.high', 'com.flyinc.FlyClient', 'com.flykey.bluevpn', 'com.flykey.flyvpn1', 'com.fortress.liang',
    'com.free.accelerator.top', 'com.free.app.open', 'com.free.app.open.lite', 'com.free.secure.fast.vpn', 'com.free.vpn.convert.ParserVPN',
    'com.free.vpn.germany.planet', 'com.free.vpn.hotspot.secure.vpnify', 'com.free.vpn.india.planet', 'com.freefastconnect.vpn',
    'com.freevpn.fast.cat.pro', 'com.freevpn.fastvpn', 'com.freevpn.site', 'com.freevpn.vpn.fast.simple', 'com.freevpnapp.freevpn', 'com.freevpnapp.vpn',
    'com.fsecure.dc.safebrowser', 'com.fspl.proxy.fire.vpn.app', 'com.futuremind.wpad', 'com.fyrolabs.kiree', 'com.gabcloudtech.myvpn',
    'com.gala.speedgoup', 'com.galaxylab.nebula', 'com.gateway.vpn', 'com.gdl.frostvpnios', 'com.geekieapps.whorlvpn', 'com.geniox.GenioxVPN',
    'com.gmm.proxyclient', 'com.gnu.vpn', 'com.gokceonur.fast-vpn', 'com.goodbenya.developer.befreevpn', 'com.goose.tools.proxy', 'com.gopoke.ios',
    'com.greennetapp.vpn', 'com.gryhat.citadelguardian', 'com.guardgears.shield', 'com.guardigyhz.wila', 'com.guruvpn.app', 'com.gyrfalcon.vpn',
    'com.hako.network', 'com.hammerproxyorg.hammerproxy', 'com.haolin.shadowx', 'com.harristech.vpn', 'com.hearing', 'com.heni.haz.App2',
    'com.hex-a.proxyQuick', 'com.hexvpn.mobile', 'com.heysocks.ios', 'com.hideipvp.ios.hideipvpn', 'com.hideon.vpn2025', 'com.hirovpn.vpn',
    'com.hitKVPN.po', 'com.horsltd.Matreshka', 'com.hotpro.vpn', 'com.hotspotvpn.super4-ios', 'com.hyprtunnel.macos', 'com.hzcloud.vpn',
    'com.i2vpn.i2vpn', 'com.i9vpn.i9vpn', 'com.icevpn.wifisecurity', 'com.ihide', 'com.ihighsecapps.vpnsix', 'com.inspiritum.securevpn',
    'com.ios.eaglevpn', 'com.ios.huyue', 'com.ios.urban-vpn-cyber-security', 'com.ipvanish.ios.IPVanish', 'com.iron.vpn', 'com.ironguard.vpn',
    'com.ishark.freevpn', 'com.iuiosappijs', 'com.ivansoft.VPN', 'com.iwasel2', 'com.jampjamp.freevpn.unlimited', 'com.jiajia.vpn', 'com.jipjip.vpn',
    'com.jironimo.Moon-VPN2.VPNMoonJironimoApplage', 'com.jkcoxson.LocalDevVPN', 'com.jumper.net.solutions.vpn', 'com.kappyvpn.app',
    'com.kareller.app.fastydnschanger', 'com.kekvpn.app', 'com.kewen.lus', 'com.khrabryi.pixel.proxy', 'com.kitslabs.Kitsunebi',
    'com.kitslabs.production.Leaf', 'com.kmi.moonivpn', 'com.kolpolok.symlexVPN', 'com.kuiperslibertas.securefox', 'com.kyraa.vpn.ultimate',
    'com.lead.vpnrise', 'com.leapcloud.ufv', 'com.lemonka.LKVPNClient', 'com.lemonka.freevpncli', 'com.lightningnetwork.jsq', 'com.lightray.apple',
    'com.ligulfzhou.freevpn', 'com.liondev.candylink.ios', 'com.lionvpnapp.pro', 'com.logomotiv.zgc', 'com.logonbox.vpn.Client', 'com.lolavpn',
    'com.lonavpn', 'com.lovebridgevpn.mobile', 'com.lukayn.ratatosktool', 'com.lukayn.ratatoskvpn', 'com.luyunyue.vpn', 'com.lychee.vpn.supervpn.speed',
    'com.lyh.flowvpn', 'com.mango.v2raytun', 'com.mao.super.speed', 'com.maoxu.shallx.app', 'com.maplelabs.vpn', 'com.marshallvpn.app',
    'com.mate.xy.vpn', 'com.megasoftware.eva', 'com.meilingnet.fastnetd', 'com.merchpatrol.wgaethervpn', 'com.metaphase.finalvpn', 'com.metrovpn.ios',
    'com.mindspark.mivpnapp', 'com.mirror.cjl.meta.yvpn', 'com.misterovpn.misterovpn', 'com.mistyvpn.ios', 'com.mobidia.My-Data-Mgr',
    'com.mobime.vpnsolution', 'com.mobixoftapps.justvpn', 'com.modern.green', 'com.monobytetech.adblocker.naka', 'com.monster.vpn.pro',
    'com.mrrobotmouse.gamevpn', 'com.mtdeveloper.Grootray', 'com.mushtrip.simplevpn', 'com.mysteriumvpn', 'com.nbfast.global.speed.vpn',
    'com.net.host.vpn.xiongvpn', 'com.netquest.onemeter.vpn', 'com.network.gotovpn', 'com.newnode.vpn', 'com.nexus.secure.vpn', 'com.niu.plush',
    'com.nord.shield.vpn', 'com.nordvpn.NordVPN', 'com.northghost.touchvpnios', 'com.northghost.veepee', 'com.nuvpn.app',
    'com.oasiscore.unlimitedlinksvpn.wuxianlian', 'com.obscura.bratvpn', 'com.oliverapps.VPNKit', 'com.one.magic.metric.mgc.NewMagic', 'com.oppavpn.ios',
    'com.opticalvpn.vpn', 'com.optimal.vpn', 'com.oryxvpn.ios', 'com.osy86.Purple-Haze', 'com.ourfreehome.hotspot.vpn', 'com.oversecure.vpn',
    'com.ovpn.ios', 'com.own.vpn', 'com.owntunnel.app', 'com.pandafree.proxy', 'com.pandapro.proxy', 'com.pandavpn.fast.proxy', 'com.papayavpn.app',
    'com.passiflora.adblockvpn', 'com.pawvpn.iosvpn', 'com.peach.app', 'com.persec.BullVPN', 'com.personalinternetaccess.mulidvicesVPN',
    'com.phantom.aso', 'com.piacent.vpnerve.ios', 'com.pioneer.pioneer', 'com.pkfw.cyberocket.ios', 'com.platolite.ios', 'com.platopro.iOS',
    'com.platovpn.vpn', 'com.platoxvpn.apple', 'com.playstone.Violet', 'com.playstone.oriole', 'com.polamgh.ali.AzadiTunnel', 'com.potatovpn',
    'com.premiervpn.app', 'com.primecodetech.mercuryvpn', 'com.privatasolutions.vpn', 'com.privateinternetaccess.ios.PIA-VPN', 'com.privax.hmaprovpn',
    'com.privonex.privonex', 'com.proxy.fastnode', 'com.proxycapture.app', 'com.psyvpn.app', 'com.purevpn.ios.PureVPN', 'com.purplit.narovpn',
    'com.pvpn.privatevpn', 'com.qdnetrail.hua', 'com.qdtiktok.easyvpn', 'com.qiu.boss.first', 'com.quan.brother.secure.vpn', 'com.quantum4u.vpnApp',
    'com.queen.vpn', 'com.quickly.connect.vpn', 'com.quix.vpn.private.proxy', 'com.rabbithole.RabbitHole', 'com.rapidvpnapp.ios', 'com.ray.litter.stars',
    'com.rayray.proxy', 'com.redvpn.ios', 'com.reliablehosting.StrongVPN', 'com.reshu.vpn', 'com.rommanapps.vpn', 'com.rooxissecurityapp',
    'com.routiq.networkconsole.001', 'com.safe.unlimit.vpn.fortify', 'com.sagcompany.green', 'com.samoukale.jaxvpn', 'com.scheler.superproxy',
    'com.secu.hive.privacy.app', 'com.secubytes.utunnel.ios', 'com.secure.vpn.proxy.fast.server', 'com.securehorizon.vpnapp.di', 'com.securelinkvpn',
    'com.securemevpn.app', 'com.securepaidvpn.app', 'com.securevpn.SecureVPN', 'com.securewebvpn', 'com.selam.vpn', 'com.setupvpn.main',
    'com.shadowlabs.cornvpn.CornVPN', 'com.shoplex.plexvpn', 'com.siilingou.vpnexpert', 'com.simnetiq.vpnreact', 'com.simple.blackcat.ios',
    'com.simplexsolutionsinc.vpnguard', 'com.singtozero.stab', 'com.situstechnologies.OBox-M.iOS', 'com.situstechnologies.OXray', 'com.skev.proxy.ten',
    'com.skyensolutions.fast.vpn', 'com.skyvpn.app', 'com.smartnet.vpn4ios', 'com.snowd.ios', 'com.solenos.safevpn',
    'com.solidify.protection.web.security.app', 'com.solospeed.ios', 'com.spaceit.flowvpn', 'com.spaceit.fortifyvpn', 'com.spagreen.vpnmine',
    'com.spark.vpn.app', 'com.specmastersia.proxsecurevpn', 'com.speedlinktoo.app', 'com.speedshopvpn', 'com.speedy.vpn.fast', 'com.spout.app.vpn',
    'com.squirrelaccelerate.app', 'com.stable.vpn.fast.secure.vpn', 'com.starlordsg.vpn.robot', 'com.stealth.aos', 'com.stolitomson.vpn',
    'com.sudosecuritygroup.Guardian', 'com.sufengspeeder.ios', 'com.super.free.supervpn', 'com.super.free.vpn.config', 'com.superbear',
    'com.superoversea', 'com.supersoft.SuperVPN', 'com.supervpn.vpn.free.proxy', 'com.surfshark.vpnclient.ios', 'com.surfshell.proxy', 'com.sw.rain',
    'com.swift.vpn.betensh', 'com.swiftguard.vpn.free.strong', 'com.swisscows.vpn', 'com.symantec.securewifi', 'com.sync.PowerVPN',
    'com.talnirapps.proxyguardpro', 'com.teamkempa.tree', 'com.tech.whalepro', 'com.techconnect.hitvpn', 'com.techlancer.netvpn', 'com.techvpn.app',
    'com.teklan.vpn', 'com.telegramvpn.vpn', 'com.ten.fast.vpn.super.uncle', 'com.teng.ify.master.vpn', 'com.thankvpn.client', 'com.thefreevpn',
    'com.tikvpn.tikvpn', 'com.tiptop.free.super', 'com.tiptop.free.super.fast.link', 'com.titanvpn.app', 'com.titanxvpn.securenet', 'com.tlink.sasavpn',
    'com.tocavpn.client', 'com.top.easy3.freevpn.fast', 'com.toplinkc.foxexcellent', 'com.trendmicro.mobile.iOS.TMPWP', 'com.triangle.VPNTriangle',
    'com.trust-vpn.vpn', 'com.ttbvpn.mobile', 'com.tunnelbear.ios.TunnelBear', 'com.tuoyou.cnvpn', 'com.turboapps.DotVPN',
    'com.turbofastunlimitedsuper.vpn', 'com.uis.seepervpn', 'com.unblock.fast.secure.vpn.lite.proxy', 'com.unblockrvpn.app',
    'com.underwwwater.vpppn-ios', 'com.unlimited.job.lite', 'com.unlimited.job.unlimit', 'com.unlimited.vpn', 'com.unlimitedvpn.free.fast',
    'com.usastreamingtv.vpnios', 'com.v2.vpn.security.free', 'com.vaavix.atmosvpn', 'com.vanyavpn.ios.client', 'com.vasu.secure.fast.vpn',
    'com.vaultvpn.faststep', 'com.vectorvpn.client', 'com.veepn.open', 'com.velari.Velari', 'com.veloguardian.client', 'com.venuscloud.tegant.vpn',
    'com.verity.vpn111', 'com.vfulup.vpn', 'com.vice.vpn', 'com.vinevpn.app', 'com.vioholdings.neravpn.ios', 'com.vipn.app', 'com.visionae.visionvpn',
    'com.vlessguard.connect', 'com.volttunnel.Volt', 'com.vonmatrix.NapsternetV', 'com.vox.vpn', 'com.vpn.apps', 'com.vpn.cat',
    'com.vpn.expert.secure.vpn.proxy', 'com.vpn.farm', 'com.vpn.fastest.vpn.proxy.master', 'com.vpn.flyppyfreeplus', 'com.vpn.free.plus.vpro.tool',
    'com.vpn.freevpn.fastvpn.simple', 'com.vpn.ifylite.vpnfree.lite', 'com.vpn.itop', 'com.vpn.kernel.core.hex', 'com.vpn.lat', 'com.vpn.malers',
    'com.vpn.ninja.lg', 'com.vpn.onesvpn', 'com.vpn.peer', 'com.vpn.proxymaster', 'com.vpn.proxyme', 'com.vpn.quick.super.QuickVPN1',
    'com.vpn.secure.proxy', 'com.vpn.tools.bitter.BitterVpn', 'com.vpn.vpn369', 'com.vpn.vpnify.vpnfree.vpnsuper', 'com.vpn.vpnrussia', 'com.vpn1.hoxx',
    'com.vpnappvpn.VPNApp', 'com.vpnbottle.melon.unblock.fast.vpn', 'com.vpnfreely.siloseattle', 'com.vpnfreeunlim.app', 'com.vpngratis.freevpngratis',
    'com.vpnhood.connect.ios', 'com.vpnintouch.www', 'com.vpnmaster.VPNOneTap', 'com.vpnn.guardVPN', 'com.vpnprivate.free', 'com.vpnproxysuper.vpnapp',
    'com.vpnservice.TurtleVPN', 'com.vpnzo.app', 'com.vpr.privnet', 'com.vsecure.internet', 'com.vteam.ios2', 'com.vtnv-solutions.le-vpn',
    'com.wangruitiandi.WangzheVN', 'com.warplanev.tang', 'com.warpvpn.data', 'com.warrior.evovpn', 'com.watfaq.ChocLite', 'com.wergames.wavevpn',
    'com.whalevpn.whalevpn', 'com.wifisecurityapp', 'com.windscribe', 'com.wireguard.ios', 'com.wireguardpro.vpn', 'com.wirevpn.free',
    'com.wiz.astro.vpn', 'com.wizstudio.cheapvpn', 'com.worbert.vpn', 'com.workingvpn.ios', 'com.wuxichaorongtechnologycoltd.LiveWireGuard',
    'com.wwmaker.secure360', 'com.x1vpn.xiashijsq', 'com.xk72.Charles', 'com.xsvpn.free.turbofast', 'com.xtool.vpn', 'com.xuanfeng.jisu',
    'com.xuy.speed', 'com.xvpn', 'com.ydc.vpnapp', 'com.yetivpn.mastersecure.bestvpnproxy', 'com.yhixmo.em5go4', 'com.yogaltd.mvapp',
    'com.yskgkm.vpnclient.ios', 'com.yz.ios.SuperVPN', 'com.zenith.jump', 'com.zephyravpn.hotspot.open', 'com.zerofire.fastvpn', 'com.zeus.vpn.ios',
    'com.zfinancelimited.patriot', 'com.zfree.ziofreevpn', 'com.zibvpn.app', 'com.zoogvpn.ios', 'com.zozed.printvpn', 'com.zwmxva.run',
    'com.zyravpn.app', 'con.superpro.com', 'con.twentyfiveaugusts.com', 'connect.free.vpn.super.secure', 'd4dns1.dnschangeripv6',
    'dev.hexasoftware.V2Box', 'dev.tfox.proxy', 'digiteka.OctohideVpn', 'eco.tachyon', 'efficy.svJumpTool.com', 'eu.axioma-vpn.app', 'evpn.biz.wePN',
    'exo.vpn.app', 'freespace.coinis.com', 'freevpn.vpn', 'fsl.MasterVPN', 'ge.deploy.vpn-app', 'ge.fournet.proxy',
    'guard.trust.security.mobile.private.app', 'halovpn', 'halovpn.lite', 'hasimbas.envpn', 'hidemyname.vpn', 'hope.of.village', 'hossin.asaadi.V2Box',
    'hotspot.vpn.open.proxy.vpn', 'hula.pro', 'hulavpn', 'ideasToCode.CustomDNS', 'inc.hebergement.peach', 'io.arcotec.cosmovpn', 'io.deveem.vpn.global',
    'io.line.fast.vpn', 'io.norselabs.dvpn', 'io.norselabs.vpnq', 'io.privado.ios', 'io.radarvpn.app.ios', 'io.speedtop.app', 'io.vektorapp.client',
    'iupx.cherryvpn', 'jonyvee.vpnapp', 'llc.kosmosconnection.vpn', 'localhost.lunar', 'lumavisionapp', 'me.seed4.app.ios', 'me.vipass.app',
    'media.upstate.vpnify.app', 'metavpn.ios', 'mobi.bgn.gamingvpn', 'mobi.mobilejump.freevpn', 'mobi.mobilejump.vpn', 'mtrx.top.app',
    'net.4uvpn.FourUVPN', 'net.arkvpn.ios', 'net.avogate', 'net.avovpn.avocvpn', 'net.bbvpn.ios', 'net.blocka.app', 'net.dreamdownloader.vpn',
    'net.hyperorbit.app.fast', 'net.instaberry.hubvpn', 'net.ivpn.clients.ios', 'net.metareverse.vpnverse', 'net.mullvad.MullvadVPN',
    'net.obscura.vpn-client-app-ios', 'net.okvpn.app', 'net.openvpn.connect.app', 'net.owl.Spectre', 'net.poort.wireguardpeermanager',
    'net.todayvpn.app', 'net.torguard.iphone', 'net.unicornvpn.iuv', 'net.vypn.next', 'network.deeper.dpn.app', 'network.los.aa', 'network.zic.app.vpn',
    'ngse.tiptopvpn.team', 'nz.mega.MEGAVPN', 'online.privatevpnproxy.ios', 'org.amnezia.AmneziaVPN', 'org.amneziaUnipessoal.DefaultVPN',
    'org.dcfvos.vfree.flutterFree', 'org.flylinker.jp.network.feilinkapp', 'org.freevpn.vpn', 'org.freevpn.vpn.us', 'org.fri-gate.fvpnfree',
    'org.getlantern.lantern', 'org.greatfire.vpn', 'org.hola.hola2', 'org.horizonvpn.ios.HorizonVPN.App', 'org.mozilla.ios.FirefoxVPN',
    'org.native.vpninuae.vpn', 'org.redshieldvpn.app.ios', 'org.try2catch', 'org.yuix.UnblockMasterVPN', 'production.hitvpn',
    'qingjin.VeryPromptNetFaster', 'rocket.vpn', 'ru.icedigital.VPNMax', 'run.qingzhou.app.qz', 'sa.ornetvpn', 'securebundlesolutionvpn',
    'solamber.com.security.protection.mobile.app', 'space.manus.usm.proxy.t20250404151625', 'space.vturbo.app', 'stardustvpn.com', 'su.ffg.happ',
    'super.vpn.proxy.master.guardx', 'supervpn.free.vpn.proxy', 'symaro.app.LodeStone', 'tap.prime.vpn', 'tech.hexa.vpn', 'technology.master.vpn',
    'timon.kiwi.vpn', 'timon.kiwi.vpn.premium', 'toggle.vpn', 'top.yalaso.neo.vpn', 'ufovpn.unblock.proxy.vpn', 'uk.axisvpn.MyVPNApp',
    'uk.co.bewhere.vpn.us', 'uk.co.gtcap.anonine', 'uk.co.gtcap.boxpn', 'uk.skynet.PolessVPN', 'uk.trinh.ProxySwitchboard.ios', 'us.pala.Eggplant',
    'us.tinystone.vpn.ui', 'us.ultrasurf.fqcdn.ios', 'vpn.GlobalUnlimited', 'vpn.HotSpot.Unlimited', 'vpn.better.com', 'vpn.vpn.proxy', 'vpn.vpn.vpn',
    'vpnfree.app', 'vpnproxymaster.vpnapp', 'vpnredcat.com.VPNClient', 'work.js7.apps.tools.quickq', 'world.letsgo.booster.ios.general',
    'world.vpn.master', 'ws.stash.app', 'xyz.aiappshub.max', 'xyz.aiappshub.smart', 'xyz.vpn.app', 'zone.trust.vpn2',
  ],
};
