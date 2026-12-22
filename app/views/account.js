import { html, page, gate, toast, modal, closeModal, lockTag, buyButton, icon, download, fileText } from '../ui.js';
import { state, ents, save, reset, exportState, importState, activate, isExtension } from '../store.js';
import { PRODUCTS, VIP, DEMO_BUILD, VERSION, VIDEOS } from '../../lib/config.js';
import { OTOS, owns, ownsAny, lockedCount, progress, bundleOffer, can, productFor, FEATURES } from '../../lib/entitlements.js';
import { PROVIDERS, listModels } from '../../lib/ai.js';
import { bonusDoc } from '../../lib/bonuses.js';
import { makeZip } from '../../lib/zip.js';
import { money, slug, isoDate, safeUrl } from '../../lib/util.js';
import { kitFiles } from '../render.js';
import { field, hide } from './parts.js';
import { previewDoc } from './campaign.js';
import { GUIDES, CHECKLIST, BUYER_BONUSES } from './content.js';

const rerender = async k => (await import('../main.js')).render(k);
const allIds = [...PRODUCTS.map(p => [p.id, p.name]), ...OTOS.map(p => [p.lite.id, p.lite.name + ' (downsell)']), [VIP.id, VIP.name]];
const settings = {
  render() {
    const l = state.license, a = state.ai, fe = owns(ents(), 'fe'), ch = state.settings.channels;
    return page('settings', 'Settings', `Version ${VERSION}`, html`<a class="btn" href="#/clients">Client workspaces ${lockTag('clients')}</a>`, html`${fe ? '' : html`<div class="card issues"><strong>Activate Launch Copilot to start</strong><p>Use the email and sale ID on your WarriorPlus receipt.</p></div>`}
      <section class="card"><h2>License</h2><p>${ents().length ? html`Active: ${ents().map(e => html`<span class="tag">${allIds.find(x => x[0] === e)?.[1] || e}</span>`)}` : 'Not activated yet.'}</p><form data-submit="activate"><div class="grid2">${field('Email you bought with', html`<input name="email" type="email" required value="${l.email}">`)}${field('Sale ID', html`<input name="receipt" required value="${l.receipt || ''}">`, 'On your WarriorPlus receipt. Bought an upgrade? Submit this again to unlock it.')}</div><button class="btn primary">Activate</button></form>
      ${DEMO_BUILD ? html`<details class="more" open><summary>Demo: switch tiers</summary><p class="muted">Only in demo builds. The release package leaves this out.</p><div class="checks">${allIds.map(([id, n]) => html`<label class="check"><input type="checkbox" data-tier="${id}" ${hide(l.entitlements.includes(id), 'checked')}> ${n}</label>`)}</div></details>` : ''}</section>
      <section class="card"><h2>AI key ${lockTag('aiRewrite')}</h2><p class="muted">Optional. Everything works without it. Your provider bills you for what you use.</p>${can(ents(), 'aiRewrite') ? html`<form data-submit="ai"><div class="grid2">${field('Provider', html`<select name="provider">${Object.entries(PROVIDERS).map(([k, p]) => html`<option value="${k}" ${hide(k === a.provider, 'selected')}>${p.label}</option>`)}</select>`)}${field('API key', html`<input name="key" type="password" autocomplete="off" required value="${a.key}">`, 'Stored on this device and sent only to that provider.')}</div><div class="row"><button class="btn primary">Connect</button>${a.key ? html`<button type="button" class="btn" data-act="aiOff">Remove key</button>` : ''}</div></form>${a.models.length ? field('Model', html`<select data-model>${a.models.map(m => html`<option ${hide(m === a.model, 'selected')}>${m}</option>`)}</select>`) : ''}` : html`<button class="btn" data-act="gate" data-feature="aiRewrite">Unlock AI rewrites</button>`}</section>
      <section class="card"><h2>Defaults for new waves</h2>${field('Campaign length', html`<select data-def="days">${[3, 4, 5, 7].map(d => html`<option value="${d}" ${hide(d === state.settings.days, 'selected')}>${d} days</option>`)}</select>`)}<div class="checks">${[['facebook', 'Facebook'], ['instagram', 'Instagram'], ['email', 'Email'], ['bonusPage', 'HTML Bonus Page']].map(([k, t]) => html`<label class="check"><input type="checkbox" data-defch="${k}" ${hide(ch[k], 'checked')}> ${t}</label>`)}</div><p class="muted">Your default disclosure lives in each <a href="#/brands">Brand Profile</a>.</p></section>`);
  },
  async onChange(el) {
    if (el.dataset.tier && DEMO_BUILD) { const s = new Set(ents()); el.checked ? s.add(el.dataset.tier) : s.delete(el.dataset.tier); state.license.entitlements = [...s]; await save(); return rerender(true); }
    if (el.dataset.def) { state.settings.days = +el.value; await save(); toast('Saved'); } if (el.dataset.defch) { state.settings.channels[el.dataset.defch] = el.checked; await save(); toast('Saved'); } if (el.dataset.model != null) { state.ai.model = el.value; await save(); toast('Saved'); }
  },
  acts: {
    async activate(d) { await activate(d.email.trim(), d.receipt.trim()); toast('Activated'); await rerender(); },
    async ai(d, form) { if (isExtension && !await chrome.permissions.request({ origins: [PROVIDERS[d.provider].origin] })) throw new Error('Chrome needs your permission to contact that provider.'); const b = form.querySelector('button'); b.disabled = true; try { const models = await listModels(d.provider, d.key.trim()); if (!models.length) throw new Error('That key has no text models available.'); state.ai = { provider: d.provider, key: d.key.trim(), models, model: models[0] }; await save(); toast('Connected. Pick a model.'); await rerender(true); } finally { b.disabled = false; } },
    async aiOff() { state.ai = { provider: state.ai.provider, key: '', model: '', models: [] }; await save(); await rerender(true); },
  },
};

