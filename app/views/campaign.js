import { html, page, pill, icon, gate, toast, modal, closeModal, lockTag, copyText, download } from '../ui.js';
import { canOpen, pageSource } from '../page-source.js';
import { state, ents, save, waves, brands, brandOf, isExtension, media } from '../store.js';
import { blankWave, blankOffer, generateWave, quota, monthKey, auditWave, SECTIONS } from '../../lib/wave.js';
import { scoreOffer, BADGES } from '../../lib/scorer.js';
import { parseLaunchPage, findRedFlags, enrichOffer } from '../../lib/parser.js';
import { SEQUENCES, KIND_LABEL } from '../../lib/copy.js';
import { NICHES } from '../../lib/niches.js';
import { GROUPS } from '../../lib/templates.js';
import { sampleOffers } from '../../lib/samples.js';
import { cleanVendorText } from '../../lib/compliance.js';
import { can } from '../../lib/entitlements.js';
import { makeZip } from '../../lib/zip.js';
import { niceDate, money, slug, uid, isoDate, addDays, safeUrl } from '../../lib/util.js';
import { kitFiles, bonusHtml, groupById } from '../render.js';
import { hide, setPath, field, scorecard, section, sectionActs, sectionInput, drawCards } from './parts.js';

const nav = h => { location.hash = h; };
const rerender = async k => (await import('../main.js')).render(k);
let draft = null;
const defaults = () => ({ brandId: brands()[0]?.id || '', days: state.settings.days, channels: { ...state.settings.channels } });
export const startFrom = offer => { const { id, featured, ...o } = offer; draft = blankWave(o, defaults()); draft.clientId = state.activeClient; };
export function previewDoc(title, doc) { const m = modal(html`<h2>${title}</h2><iframe title="${title}" sandbox=""></iframe>`, 'wide'); m.querySelector('iframe').srcdoc = doc.replace(/<script>[\s\S]*?<\/script>/g, ''); }
const store = async w => { const i = state.waves.findIndex(x => x.id === w.id); if (i < 0) state.waves.unshift(w); else state.waves[i] = w; await save(); };
async function persist() { if (draft?.offer.name.trim()) await store(draft); }

// One engine for the wizard button and the radar's Auto-Launch.
export async function runWave(w, onStep = () => {}) {
  if (!w.counted) { const q = quota(state.usage, ents()); if (!q.ok) { gate('unlimitedWaves') && toast('You’ve reached this month’s wave limit.', true); return false; } }
  if (!w.offer.name.trim()) throw new Error('Add the offer name first.');
  w.status = "GENERATING"; await store(w); onStep('Writing your copy…'); await new Promise(r => setTimeout(r));
  try {
    generateWave(w, { brand: brandOf(w), ents: ents() }); w.status = 'GENERATING'; onStep('Rendering cards and your bonus page…');
    await kitFiles(w); w.status = 'FINISHED';
    if (!w.counted) { w.counted = true; state.usage[monthKey()] = (state.usage[monthKey()] || 0) + 1; }
  } catch (e) { w.status = 'DRAFT'; await save(); throw e; }
  await store(w); return true;
}
async function downloadKit(w, el) { const t = el.innerHTML; el.disabled = true; el.textContent = 'Building ZIP…'; try { download(`${slug(w.offer.name)}-launch-kit.zip`, makeZip(await kitFiles(w)), 'application/zip'); } finally { el.disabled = false; el.innerHTML = t; } }
async function clone(id) { if (!gate('clone')) return; const c = structuredClone(state.waves.find(w => w.id === id)); Object.assign(c, { id: uid(), status: 'DRAFT', created: Date.now(), counted: false }); c.offer.name += ' (copy)'; state.waves.unshift(c); await save(); nav('#/create/' + c.id); }

