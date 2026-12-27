import { daysBetween } from './util.js';
import { lintCopy } from './compliance.js';

const PENALTY = { high: 10, med: 5, low: 2 };
export const POINTS = ['Real problem solved', 'Pricing & funnel sanity', 'Vendor & refund safety', 'Promo angle clarity', 'Compliance & hype check'];

export function scoreOffer(o) {
  const flags = o.redFlags || [], d = o.description || '', known = v => v != null && v !== '';
  const part = (i, checks) => ({ label: POINTS[i], max: 20, score: Math.min(20, checks.reduce((s, c) => s + c[0], 0)), notes: checks.map(c => c[1]).filter(Boolean) });
  const total = (o.otos || []).reduce((s, x) => s + x.price, 0);

  const parts = [
    part(0, [
      [d.length > 80 ? 5 : d ? 2 : 0, d ? '' : 'No product description yet'],
      [o.what && !lintCopy(o.what).length ? 7 : 0, o.what ? '' : 'Add one plain sentence on what it does'],
      [/\b(help|creat|generat|build|manag|track|writ|design|find|send|publish|automat|organi[sz]|edit|plan|turn|save|collect)/i.test(d + ' ' + (o.what || '')) ? 5 : 0, ''],
      [o.audience ? 3 : 0, ''],
    ]),
    part(1, [
      [known(o.price) ? 4 : 0, known(o.price) ? '' : 'Front-end price unknown'],
      [!known(o.price) ? 0 : o.price <= 67 ? 5 : o.price <= 97 ? 3 : 1, o.price > 67 ? 'High front-end price for a cold audience' : ''],
      [o.commission >= 50 ? 4 : o.commission >= 30 ? 2 : 0, known(o.commission) ? '' : 'Commission unknown'],
      [(o.otos || []).length === 0 ? (o.noUpsells ? 4 : 1) : o.otos.length <= 6 ? 4 : 1, (o.otos || []).length > 6 ? `${o.otos.length} upsells is a long funnel` : (o.otos || []).length || o.noUpsells ? "" : "Funnel prices unknown"],
      [!total ? 0 : total <= 400 ? 3 : 1, total > 400 ? `Full funnel adds up to $${Math.round(total)}` : ''],
    ]),
    part(2, [
      [o.vendor ? 3 : 0, o.vendor ? '' : 'Vendor unknown'],
      [!known(o.vendorLaunches) ? 2 : o.vendorLaunches >= 5 ? 6 : o.vendorLaunches >= 1 ? 4 : 0, known(o.vendorLaunches) ? '' : 'Vendor track record not checked'],
      [o.refundDays >= 30 ? 5 : o.refundDays >= 14 ? 3 : 0, o.refundDays ? '' : 'Refund window not confirmed'],
      [o.hasDemo ? 4 : 0, o.hasDemo ? '' : 'No demo found'],
      [o.jvUrl ? 2 : 0, ''],
    ]),
    part(3, [
      [o.what ? 7 : 0, ''], [o.audience ? 4 : 0, ''], [o.hasDemo || o.usedIt ? 4 : 0, o.hasDemo || o.usedIt ? '' : 'Nothing to show readers yet'],
      [o.launchDate ? 3 : 0, o.launchDate ? '' : 'Launch date unknown'], [o.salesUrl || o.jvUrl ? 2 : 0, ''],
    ]),
    { label: POINTS[4], max: 20, score: Math.max(0, 20 - flags.reduce((s, f) => s + (PENALTY[f.severity] || 0), 0)), notes: flags.map(f => f.label) },
  ];
  const score = parts.reduce((s, p) => s + p.score, 0);
  const facts = [o.name, o.vendor, o.launchDate, known(o.price), known(o.commission), o.description, o.otos?.length, known(o.refundDays), o.hasDemo != null, o.what];
  const confidence = Math.round(facts.filter(Boolean).length / facts.length * 100), high = flags.filter(f => f.severity === 'high').length;
  // Missing facts lower the score but never prove an offer is bad, so thin data caps at CAUTION.
  let badge = high >= 2 || (score < 50 && confidence >= 70 && o.what) ? 'SKIP' : high || score < 75 || parts[4].score < 14 || confidence < 60 ? 'CAUTION' : 'GREENLIGHT';
  const summary = badge === 'SKIP' ? 'Too many red flags to put your name on this.' : badge === 'GREENLIGHT' ? 'Clear problem, sane pricing, few red flags.' : confidence < 60 ? 'Not enough facts yet. Grab the full page before you decide.' : high || parts[4].score < 14 ? 'Promotable only if you leave the vendor’s hype out of it.' : 'Usable, but be upfront about the gaps.';
  return { score, badge, parts, confidence, summary };
}
export const BADGES = {
  GREENLIGHT: { icon: '🟢', text: 'GREENLIGHT', cls: 'ok' },
  CAUTION: { icon: '🟡', text: 'CAUTION (ANGLE CAREFULLY)', cls: 'warn' },
  SKIP: { icon: '🔴', text: 'SKIP', cls: 'bad' },
};

export const STAGES = {
  hype: '⚠️ High Hype / Caution', evergreen: '🌿 Evergreen', hot: '🔥 Hot Launch', rising: '📈 Rising Vendor', gem: '💎 Hidden Gem', fresh: '🚀 Just Launched', upcoming: '🗓️ Upcoming',
};
// Launches per vendor in the last 60 days or still to come.
export function vendorCounts(all, today) {
  const m = {};
  for (const o of all) if (o.vendor && daysBetween(o.launchDate, today) <= 60) { const k = o.vendor.toLowerCase(); m[k] = (m[k] || 0) + 1; }
  return m;
}
export function classify(o, counts, today) {
  const days = daysBetween(today, o.launchDate), s = scoreOffer(o);
  if (o.redFlags?.some(f => f.severity !== 'low') || s.badge === 'SKIP') return 'hype';
  if (days < -30) return 'evergreen';
  if (o.featured) return 'hot';
  if (s.badge === 'GREENLIGHT') return 'gem';
  if (counts[(o.vendor || "").toLowerCase()] >= 2) return 'rising';
  return days < 0 ? 'fresh' : 'upcoming';
}
