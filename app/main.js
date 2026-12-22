import { load, save, recheck, state, ents, isExtension, onOtherTab } from './store.js';
import { html, icon, modal, closeModal, softLock, toast } from './ui.js';
import { lockedCount, owns } from '../lib/entitlements.js';
import { DEMO_BUILD } from '../lib/config.js';
import { hide } from './views/parts.js';
import * as campaign from './views/campaign.js';
import * as library from './views/library.js';
import * as radar from './views/radar.js';
import * as account from './views/account.js';

const routes = { ...campaign.views, ...library.views, ...radar.views, ...account.views };
const NAV = [['waves', 'Launch Waves'], ['radar', 'Launch Radar'], ['templates', 'Templates'], ['groups', 'Template Groups'], ['brands', 'Brand Profiles'], ['hooks', 'Hooks & Keywords'], ['settings', 'Settings'], ['upgrade', 'Upgrade'], ['training', 'Training'], ['bonuses', 'Bonuses'], ['backup', 'Logout / Export Backup']];
const PARENT = { create: 'waves', wave: 'waves', calendar: 'waves', clients: 'settings' };
let view = routes.waves, seq = 0;

export function parseHash() { const [p, q] = (location.hash.slice(2) || 'waves').split('?'), [name, id] = p.split('/'); return { name, id, q: new URLSearchParams(q || '') }; }
export async function render(keepScroll = false) {
  let r = parseHash(); if (!routes[r.name]) r = { name: 'waves', q: new URLSearchParams() };
  if (!owns(ents(), 'fe') && !['settings', 'upgrade', 'training', 'backup'].includes(r.name)) r = { name: 'settings', q: new URLSearchParams() };
  const n = ++seq; view = routes[r.name]; const active = PARENT[r.name] || r.name, locked = lockedCount(ents()), app = document.getElementById('app');
  const body = await view.render(r); if (n !== seq) return;
  const top = document.querySelector('main')?.scrollTop || 0;
  app.innerHTML = html`<a class="skip" href="#main" data-act="skip">Skip to content</a>
  <div class="topbar"><button class="iconbtn" data-act="menu" aria-label="Open menu" aria-expanded="false">${icon('menu')}</button><strong>Launch Copilot</strong></div>
  <nav class="side" aria-label="Main"><a class="brand" href="#/waves"><span class="mark">${icon('waves')}</span>Launch Copilot</a>
    ${state.clients.length ? html`<label class="client">Workspace<select data-change="client"><option value="">My own launches</option>${state.clients.map(c => html`<option value="${c.id}" ${hide(c.id === state.activeClient, 'selected')}>${c.name}</option>`)}</select></label>` : ''}
    <ul>${NAV.map(([k, t]) => html`<li><a href="#/${k}" ${hide(k === active, 'aria-current=page')}>${icon(k)}<span>${t}</span>${k === 'upgrade' && locked ? html`<b class="count" aria-label="${locked} locked upgrades">${locked}</b>` : ''}</a></li>`)}</ul>
    ${DEMO_BUILD ? html`<p class="demo">Demo build. <a href="#/settings">Switch tiers</a></p>` : ''}</nav>
  <main id="main" tabindex="-1">${body}</main>`;
  const main = document.querySelector('main'); if (keepScroll) main.scrollTop = top; document.body.classList.remove('nav-open');
  document.title = `${main.querySelector('h1')?.textContent || 'Workspace'} · Launch Copilot`;
  await view.after?.(r);
}
export const go = h => { if (location.hash === h) render(); else location.hash = h; };

const common = {
  closeModal, menu: (d, el) => el.setAttribute('aria-expanded', document.body.classList.toggle('nav-open')), skip: () => document.getElementById('main').focus(),
  gate: d => softLock(d.feature),
  noCheckout: d => modal(html`<h2>Checkout link not set</h2><p>Add the WarriorPlus checkout URL for <strong>${d.name}</strong> in <code>lib/config.js</code>, and this button will open it.</p><button class="btn primary" data-act="closeModal">OK</button>`, 'narrow'),
};
const run = async (fn, ...a) => { try { await fn(...a); } catch (e) { console.error(e); toast(e.message || 'Something went wrong.', true); } };
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const fn = view.acts?.[el.dataset.act] || common[el.dataset.act]; if (!fn) return;
  if (!(el.tagName === 'A' && el.dataset.act === 'closeModal')) e.preventDefault();
  run(fn, el.dataset, el, e);
});
for (const type of ['input', 'change']) document.addEventListener(type, e => {
  if (e.target.dataset.change === 'client' && type === 'change') { state.activeClient = e.target.value; run(async () => { await save(); go('#/waves'); }); return; }
  const fn = view[type === 'input' ? 'onInput' : 'onChange']; if (fn) run(fn, e.target, e);
});
document.addEventListener('submit', e => { e.preventDefault(); const fn = view.acts?.[e.target.dataset.submit]; if (fn) run(fn, Object.fromEntries(new FormData(e.target)), e.target, e); });
document.addEventListener('keydown', e => {
  const m = document.querySelector('.modal'); if (!m) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Tab') { const f = [...m.querySelectorAll('a[href],button,input,select,textarea')].filter(x => !x.disabled); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
});
addEventListener('hashchange', () => { document.getElementById('modal-root').innerHTML = ''; run(render); });

async function takeHandoff() {
  const { pendingOffer } = await chrome.storage.local.get('pendingOffer'); if (!pendingOffer) return;
  await chrome.storage.local.remove('pendingOffer'); campaign.startFrom(pendingOffer); go('#/create');
}
(async () => {
  try { await load(); } catch { document.getElementById('app').textContent = 'Launch Copilot couldn’t open its local storage. Private windows can block it; try a normal window.'; return; }
  onOtherTab(async () => { await load(); if (!['create', 'brands', 'settings', 'wave'].includes(parseHash().name)) run(render, true); });
  if (isExtension) { await takeHandoff(); chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && c.pendingOffer?.newValue) run(takeHandoff); }); }
  await run(render); recheck().then(() => {}, () => {});
})();