/* ---------- Launch Waves table ---------- */
const wavesView = {
  render() {
    const list = waves(), q = quota(state.usage, ents());
    return page('waves', 'Launch Waves', q.max === Infinity ? `${q.used} waves this month, no limit` : `${q.used} of ${q.max} waves used this month`,
      html`<button class="btn" data-act="calendar">${icon('calendar')}Calendar ${lockTag('calendar')}</button><button class="btn primary" data-act="new">Create Launch Wave</button>`,
      list.length ? html`<div class="card tablewrap"><table class="table"><thead><tr><th>Launch</th><th>Date</th><th>Score</th><th>Brand</th><th>Status</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${list.map(w => { const s = scoreOffer(w.offer); return html`<tr><td><a href="#/${w.status === 'FINISHED' ? 'wave' : 'create'}/${w.id}"><strong>${w.offer.name}</strong></a><small>${w.offer.vendor || 'Vendor not set'}</small></td><td>${niceDate(w.offer.launchDate) || 'Not set'}</td><td><span title="${BADGES[s.badge].text}">${BADGES[s.badge].icon} ${s.score}</span></td><td>${brandOf(w).name}</td><td>${pill(w.status)}</td><td class="actions">${w.status === 'FINISHED' ? html`<button class="btn small" data-act="zip" data-id="${w.id}">Download</button><button class="btn small" data-act="clone" data-id="${w.id}">Clone ${lockTag('clone')}</button>` : html`<a class="btn small" href="#/create/${w.id}">Continue</a>`}<button class="btn small danger" data-act="del" data-id="${w.id}">Delete</button></td></tr>`; })}</tbody></table></div>`
        : html`<div class="card empty"><h2>Build your first launch kit</h2><p>Try it with a sample launch. You’ll have posts, cards, a bonus page and an approval note in about 30 seconds.</p><div class="samples">${sampleOffers().map((o, i) => { const s = scoreOffer(o); return html`<button data-act="sample" data-i="${i}"><span>${BADGES[s.badge].icon} ${s.score}/100</span><strong>${o.name}</strong><small>${NICHES[o.niche].label} · ${money(o.price)}</small></button>`; })}</div><p class="muted">These three offers are made up for practice.</p></div>`);
  },
  acts: {
    new() { draft = null; nav('#/create'); }, sample(d) { startFrom(sampleOffers()[d.i]); nav('#/create'); }, calendar() { if (gate('calendar')) nav('#/calendar'); }, clone: d => clone(d.id),
    zip: (d, el) => downloadKit(state.waves.find(w => w.id === d.id), el),
    del(d) { const w = state.waves.find(x => x.id === d.id); modal(html`<h2>Delete ${w.offer.name}?</h2><p>This removes the wave and its copy from this device. You can’t undo it.</p><div class="row"><button class="btn dangerfill" data-act="delYes" data-id="${w.id}">Delete wave</button><button class="btn" data-act="closeModal">Keep it</button></div>`, 'narrow'); },
    async delYes(d) { state.waves = state.waves.filter(w => w.id !== d.id); if (draft?.id === d.id) draft = null; await save(); closeModal(); await rerender(); },
  },
};

