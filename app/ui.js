import { esc } from '../lib/util.js';
import { FEATURES, productFor, bundleOffer, can } from '../lib/entitlements.js';
import { CHECKOUT_EMAIL_PARAM, VIP, VIDEOS } from '../lib/config.js';
import { money, safeUrl } from '../lib/util.js';
import { state, ents } from './store.js';

// html`` escapes every value unless it is itself html`` output.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const put = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(put).join('') : v === false || v == null ? '' : esc(v);
export const html = (p, ...v) => new Safe(p.reduce((s, x, i) => s + x + (i < v.length ? put(v[i]) : ''), ''));
export const raw = s => new Safe(s);

const I = {
  waves: '<path d="M2 12c2.5 0 2.5-4 5-4s2.5 4 5 4 2.5-4 5-4 2.5 4 5 4"/><path d="M2 18c2.5 0 2.5-4 5-4s2.5 4 5 4 2.5-4 5-4 2.5 4 5 4"/>', radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l6-6"/>',
  templates: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>', groups: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  brands: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-7 8-7s8 3 8 7"/>', hooks: '<path d="M4 7h16M4 12h10M4 17h7"/><circle cx="18" cy="16" r="3"/>', settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  upgrade: '<path d="M12 20V5M6 11l6-6 6 6"/>', training: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/>', bonuses: '<rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M3 13h18M12 9v12M12 9c-4 0-5-5-2-5 2 0 2 5 2 5zm0 0c4 0 5-5 2-5-2 0-2 5-2 5z"/>', backup: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="currentColor"/><path d="M19 16v4M17 18h4"/>',
};
export const icon = n => raw(`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`);

export function toast(msg, bad = false) { const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; document.getElementById('toasts').append(t); setTimeout(() => t.remove(), bad ? 6000 : 3000); }
let returnTo;
export function modal(content, cls = '') {
  returnTo = document.activeElement; const root = document.getElementById('modal-root');
  root.innerHTML = html`<div class="scrim" data-act="closeModal"></div><div class="modal ${cls}" role="dialog" aria-modal="true" tabindex="-1"><button class="x" data-act="closeModal" aria-label="Close">${icon('close')}</button>${content}</div>`;
  root.querySelector('.modal').focus(); return root.querySelector('.modal');
}
export function closeModal() { document.getElementById('modal-root').innerHTML = ''; returnTo?.focus?.(); }

export function checkoutUrl(p) { const u = safeUrl(p.checkout); if (!u) return ''; const e = state.license.email; return e && CHECKOUT_EMAIL_PARAM ? `${u}${u.includes('?') ? '&' : '?'}${CHECKOUT_EMAIL_PARAM}=${encodeURIComponent(e)}` : u; }
export function buyButton(p, label, cls = 'primary') { const u = checkoutUrl(p); return u ? html`<a class="btn ${cls}" href="${u}" target="_blank" rel="noopener">${label}</a>` : html`<button class="btn ${cls}" data-act="noCheckout" data-name="${p.name}">${label}</button>`; }
export function softLock(feature) {
  const f = FEATURES[feature], p = productFor(feature), b = bundleOffer(ents());
  modal(html`<div class="lockmark">${icon('lock')}</div><h2>${f.title}</h2><p>${f.text}</p><p class="muted">Included in <strong>${p.name}</strong>.</p>
    <div class="stack">${buyButton(p, `Unlock ${p.name} — ${money(p.price)}`)}${b.worthIt ? html`<a class="btn ghost" href="#/upgrade?to=bundle" data-act="closeModal">Or get everything in the VIP Bundle, ${money(b.price)}</a>` : html`<a class="btn ghost" href="#/upgrade" data-act="closeModal">See all upgrades</a>`}</div><p class="trust">⚡ Instant Access · 🔒 30-Day Guarantee</p>`, 'narrow');
}
// Returns true when allowed. Otherwise opens the upgrade window.
export const gate = f => can(ents(), f) || (softLock(f), false);

const HELP = { waves: 'How Launch Waves work', create: 'How to Launch Your First Affiliate Wave (2 min)', wave: 'How to publish your finished kit', radar: 'How to find your next launch', templates: 'How to choose card templates', groups: 'How Template Groups work', brands: 'How to set up a Brand Profile', hooks: 'How to pick a hook', settings: 'How to activate and connect AI', upgrade: 'What each upgrade adds', training: 'Start here', bonuses: 'How to use your bonuses', backup: 'How to back up your work', calendar: 'How to use the calendar', clients: 'How to set up client workspaces' };
export function helpBar(k) { const v = safeUrl(VIDEOS[k]); return v ? html`<a class="help" href="${v}" target="_blank" rel="noopener">▶ Click Here to watch video: ${HELP[k]}</a>` : html`<a class="help" href="#/training?topic=${k}">▶ ${HELP[k]}: read the quick guide</a>`; }
export const page = (key, title, sub, actions, body) => html`<div class="head"><div><h1>${title}</h1>${sub && html`<p class="muted">${sub}</p>`}</div><div class="row">${actions}</div></div>${helpBar(key)}${body}`;
export const pill = s => html`<span class="pill ${s.toLowerCase()}">${s}</span>`;
export const lockTag = f => can(ents(), f) ? '' : html`<span class="locktag">${icon('lock')}Pro</span>`;
export async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); toast(ok ? 'Copied' : 'Copy was blocked. Select the text and copy it yourself.', !ok); } }
export function download(name, data, type = 'application/octet-stream') { const u = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); }
export const fileText = f => f.text();
export const dataUrl = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });
