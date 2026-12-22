import { html, page, gate, toast, modal, closeModal, lockTag, icon, copyText, download, dataUrl, softLock } from '../ui.js';
import { state, ents, save, brands, newBrand, media } from '../store.js';
import { TEMPLATES, THEMES, GROUPS, STYLES, templateById, themeById, templateAllowed, nicheLabel } from '../../lib/templates.js';
import { NICHES } from '../../lib/niches.js';
import { can, limits } from '../../lib/entitlements.js';
import { HOOK_BANK, expandKeywords, cardCopy } from '../../lib/copy.js';
import { bonusStack, bonusDoc } from '../../lib/bonuses.js';
import { buildBonusPage } from '../../lib/bonus-page.js';
import { sampleOffers } from '../../lib/samples.js';
import { uid, slug } from '../../lib/util.js';
import { hasDisclosure } from '../../lib/compliance.js';
import { drawCard } from '../render.js';
import { field, hide } from './parts.js';
import { previewDoc } from './campaign.js';
import { AGENCY_KIT } from './content.js';

const rerender = async k => (await import('../main.js')).render(k);
const demo = () => { const o = sampleOffers()[0]; return { offer: o, bonuses: bonusStack(o), cards: cardCopy(o, brands()[0], bonusStack(o)) }; };
const plain = () => ({ ...(brands()[0] || newBrand()), primary: "" });
const mb = n => (n / 1048576).toFixed(1) + ' MB';