/* ---------- Create wizard ---------- */
export const fetchOffer = async url => parseLaunchPage(await pageSource(url), url);
const merge = (a, b) => { const o = { ...a }; for (const k in b) if (b[k] !== '' && b[k] != null && !(Array.isArray(b[k]) && !b[k].length)) o[k] = b[k]; return o; };
function loadOffer(o) { if (!o.name && !o.vendor && o.price == null) throw new Error('No launch details found on that page. Fill in the fields below instead.'); const link = draft.offer.affiliateLink; draft.offer = { ...merge(blankOffer(), o), affiliateLink: link || o.affiliateLink || '' }; draft.out = {}; draft.seeds = {}; toast('Offer filled in. Check the details before you publish.'); }
export const missingFacts = o => ['what', 'audience'].filter(k => !String(o[k] || '').trim());
const inp = (k, label, type = 'text', extra = '') => { const v = draft.offer[k]; return field(label, html`<input type="${type}" data-f="offer.${k}" value="${v ?? ''}" ${hide(type === 'number', 'step=any min=0')} placeholder="${extra}">`); };
const rail = () => { const s = scoreOffer(draft.offer), q = quota(state.usage, ents()), ch = draft.settings.channels, g = groupById(draft.settings.groupId);
  return html`${scorecard(s, draft.offer.redFlags)}<div class="card kit"><h3>Your kit</h3><ul><li>Approval note</li>${ch.facebook || ch.instagram ? html`<li>${draft.settings.days} posts for ${[ch.facebook && 'Facebook', ch.instagram && 'Instagram'].filter(Boolean).join(' and ')}</li>` : ''}<li>4 cards, ${g.name}</li><li>Bonuses${ch.bonusPage ? ' and bonus page' : ''}</li>${ch.email ? html`<li>${can(ents(), 'emailSequence') ? '5 emails' : '1 email'}</li>` : ''}${ch.video && can(ents(), 'video') ? html`<li>Video script</li>` : ''}</ul>
  <button class="btn primary big" data-act="generate">Generate & Save Launch Wave</button><p class="muted center">${draft.counted ? 'Regenerating is free.' : q.max === Infinity ? 'Unlimited waves' : `${q.left} of ${q.max} waves left this month`}</p></div>`; };
