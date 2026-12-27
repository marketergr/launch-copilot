import { PRODUCTS, VIP } from './config.js';

const FULL = PRODUCTS.map(p => p.id);
export const OTOS = PRODUCTS.filter(p => p.id !== 'fe');
export const expand = ents => new Set((ents || []).includes('vip') ? [...ents, ...FULL] : ents || []);
export const owns = (ents, id) => expand(ents).has(id);
export const ownsAny = (ents, id) => { const e = expand(ents); return e.has(id) || e.has(id + '_lite'); };

// Which purchases open each feature, and what the soft-lock window says.
export const FEATURES = {
  unlimitedWaves: { by: ['oto1'], title: 'More Launch Waves', text: 'You have used this month’s waves. Upgrade to keep building kits without waiting for next month.' },
  brands: { by: ['oto1'], title: 'More Brand Profiles', text: 'Run a separate brand for each niche, each with its own handle, disclosure and affiliate IDs.' },
  clone: { by: ['oto1'], title: 'Clone Wave', text: 'Copy a wave that worked, swap the offer, and keep your edits and settings.' },
  calendar: { by: ['oto1'], title: '30-Day Launch Calendar', text: 'See every post from every wave on one calendar and drag posts to move them.' },
  archive: { by: ['oto1'], title: 'Campaign Archive', text: 'Download every finished kit in a single ZIP.' },
  templates: { by: ['oto2', 'oto2_lite'], title: 'More card templates', text: 'Get done-for-you designs for affiliate, AI, KDP and Etsy, software and local offers.' },
  allTemplates: { by: ['oto2'], title: 'All 30 premium templates', text: 'Your Starter Pack covers 15 designs. The full pack adds the other 15.' },
  themes: { by: ['oto2'], title: 'Premium bonus page themes', text: 'Ten more page designs, from dark SaaS to editorial review.' },
  branding: { by: ['oto2'], title: 'Auto-Branding', text: 'Put your logo, colors and domain on every card and bonus page automatically.' },
  media: { by: ['oto2'], title: 'Media Library', text: 'Upload your own card backgrounds and bonus mockups, up to 500 MB.' },
  groupBuilder: { by: ['oto2'], title: 'Template Group Builder', text: 'Mix any four card designs with any page theme and save it as a one-click style pack.' },
  radar: { by: ['oto3', 'oto3_lite'], title: 'Launch Radar', text: 'Browse upcoming launches with a score already attached, instead of opening pages one by one.' },
  digest: { by: ['oto3', 'oto3_lite'], title: 'Weekly Top 3 Digest', text: 'Turn the three best-scoring launches into a newsletter and a social post.' },
  autoLaunch: { by: ['oto3'], title: 'Auto-Launch Wave', text: 'Pick a launch in the radar and build the kit from there. It asks you if the launch page leaves out what the product does or who it’s for.' },
  aiRewrite: { by: ['oto4', 'oto4_lite'], title: 'AI Sparkle Rewrites', text: 'Rewrite any part of your kit in your own voice, using your own OpenAI, Claude or Gemini key.' },
  video: { by: ['oto4'], title: 'Short Video Scripts', text: 'Get a 30–60 second review script with visual cues and a pinned comment.' },
  emailSequence: { by: ['oto4'], title: '5-Day Email Sequence', text: 'Follow up by email for five days. Paste it straight into your autoresponder.' },
  hooks10: { by: ['oto4'], title: 'Hook Multiplier', text: 'Generate 10 alternate hooks for any launch and test which one lands.' },
  clients: { by: ['oto5', 'oto5_lite'], title: 'Client Workspaces', text: 'Keep each client’s brands, waves and exports apart.' },
  whiteLabel: { by: ['oto5', 'oto5_lite'], title: 'White-Label Pages', text: 'Remove the “Powered by Launch Copilot” line from bonus pages.' },
  agencyKit: { by: ['oto5', 'oto5_lite'], title: 'Agency Kit', text: 'A service menu, proposal and onboarding checklist for selling launch kits to clients.' },
};
export const can = (ents, feature) => { const e = expand(ents); return FEATURES[feature].by.some(id => e.has(id)); };
export const productFor = feature => PRODUCTS.find(p => p.id === FEATURES[feature].by[0]);

export function limits(ents) {
  const e = expand(ents), inf = Infinity;
  return {
    waves: e.has('oto1') ? inf : e.has('oto1_lite') ? 25 : e.has('fe') ? 5 : 0,
    brands: e.has('oto1') ? inf : e.has('oto1_lite') ? 3 : e.has('fe') ? 1 : 0,
    proTemplates: e.has('oto2') ? inf : e.has('oto2_lite') ? 15 : 0,
    clients: e.has('oto5') ? inf : e.has('oto5_lite') ? 10 : 0,
    mediaBytes: e.has('oto2') ? 500 * 1048576 : 0,
  };
}
export const lockedCount = ents => OTOS.filter(p => !ownsAny(ents, p.id)).length;
export function progress(ents) {
  const total = PRODUCTS.length, unlocked = PRODUCTS.filter(p => ownsAny(ents, p.id)).length;
  return { unlocked, total, percent: Math.round(unlocked / total * 100) };
}
// The bundle's saving against what this customer still has to buy. It can be zero or negative.
export function bundleOffer(ents) {
  const missing = PRODUCTS.filter(p => !ownsAny(ents, p.id)), separate = missing.reduce((s, p) => s + p.price, 0);
  return { missing, separate, price: VIP.price, saving: separate - VIP.price, worthIt: missing.length > 1 && separate > VIP.price };
}
// { WP_ITEM_NUMBER: entitlement }
export function itemMap() {
  const m = {};
  for (const p of [...PRODUCTS, ...PRODUCTS.map(p => p.lite).filter(Boolean), VIP]) if (p.wpItem) m[p.wpItem] = p.id;
  return m;
}