let filter = 'all', kind = 1;
const templates = {
  async render() {
    const lim = limits(ents()), list = TEMPLATES.filter(t => filter === 'all' || (filter === 'basic' ? !t.pro : t.niche === filter)), files = await media.all(), used = files.reduce((s, f) => s + f.size, 0);
    const chips = [['all', 'All'], ['basic', 'Basic'], ...Object.entries(NICHES).map(([k, n]) => [k, n.label]), ['themes', 'Bonus pages'], ['mine', 'My Own']];
    const body = filter === 'themes' ? html`<div class="themes">${THEMES.map(t => html`<article class="card"><div class="swatch" style="background:${t.v.bg};color:${t.v.ink};border-color:${t.v.line}"><b style="font-family:${t.v.head}">Aa</b><i style="background:${t.v.surface}"></i><i style="background:${t.v.accent}"></i></div><h3>${t.name} ${t.pro ? lockTag('themes') : ''}</h3><button class="btn small" data-act="theme" data-id="${t.id}">Preview page</button></article>`)}</div>`
      : filter === 'mine' ? (can(ents(), 'media') ? html`<div class="card"><h2>Media Library</h2><p class="muted">${mb(used)} of 500 MB used. Use PNG, JPG or WebP files up to 10 MB each.</p><label class="btn primary">Upload images<input type="file" accept="image/png,image/jpeg,image/webp" multiple data-upload class="sr"></label><div class="media">${files.map(m => html`<figure><img src="${m.src}" alt="${m.name}"><figcaption>${m.name}<button class="btn small danger" data-act="delMedia" data-id="${m.id}">Delete</button></figcaption></figure>`)}</div>${files.length ? '' : html`<p>Nothing here yet. Uploaded images can be card backgrounds or bonus mockups.</p>`}</div>`
        : html`<div class="card empty"><h2>Use your own images</h2><p>Upload card backgrounds and bonus mockups, then pick them inside any wave.</p><button class="btn primary" data-act="gate" data-feature="media">Unlock the Media Library</button></div>`)
      : html`<div class="row chips"><span class="muted">Show as</span>${['Teaser', 'Scorecard', 'For you or skip', 'Poll'].map((t, i) => html`<button class="chip" aria-pressed="${i === kind}" data-act="kind" data-i="${i}">${t}</button>`)}</div><div class="tpls">${list.map(t => { const ok = templateAllowed(t, lim); return html`<button class="tpl" data-act="tpl" data-id="${t.id}"><canvas data-tpl="${t.id}" role="img" aria-label="${t.name} preview"></canvas><strong>${t.name}</strong><small>${nicheLabel(t)}${ok ? '' : html` · ${icon('lock')} Pro`}</small></button>`; })}</div>`;
    return page('templates', 'Templates', '2 basic and 30 premium card designs, plus 11 bonus page themes.', '', html`<div class="row chips">${chips.map(([k, t]) => html`<button class="chip" aria-pressed="${k === filter}" data-act="filter" data-k="${k}">${t}</button>`)}</div>${body}`);
  },
  async after() { const d = demo(); for (const c of document.querySelectorAll('[data-tpl]')) await drawCard(c, d.cards[kind], { template: templateById(c.dataset.tpl), brand: plain(), scale: .25 }); },
  async onChange(el) { if (el.dataset.upload == null) return; await addMedia([...el.files]); await rerender(true); },
  acts: {
    filter: d => { filter = d.k; return rerender(); }, kind: d => { kind = +d.i; return rerender(true); },
    async tpl(d) { const t = templateById(d.id), ok = templateAllowed(t, limits(ents())); const m = modal(html`<h2>${t.name}</h2><p class="muted">${nicheLabel(t)} · ${STYLES[t.style].label} style</p><div class="four">${[0, 1, 2, 3].map(i => html`<canvas data-big="${i}"></canvas>`)}</div><div class="row">${ok ? html`<a class="btn primary" href="#/groups">Use it in a Template Group</a>` : html`<button class="btn primary" data-act="gate" data-feature="${can(ents(), 'templates') ? 'allTemplates' : 'templates'}">Unlock this template</button>`}</div>`, 'wide'); const x = demo(); for (const c of m.querySelectorAll('[data-big]')) await drawCard(c, x.cards[c.dataset.big], { template: t, brand: plain(), scale: .4 }); },
    theme(d) { const x = demo(); previewDoc(themeById(d.id).name, buildBonusPage({ offer: { ...x.offer, affiliateLink: 'https://example.com' }, brand: brands()[0], bonuses: x.bonuses, theme: d.id })); },
    async delMedia(d) { await media.del(d.id); await rerender(true); },
  },
};
async function addMedia(files) {
  const all = await media.all(); let used = all.reduce((s, f) => s + f.size, 0), last;
  for (const f of files) { if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 10485760) { toast(`${f.name} was skipped. Use PNG, JPG or WebP under 10 MB.`, true); continue; } if (used + f.size > limits(ents()).mediaBytes) throw new Error('Your Media Library is full. Delete a few images first.'); last = uid(); await media.put({ id: last, name: f.name, size: f.size, src: await dataUrl(f) }); used += f.size; }
  return last;
}
let onPick;
export async function pickMedia(fn) {
  onPick = fn; const files = await media.all(), m = modal(html`<h2>Choose a mockup</h2><label class="btn">Upload an image<input type="file" accept="image/png,image/jpeg,image/webp" class="sr"></label><div class="media">${files.map(f => html`<button data-pick="${f.id}"><img src="${f.src}" alt="${f.name}"></button>`)}<button data-pick="">No mockup</button></div>`);
  m.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { closeModal(); onPick(b.dataset.pick); } });
  m.querySelector('input').addEventListener('change', async e => { try { const id = await addMedia([...e.target.files]); if (id) { closeModal(); onPick(id); } } catch (x) { toast(x.message, true); } });
}

