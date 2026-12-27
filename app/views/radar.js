import { html, page, gate, toast, modal, closeModal, lockTag, copyText, download } from '../ui.js';
import { canOpen, pageSource } from '../page-source.js';
import { state, ents, save, brands, isExtension } from '../store.js';
import { parseMunchEyeList } from '../../lib/parser.js';
import { scoreOffer, classify, vendorCounts, STAGES, BADGES } from '../../lib/scorer.js';
import { NICHES } from '../../lib/niches.js';
import { can } from '../../lib/entitlements.js';
import { sampleOffers } from '../../lib/samples.js';
import { isoDate, addDays, niceDate, money, esc, safeUrl } from '../../lib/util.js';
import { DEFAULT_DISCLOSURE } from '../../lib/compliance.js';
import { blankWave } from '../../lib/wave.js';
import { startFrom, runWave, fetchOffer, merge, missingFacts } from './campaign.js';
import { field, hide } from './parts.js';

const rerender = async k => (await import('../main.js')).render(k);
let f = { q: '', when: '30', niche: '', price: '', comm: '', score: '', stage: '' }, shown = 60;
const today = () => isoDate(new Date());
function rows() {
  const live = state.radar.items.length > 0, all = live ? state.radar.items : sampleOffers(), t = today(), counts = vendorCounts(all, t);
  return all.map(o => ({ o, s: scoreOffer(o), stage: classify(o, counts, t) }));
}
const pass = ({ o, s, stage }) => { const t = today(), q = f.q.toLowerCase(); return (!q || (o.name + ' ' + o.vendor).toLowerCase().includes(q)) && (f.when === 'all' || (f.when === 'past' ? o.launchDate < t : o.launchDate >= t && o.launchDate <= addDays(t, +f.when))) && (!f.niche || o.niche === f.niche) && (!f.price || (o.price != null && o.price <= +f.price)) && (!f.comm || o.commission >= +f.comm) && (!f.score || s.score >= +f.score) && (!f.stage || stage === f.stage); };
const row = ({ o, s, stage }, i) => html`<tr><td><strong>${o.name}</strong><small>${o.vendor || 'Vendor not listed'}${o.network ? ' · ' + o.network : ''}</small></td><td>${niceDate(o.launchDate)}</td><td><span class="stage">${STAGES[stage]}</span></td><td>${money(o.price) || '–'}</td><td>${o.commission != null ? o.commission + '%' : '–'}</td><td>${s.confidence < 60 ? html`<span title="Based on the listing only. Open the launch to score it fully.">${s.score} <small>early</small></span>` : html`${BADGES[s.badge].icon} ${s.score}`}</td><td class="actions"><button class="btn small" data-act="start" data-id="${o.id}">Start wave</button><button class="btn small primary" data-act="auto" data-id="${o.id}">Auto-Launch ${lockTag('autoLaunch')}</button></td></tr>`;
const find = id => [...state.radar.items, ...sampleOffers()].find(o => o.id === id);
async function details(o) { if (!canOpen(o.sourceUrl)) return o; try { return merge({ ...o, what: '', audience: '' }, await fetchOffer(o.sourceUrl)); } catch { toast('Couldn’t open the full page, so this uses the listing only.', true); return o; } }
const table = () => { const all = rows().filter(pass).sort((a, b) => f.when === 'past' ? b.o.launchDate.localeCompare(a.o.launchDate) : a.o.launchDate.localeCompare(b.o.launchDate)); return html`<p class="muted">${all.length} launch${all.length === 1 ? '' : 'es'}</p>${all.length ? html`<div class="card tablewrap"><table class="table"><thead><tr><th>Launch</th><th>Date</th><th>Stage</th><th>Price</th><th>Comm.</th><th>Score</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${all.slice(0, shown).map(row)}</tbody></table></div>` : html`<div class="card empty"><p>No launches match these filters.</p><button class="btn" data-act="clear">Clear filters</button></div>`}${all.length > shown ? html`<button class="btn" data-act="more">Show more</button>` : ''}`; };

