// Run with:  node tests/smoke_test.mjs   |   scripts/test.sh (macOS, nothing to install)
import { MUNCHEYE, MUNCHEYE_URL, JV, JV_URL, LIST } from './fixtures/pages.mjs';
import { parseLaunchPage, parseMunchEyeList } from '../lib/parser.js';
import { scoreOffer, classify, vendorCounts } from '../lib/scorer.js';
import { PRODUCTS, VIP } from '../lib/config.js';
import { can, limits, lockedCount, progress, bundleOffer, FEATURES, expand } from '../lib/entitlements.js';
import { sampleOffers } from '../lib/samples.js';
import { blankWave, generateWave, textFiles, auditWave, pageFor, quota, monthKey } from '../lib/wave.js';
import { SEQUENCES, composePost, hooks, launched } from '../lib/copy.js';
import { TEMPLATES, THEMES, templateAllowed } from '../lib/templates.js';
import { buildCard, checkCard } from '../lib/cards.js';
import { lintCopy, hasDisclosure } from '../lib/compliance.js';
import { applyRewrite } from '../lib/ai.js';
import { makeZip, crc32, utf8 } from '../lib/zip.js';
import { easternEpoch } from '../lib/util.js';
import { createLicenseApi, memoryStore } from '../server/license-core.js';