let editing = null;
const groups = {
  render() {
    const all = [...GROUPS, ...state.groups], lim = limits(ents()), g = editing, kinds = [['teaser', 'Teaser card'], ['scorecard', 'Scorecard card'], ['fit', 'For you or skip card'], ['poll', 'Poll card']];
    return page('groups', 'Template Groups', 'One click sets four card designs and a bonus page theme.', html`<button class="btn primary" data-act="new">New group ${lockTag('groupBuilder')}</button>`, html`
      ${g ? html`<form class="card" data-submit="save"><h2>${state.groups.some(x => x.id === g.id) ? 'Edit group' : 'New group'}</h2>${field('Group name', html`<input name="name" value="${g.name}" required>`)}<div class="grid2">${kinds.map(([k, t]) => field(t, html`<select name="${k}" data-k="${k}">${TEMPLATES.filter(x => templateAllowed(x, lim)).map(x => html`<option value="${x.id}" ${hide(x.id === g.cards[k], 'selected')}>${x.name} (${nicheLabel(x)})</option>`)}</select>`))}${field('Bonus page theme', html`<select name="theme">${THEMES.map(x => html`<option value="${x.id}" ${hide(x.id === g.theme, 'selected')}>${x.name}</option>`)}</select>`)}</div><div class="four">${[0, 1, 2, 3].map(i => html`<canvas data-g="edit" data-i="${i}"></canvas>`)}</div><div class="row"><button class="btn primary">Save group</button><button type="button" class="btn" data-act="cancel">Cancel</button></div></form>` : ''}
      <div class="groups">${all.map(x => html`<article class="card"><div class="four">${[0, 1, 2, 3].map(i => html`<canvas data-g="${x.id}" data-i="${i}"></canvas>`)}</div><h3>${x.name} ${x.pro ? lockTag('groupBuilder') : ''}</h3><p class="muted">${x.desc || 'Your own group'} Page: ${themeById(x.theme).name}.</p>${x.custom ? html`<div class="row"><button class="btn small" data-act="edit" data-id="${x.id}">Edit</button><button class="btn small danger" data-act="del" data-id="${x.id}">Delete</button></div>` : ''}</article>`)}</div>`);
  },
  async after() { const d = demo(), all = [...GROUPS, ...state.groups]; for (const c of document.querySelectorAll('[data-g]')) { const g = c.dataset.g === 'edit' ? editing : all.find(x => x.id === c.dataset.g), copy = d.cards[c.dataset.i]; await drawCard(c, copy, { template: templateById(g.cards[copy.kind]), brand: brands()[0] || newBrand(), scale: .2 }); } },
  async onChange(el) { if (el.dataset.k && editing) { editing.cards[el.dataset.k] = el.value; const d = demo(), i = d.cards.findIndex(c => c.kind === el.dataset.k); await drawCard(document.querySelector(`[data-g=edit][data-i="${i}"]`), d.cards[i], { template: templateById(el.value), brand: brands()[0], scale: .2 }); } },
  acts: {
    new() { if (!gate('groupBuilder')) return; editing = { id: uid(), name: 'My style pack', cards: { ...GROUPS[0].cards }, theme: 'clean', custom: true }; return rerender(); }, edit(d) { editing = structuredClone(state.groups.find(g => g.id === d.id)); return rerender(); }, cancel() { editing = null; return rerender(); },
    async save(d) { const { name, theme, ...cards } = d, g = { ...editing, name, theme, cards }, i = state.groups.findIndex(x => x.id === g.id); i < 0 ? state.groups.push(g) : state.groups[i] = g; editing = null; await save(); toast('Group saved'); await rerender(); },
    async del(d) { state.groups = state.groups.filter(g => g.id !== d.id); await save(); await rerender(true); },
  },
};