const upgrade = {
  render() {
    const e = ents(), p = progress(e), b = bundleOffer(e), n = lockedCount(e);
    if (!n && owns(e, 'fe')) return page('upgrade', 'Upgrade Center', '', '', html`<div class="card empty"><h2>Everything is unlocked</h2><p>You have all ${p.total} power-ups. Nothing left to buy.</p><a class="btn primary" href="#/create">Create Launch Wave</a></div>`);
    return page('upgrade', 'Upgrade Center', 'One-time payments. Keep what you unlock.', '', html`${b.worthIt ? html`<div class="vipbar"><span>💰 <strong>Best Value: VIP Bundle.</strong> Unlock ${b.missing.length === 1 ? 'the last upgrade' : `all ${b.missing.length} remaining upgrades`} for ${money(b.price)} one-time (save ${money(b.saving)})</span><button class="btn" data-act="jump">Jump to Bundle ↓</button></div>` : ''}
      <div class="card"><div class="row between"><strong>${p.unlocked} of ${p.total} power-ups unlocked</strong><span>${p.percent}% complete</span></div><progress max="100" value="${p.percent}">${p.percent}%</progress></div>
      <div class="offers">${OTOS.map(o => { const full = owns(e, o.id), lite = !full && ownsAny(e, o.id); return html`<article class="card offer ${full ? 'owned' : ''}">${full ? html`<span class="ribbon own">UNLOCKED</span>` : o.badge ? html`<span class="ribbon">${o.badge}</span>` : ''}<h2>${o.name}</h2><p class="muted">${o.tagline}</p>${full ? '' : html`<p class="price">${o.regular ? html`<s>${money(o.regular)}</s> ` : ''}${money(o.price)} <small>one-time</small></p>`}<ul class="ticks">${o.bullets.map(x => html`<li>${x}</li>`)}</ul>${full ? '' : html`${lite ? html`<p class="tag">You have ${o.lite.name}</p>` : ''}${buyButton(o, `Unlock ${o.name} — ${money(o.price)}`)}<p class="trust">⚡ Instant Access · 🔒 30-Day Guarantee</p>${b.worthIt ? html`<button class="linkish" data-act="jump">Or get it included in the VIP Bundle ↓</button>` : ''}`}</article>`; })}</div>
      ${b.worthIt ? html`<section class="card bundle" id="bundle"><div><h2>VIP Bundle</h2><p>Launch Copilot Core and all five upgrades in one payment.</p><ul class="ticks">${b.missing.map(m => html`<li>${m.name} <span class="muted">${money(m.price)}</span></li>`)}</ul></div><div class="center"><p class="muted">Bought one by one: ${money(b.separate)}</p><p class="price">${VIP.regular ? html`<s>${money(VIP.regular)}</s> ` : ''}${money(b.price)} <small>one-time</small></p>${buyButton(VIP, `Unlock everything — ${money(b.price)}`)}<p class="trust">⚡ Instant Access · 🔒 30-Day Guarantee</p></div></section>` : html`<p class="muted">You already own enough that buying upgrades one at a time costs less than the bundle, so we’ve hidden it.</p>`}`);
  },
  after(r) { if (r.q.get('to') === 'bundle') upgrade.acts.jump(); },
  acts: { jump: () => document.getElementById('bundle')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) },
};