const radar = {
  render() {
    const ok = can(ents(), 'radar'), live = state.radar.items.length;
    if (!ok) return page('radar', 'Launch Radar', 'Upcoming launches, already scored.', '', html`<div class="card tablewrap preview"><table class="table"><thead><tr><th>Launch</th><th>Date</th><th>Stage</th><th>Price</th><th>Comm.</th><th>Score</th><th></th></tr></thead><tbody>${rows().map(row)}</tbody></table></div><div class="card empty"><h2>See launches before you go looking</h2><p>These are sample rows. The radar loads the real MunchEye calendar, scores each launch and turns the ones you like into waves.</p><button class="btn primary" data-act="gate" data-feature="radar">Unlock Launch Radar</button></div>`);
    const sel = (k, label, opts) => field(label, html`<select data-r="${k}">${opts.map(([v, t]) => html`<option value="${v}" ${hide(f[k] === v, 'selected')}>${t}</option>`)}</select>`);
    return page('radar', 'Launch Radar', live ? `Updated ${new Date(state.radar.updated).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Showing sample launches until you load the calendar.', html`<button class="btn" data-act="digest">Weekly Top 3</button><button class="btn primary" data-act="refresh">Refresh from MunchEye</button>`, html`<div class="card filters">${field('Search', html`<input data-r="q" value="${f.q}" type="search" placeholder="Name or vendor">`)}${sel('when', 'Launching', [['7', 'Next 7 days'], ['30', 'Next 30 days'], ['90', 'Next 90 days'], ['past', 'Already launched'], ['all', 'Any date']])}${sel('niche', 'Niche', [['', 'Any'], ...Object.entries(NICHES).map(([k, n]) => [k, n.label])])}${sel('price', 'Price', [['', 'Any'], ['17', '$17 or less'], ['37', '$37 or less'], ['67', '$67 or less']])}${sel('comm', 'Commission', [['', 'Any'], ['50', '50% or more'], ['75', '75% or more'], ['100', '100%']])}${sel('score', 'Score', [['', 'Any'], ['50', '50+'], ['70', '70+']])}${sel('stage', 'Stage', [['', 'Any'], ...Object.entries(STAGES)])}</div><div id="rows">${table()}</div>`);
  },
  onInput(el) { if (el.dataset.r === 'q') { f.q = el.value; shown = 60; document.getElementById('rows').innerHTML = table(); } },
  onChange(el) { if (el.dataset.r && el.dataset.r !== 'q') { f[el.dataset.r] = el.value; shown = 60; document.getElementById('rows').innerHTML = table(); } },
  acts: {
    clear() { f = { q: '', when: 'all', niche: '', price: '', comm: '', score: '', stage: '' }; return rerender(); }, more() { shown += 60; document.getElementById('rows').innerHTML = table(); },
    async refresh(d, el) {
      el.disabled = true;
      try { await radar.load(await pageSource('https://muncheye.com/', 30000)); }
      catch (e) { if (isExtension) throw e; modal(html`<h2>Load the launch calendar</h2><p class="muted">${e.message}</p><p class="muted">You can also open muncheye.com, view the page source, copy all of it and paste it here.</p><form class="stack" data-submit="pasted"><textarea name="t" rows="10" required aria-label="MunchEye page source"></textarea><button class="btn primary">Load launches</button></form>`); }
      finally { el.disabled = false; }
    },
    async pasted(d) { await radar.load(d.t); },
    async start(d) { if (!gate('radar')) return; startFrom(await details(find(d.id))); location.hash = '#/create'; },
    async auto(d, el) {
      if (!gate('autoLaunch')) return; el.disabled = true; el.textContent = 'Building…';
      try {
        const { id, featured, ...o } = await details(find(d.id)), s = scoreOffer(o);
        if (s.badge === 'SKIP') { startFrom(o); location.hash = '#/create'; toast('This one scored as a Skip. Review the red flags before you generate.', true); return; }
        if (missingFacts(o).length) { startFrom(o); location.hash = '#/create'; toast('The launch page doesn’t say enough. Tell me what it does and who it’s for, then generate.'); return; }
        const w = blankWave(o, { brandId: brands()[0]?.id, days: state.settings.days, channels: { ...state.settings.channels } }); w.clientId = state.activeClient; if (await runWave(w)) location.hash = '#/wave/' + w.id;
      } finally { if (el.isConnected) await rerender(true); }
    },
    digest() { if (!gate('digest')) return; const top = top3(); if (!top.length) throw new Error('No launches in the next 30 days to pick from.'); const d = digest(top, brands()[0] || {}); radar.d = d; modal(html`<h2>Weekly Top 3</h2><p class="muted">The three best-scoring launches in the next 30 days. High-hype launches are left out.${top.some(x => x.s.confidence < 60) ? ' Some scores use the listing only, so check each page before you recommend it.' : ''}</p>${field('Social post', html`<textarea rows="12" readonly>${d.post}</textarea>`)}<div class="row"><button class="btn primary" data-act="digestCopy">Copy social post</button><button class="btn" data-act="digestHtml">Download newsletter HTML</button></div>`); },
    digestCopy: () => copyText(radar.d.post), digestHtml: () => download('weekly-top-3.html', radar.d.html, 'text/html'),
  },
  async load(text) { const items = parseMunchEyeList(text); if (!items.length) throw new Error('No launches found. Make sure you copied the page source from muncheye.com.'); state.radar = { items, updated: Date.now() }; await save(); closeModal(); await rerender(); toast(`${items.length} launches loaded`); },
};
const top3 = () => { const t = today(); return rows().filter(x => x.o.launchDate >= t && x.o.launchDate <= addDays(t, 30) && x.stage !== 'hype').sort((a, b) => b.s.score - a.s.score || a.o.launchDate.localeCompare(b.o.launchDate)).slice(0, 3); };
function digest(top, brand) {
  const line = o => [niceDate(o.launchDate), money(o.price), o.vendor && 'by ' + o.vendor].filter(Boolean).join(' · '), why = x => x.o.what || (x.o.audience ? `Made for ${x.o.audience}.` : 'I’ll share what it does once I’ve checked the details.'), disc = brand.disclosure || DEFAULT_DISCLOSURE;
  return { post: `Three launches I’m watching:\n\n${top.map((x, i) => `${i + 1}. ${x.o.name} (${line(x.o)})\n${why(x)}\nEarly score: ${x.s.score}/100`).join('\n\n')}\n\nWhich one should I break down first?\n\n${disc}`,
    html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Three launches worth a look</title></head><body style="margin:0;background:#f8fafc;font:17px/1.6 system-ui,sans-serif;color:#0f172a"><div style="max-width:600px;margin:0 auto;padding:32px 20px"><h1 style="font-size:28px;line-height:1.2">Three launches worth a look</h1>${top.map(x => `<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:20px;margin:16px 0"><h2 style="font-size:20px;margin:0">${esc(x.o.name)}</h2><p style="color:#475569;margin:4px 0">${esc(line(x.o))}</p><p>${esc(why(x))}</p><p style="margin:0"><strong>Early score: ${x.s.score}/100</strong>${safeUrl(x.o.sourceUrl) ? ` &nbsp;<a href="${esc(x.o.sourceUrl)}">Launch details</a>` : ''}</p></div>`).join('')}<p style="font-size:14px;color:#475569">${esc(disc)}</p><p style="font-size:14px;color:#475569">${esc(brand.name || '')}</p></div></body></html>` };
}
export const views = { radar };