let brand = null;
async function logoFile(f) { if (!f.type.startsWith('image/')) throw new Error('Choose an image file.'); const i = new Image(), u = URL.createObjectURL(f); try { await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error('That image couldn’t be read.')); i.src = u; }); const k = Math.min(1, 600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/png'); } finally { URL.revokeObjectURL(u); } }
const brandsView = {
  render() {
    const b = brand, lim = limits(ents()), pro = can(ents(), 'branding'), v = (k, l, h, extra = '') => field(l, html`<input name="${k}" value="${b[k]}" placeholder="${extra}">`, h);
    return page('brands', 'Brand Profiles', lim.brands === Infinity ? 'One profile per niche or persona. No limit.' : `${state.brands.length} of ${lim.brands} used`, html`<button class="btn primary" data-act="new">New profile ${state.brands.length >= lim.brands ? lockTag('brands') : ''}</button>`, b ? html`<form class="card" data-submit="save"><h2>${b.name || 'New profile'}</h2><div class="grid2">${v('name', 'Brand or your name')}${v('handle', 'Social handle', '', '@yourname')}${v('email', 'Email for bonus claims', 'Shown on your bonus page so buyers know where to send receipts.')}${v('audience', 'Your audience', 'Used in approval notes. Keep it true.', 'beginner Etsy sellers')}${v('wplusId', 'WarriorPlus affiliate ID')}${v('jvzooId', 'JVZoo affiliate ID')}</div>
      ${field('Affiliate disclosure', html`<textarea name="disclosure" rows="3">${b.disclosure}</textarea>`, 'Added to every post, email and page.')}
      <h3>Branding ${lockTag('branding')}</h3><div class="grid2 ${pro ? '' : 'lockedbox'}">${field("Brand color", html`<input type="color" name="primary" value="${b.primary || "#1d4ed8"}" ${hide(!pro, "disabled")}>`)}<label class="check"><input type="checkbox" name="useColor" ${hide(b.primary, "checked")} ${hide(!pro, "disabled")}> Use my color instead of each template’s own</label>${field('Domain', html`<input name="domain" value="${b.domain}" placeholder="yoursite.com" ${hide(!pro, 'disabled')}>`)}<div class="field"><span>Logo</span><div class="row">${b.logo ? html`<img class="logo" src="${b.logo}" alt="Your logo">` : ''}<label class="btn small">Choose image<input type="file" accept="image/*" data-logo class="sr" ${hide(!pro, 'disabled')}></label>${b.logo ? html`<button type="button" class="btn small" data-act="noLogo">Remove</button>` : ''}</div></div>${pro ? '' : html`<button type="button" class="cover" data-act="gate" data-feature="branding">${icon('lock')}Unlock auto-branding</button>`}</div>
      <h3>Voice DNA ${lockTag('aiRewrite')}</h3>${field('Paste something you’ve written', html`<textarea name="voice" rows="5" maxlength="4000">${b.voice}</textarea>`, 'AI rewrites copy its rhythm and tone. Templates don’t use it.')}
      <div class="row"><button class="btn primary">Save profile</button><button type="button" class="btn" data-act="cancel">Cancel</button></div></form>`
      : html`<div class="groups">${brands().map(b => html`<article class="card"><div class="row">${b.logo && pro ? html`<img class="logo" src="${b.logo}" alt="">` : html`<span class="avatar" ${hide(pro, `style=background:${/^#[\da-f]{6}$/i.test(b.primary) ? b.primary : '#1d4ed8'}`)}>${(b.name || '?')[0]}</span>`}<div><h3>${b.name || 'Unnamed brand'}</h3><p class="muted">${b.handle || 'No handle yet'}</p></div></div><div class="row"><button class="btn small" data-act="edit" data-id="${b.id}">Edit</button>${brands().length > 1 ? html`<button class="btn small danger" data-act="del" data-id="${b.id}">Delete</button>` : ''}</div></article>`)}</div>`);
  },
  async onChange(el) { if (el.dataset.logo != null && el.files[0]) { keep(); brand.logo = await logoFile(el.files[0]); await rerender(true); } },
  acts: {
    new() { const n = state.brands.length, max = limits(ents()).brands; if (n >= max) return softLock('brands'); brand = newBrand({ clientId: state.activeClient }); return rerender(); },
    edit(d) { brand = structuredClone(state.brands.find(b => b.id === d.id)); return rerender(); }, cancel() { brand = null; return rerender(); }, noLogo() { keep(); brand.logo = ''; return rerender(true); },
    async save(d) { applyForm(d); brand.name = brand.name.trim(); if (!brand.name) throw new Error('Give the profile a name.'); brand.domain = brand.domain.replace(/^https?:\/\//, '').replace(/\/.*$/, ''); const weak = !hasDisclosure(brand.disclosure), i = state.brands.findIndex(b => b.id === brand.id); i < 0 ? state.brands.push(brand) : state.brands[i] = brand; brand = null; await save(); toast(weak ? 'Saved. Your disclosure doesn’t mention affiliate links or commission, so the standard one will be used.' : 'Profile saved', weak); await rerender(); },
    async del(d) { state.brands = state.brands.filter(b => b.id !== d.id); await save(); await rerender(true); },
  },
};
const applyForm = ({ useColor, primary, ...d }) => { for (const k in d) if (typeof d[k] === "string") brand[k] = d[k]; if (primary) brand.primary = useColor ? primary : ""; };
const keep = () => applyForm(Object.fromEntries(new FormData(document.querySelector("form[data-submit=save]"))));

let product = '', kw = '';
const hooksView = {
  render() { const k = expandKeywords(kw), name = product || '[PRODUCT]';
    return page('hooks', 'Hooks & Keywords', 'Openings that don’t overpromise, and search terms people use before they buy.', '', html`<div class="card"><h2>Keyword expander</h2><form class="grab" data-submit="kw"><input name="k" value="${kw}" aria-label="Product or topic" placeholder="Product or topic, e.g. ListingLens"><button class="btn primary">Expand</button></form>${k ? html`<div class="grid2">${Object.entries(k).map(([t, l]) => html`<div><div class="row between"><h3>${t}</h3><button class="btn small" data-act="copyT" data-t="${l.join('\n')}">Copy all</button></div><ul class="plain">${l.map(x => html`<li>${x}</li>`)}</ul></div>`)}</div><p class="muted">These are common search patterns, not search volumes.</p>` : ''}</div>
      <div class="card"><h2>Hook bank</h2><form class="grab" data-submit="product"><input name="p" value="${product}" aria-label="Product name" placeholder="Product name to drop into the hooks"><button class="btn">Apply</button></form><div class="grid2">${Object.entries(HOOK_BANK).map(([t, l]) => html`<div><h3>${t}</h3><ul class="hooklist">${l.map(h => { const x = h.replaceAll('[PRODUCT]', name); return html`<li><span>${x}</span><button class="btn small" data-act="copyT" data-t="${x}">Copy</button></li>`; })}</ul></div>`)}</div></div>`); },
  acts: { kw(d) { kw = d.k; return rerender(true); }, product(d) { product = d.p.trim(); return rerender(true); }, copyT: d => copyText(d.t) },
};

const clientsView = {
  render() {
    if (!can(ents(), 'clients')) return page('clients', 'Client Workspaces', '', '', html`<div class="card empty"><h2>Run launches for clients</h2><p>Each client gets separate brands, waves and exports.</p><button class="btn primary" data-act="gate" data-feature="clients">Unlock client workspaces</button></div>`);
    const max = limits(ents()).clients;
    return page('clients', 'Client Workspaces', max === Infinity ? 'No client limit' : `${state.clients.length} of ${max} clients`, '', html`<form class="card grab" data-submit="add"><input name="name" required aria-label="Client name" placeholder="Client name"><button class="btn primary">Add client</button></form>
      <div class="groups">${state.clients.map(c => html`<article class="card"><h3>${c.name}</h3><p class="muted">${state.waves.filter(w => w.clientId === c.id).length} waves, ${state.brands.filter(b => b.clientId === c.id).length} brands</p><div class="row"><button class="btn small" data-act="open" data-id="${c.id}">Open workspace</button><button class="btn small danger" data-act="del" data-id="${c.id}">Delete</button></div></article>`)}</div>
      <div class="card"><h2>Agency kit</h2><p class="muted">Edit these to fit your prices and terms before you send them.</p><div class="groups">${AGENCY_KIT.map((a, i) => html`<article><h3>${a.title}</h3><p class="muted">${a.desc}</p><div class="row"><button class="btn small" data-act="kit" data-i="${i}">View</button><button class="btn small" data-act="kitDl" data-i="${i}">Download</button></div></article>`)}</div></div>`);
  },
  acts: {
    async add(d) { if (state.clients.length >= limits(ents()).clients) throw new Error('You’ve reached your client limit.'); const id = uid(); state.clients.push({ id, name: d.name.trim() }); state.brands.push(newBrand({ clientId: id, name: d.name.trim() })); await save(); await rerender(); },
    async open(d) { state.activeClient = d.id; await save(); location.hash = '#/waves'; },
    del(d) { const c = state.clients.find(x => x.id === d.id); modal(html`<h2>Delete ${c.name}?</h2><p>This also deletes their waves and brands. You can’t undo it.</p><div class="row"><button class="btn dangerfill" data-act="delYes" data-id="${c.id}">Delete client</button><button class="btn" data-act="closeModal">Keep</button></div>`, 'narrow'); },
    async delYes(d) { for (const k of ['waves', 'brands']) state[k] = state[k].filter(x => x.clientId !== d.id); state.clients = state.clients.filter(c => c.id !== d.id); if (state.activeClient === d.id) state.activeClient = ''; await save(); closeModal(); await rerender(); },
    kit: d => previewDoc(AGENCY_KIT[d.i].title, bonusDoc(AGENCY_KIT[d.i])), kitDl: d => download(slug(AGENCY_KIT[d.i].title) + '.html', bonusDoc(AGENCY_KIT[d.i]), 'text/html'),
  },
};
export const views = { templates, groups, brands: brandsView, hooks: hooksView, clients: clientsView };