const createView = {
  async render(r) {
    if (r.id && draft?.id !== r.id) draft = state.waves.find(w => w.id === r.id) || null;
    if (!draft || (!r.id && state.waves.some(w => w.id === draft.id && w.status === 'FINISHED'))) { draft = blankWave(blankOffer(), defaults()); draft.clientId = state.activeClient; }
    const o = draft.offer, s = draft.settings, seq = SEQUENCES[s.days], days = [3, 4, 5, 7], groups = [...GROUPS, ...state.groups], bg = can(ents(), 'media') ? await media.all() : [];
    if (!brands().some(b => b.id === s.brandId)) s.brandId = brands()[0]?.id || '';
    return page('create', 'Create Launch Wave', 'Pick an offer, fill the gaps, generate.', html`<button class="btn" data-act="saveDraft">Save draft</button>`, html`<div class="wizard"><div>
      <section class="card"><h2>Offer & scorecard</h2>
        <form class="grab" data-submit="grab"><input name="url" type="text" inputmode="url" aria-label="Launch page link" placeholder="Paste a MunchEye, WarriorPlus or JVZoo link"><button class="btn primary">Fill from link</button><button type="button" class="btn" data-act="paste">Paste page text</button></form>
        <p class="muted samplesrow">No link handy? Try a sample: ${sampleOffers().map((x, i) => html`<button class="linkish" data-act="sample" data-i="${i}">${BADGES[scoreOffer(x).badge].icon} ${x.name}</button>`)}</p>
        <div class="grid2">${inp('name', 'Offer name')}${inp('vendor', 'Vendor')}${inp('launchDate', 'Launch date', 'date')}${inp('launchTime', 'Launch time (US Eastern)', 'time')}${inp('price', 'Front-end price ($)', 'number')}${inp('commission', 'Commission (%)', 'number')}</div>
        ${field('Your affiliate link', html`<input data-f="offer.affiliateLink" value="${o.affiliateLink}" inputmode="url" placeholder="https://">`, 'You can add this after the vendor approves you.')}
        ${field('What it does, in one plain sentence', html`<input data-f="offer.what" value="${o.what}" placeholder="It checks your listings and shows what to fix.">`, 'Your posts, cards and page all use this line, so it’s worth getting right.')}
        ${field('Who it’s for', html`<input data-f="offer.audience" value="${o.audience}" placeholder="Etsy sellers with more than ten listings">`, 'Goes into your posts as “Built for…”. Leave it blank rather than guess.')}
        <details class="more"><summary>More details: niche, funnel, refund and vendor</summary><div class="grid2">
          ${field('Niche', html`<select data-f="offer.niche">${Object.entries(NICHES).map(([k, n]) => html`<option value="${k}" ${hide(k === o.niche, 'selected')}>${n.label}</option>`)}</select>`)}${inp('refundDays', 'Refund window (days)', 'number')}${inp('vendorLaunches', 'Vendor’s past launches', 'number', 'Leave empty if unknown')}${inp('jvUrl', 'JV page')}${inp('salesUrl', 'Sales or preview page')}${inp('affRequestUrl', 'Affiliate request link')}</div>
          ${field('Upsells, one per line', html`<textarea data-otos rows="4" placeholder="Pro version $37">${o.otos.map(x => `${x.name} $${x.price}`).join('\n')}</textarea>`)}
          ${field('Description', html`<textarea data-f="offer.description" rows="4">${o.description}</textarea>`, 'Checked for red flags. Hype is never copied into your posts.')}
          <label class="check"><input type="checkbox" data-f="offer.hasDemo" ${hide(o.hasDemo, 'checked')}> There’s a public demo</label><label class="check"><input type="checkbox" data-f="offer.usedIt" ${hide(o.usedIt, 'checked')}> I’ve used this product myself</label></details></section>
      <section class="card"><h2>Wave settings</h2><div class="grid2">
        ${field('Brand Profile', html`<select data-f="settings.brandId">${brands().map(b => html`<option value="${b.id}" ${hide(b.id === s.brandId, 'selected')}>${b.name || 'Unnamed brand'}</option>`)}</select>`)}
        ${field('Template Group', html`<select data-f="settings.groupId">${groups.map(g => html`<option value="${g.id}" ${hide(g.id === s.groupId, 'selected')}>${g.name}${g.pro && !can(ents(), 'groupBuilder') ? ' (Pro)' : ''}</option>`)}</select>`)}</div>
        ${field(html`Campaign length: <output id="days">${s.days} days</output>`, html`<input type="range" min="0" max="3" step="1" value="${days.indexOf(s.days)}" data-days aria-valuetext="${s.days} days">`)}
        <p class="seq" id="seq">${seq.map(k => KIND_LABEL[k]).join(' → ')}</p>
        <fieldset><legend>Output channels</legend><div class="toggles">${[['facebook', 'Facebook'], ['instagram', 'Instagram'], ['email', 'Email'], ['video', 'Short Video Script', 'video'], ['bonusPage', 'HTML Bonus Page']].map(([k, t, f]) => html`<label class="toggle"><input type="checkbox" data-ch="${k}" ${hide(s.channels[k] && (!f || can(ents(), f)), 'checked')}><span>${t} ${f ? lockTag(f) : ''}</span></label>`)}</div></fieldset>
        ${bg.length ? field('Card background', html`<select data-f="settings.background"><option value="">None</option>${bg.map(m => html`<option value="${m.id}" ${hide(m.id === s.background, 'selected')}>${m.name}</option>`)}</select>`) : ''}</section>
      <section class="card"><h2>Your content</h2><p class="muted">Press a sparkle button to fill a section, then edit it. Anything you skip is filled when you generate.</p><div id="gens">${SECTIONS.map(id => section(id, draft))}</div></section>
    </div><aside id="rail">${rail()}</aside></div>`);
  },
  after: () => drawCards(draft),
  onInput(el) { if (sectionInput(el, () => draft, persist, refreshSec) || el.type === 'checkbox' || el.tagName === 'SELECT') return; apply(el); },
  onChange(el) { if (el.dataset.bonusAdd != null) return; if (el.type === 'checkbox' || el.tagName === 'SELECT') return apply(el); if (el.dataset.f) return persist(); },
  acts: {
    ...sectionActs(() => draft, refreshSec, persist),
    async grab(d) {
      const u = safeUrl(d.url); if (!u) throw new Error('Paste a full link that starts with https://');
      if (canOpen(u)) try { loadOffer(await fetchOffer(u)); await persist(); return rerender(true); } catch (e) { if (!e.noHelper) throw e; }
      createView.acts.paste({ url: u });
    },
    paste: d => { modal(html`<h2>Paste the page text</h2><p class="muted">${isExtension ? 'For other sites, open the page and click the Launch Copilot icon.' : 'This version can only open MunchEye links. The Chrome extension also reads WarriorPlus and JVZoo pages.'} You can also open the page, select all, copy, and paste here.</p><form data-submit="pasted" class="stack"><input type="hidden" name="url" value="${d.url || ''}"><textarea name="text" rows="10" required aria-label="Page text or HTML"></textarea><button class="btn primary">Fill the offer</button></form>`); },
    async pasted(d) { const o = parseLaunchPage(d.text, d.url); loadOffer(o); closeModal(); await persist(); await rerender(true); },
    async sample(d) { loadOffer({ ...sampleOffers()[d.i], id: undefined }); await rerender(true); },
    async saveDraft() { if (!draft.offer.name.trim()) throw new Error('Add the offer name first.'); await persist(); toast('Draft saved'); },
    async facts(d) {
      const what = d.what.trim(), audience = d.audience.trim();
      if (!what || !audience) throw new Error('Fill in both lines first. You can also close this and save a draft.');
      if (!cleanVendorText(what) || !cleanVendorText(audience)) throw new Error('Leave income claims, guarantees and hype out of these lines.');
      Object.assign(draft.offer, { what, audience }); await persist(); closeModal(); await rerender(true); await createView.acts.generate({ sure: 1 });
    },
    async generate(d, el) {
      if (scoreOffer(draft.offer).badge === 'SKIP' && !d.sure) { modal(html`<h2>This one scored as a Skip</h2><p>${draft.offer.name} has serious red flags. Your copy will leave out the vendor’s claims, but your name still goes on the recommendation.</p><div class="row"><button class="btn primary" data-act="closeModal">Go back</button><button class="btn" data-act="generate" data-sure="1">Generate anyway</button></div>`, 'narrow'); return; }
      const miss = missingFacts(draft.offer);
      if (miss.length) {
        const o = draft.offer, src = safeUrl(o.jvUrl) || safeUrl(o.salesUrl) || safeUrl(o.sourceUrl);
        modal(html`<h2>Two quick facts about ${o.name || 'this offer'}</h2><p class="muted">The launch page didn’t make this clear, and a wrong guess would go into every post.${src ? html` <a href="${src}" target="_blank" rel="noopener noreferrer">Open the vendor’s page</a> to check.` : ''}</p><form class="stack" data-submit="facts">${field('What it does, in one plain sentence', html`<input name="what" value="${o.what}" placeholder="It checks your listings and shows what to fix.">`)}${field('Who it’s for', html`<input name="audience" value="${o.audience}" placeholder="Etsy sellers with more than ten listings">`)}<button class="btn primary">Save and generate</button></form>`, 'narrow'); return;
      }
      if (d.sure) { closeModal(); el = document.querySelector('#rail [data-act=generate]'); }
      el.disabled = true;
      try { if (await runWave(draft, t => { el.textContent = t; })) { const id = draft.id; draft = null; nav('#/wave/' + id); } } finally { el.disabled = false; el.textContent = 'Generate & Save Launch Wave'; }
    },
  },
};
async function refreshSec(id) { const el = document.getElementById('sec-' + id); if (el) el.outerHTML = section(id, draft); if (id === 'cards') await drawCards(draft); }
let t;
function apply(el) {
  const s = draft.settings, o = draft.offer;
  if (el.dataset.days != null) { s.days = [3, 4, 5, 7][el.value]; el.setAttribute('aria-valuetext', s.days + ' days'); document.getElementById('days').textContent = s.days + ' days'; document.getElementById('seq').textContent = SEQUENCES[s.days].map(k => KIND_LABEL[k]).join(' → '); delete draft.out.posts; refreshSec('posts'); }
  else if (el.dataset.ch) { if (el.dataset.ch === 'video' && el.checked && !gate('video')) { el.checked = false; return; } s.channels[el.dataset.ch] = el.checked; if (draft.out.posts) refreshSec('posts'); }
  else if (el.dataset.otos != null) o.otos = el.value.split('\n').map(l => { const m = l.match(/^(.*?)[\s:–-]*\$\s?([\d,.]+)/); return m && { name: m[1].trim() || 'Upsell', price: parseFloat(m[2].replace(/,/g, '')) }; }).filter(Boolean);
  else if (el.dataset.f) {
    if (el.dataset.f === 'settings.groupId') { const g = groupById(el.value); if (g.pro && !gate('groupBuilder')) { el.value = s.groupId; return; } }
    setPath(draft, el.dataset.f, el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? null : +el.value) : el.value);
    if (/groupId|background/.test(el.dataset.f)) drawCards(draft);
  } else return;
  o.redFlags = findRedFlags(o); document.getElementById('rail').innerHTML = rail(); clearTimeout(t); t = setTimeout(persist, 500);
}

