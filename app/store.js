// Local-first storage. App state and media live in IndexedDB; the extension hands offers over through chrome.storage.local.
import { DEMO_BUILD, LICENSE_API } from '../lib/config.js';
import { uid } from '../lib/util.js';
import { DEFAULT_DISCLOSURE } from '../lib/compliance.js';

export const isExtension = typeof chrome !== 'undefined' && !!chrome.runtime?.id;
let db;
const open = () => db ??= new Promise((ok, no) => { const r = indexedDB.open('launch-copilot', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('media', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function tx(store, mode, fn) { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(store, mode), r = fn(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); }

export const newBrand = (o = {}) => ({ id: uid(), clientId: '', name: '', handle: '', email: '', audience: '', disclosure: DEFAULT_DISCLOSURE, wplusId: '', jvzooId: '', primary: '', logo: '', domain: '', voice: '', ...o });
const fresh = () => ({
  v: 1, waves: [], brands: [newBrand({ name: 'My Brand' })], groups: [], clients: [], activeClient: '', usage: {}, radar: { items: [], updated: 0 },
  license: { email: '', entitlements: DEMO_BUILD ? ['fe'] : [], source: DEMO_BUILD ? 'demo' : '' }, ai: { provider: 'anthropic', key: '', model: '', models: [] },
  settings: { days: 4, channels: { facebook: true, instagram: true, email: true, video: false, bonusPage: true } }, checklist: {},
});
export let state = fresh();
const channel = 'BroadcastChannel' in self ? new BroadcastChannel('launch-copilot') : null;
export async function load() { const s = await tx('kv', 'readonly', o => o.get('state')); state = { ...fresh(), ...(s || {}) }; for (const w of state.waves) if (w.status === 'GENERATING') w.status = 'DRAFT'; return state; }
export async function save() { await tx('kv', 'readwrite', o => o.put(state, 'state')); channel?.postMessage('saved'); }
export const onOtherTab = fn => { if (channel) channel.onmessage = fn; };
export async function reset() { await tx('kv', 'readwrite', o => o.clear()); await tx('media', 'readwrite', o => o.clear()); state = fresh(); await save(); }

export const ents = () => state.license.entitlements;
export const inClient = x => (x.clientId || '') === state.activeClient;
export const brands = () => state.brands.filter(inClient);
export const waves = () => state.waves.filter(inClient);
export const brandOf = w => state.brands.find(b => b.id === w.settings.brandId) || brands()[0] || newBrand();

export const media = { all: () => tx('media', 'readonly', o => o.getAll()), put: m => tx('media', 'readwrite', o => o.put(m)), del: id => tx('media', 'readwrite', o => o.delete(id)), get: id => tx('media', 'readonly', o => o.get(id)) };

// Backups leave out the AI key and the license.
export const exportState = () => { const { ai, license, ...rest } = state; return JSON.stringify({ app: 'launch-copilot', exported: new Date().toISOString(), ...rest }, null, 2); };
export async function importState(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error('That file isn’t valid JSON.'); }
  if (j.app !== 'launch-copilot' || !Array.isArray(j.waves) || !Array.isArray(j.brands)) throw new Error('That isn’t a Launch Copilot backup.');
  const { app, exported, ai, license, ...rest } = j; state = { ...fresh(), ...rest, ai: state.ai, license: state.license }; await save();
}

export async function activate(email, receipt) {
  if (!LICENSE_API) throw new Error('No license server is set up yet. Add LICENSE_API in lib/config.js.');
  let r; try { r = await fetch(LICENSE_API.replace(/\/$/, '') + '/api/license/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, receipt }) }); } catch { throw new Error('Couldn’t reach the license server. Try again in a minute.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'We couldn’t check that license.'), { status: r.status });
  state.license = { email, receipt, entitlements: j.entitlements, source: 'server', checked: Date.now() }; await save();
}
// Re-checks a paid license once a week. Being offline never locks anyone out; a refunded purchase does.
export async function recheck() {
  const l = state.license; if (l.source !== 'server' || Date.now() - l.checked < 6048e5) return;
  try { await activate(l.email, l.receipt); } catch (e) { if (e.status === 404) { l.entitlements = []; await save(); } }
}
