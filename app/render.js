// Bridges the pure card engine to the browser canvas.
import { buildCard, paintCard, canvasMeasure, W, H } from '../lib/cards.js';
import { templateById, GROUPS, templateAllowed } from '../lib/templates.js';
import { can, limits } from '../lib/entitlements.js';
import { textFiles, auditWave, readme, pageFor } from '../lib/wave.js';
import { state, ents, brandOf, media } from './store.js';

const ctx0 = document.createElement('canvas').getContext('2d'), cache = new Map();
const img = src => { if (!src) return null; if (!cache.has(src)) cache.set(src, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; })); return cache.get(src); };
export const groupById = id => state.groups.find(g => g.id === id) || GROUPS.find(g => g.id === id) || GROUPS[0];
export const mediaSrc = async id => id ? (await media.get(id))?.src || '' : '';

export async function drawCard(canvas, copy, { template, brand, background = '', scale = 1 }) {
  const images = { logo: can(ents(), 'branding') ? await img(brand.logo) : null, bg: await img(background) };
  const card = buildCard(copy, { template, brand: { ...brand, logo: images.logo ? brand.logo : '' }, branding: can(ents(), 'branding'), background: !!images.bg }, canvasMeasure(ctx0));
  canvas.width = W * scale; canvas.height = H * scale; const c = canvas.getContext('2d'); c.scale(scale, scale); paintCard(c, card, images); return card;
}
export async function drawWaveCard(canvas, w, i, scale) {
  const copy = w.out.cards[i], g = groupById(w.settings.groupId); let template = templateById(g.cards[copy.kind]);
  if (!templateAllowed(template, limits(ents()))) template = templateById('clean-authority');
  return drawCard(canvas, copy, { template, brand: brandOf(w), background: can(ents(), 'media') ? await mediaSrc(w.settings.background) : '', scale });
}
const png = c => new Promise((ok, no) => c.toBlob(async b => b ? ok(new Uint8Array(await b.arrayBuffer())) : no(new Error('Card image failed to render.')), 'image/png'));
export async function cardPng(w, i) { const c = document.createElement('canvas'); await drawWaveCard(c, w, i, 1); return png(c); }
export async function bonusHtml(w) {
  const images = {}; if (can(ents(), 'media')) for (const b of w.out.bonuses || []) if (b.mockup) images[b.mockup] = await mediaSrc(b.mockup);
  return pageFor(w, { brand: brandOf(w), ents: ents(), theme: w.settings.theme || groupById(w.settings.groupId).theme, images });
}
export async function kitFiles(w) {
  const files = [{ name: 'START-HERE.txt', data: readme(w, auditWave(w, brandOf(w))) }, ...textFiles(w, brandOf(w))];
  for (let i = 0; i < (w.out.cards || []).length; i++) files.push({ name: `3-cards/${i + 1}-${w.out.cards[i].kind}.png`, data: await cardPng(w, i) });
  if (w.settings.channels.bonusPage) files.push({ name: 'bonus-page.html', data: await bonusHtml(w) });
  return files;
}
