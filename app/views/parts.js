// Pieces shared by the wizard and the finished-wave page.
import { html, raw, icon, lockTag, copyText, toast, gate } from '../ui.js';
import { state, ents, brandOf, save, media } from '../store.js';
import { sectionCount, fillSection } from '../../lib/wave.js';
import { composePost } from '../../lib/copy.js';
import { BADGES } from '../../lib/scorer.js';
import { BONUS_LIBRARY, bonusById } from '../../lib/bonuses.js';
import { lintCopy } from '../../lib/compliance.js';
import { rewritePrompt, applyRewrite, complete } from '../../lib/ai.js';
import { can } from '../../lib/entitlements.js';
import { niceDate, uid } from '../../lib/util.js';
import { drawWaveCard } from '../render.js';

export const hide = (cond, attr) => raw(cond ? attr : '');
export const setPath = (o, path, v) => { const k = path.split('.'), last = k.pop(); let t = o; for (const x of k) t = t[x] ??= {}; t[last] = v; };
export const field = (label, control, hint) => html`<label class="field"><span>${label}</span>${control}${hint ? html`<small>${hint}</small>` : ''}</label>`;
export const area = (path, value, rows, label) => html`<textarea data-o="${path}" rows="${rows}" aria-label="${label}">${value}</textarea>`;
const lines = (t, w = 74) => Math.min(18, String(t || '').split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / w)), 1));

export function scorecard(s, flags = []) {
  const b = BADGES[s.badge];
  return html`<div class="score ${b.cls}"><div class="scoretop"><span class="num">${s.score}</span><span>out of 100<strong>${b.icon} ${b.text}</strong></span></div><p>${s.summary}</p>
  <ul class="points">${s.parts.map(p => html`<li><div><span>${p.label}</span><b>${p.score}/20</b></div><meter min="0" max="20" value="${p.score}"></meter>${p.notes.length ? html`<small>${p.notes.slice(0, 3).join(' · ')}</small>` : ''}</li>`)}</ul>
  ${flags.length ? html`<details ${hide(s.badge !== 'GREENLIGHT', 'open')}><summary>${flags.length} red flag${flags.length > 1 ? 's' : ''} found</summary><ul class="flags">${flags.map(f => html`<li class="${f.severity}"><strong>${f.label}</strong><span>${f.evidence}</span></li>`)}</ul></details>` : ''}</div>`;
}

