import { uid, isoDate, slug, niceDate } from './util.js';
import { scoreOffer, BADGES } from './scorer.js';
import { can, limits } from './entitlements.js';
import { approvalNote, posts, cardCopy, broadcast, emailSequence, videoScript, hooks, composePost } from './copy.js';
import { bonusStack, bonusDoc } from './bonuses.js';
import { buildBonusPage } from './bonus-page.js';
import { lintCopy, hasDisclosure } from './compliance.js';

export const blankOffer = () => ({ name: '', vendor: '', launchDate: '', launchTime: '', price: null, commission: null, otos: [], network: '', niche: 'general', jvUrl: '', salesUrl: '', affRequestUrl: '', sourceUrl: '', description: '', what: '', audience: '', hasDemo: null, refundDays: null, vendorLaunches: null, usedIt: false, affiliateLink: '', redFlags: [] });
export const blankWave = (offer = blankOffer(), settings = {}) => ({
  id: uid(), status: 'DRAFT', created: Date.now(), offer: { ...blankOffer(), ...offer },
  settings: { brandId: '', groupId: 'authority', days: 4, channels: { facebook: true, instagram: true, email: true, video: false, bonusPage: true }, background: '', ...settings },
  out: {}, seeds: {}, counted: false,
});
export const monthKey = (d = new Date()) => isoDate(d).slice(0, 7);
export function quota(usage, ents, d) { const used = usage?.[monthKey(d)] || 0, max = limits(ents).waves; return { used, max, left: Math.max(0, max - used), ok: used < max }; }

export const SECTIONS = ['approval', 'posts', 'cards', 'bonuses', 'emails', 'video', 'hooks'];
export function sectionCount(section, w, ents) {
  return { approval: 1, posts: w.settings.days, cards: 4, bonuses: 3, emails: can(ents, 'emailSequence') ? 5 : 1, video: 1, hooks: 10 }[section];
}
export function sectionWanted(section, w, ents) {
  const ch = w.settings.channels;
  return section === 'emails' ? ch.email : section === 'video' ? ch.video && can(ents, 'video') : section === 'hooks' ? can(ents, 'hooks10') : section === 'posts' ? ch.facebook || ch.instagram : true;
}
// Fill one section from templates. Pressing the button again moves to the next wording.
export function fillSection(w, section, { brand, ents, today }) {
  const seed = w.seeds[section] || 0, b = w.out.bonuses || [], o = w.offer;
  w.out[section] = {
    approval: () => approvalNote(o, brand, w.settings.channels, seed), posts: () => posts(o, brand, b, w.settings.days, seed, today), cards: () => cardCopy(o, brand, b, seed),
    bonuses: () => bonusStack(o, 3, seed), emails: () => can(ents, 'emailSequence') ? emailSequence(o, brand, b, seed) : [broadcast(o, brand, b, seed)], video: () => videoScript(o, brand, b), hooks: () => hooks(o, 10, seed),
  }[section]();
  w.seeds[section] = seed + 1;
  return w.out[section];
}
export function generateWave(w, ctx) {
  if (!w.offer.name.trim()) throw new Error('Add the offer name first.');
  for (const s of ['bonuses', ...SECTIONS.filter(s => s !== 'bonuses')]) if (sectionWanted(s, w, ctx.ents) && !w.out[s]) fillSection(w, s, ctx);
  w.score = scoreOffer(w.offer); w.status = 'FINISHED'; w.finished = Date.now();
  return w;
}
export function pageFor(w, { brand, ents, theme, images }) {
  return buildBonusPage({ offer: w.offer, brand, bonuses: w.out.bonuses || [], theme: can(ents, 'themes') ? theme : 'clean', branding: can(ents, 'branding'), whiteLabel: can(ents, 'whiteLabel'), headline: w.out.headline, intro: w.out.intro, images });
}
const videoText = v => `SHORT VIDEO SCRIPT (${v.length})\n\n${v.scenes.map(s => `[${s.time}]\nOn screen: ${s.visual}\nSay: ${s.line}`).join('\n\n')}\n\nPINNED COMMENT\n${v.pinned}`;

export function textFiles(w, brand) {
  const f = [], o = w.offer, x = w.out, ch = w.settings.channels, z = n => String(n).padStart(2, '0');
  if (x.approval) f.push({ name: '1-approval-note.txt', data: x.approval });
  for (const p of x.posts || []) for (const c of ['facebook', 'instagram']) if (ch[c]) f.push({ name: `2-posts/${c}/day-${p.day}-${p.kind}.txt`, data: `Post on: ${niceDate(p.date)}\n\n---\n\n${composePost(p, c, o, brand)}` });
  if (ch.email) for (const e of x.emails || []) f.push({ name: `5-emails/email-${z(e.day)}.txt`, data: `Subject: ${e.subject}\n\n${e.body}` });
  if (ch.video && x.video) f.push({ name: '6-video/short-video-script.txt', data: videoText(x.video) });
  if (x.hooks) f.push({ name: '7-hooks.txt', data: x.hooks.map((h, i) => `${i + 1}. ${h}`).join('\n') });
  for (const b of x.bonuses || []) f.push({ name: `4-bonuses/${slug(b.title)}.html`, data: bonusDoc(b, brand) });
  return f;
}
export function auditWave(w, brand) {
  const issues = [];
  for (const f of textFiles(w, brand).filter(f => f.name.endsWith('.txt') && !/approval|hooks/.test(f.name))) {
    for (const l of lintCopy(f.data)) issues.push({ where: f.name, ...l });
    if (!hasDisclosure(f.data)) issues.push({ where: f.name, id: 'disclosure', label: 'Affiliate disclosure is missing', evidence: '' });
  }
  for (const [where, t] of [['Approval note', w.out.approval], ['Hooks', (w.out.hooks || []).join('\n')], ['Cards', JSON.stringify((w.out.cards || []).map(c => [c.title, c.sub, c.note, c.cta]))], ['Bonus page', [w.out.headline, w.out.intro, ...(w.out.bonuses || []).flatMap(b => [b.title, b.desc])].join('\n')]]) for (const l of lintCopy(t || '')) issues.push({ where, ...l });
  return issues;
}
export function readme(w, issues) {
  const o = w.offer, s = scoreOffer(o);
  return `${o.name} launch kit\n${'='.repeat(o.name.length + 11)}\n\nTrust score: ${s.score}/100, ${BADGES[s.badge].text}\n${s.summary}\n\nBefore you post\n1. Send 1-approval-note.txt to the vendor and wait for approval.${/\[describe your audience\]/.test(w.out.approval || '') ? ' Fill in [describe your audience] first.' : ''}\n2. ${o.affiliateLink ? 'Test your affiliate link:' : 'Add your affiliate link. Until then the files show [YOUR AFFILIATE LINK].'} ${o.affiliateLink}\n3. Upload bonus-page.html to your site.\n4. Pair one card with each post.\n5. Read every line and check the facts against the sales page.\n6. Deliver the files in 4-bonuses to buyers who send you a receipt.\n\n${issues.length ? `Fix these first\n${issues.map(i => `- ${i.where}: ${i.label}${i.evidence ? ` (“${i.evidence}”)` : ''}`).join('\n')}` : 'Compliance check: no income claims, guarantees or testimonials found, and every post has a disclosure. This is a word check, not legal advice.'}\n`;
}