const log = typeof print === 'function' && typeof document === 'undefined' ? print : console.log, results = [];
const ok = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const eq = (a, b, m = '') => ok(JSON.stringify(a) === JSON.stringify(b), `${m} expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
const test = async (name, fn) => { try { await fn(); results.push([true, name]); log('ok    ' + name); } catch (e) { results.push([false, name]); log(`FAIL  ${name}\n      ${e.message}`); } };
const TODAY = '2026-12-22', brand = { name: 'Sam Rivers', handle: '@samrivers', domain: 'samrivers.example', primary: '#ffee00', disclosure: '' };
const make = (o, ents = ['fe'], set = {}) => generateWave(blankWave(structured(o), set), { brand, ents, today: TODAY }), structured = o => JSON.parse(JSON.stringify(o));

await test('parser: MunchEye page', () => {
  const o = parseLaunchPage(MUNCHEYE, MUNCHEYE_URL);
  eq([o.name, o.vendor, o.launchDate, o.launchTime, o.price, o.commission, o.network, o.niche], ['ListingLens', 'Dana Whitlock', '2027-01-14', '11:00', 27, 50, 'WarriorPlus', 'publishing']);
  eq(o.otos, [{ name: 'OTO 1: Unlimited Listings', price: 37 }, { name: 'OTO 2: Template Vault', price: 27 }]);
  eq([o.jvUrl, o.salesUrl, o.affRequestUrl], ['https://example.com/jv', 'https://muncheye.com/offer?launch=1', 'https://warriorplus.com/aff-sell/o/abc123']);
  eq([o.hasDemo, o.refundDays, o.redFlags], [true, 30, []]); ok(o.what.startsWith('ListingLens checks'), o.what);
});
await test('parser: JV page, red flags, unsafe links dropped', () => {
  const o = parseLaunchPage(JV, JV_URL);
  eq([o.name, o.vendor, o.launchDate, o.launchTime, o.price, o.commission], ['ProfitStorm Vault', 'TK Launches', '2027-01-09', '09:00', 17, 100]);
  eq(o.otos.map(x => x.price), [97, 197, 497]); eq(o.salesUrl, ''); eq(o.jvUrl, JV_URL);
  const ids = o.redFlags.map(f => f.id); for (const id of ['income', 'guarantee', 'effortless', 'loophole', 'scarcity', 'nowork', 'demo', 'steep']) ok(ids.includes(id), 'missing flag ' + id);
});
await test('parser: MunchEye calendar, plain text, junk', () => {
  const l = parseMunchEyeList(LIST); eq(l.map(o => [o.name, o.vendor, o.launchDate, o.price, o.commission, o.featured]), [['Alpha AI', 'Ana Bell', '2027-01-20', 37, 50, true], ['Beta Kit', 'Cy Dee', '2027-01-22', 17, 100, false], ['Gamma Workflow Kit for Teams', 'Eve Fox', '2027-01-23', 7, 50, false]]);
  eq(classify(l[0], vendorCounts(l, TODAY), TODAY), 'hot');
  const t = parseLaunchPage('Product: Foo Kit\nVendor: Jo\nLaunch Date: 12 March 2027\nPrice: $19\nCommission: 60%\nOTO1: Pro $47'); eq([t.name, t.vendor, t.launchDate, t.price, t.commission, t.otos.length], ['Foo Kit', 'Jo', '2027-03-12', 19, 60, 1]);
  const p = parseLaunchPage(MUNCHEYE.replace(' $27 <', ' 14.95 <').replace("content='27'", "content='1495'")); eq(p.price, 14.95, 'visible price wins');
  const h = parseLaunchPage(MUNCHEYE.replace(/<p>APPLY NOW.*?<\/p>/, '<p>First To Market: Brand New ChatGPT Killer That Publishes And Sells Unlimited For You At A One-Time Price</p>')); eq(h.redFlags.map(f => f.id), ['effortless', 'novelty']); ok(!/Killer/.test(h.what)); ok(scoreOffer(h).badge !== 'GREENLIGHT');
  eq(parseLaunchPage('').name, ''); eq(parseMunchEyeList('<p>x'), []);
});
await test('scorer: deterministic score and all three badges', () => {
  const s = sampleOffers(TODAY).map(scoreOffer); eq(s.map(x => x.badge), ['GREENLIGHT', 'CAUTION', 'SKIP']);
  eq(sampleOffers(TODAY).map(scoreOffer), s); for (const x of s) { ok(x.score >= 0 && x.score <= 100); eq(x.score, x.parts.reduce((a, p) => a + p.score, 0)); ok(x.parts.length === 5 && x.parts.every(p => p.score >= 0 && p.score <= 20)); }
  ok(scoreOffer(parseMunchEyeList(LIST)[0]).badge === 'CAUTION', 'thin data must not read as Skip or Greenlight');
});
await test('entitlements: every tier, lite tier and the VIP bundle', () => {
  const fe = ['fe']; for (const f in FEATURES) ok(!can(fe, f), 'FE must not include ' + f); for (const f in FEATURES) ok(can(['vip'], f), 'VIP must include ' + f);
  for (const f in FEATURES) for (const p of PRODUCTS) eq(can(['fe', p.id], f), FEATURES[f].by.includes(p.id), p.id + '/' + f);
  eq([limits(fe).waves, limits(['fe', 'oto1_lite']).waves, limits(['fe', 'oto1']).waves === Infinity], [5, 25, true]); eq([limits(fe).brands, limits(['fe', 'oto1_lite']).brands], [1, 3]);
  eq([lockedCount(fe), lockedCount(['fe', 'oto2']), lockedCount(['fe', 'oto1_lite']), lockedCount(['vip'])], [5, 4, 4, 0]); eq(progress(fe), { unlocked: 1, total: 6, percent: 17 });
  ok(can(['fe', 'oto3_lite'], 'radar') && !can(['fe', 'oto3_lite'], 'autoLaunch')); ok(expand(['vip']).has('oto5'));
  eq(TEMPLATES.filter(t => templateAllowed(t, limits(fe))).length, 2); eq(TEMPLATES.filter(t => templateAllowed(t, limits(['fe', 'oto2_lite']))).length, 17); eq(TEMPLATES.filter(t => templateAllowed(t, limits(['vip']))).length, 32); eq(THEMES.filter(t => t.pro).length, 10);
});
await test('bundle: saving is real arithmetic and hides when it costs more', () => {
  const rest = PRODUCTS.filter(p => p.id !== 'fe').reduce((a, p) => a + p.price, 0), b = bundleOffer(['fe']); eq(b.saving, rest - VIP.price); eq(b.worthIt, rest > VIP.price); ok(b.saving >= 100, 'Core buyers should save $100 or more'); eq(bundleOffer(['fe', 'oto1', 'oto4', 'oto5']).worthIt, false);
});
await test('quota: five waves a month on Core', () => { const k = monthKey(new Date(2026, 11, 22)), d = new Date(2026, 11, 22); ok(quota({ [k]: 4 }, ['fe'], d).ok); ok(!quota({ [k]: 5 }, ['fe'], d).ok); ok(quota({ [k]: 5 }, ['fe'], new Date(2027, 0, 1)).ok); ok(quota({ [k]: 500 }, ['vip'], d).ok); });
await test('wave: complete compliant kit for every sample, length and tier', () => {
  for (const o of sampleOffers(TODAY)) for (const days of [3, 4, 5, 7]) for (const ents of [['fe'], ['vip']]) for (const usedIt of [false, true]) {
    const w = make({ ...o, usedIt }, ents, { days, channels: { facebook: true, instagram: true, email: true, video: true, bonusPage: true } }); eq(w.status, 'FINISHED'); eq(w.out.posts.map(p => p.kind), SEQUENCES[days]); eq(w.out.cards.length, 4); eq(w.out.bonuses.length, 3); eq(w.out.emails.length, ents[0] === 'vip' ? 5 : 1); eq(!!w.out.video, ents[0] === 'vip');
    eq(auditWave(w, brand), []); const all = textFiles(w, brand).map(f => f.data).join('\n'); ok(!/undefined|null|NaN|\[object/.test(all), 'broken placeholder'); ok(!/\$500|secret system/.test(all), 'vendor hype leaked');
    if (!usedIt) ok(!/I’ve used it|I've used/.test(all), 'claims hands-on use');
    for (const p of w.out.posts) for (const c of ['facebook', 'instagram']) ok(hasDisclosure(composePost({ ...p, disclosure: '' }, c, w.offer, brand)), 'disclosure must come back');
  }
});
await test('copy: never guesses what a product is or who it is for', () => {
  const page = (name, niche, text) => parseLaunchPage(`<title>${name} - Ann Lee</title><div class="product_info"><table><tr><td>Vendor:</td><td>Ann Lee</td></tr><tr><td>Product:</td><td>${name}</td></tr><tr><td>Launch Date:</td><td>2026-12-27</td></tr><tr><td>Niche:</td><td>${niche}</td></tr></table></div><p>${text}</p>`, 'https://muncheye.com/x');
  const trade = page('Rebel Vault', 'Bizopp', ''), leads = page('LeadBox AI', 'Bizopp', 'LeadBox AI shows you buyers who have a problem and what you could sell them to fix it. The AI agent writes the pitch.'), puff = page('EverSite', '', 'EverSite introduces a whole new category of LIVING WEBSITES that work around the clock.'), clips = page('ClipBox', 'Software', 'ClipBox is an AI tool that turns one long video into short clips with captions.');
  eq([trade, leads, puff, clips].map(o => [o.niche, o.audience === '']), [['general', true], ['general', true], ['general', true], ['ai', false]]); eq([trade.what, puff.what], ['', '']); ok(leads.what.startsWith('LeadBox AI shows'));
  for (const o of [trade, leads, puff]) for (const days of [3, 7]) for (const ents of [['fe'], ['vip']]) {
    const w = make(o, ents, { days, channels: { facebook: true, instagram: true, email: true, video: true, bonusPage: true } }), all = textFiles(w, {}).map(f => f.data).join('\n') + pageFor(w, { brand: {}, ents }) + JSON.stringify(w.out.cards);
    ok(!/undefined|null|NaN|If {2}|Built for: \.|made for \.|affiliate marketers|content every week|LIVING|sales page leans/.test(all), o.name + ': ' + all.match(/.{40}(?:undefined|null|NaN|If {2}|Built for: \.|made for \.|affiliate marketers|content every week|LIVING|sales page leans).{0,40}/)); eq(auditWave(w, brand), []); if (!o.what) ok(!/in plain English/.test(all));
  }
  ok(scoreOffer({ ...puff, redFlags: [...puff.redFlags, { id: 'income', severity: 'high' }] }).badge === 'CAUTION', 'blank facts must not read as a Skip');
  for (let s = 0; s < 14; s++) ok(hooks(trade, 10, s).length === 10 && hooks(trade, 10, s).every(h => typeof h === 'string' && !/^:|If {2}/.test(h)));
  const told = make({ ...trade, what: 'It teaches a rules-based way to plan trades', audience: 'people learning to trade' }); ok(told.out.posts[1].body.includes('Built for: people learning to trade.') && told.out.posts[1].body.startsWith('It teaches'));
});
await test('copy: wording matches the day each post goes out', () => {
  const o = { ...sampleOffers(TODAY)[0], launchDate: '2026-12-27' }, at = (today, days) => { const all = []; for (let i = 0; i < 6; i++) { const w = generateWave(blankWave(structured({ ...o, name: 'Lens ' + i }), { days }), { brand, ents: ['fe'], today }); all.push(...w.out.posts); } return all; };
  for (const today of ['2026-12-20', '2026-12-26', '2026-12-27', '2027-01-15']) for (const days of [4, 7]) for (const p of at(today, days)) { const t = p.hook + p.body; if (p.date >= o.launchDate) ok(!/before it launches|New launch on my radar/.test(t), p.date + ' ' + t); if (p.date > o.launchDate) ok(!/It opens/.test(t), p.date + ' ' + t); if (p.date < o.launchDate) ok(!/It opened/.test(t), p.date + ' ' + t); }
  eq([launched(o, '2026-12-26'), launched(o, '2026-12-28'), launched({}, '2026-12-28')], [false, true, false]);
});
await test('cards: 1080×1350, inside margins, no overlap, all templates', () => {
  const long = { ...sampleOffers(TODAY)[0], name: 'The Extraordinarily Long Product Name That Never Seems To End 2027 Commercial Edition', what: 'It does a great many things for a great many people in one long sentence that keeps going. '.repeat(3) };
  for (const o of [...sampleOffers(TODAY), long]) for (const t of TEMPLATES) for (const copy of make(o).out.cards) for (const branding of [false, true]) { const c = buildCard(copy, { template: t, brand: { ...brand, logo: branding ? 'x' : '' }, branding }); eq([c.width, c.height], [1080, 1350]); eq(checkCard(c), [], t.id + '/' + copy.kind); }
});
await test('bonus page: standalone, disclosed, escaped, white-label gated', () => {
  const o = { ...sampleOffers(TODAY)[0], affiliateLink: 'https://example.com/go?a=1&b=2', name: 'Lens <img src=x onerror=alert(1)>' };
  for (const t of THEMES) { const w = make(o, ['vip']), h = pageFor(w, { brand, ents: ['vip'], theme: t.id }); ok(h.startsWith('<!DOCTYPE html>') && h.trimEnd().endsWith('</html>')); ok(!/<(?:link|script|img)[^>]+(?:src|href)=["']?http/i.test(h), 'external asset'); ok(!h.includes('<img src=x'), 'unescaped'); ok(h.includes('href="https://example.com/go?a=1&amp;b=2"')); ok(h.indexOf('Affiliate disclosure') < h.indexOf('<h1>'), 'disclosure first'); ok(!h.includes('Powered by')); eq(lintCopy(h.replace(/<[^>]+>/g, ' ')), []); }
  const fe = pageFor(make(o), { brand, ents: ['fe'], theme: 'dark-saas' }); ok(fe.includes('Powered by Launch Copilot')); ok(!fe.includes('samrivers.example'), 'domain is an OTO 2 feature'); ok(fe.includes('background:#ffffff'), 'premium theme must fall back');
  ok(!pageFor(make({ ...o, affiliateLink: 'javascript:alert(1)' }), { brand, ents: ['fe'] }).includes('javascript:'));
});
await test('AI: bad or non-compliant rewrites are rejected', () => {
  const cur = [{ subject: 'a', body: 'Affiliate link here' }, { subject: 'b', body: 'c' }];
  const r = applyRewrite('emails', cur, 'Sure: [{"subject":"New","body":"Fresh"},{"subject":"Earn $500 a day","body":"x"}]', ''); eq(r.value[0].subject, 'New'); ok(hasDisclosure(r.value[0].body)); eq(r.value[1], cur[1]); eq(r.kept, 1);
  for (const bad of ['nope', '[]', '{"a":1}']) { let threw = false; try { applyRewrite('emails', cur, bad, ''); } catch { threw = true; } ok(threw, bad); }
});
await test('zip and launch time', () => {
  eq(crc32(utf8('123456789')), 0xCBF43926); const z = makeZip([{ name: 'a.txt', data: 'hé' }]); eq([...z.slice(0, 4)], [80, 75, 3, 4]); eq([...z.slice(-22, -18)], [80, 75, 5, 6]);
  eq(easternEpoch('2027-01-14', '11:00'), Date.UTC(2027, 0, 14, 16)); eq(easternEpoch('2027-07-14', '11:00'), Date.UTC(2027, 6, 14, 15));
});
await test('license server: sale, upgrade, refund, replay and bad keys', async () => {
  const api = createLicenseApi({ store: memoryStore(), securityKey: 'test-key', items: { 100: 'fe', 101: 'oto1' } });
  const ipn = o => api({ method: 'POST', path: '/api/wplus-ipn', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: Object.entries({ WP_ACTION: 'sale', WP_ITEM_NUMBER: '100', WP_BUYER_EMAIL: 'Buyer+1@Example.com', WP_SALE: 'sale_a', WP_TXNID: 'T1', WP_PAYMENT_STATUS: 'Completed', IPN_RCPT_TYPE: 'vend', WP_SECURITYKEY: 'test-key', ...o }).map(e => e.map(encodeURIComponent).join('=')).join('&') });
  const check = (email, receipt) => api({ method: 'POST', path: '/api/license/verify', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, receipt }) });
  eq((await ipn({ WP_SECURITYKEY: 'wrong' }))[0], 403); eq((await ipn({ WP_SECURITYKEY: '' }))[0], 403); eq((await check('buyer+1@example.com', 'sale_a'))[0], 404);
  await ipn({}); eq(await check('buyer+1@example.com', 'sale_a'), [200, { entitlements: ['fe'] }]); eq((await check('other@example.com', 'sale_a'))[0], 404);
  await ipn({ WP_ITEM_NUMBER: '101', WP_SALE: 'sale_b' }); eq((await check('buyer+1@example.com', 'T1'))[1], { entitlements: ['fe', 'oto1'] });
  await ipn({ WP_ACTION: 'refund', WP_ITEM_NUMBER: '101', WP_SALE: 'sale_b' }); await ipn({ WP_ITEM_NUMBER: '101', WP_SALE: 'sale_b' }); eq((await check('buyer+1@example.com', 'sale_a'))[1], { entitlements: ['fe'] });
  await ipn({ WP_SALE: 'sale_c', WP_BUYER_EMAIL: 'p@example.com', WP_PAYMENT_STATUS: 'Pending' }); eq((await check('p@example.com', 'sale_c'))[0], 404); ok((await ipn({ WP_ITEM_NUMBER: '999' }))[1].ignored); ok((await ipn({ IPN_RCPT_TYPE: 'aff', WP_SALE: 'sale_d' }))[1].ignored);
});

const failed = results.filter(r => !r[0]).length;
log(`\n${results.length - failed} passed, ${failed} failed`);
export default { passed: results.length - failed, failed };
if (failed) { if (typeof process !== 'undefined' && process.exit) process.exit(1); else if (typeof quit === 'function') quit(1); }