const META = {
  approval: ['Affiliate Approval Request', 'A note to the vendor, ready to send.'], posts: ['Promo Post Sequence', 'Hook, body, call to action and disclosure for each day.'], cards: ['Visual Card Copy', 'Four 1080×1350 cards.'],
  bonuses: ['Bonus Stack & Bonus Page', 'Finished bonuses you can deliver, plus your page.'], emails: ['Email', 'Ready to paste into your autoresponder.'], video: ['Short Video Script', '45–60 seconds, with visual cues.'], hooks: ['Hook Multiplier', 'Ten openings to test.'],
};
const LOCK = { video: 'video', hooks: 'hooks10' }, AI = ['approval', 'posts', 'cards', 'bonuses', 'emails', 'hooks'];
export function section(id, w) {
  const [title, sub] = META[id], out = w.out[id], locked = LOCK[id] && !can(ents(), LOCK[id]);
  return html`<section class="gen" id="sec-${id}"><header><div><h3>${title} ${LOCK[id] ? lockTag(LOCK[id]) : ''}</h3><p class="muted">${sub}</p></div><div class="row">
    ${out && AI.includes(id) ? html`<button class="btn small" data-act="ai" data-s="${id}">Rewrite with AI ${lockTag('aiRewrite')}</button>` : ''}
    <button class="btn spark" data-act="fill" data-s="${id}" aria-label="${out ? 'Refill' : 'Fill'} ${title}">${locked ? icon('lock') : icon('sparkle')}<b>${sectionCount(id, w, ents())}</b></button></div></header>
    ${out && !locked ? html`<div class="body">${BODY[id](out, w)}</div>` : ''}</section>`;
}
const warn = t => { const l = lintCopy(t); return l.length ? html`<p class="lint">Check this before posting. ${l[0].label}: “${l[0].evidence}”</p>` : ''; };
const BODY = {
  approval: v => html`${area('approval', v, lines(v), 'Approval note')}${warn(v)}<button class="btn small" data-act="copyApproval">${icon('copy')}Copy approval note</button>`,
  posts: (v, w) => v.map((p, i) => html`<details class="item" ${hide(i === 0, 'open')}><summary><b>Day ${p.day}</b> ${p.title}<span class="muted">${niceDate(p.date)}</span></summary>
    ${field('Hook', area(`posts.${i}.hook`, p.hook, 2, 'Hook'))}${field('Body', area(`posts.${i}.body`, p.body, lines(p.body), 'Body'))}${field('Call to action', area(`posts.${i}.cta`, p.cta, 2, 'Call to action'))}${field('Disclosure', area(`posts.${i}.disclosure`, p.disclosure, 3, 'Disclosure'), 'If you clear this, the standard disclosure is added back on copy and export.')}
    ${warn(p.hook + '\n' + p.body + '\n' + p.cta)}<div class="row">${['facebook', 'instagram'].filter(c => w.settings.channels[c]).map(c => html`<button class="btn small" data-act="copyPost" data-i="${i}" data-c="${c}">${icon('copy')}Copy for ${c === 'facebook' ? 'Facebook' : 'Instagram'}</button>`)}</div></details>`),
  cards: v => html`<div class="cards">${v.map((c, i) => html`<figure><canvas data-card="${i}" role="img" aria-label="${c.kicker}: ${c.title}"></canvas><figcaption>${field('Title', html`<input data-o="cards.${i}.title" value="${c.title}">`)}${c.sub != null ? field('Text', area(`cards.${i}.sub`, c.sub, 3, 'Text')) : ''}${field('Note', html`<input data-o="cards.${i}.note" value="${c.note}">`)}<button class="btn small" data-act="cardPng" data-i="${i}">Download PNG</button></figcaption></figure>`)}</div>`,
  bonuses: (v, w) => html`${v.map((b, i) => html`<div class="bonus">${field(`Bonus ${i + 1}`, html`<input data-o="bonuses.${i}.title" value="${b.title}">`)}${field('What they get', area(`bonuses.${i}.desc`, b.desc, 2, 'What they get'))}<div class="row"><button class="btn small" data-act="viewBonus" data-i="${i}">View the bonus file</button><button class="btn small" data-act="mockup" data-i="${i}">${b.mockup ? 'Change mockup' : 'Add mockup'} ${lockTag('media')}</button><button class="btn small danger" data-act="dropBonus" data-i="${i}">Remove</button></div></div>`)}
    <div class="row"><select data-bonus-add aria-label="Add a bonus"><option value="">Add a bonus…</option>${BONUS_LIBRARY.filter(b => !v.some(x => x.id === b.id)).map(b => html`<option value="${b.id}">${b.title}</option>`)}<option value="custom">My own bonus</option></select></div>
    ${field('Bonus page headline', html`<input data-o="headline" value="${w.out.headline || ''}" placeholder="Written for you if left empty">`)}<button class="btn small" data-act="previewPage">Preview Bonus Page</button>`,
  emails: v => html`${v.map((e, i) => html`<details class="item" ${hide(i === 0, 'open')}><summary><b>Email ${e.day}</b> ${e.subject}</summary>${field('Subject', html`<input data-o="emails.${i}.subject" value="${e.subject}">`)}${field('Body', area(`emails.${i}.body`, e.body, lines(e.body), 'Body'))}${warn(e.body)}<button class="btn small" data-act="copyEmail" data-i="${i}">${icon('copy')}Copy email</button></details>`)}${v.length === 1 && !can(ents(), 'emailSequence') ? html`<button class="btn small" data-act="gate" data-feature="emailSequence">Turn this into a 5-day sequence ${lockTag('emailSequence')}</button>` : ''}`,
  video: v => html`<table class="script"><thead><tr><th>Time</th><th>On screen</th><th>Say</th></tr></thead><tbody>${v.scenes.map((s, i) => html`<tr><td>${s.time}</td><td>${area(`video.scenes.${i}.visual`, s.visual, 2, 'On screen')}</td><td>${area(`video.scenes.${i}.line`, s.line, 3, 'Say')}</td></tr>`)}</tbody></table>${field('Pinned comment', area('video.pinned', v.pinned, 4, 'Pinned comment'))}`,
  hooks: v => html`<ol class="hooklist">${v.map(h => html`<li><span>${h}</span><button class="btn small" data-act="copyText" data-t="${h}">Copy</button></li>`)}</ol>`,
};
export async function drawCards(w, only) { for (const c of document.querySelectorAll('canvas[data-card]')) if (only == null || +c.dataset.card === only) await drawWaveCard(c, w, +c.dataset.card, .5); }
const bonusView = async (w, i) => { const { previewDoc } = await import('./campaign.js'), { bonusDoc } = await import('../../lib/bonuses.js'); previewDoc(w.out.bonuses[i].title, bonusDoc(w.out.bonuses[i], brandOf(w))); };

