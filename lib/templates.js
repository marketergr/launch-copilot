import { NICHES } from './niches.js';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', SERIF = 'Georgia, "Times New Roman", serif', GEO = '"Avenir Next", "Trebuchet MS", "Segoe UI", sans-serif';
const P = (bg, panel, ink, muted, accent) => ({ bg, panel, ink, muted, accent });
export const STYLES = { clean: { label: 'Clean', font: SANS }, bold: { label: 'Bold Band', font: GEO }, editorial: { label: 'Editorial', font: SERIF }, frame: { label: 'Framed', font: GEO }, grid: { label: 'Grid', font: SANS }, corner: { label: 'Spotlight', font: SANS } };

const BASIC = [
  { id: 'clean-authority', name: 'Clean Authority', style: 'clean', pal: P('#ffffff', '#f1f5f9', '#0f172a', '#475569', '#1d4ed8') },
  { id: 'dark-scorecard', name: 'Dark Scorecard', style: 'grid', pal: P('#0b1220', '#17213a', '#f8fafc', '#a9b7cf', '#38bdf8') },
];
const NAMES = {
  mmo: [['Straight Talk', P('#fffdf7', '#f3eee0', '#1c1917', '#57534e', '#b45309')], ['Night Desk', P('#111318', '#1f232c', '#f9fafb', '#b3bac6', '#f59e0b')], ['Green Light', P('#f3faf5', '#dff1e5', '#0c2a1a', '#3f5f4d', '#15803d')]],
  ai: [['Signal', P('#0d1117', '#1b2331', '#eef6ff', '#a5b8cf', '#22d3ee')], ['Lab Notes', P('#f5f7ff', '#e4e9fd', '#141b3c', '#4b5578', '#4338ca')], ['Soft Logic', P('#f2fbfa', '#d9f1ee', '#0b2b2a', '#3d605d', '#0f766e')]],
  publishing: [['Paper Trail', P('#fbf7f0', '#f0e7d8', '#2b2118', '#665645', '#9f1239')], ['Craft Table', P('#fff7f5', '#fde6e0', '#3b1512', '#74504b', '#c2410c')], ['Ink & Page', P('#1b1a22', '#2a2936', '#faf7f2', '#c0bbc8', '#fda4af')]],
  software: [['Dashboard', P('#f8fafc', '#e6edf6', '#0f172a', '#475569', '#0369a1')], ['Dark Mode', P('#101014', '#1f1f27', '#fafafa', '#b4b4c0', '#a3e635')], ['Release Day', P('#f7f5ff', '#e9e3fd', '#1f1446', '#5a4f7c', '#6d28d9')]],
  local: [['Main Street', P('#fffaf2', '#fbeacb', '#2a1d08', '#6a5630', '#a16207')], ['Shopfront', P('#0e2420', '#18372f', '#f3fbf8', '#a9c9bf', '#5eead4')], ['Town Square', P('#f5f9fc', '#dfeaf3', '#12263a', '#4a6072', '#be123c')]],
};
const styles = Object.keys(STYLES);
// 5 niches x 6 designs. The first three of each niche make up the 15-template Starter Pack.
const PRO = Object.entries(NAMES).flatMap(([niche, pals], n) => styles.map((_, i) => {
  const style = styles[(i + n) % 6], [name, pal] = pals[i % 3];
  return { id: `${niche}-${style}`, name: `${name} ${STYLES[style].label}`, style, pal, niche, pro: true, starter: i < 3 };
}));
export const TEMPLATES = [...BASIC, ...PRO];
export const templateById = id => TEMPLATES.find(t => t.id === id) || BASIC[0];
export const nicheLabel = t => t.niche ? NICHES[t.niche].label : 'Basic';

const V = (bg, surface, ink, muted, accent, line, font = SANS, head = font) => ({ bg, surface, ink, muted, accent, line, font, head });
export const THEMES = [
  { id: 'clean', name: 'Clean White', layout: 'center', v: V('#ffffff', '#f8fafc', '#0f172a', '#475569', '#1d4ed8', '#e2e8f0') },
  { id: 'dark-saas', name: 'Dark SaaS', layout: 'split', pro: true, v: V('#0b1020', '#151d33', '#f8fafc', '#aab6cc', '#38bdf8', '#28324d') },
  { id: 'editorial', name: 'Editorial Review', layout: 'editorial', pro: true, v: V('#fdfbf7', '#f5f0e6', '#1c1917', '#57534e', '#9f1239', '#ddd5c5', SERIF) },
  { id: 'comparison', name: 'High-Contrast Comparison', layout: 'compare', pro: true, v: V('#ffffff', '#f4f4f5', '#09090b', '#3f3f46', '#c2410c', '#18181b', GEO) },
  { id: 'countdown', name: 'Countdown Launch', layout: 'countdown', pro: true, v: V('#160f2e', '#241a45', '#faf8ff', '#c2b8de', '#fbbf24', '#3a2d66', GEO) },
  { id: 'field-notes', name: 'Field Notes', layout: 'editorial', pro: true, v: V('#f6f8f4', '#e8eee3', '#1a2417', '#4d5c47', '#3f6212', '#cbd6c3', SERIF, GEO) },
  { id: 'studio', name: 'Studio', layout: 'split', pro: true, v: V('#fff8f3', '#ffeadd', '#331a0e', '#745646', '#c2410c', '#f3d3bf', GEO) },
  { id: 'terminal', name: 'Midnight Desk', layout: 'compare', pro: true, v: V('#0c0f0d', '#171d19', '#eefbf2', '#a5bdad', '#4ade80', '#2a352e') },
  { id: 'blueprint', name: 'Blueprint', layout: 'split', pro: true, v: V('#f2f6ff', '#e0e9ff', '#101d42', '#475683', '#1e40af', '#c3d1f5') },
  { id: 'launchpad', name: 'Launch Notice', layout: 'countdown', pro: true, v: V('#ffffff', '#fff1f2', '#1f1115', '#6b4a52', '#be123c', '#fecdd3') },
  { id: 'quiet', name: 'Quiet Authority', layout: 'center', pro: true, v: V('#f7f7f5', '#ffffff', '#1f2933', '#52606d', '#0f766e', '#dfe3e6', SERIF, SANS) },
];
export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];

const all = id => ({ teaser: id, scorecard: id, fit: id, poll: id });
export const GROUPS = [
  { id: 'authority', name: 'Clean Authority Pack', desc: 'White, crisp and easy to trust.', cards: all('clean-authority'), theme: 'clean' },
  { id: 'dark', name: 'Dark Scorecard Pack', desc: 'High contrast. Puts the score up front.', cards: all('dark-scorecard'), theme: 'clean' },
  { id: 'warm', name: 'Warm Creator Pack', desc: 'Paper tones for a personal brand.', cards: { teaser: 'publishing-editorial', scorecard: 'publishing-frame', fit: 'publishing-editorial', poll: 'publishing-clean' }, theme: 'editorial', pro: true },
  { id: 'aisignal', name: 'AI Signal Pack', desc: 'Cool colors for AI launches.', cards: { teaser: 'ai-bold', scorecard: 'ai-grid', fit: 'ai-corner', poll: 'ai-bold' }, theme: 'dark-saas', pro: true },
  { id: 'mainstreet', name: 'Main Street Pack', desc: 'Friendly and solid for local offers.', cards: { teaser: 'local-frame', scorecard: 'local-clean', fit: 'local-frame', poll: 'local-bold' }, theme: 'studio', pro: true },
];
export function templateAllowed(t, lim) { return !t.pro || lim.proTemplates === Infinity || (lim.proTemplates > 0 && t.starter); }