/* ---------- Finished wave ---------- */
let cur, tab = 'approval';
const TABS = { approval: 'Approval note', posts: 'Posts', cards: 'Cards', bonuses: 'Bonuses & page', emails: 'Email', video: 'Video', hooks: 'Hooks' };
const waveView = {
  render(r) {
    if (cur?.id !== r.id) tab = 'approval'; cur = state.waves.find(w => w.id === r.id); if (!cur) return html`<div class="card empty"><h1>Wave not found</h1><a class="btn primary" href="#/waves">Back to Launch Waves</a></div>`;
    const o = cur.offer, issues = auditWave(cur, brandOf(cur));
    return page('wave', o.name, [o.vendor, niceDate(o.launchDate), money(o.price)].filter(Boolean).join(' · '), html`${pill(cur.status)}<a class="btn" href="#/create/${cur.id}">Edit offer</a>`, html`
      <div class="card exportbar"><button class="btn primary" data-act="zip">Download Full Launch Kit (.zip)</button><button class="btn" data-act="copyApproval">Copy Approval Note</button><button class="btn" data-act="previewPage">Preview Bonus Page</button><button class="btn" data-act="clone">Clone Wave ${lockTag('clone')}</button><button class="btn" data-act="calendar">Open Content Calendar ${lockTag('calendar')}</button></div>
      ${o.affiliateLink ? '' : html`<form class="card linkbar" data-submit="link"><label for="al">Approved? Add your affiliate link and it goes into every post, email and button.</label><div class="row"><input id="al" name="link" inputmode="url" placeholder="https://"><button class="btn primary">Add link</button></div></form>`}
      ${issues.length ? html`<div class="card issues"><strong>Fix before you publish</strong><ul>${issues.slice(0, 6).map(i => html`<li>${i.where}: ${i.label}${i.evidence ? ` (“${i.evidence}”)` : ''}</li>`)}</ul></div>` : html`<p class="okline">Compliance check passed: disclosure on every post and email, no income claims found.</p>`}
      <div class="wizard"><div class="card"><div class="tabs" role="tablist">${Object.entries(TABS).map(([k, t]) => html`<button role="tab" aria-selected="${k === tab}" data-act="tab" data-t="${k}">${t}</button>`)}</div>${section(tab, cur)}</div><aside>${scorecard(scoreOffer(o), o.redFlags)}</aside></div>`);
  },
  after: () => cur && tab === 'cards' && drawCards(cur),
  onInput: el => { if (el.tagName !== 'SELECT') sectionInput(el, () => cur, () => store(cur), () => rerender(true)); }, onChange: el => { if (el.tagName === 'SELECT') sectionInput(el, () => cur, () => store(cur), () => rerender(true)); },
  acts: {
    ...sectionActs(() => cur, () => rerender(true), () => store(cur)), tab: d => { tab = d.t; return rerender(true); }, zip: (d, el) => downloadKit(cur, el), clone: () => clone(cur.id), calendar() { if (gate('calendar')) nav('#/calendar'); },
    async link(d) { const u = safeUrl(d.link); if (!u) throw new Error('That link needs to start with https://'); cur.offer.affiliateLink = u; const sub = x => typeof x === 'string' ? x.replaceAll('[YOUR AFFILIATE LINK]', u) : x; for (const e of cur.out.emails || []) e.body = sub(e.body); if (cur.out.video) cur.out.video.pinned = sub(cur.out.video.pinned); await store(cur); toast('Link added everywhere'); await rerender(true); },
  },
};
const pagePreview = get => async () => { const w = get(); if (!w.offer.name.trim()) throw new Error('Add the offer name first.'); previewDoc('Bonus page preview', await bonusHtml(w)); };
createView.acts.previewPage = pagePreview(() => draft); waveView.acts.previewPage = pagePreview(() => cur);