const training = {
  render(r) {
    const done = CHECKLIST.filter(c => state.checklist[c[0]]).length, t = r.q.get('topic');
    return page('training', 'Training', 'Short guides for every screen.', '', html`<div class="card"><h2>Quick-Start Checklist <span class="muted">${done} of ${CHECKLIST.length}</span></h2>${CHECKLIST.map(([k, text, href]) => html`<label class="check"><input type="checkbox" data-step="${k}" ${hide(state.checklist[k], 'checked')}> <span>${text}</span> <a href="${href}">Open</a></label>`)}</div>
      <div class="guides">${Object.entries(GUIDES).map(([k, [title, steps]]) => html`<details class="card" id="g-${k}" ${hide(k === t, 'open')}><summary>${title}</summary>${safeUrl(VIDEOS[k]) ? html`<p><a href="${VIDEOS[k]}" target="_blank" rel="noopener">▶ Watch the video</a></p>` : ''}<ol>${steps.map(s => html`<li>${s}</li>`)}</ol></details>`)}</div>`);
  },
  after(r) { const t = r.q.get('topic'); if (t && GUIDES[t]) document.getElementById('g-' + t).scrollIntoView({ block: 'center' }); },
  async onChange(el) { if (el.dataset.step) { state.checklist[el.dataset.step] = el.checked; await save(); await rerender(true); } },
};
const bonuses = {
  render: () => page('bonuses', 'Bonuses', 'Included with your purchase. Open them here or keep a copy.', '', html`<div class="groups">${BUYER_BONUSES.map((b, i) => html`<article class="card"><h3>${b.title}</h3><p class="muted">${b.desc}</p><div class="row"><button class="btn small primary" data-act="view" data-i="${i}">Open</button><button class="btn small" data-act="dl" data-i="${i}">Download</button></div></article>`)}</div>`),
  acts: { view: d => previewDoc(BUYER_BONUSES[d.i].title, bonusDoc(BUYER_BONUSES[d.i])), dl: d => download(slug(BUYER_BONUSES[d.i].title) + '.html', bonusDoc(BUYER_BONUSES[d.i]), 'text/html') },
};
const backup = {
  render: () => page('backup', 'Logout & Export Backup', 'Your work is stored in this browser only.', '', html`<div class="groups"><article class="card"><h2>Export backup</h2><p>Saves your waves, brands, groups and settings. Your AI key, license and uploaded images are left out.</p><button class="btn primary" data-act="export">Export backup (.json)</button></article>
    <article class="card"><h2>Import backup</h2><p>Replaces everything in this browser with the file you choose.</p><label class="btn">Choose backup file<input type="file" accept="application/json,.json" class="sr" data-import></label></article>
    <article class="card"><h2>Campaign archive ${lockTag('archive')}</h2><p>Every finished kit in a single ZIP, cards and pages included.</p><button class="btn" data-act="archive">Download archive</button></article>
    <article class="card"><h2>Log out</h2><p>Removes the license and AI key from this browser. Your waves stay until you erase them.</p><div class="row"><button class="btn" data-act="logout">Log out</button><button class="btn danger" data-act="erase">Erase all data</button></div></article></div>`),
  async onChange(el) { if (el.dataset.import != null && el.files[0]) { await importState(await fileText(el.files[0])); toast('Backup restored'); await rerender(); } },
  acts: {
    export: () => download(`launch-copilot-${isoDate(new Date())}.json`, exportState(), 'application/json'),
    async archive(d, el) { if (!gate('archive')) return; const list = state.waves.filter(w => w.status === 'FINISHED'); if (!list.length) throw new Error('No finished waves to archive yet.'); el.disabled = true; el.textContent = 'Building…'; try { const files = []; for (const [i, w] of list.entries()) for (const f of await kitFiles(w)) files.push({ ...f, name: `${i + 1}-${slug(w.offer.name)}/${f.name}` }); download('launch-copilot-archive.zip', makeZip(files), 'application/zip'); } finally { el.disabled = false; el.textContent = 'Download archive'; } },
    async logout() { state.license = { email: '', entitlements: [], source: '' }; state.ai = { provider: 'anthropic', key: '', model: '', models: [] }; await save(); toast('Logged out'); location.hash = '#/settings'; },
    erase: () => modal(html`<h2>Erase all data?</h2><p>This deletes every wave, brand, image and setting in this browser. You can’t undo it, so export a backup first if you might need it.</p><div class="row"><button class="btn dangerfill" data-act="eraseYes">Erase everything</button><button class="btn" data-act="closeModal">Cancel</button></div>`, 'narrow'),
    async eraseYes() { await reset(); closeModal(); location.hash = '#/waves'; },
  },
};
export const views = { settings, upgrade, training, bonuses, backup };