// Actions for any page that shows sections. get() returns the wave, refresh(id) redraws one section.
export const sectionActs = (get, refresh, persist) => ({
  async fill(d) { const w = get(); if (LOCK[d.s] && !gate(LOCK[d.s])) return; if (!w.offer.name.trim()) throw new Error('Add the offer name first.'); fillSection(w, d.s, { brand: brandOf(w), ents: ents() }); if (d.s === 'video') w.settings.channels.video = true; if (d.s === 'emails') w.settings.channels.email = true; await persist(); await refresh(d.s); },
  async ai(d, el) {
    if (!gate('aiRewrite')) return; const w = get(), brand = brandOf(w); if (!state.ai.key || !state.ai.model) { toast('Connect your AI key in Settings first.', true); return; }
    const label = el.textContent; el.disabled = true; el.textContent = 'Rewriting…';
    try { const p = rewritePrompt(d.s, w.out[d.s], w.offer, brand), r = applyRewrite(d.s, w.out[d.s], await complete(state.ai, p.system, p.user), brand.disclosure); w.out[d.s] = r.value; await persist(); await refresh(d.s); toast(r.kept ? `Rewritten. ${r.kept} line${r.kept > 1 ? 's' : ''} kept as they were because the AI version broke a rule.` : 'Rewritten in your voice'); }
    finally { el.disabled = false; el.textContent = label; }
  },
  copyApproval: () => copyText(get().out.approval), copyText: d => copyText(d.t),
  copyPost: d => { const w = get(); return copyText(composePost(w.out.posts[d.i], d.c, w.offer, brandOf(w))); },
  copyEmail: d => { const e = get().out.emails[d.i]; return copyText(`Subject: ${e.subject}\n\n${e.body}`); },
  viewBonus: d => bonusView(get(), +d.i),
  async dropBonus(d) { get().out.bonuses.splice(+d.i, 1); await persist(); await refresh('bonuses'); },
  async cardPng(d) { const w = get(), { cardPng } = await import('../render.js'), { download } = await import('../ui.js'), { slug } = await import('../../lib/util.js'); download(`${slug(w.offer.name)}-${w.out.cards[d.i].kind}.png`, await cardPng(w, +d.i), 'image/png'); },
  async mockup(d) { if (!gate('media')) return; const { pickMedia } = await import('./library.js'); pickMedia(async id => { get().out.bonuses[d.i].mockup = id; await persist(); await refresh('bonuses'); }); },
});
let timer;
export function sectionInput(el, get, persist, refresh) {
  if (el.dataset.bonusAdd != null && el.value) { const w = get(); (w.out.bonuses ||= []).push(el.value === 'custom' ? { id: uid(), title: 'My bonus', desc: 'Describe what buyers get.', sections: [], mockup: '' } : bonusById(el.value, w.offer.name || 'Your New Tool')); persist(); refresh('bonuses'); return true; }
  if (!el.dataset.o) return false;
  const w = get(); setPath(w.out, el.dataset.o, el.value); clearTimeout(timer);
  timer = setTimeout(async () => { await persist(); const m = el.dataset.o.match(/^cards\.(\d)/); if (m) drawCards(w, +m[1]); }, 350); return true;
}