/* ---------- Calendar ---------- */
const move = async (id, i, date) => { state.waves.find(w => w.id === id).out.posts[i].date = date; await save(); await rerender(true); };
const calendarView = {
  render() {
    if (!can(ents(), 'calendar')) return page('calendar', '30-Day Launch Calendar', 'Every post from every wave in one place.', '', html`<div class="card empty"><h2>Plan a month of launches at a glance</h2><p>Drag posts between days, spot clashes and see launch dates next to your content.</p><button class="btn primary" data-act="gate" data-feature="calendar">Unlock the calendar</button></div>`);
    const today = isoDate(new Date()), start = addDays(today, -new Date().getDay()), days = Array.from({ length: 35 }, (_, i) => addDays(start, i)), list = waves().filter(w => w.status === 'FINISHED' && w.out.posts);
    const items = list.flatMap(w => w.out.posts.map((p, i) => ({ w, p, i }))), hues = Object.fromEntries(list.map((w, i) => [w.id, 'c' + i % 5]));
    return page('calendar', '30-Day Launch Calendar', 'Drag a post to another day, or click it to pick a date.', html`<a class="btn" href="#/waves">Back to waves</a>`, html`${items.length ? '' : html`<div class="card empty"><p>No scheduled posts yet. Generate a wave and its posts appear here.</p><a class="btn primary" href="#/create">Create Launch Wave</a></div>`}
      <div class="cal">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => html`<div class="dow">${d}</div>`)}${days.map(d => html`<div class="day ${d === today ? 'today' : ''} ${d < today ? 'past' : ''}" data-day="${d}"><time datetime="${d}">${niceDate(d).replace(/, \d+$/, '')}</time>${list.filter(w => w.offer.launchDate === d).map(w => html`<span class="launch">🚀 ${w.offer.name}</span>`)}${items.filter(x => x.p.date === d).map(x => html`<button draggable="true" class="post ${hues[x.w.id]}" data-act="pick" data-id="${x.w.id}" data-i="${x.i}"><b>${x.w.offer.name}</b>${x.p.title}</button>`)}</div>`)}</div>`);
  },
  after() {
    document.querySelectorAll('.post').forEach(b => b.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', b.dataset.id + '|' + b.dataset.i)));
    document.querySelectorAll('.day').forEach(d => { d.addEventListener('dragover', e => { e.preventDefault(); d.classList.add('over'); }); d.addEventListener('dragleave', () => d.classList.remove('over')); d.addEventListener('drop', e => { e.preventDefault(); const [id, i] = e.dataTransfer.getData('text/plain').split('|'); if (state.waves.some(w => w.id === id)) move(id, +i, d.dataset.day); }); });
  },
  acts: { pick(d) { const p = state.waves.find(w => w.id === d.id).out.posts[d.i]; modal(html`<h2>${p.title}</h2><p>${p.hook}</p><form data-submit="move" class="stack"><input type="hidden" name="id" value="${d.id}"><input type="hidden" name="i" value="${d.i}">${field('Post on', html`<input type="date" name="date" value="${p.date}" required>`)}<button class="btn primary">Move post</button></form>`, 'narrow'); }, async move(d) { closeModal(); await move(d.id, +d.i, d.date); } },
};
export const views = { waves: wavesView, create: createView, wave: waveView, calendar: calendarView };
export { merge, enrichOffer };
