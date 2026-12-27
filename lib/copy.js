// Deterministic copy engine. Same offer + same seed = same words, and it needs no API key.
import { pick, hash, money, sentence, niceDate, niceTime, addDays, isoDate, slug, easternEpoch } from './util.js';
import { NICHES } from './niches.js';
import { scoreOffer } from './scorer.js';
import { DEFAULT_DISCLOSURE, withDisclosure, hasDisclosure, cleanVendorText, lintCopy } from './compliance.js';

export const SEQUENCES = {
  3: ['teaser', 'breakdown', 'lastcall'],
  4: ['teaser', 'breakdown', 'fit', 'lastcall'],
  5: ['teaser', 'poll', 'breakdown', 'fit', 'lastcall'],
  7: ['teaser', 'poll', 'breakdown', 'price', 'fit', 'bonus', 'lastcall'],
};
export const KIND_LABEL = { teaser: 'Teaser', poll: 'Engagement question', breakdown: 'Honest breakdown', price: 'What it costs', fit: 'Who it’s for + bonus reveal', bonus: 'Bonus walkthrough', lastcall: 'Final call' };

// Has the launch happened by the day this copy is read? On launch day itself, the clock decides.
export function launched(offer, on) {
  const now = isoDate(new Date()), day = on || now; if (!offer.launchDate) return false;
  return day > offer.launchDate || (day === offer.launchDate && day === now && Date.now() >= easternEpoch(offer.launchDate, offer.launchTime));
}
export function context(offer, brand = {}, on = '') {
  const n = NICHES[offer.niche] || NICHES.general, s = scoreOffer(offer), name = offer.name || 'this launch';
  const what = lintCopy(offer.what).length ? '' : cleanVendorText(offer.what) || '';
  const audience = String(offer.audience || n.audience || '').trim().replace(/\.+$/, '');
  const totalOtos = (offer.otos || []).reduce((a, o) => a + o.price, 0);
  return {
    n, s, name, vendor: offer.vendor || 'the vendor', hasWhat: !!what, what: sentence(what) || `${name} is a launch from ${offer.vendor || 'a vendor I’m still checking'}${audience ? `, made for ${audience}` : ''}.`, audience,
    price: money(offer.price), date: niceDate(offer.launchDate), out: launched(offer, on), early: !offer.launchDate || (on || isoDate(new Date())) < offer.launchDate, opens: launched(offer, on) ? 'opened' : 'opens', time: niceTime(offer.launchTime), otos: offer.otos || [], totalOtos,
    basis: offer.usedIt ? 'I’ve used it myself, so this is first-hand.' : 'I haven’t used it yet. This is based on the public launch info.',
    disclosure: hasDisclosure(brand.disclosure) ? brand.disclosure.trim() : DEFAULT_DISCLOSURE, me: brand.name || '',
    concerns: [
      ...(offer.redFlags || []).filter(f => ['income', 'guarantee', 'effortless'].includes(f.id)).slice(0, 1).map(() => 'Some of the launch material makes big claims I couldn’t verify. Judge it on what it does.'),
      !offer.hasDemo && !offer.usedIt && 'I haven’t seen a demo yet, so look for one before you buy.',
      totalOtos ? `There are ${(offer.otos || []).length} upgrades after checkout, ${money(Math.round(totalOtos))} if you took every one. Decide what you need first.` : 'I haven’t seen the upgrade prices, so expect offers after checkout.',
      !offer.refundDays && 'I haven’t confirmed the refund window. Read the terms before you pay.',
    ].filter(Boolean),
  };
}

export function hooks(offer, count = 10, seed = 0) {
  const c = context(offer), all = [
    `${c.name}: worth it, or one more login you’ll forget?`, `Before you buy ${c.name}, check these three things.`, `I went through the ${c.name} launch info so you don’t have to.`,
    `Who should skip ${c.name}? More people than you’d think.`, `${c.price ? c.price + ' for ' + c.name + '. ' : ''}Here’s what that covers, and what it doesn’t.`, c.n.task && `If ${c.n.task} keeps sliding to next week, read this.`,
    `The question I’d ask ${c.vendor} before buying ${c.name}.`, `${c.name} scored ${c.s.score}/100 on my checklist. Here’s where it lost points.`, `One good reason to look at ${c.name}, and one reason to wait.`,
    c.n.task && `${c.n.task[0].toUpperCase() + c.n.task.slice(1)}: tool problem or habit problem?`, c.hasWhat && `What ${c.name} does, in plain English.`, `You probably don’t need ${c.name}. Unless this sounds like you.`,
    `Three minutes on ${c.name} could save you ${c.price || 'a wasted purchase'}.`, `Same checklist, different launch. ${c.name} is up.`,
  ].filter(Boolean);
  const start = hash(offer.name + seed) % all.length;
  return [...all.slice(start), ...all.slice(0, start)].slice(0, count);
}

export function approvalNote(offer, brand = {}, channels = {}, seed = 0) {
  const c = context(offer, brand), ch = [channels.facebook && 'Facebook', channels.instagram && 'Instagram', channels.email && 'email', channels.video && 'short video'].filter(Boolean);
  const list = ch.length > 1 ? ch.slice(0, -1).join(', ') + ' and ' + ch.at(-1) : ch[0] || 'my own channels';
  const open = pick([`I’d like to promote ${c.name}${c.date ? ' for the ' + c.date + ' launch' : ''}.`, `I’m requesting approval to promote ${c.name}${c.date ? ', launching ' + c.date : ''}.`, `${c.name} looks like a fit for my audience, and I’d like to promote it.`], 'ap' + offer.name + seed);
  return `Hi ${offer.vendor ? offer.vendor.split(/\s+/)[0] : 'there'},

${open}

My audience: ${brand.audience || c.audience || '[describe your audience]'}.
Where I’ll promote: ${list}${brand.domain ? ', plus a bonus page on ' + brand.domain : ', plus a bonus page'}.
My angle: an honest breakdown of what it does, who it suits and who should skip it, with my own bonuses for buyers.

What I won’t do: income claims, fake reviews, spam, or bidding on your brand name. Every post carries an affiliate disclosure.

${offer.usedIt ? 'I’ve already used the product, so I can speak to it directly.' : 'If you can share review access, I’ll make the breakdown more specific.'} I’m happy to send you the posts before they go live.

Thanks,
${brand.name || '[Your name]'}${brand.handle ? '\n' + brand.handle : ''}`;
}

function touch(kind, c, bonuses, seed) {
  const v = arr => pick(arr.filter(Boolean), c.name + kind + seed), bl = bonuses.map(b => `• ${b.title}`).join('\n');
  const when = c.date ? `It ${c.opens} ${c.date}${c.time ? ` at ${c.time} Eastern` : ''}.` : 'The launch date isn’t confirmed yet.';
  switch (kind) {
    case 'teaser': return { hook: v([!c.early ? `I’m taking a closer look at ${c.name}.` : `I’m checking out ${c.name} before it launches.`, c.n.task && `If ${c.n.task} keeps sliding to next week, watch this one.`, !c.early ? `Next on my checklist: ${c.name}.` : `New launch on my radar: ${c.name}.`]),
      body: `${c.what}\n\n${when} I’m running it through the same five checks I use on every launch: the problem, the price, the vendor, the fit and the hype.\n\nI’ll post what I find, including the parts I don’t like.`, cta: v(['Want the breakdown? Comment “CHECK” and I’ll send it to you.', 'Have a question you want answered? Drop it below.', 'Follow along if you want the full scorecard.']) };
    case 'poll': return { hook: v([`Quick question before I review ${c.name}.`, 'Help me decide what to cover next.']),
      body: `When a new tool launches, what makes or breaks it for you?\n\nA) A real demo\nB) The full price, upgrades included\nC) An easy refund`, cta: 'Reply A, B or C. I’ll answer the winner first in my breakdown.' };
    case 'breakdown': return { hook: v([`${c.name}: ${c.s.score}/100 on my checklist. Here’s why.`, `I went through the ${c.name} launch info so you don’t have to.`, c.hasWhat && `What ${c.name} does, in plain English.`]),
      body: `${c.what}\n\n${c.price ? `Front-end price: ${c.price}.\n` : ''}Vendor: ${c.vendor}.${c.audience ? `\nBuilt for: ${c.audience}.` : ''}\n\nMy scorecard:\n${c.s.parts.map(p => `• ${p.label}: ${p.score}/20`).join('\n')}\n\nWhat to watch for:\n${c.concerns.slice(0, 3).map(x => '• ' + x).join('\n')}\n\n${c.basis}`, cta: 'See the full details and decide for yourself:' };
    case 'price': return { hook: v([`What ${c.name} really costs.`, `${c.price ? c.price + ' is' : 'The front end is'} only the first price you’ll see.`]),
      body: `${c.price ? `The front end is ${c.price}.` : 'The front-end price isn’t confirmed yet.'}\n\n${c.otos.length ? `After checkout you’ll be offered:\n${c.otos.map(o => `• ${o.name}: ${money(o.price)}`).join('\n')}\n\nYou can say no to all of them.` : 'I haven’t seen the upgrade prices. Expect a few offers after checkout, and remember you can say no.'}\n\nMy rule: buy the front end only if it’s useful by itself.`, cta: 'Check the current price here:' };
    case 'fit': return { hook: v([`Who should skip ${c.name}?`, `${c.name} isn’t for everyone. Here’s the split.`, `You probably don’t need ${c.name}. Unless this sounds like you.`]),
      body: `Good fit if:\n${c.n.yes.map(x => '✅ ' + x).join('\n')}\n\nSkip it if:\n${c.n.no.map(x => '⛔ ' + x).join('\n')}${bl ? `\n\nIf it does fit, I made something to help you get started. Buy through my link and you also get:\n${bl}` : ''}`, cta: bl ? 'See the bonuses and how to claim them:' : 'See the details here:' };
    case 'bonus': return { hook: `What you get from me with ${c.name}.`,
      body: `${bonuses.map(b => `${b.title}\n${b.desc}`).join('\n\n') || 'I’m keeping this one simple: no bonuses, just the breakdown.'}\n\nI made these to help you use ${c.name}, not to talk you into it. If it isn’t a fit, skip it.`, cta: 'Here’s how to claim them:' };
    default: return { hook: v([`Last post from me on ${c.name}.`, `Still weighing up ${c.name}? Read this first.`, `Final word on ${c.name}.`]),
      body: `Ask yourself three things:\n\n1. Will I use it this week?\n2. Is it still worth it without any upgrades?\n3. Do I already own something that does this?\n\nIf that’s yes, yes, no, take a look. If not, keep your money. There’s always another launch.${bl ? `\n\nMy bonuses for buyers:\n${bl}` : ''}`, cta: 'Everything is here:' };
  }
}
// Launch day is the day of the breakdown. Finished launches start tomorrow instead.
export function schedule(offer, days, today = isoDate(new Date())) {
  const seq = SEQUENCES[days], before = seq.indexOf('breakdown'), ideal = offer.launchDate ? addDays(offer.launchDate, -before) : '';
  const start = ideal && ideal >= today ? ideal : addDays(today, 1);
  return seq.map((kind, i) => ({ kind, day: i + 1, date: addDays(start, i) }));
}
export function posts(offer, brand, bonuses = [], days = 4, seed = 0, today) {
  return schedule(offer, days, today).map(s => { const c = context(offer, brand, s.date); return { ...s, title: KIND_LABEL[s.kind], ...touch(s.kind, c, bonuses, seed), disclosure: c.disclosure }; }); // worded for the day it goes out
}
const TALK = ['teaser', 'poll'];
export function composePost(p, channel, offer, brand = {}) {
  const link = offer.affiliateLink || '[YOUR AFFILIATE LINK]', n = NICHES[offer.niche] || NICHES.general, talk = TALK.includes(p.kind);
  if (channel === 'instagram') return withDisclosure([`${p.hook}`, p.body, talk ? p.cta : `${p.cta.replace(/:$/, '')}. Link in bio${brand.handle ? ' ' + brand.handle : ''}.`, p.disclosure, ['ad', 'affiliate', ...n.tags].map(t => '#' + t).join(' ')].join('\n\n'), p.disclosure);
  return withDisclosure([p.hook, p.body, talk ? p.cta : `${p.cta} ${link}`, p.disclosure].join('\n\n'), p.disclosure);
}

export function cardCopy(offer, brand, bonuses = [], seed = 0) {
  const c = context(offer, brand);
  return [
    { kind: 'teaser', kicker: c.out ? 'Launch check' : 'New launch check', title: c.name, sub: c.what, note: [c.date && `${c.opens === "opens" ? "Opens" : "Opened"} ${c.date}`, c.price && `Front end ${c.price}`].filter(Boolean).join('  ·  ') || 'Launch details soon', cta: pick(['Full breakdown coming', 'I’m checking it for you', 'Scorecard on the way'], 'card' + c.name + seed) },
    { kind: 'scorecard', kicker: '5-point scorecard', title: c.name, rows: c.s.parts.map(p => ({ label: p.label, score: p.score })), score: c.s.score, badge: c.s.badge, note: offer.usedIt ? 'Scored after using it' : 'Scored from public launch info' },
    { kind: 'fit', kicker: 'For you or skip it?', title: c.name, yes: c.n.yes, no: c.n.no, note: bonuses.length ? `${bonuses.length} bonuses if you buy through my link` : 'Honest fit check' },
    { kind: 'poll', kicker: 'Your turn', title: 'What makes or breaks a new tool for you?', options: ['A real demo', 'The full price, upgrades included', 'An easy refund'], note: 'Comment A, B or C' },
  ];
}

export function broadcast(offer, brand, bonuses = [], seed = 0) {
  const c = context(offer, brand), link = offer.affiliateLink || '[YOUR AFFILIATE LINK]';
  return { day: 1, subject: pick([`${c.name}: my honest take`, `Should you skip ${c.name}?`, `I checked ${c.name} for you`], 'em' + c.name + seed),
    body: `Hi there,\n\n${c.name} from ${c.vendor}${c.date ? ` ${c.opens} ${c.date}` : ' is on its way'}, so I ran it through my checklist.\n\n${c.what}\n\nIt scored ${c.s.score} out of 100. What to watch for:\n\n${c.concerns.slice(0, 3).map(x => '- ' + x).join('\n')}\n\n${c.basis}\n\nIf it fits, here’s the page:\n${link}\n\n${bonuses.length ? `Buy through that link and I’ll send you:\n${bonuses.map(b => '- ' + b.title).join('\n')}\n\n` : ''}${c.me || '[Your name]'}\n\n${c.disclosure}` };
}
export function emailSequence(offer, brand, bonuses = [], seed = 0) {
  const c = context(offer, brand), link = offer.affiliateLink || '[YOUR AFFILIATE LINK]', sign = `${c.me || '[Your name]'}\n\n${c.disclosure}`;
  const mail = (day, subject, body) => ({ day, subject, body: `Hi there,\n\n${body}\n\n${sign}` });
  return [
    { ...broadcast(offer, brand, bonuses, seed), day: 1 },
    mail(2, c.hasWhat ? `What ${c.name} does (and doesn’t do)` : `What ${c.name} won’t do for you`, `Yesterday I sent you the score. Today, the plain version.\n\n${c.what}\n\nIt won’t find you an audience or do the work for you. No tool does.\n\n${c.n.task ? `If ${c.n.task} is the thing holding you up` : 'If it covers a job you already need done'}, take a look:\n${link}`),
    mail(3, 'Three reasons to skip it', `Not everyone should buy ${c.name}. I’d pass if:\n\n${c.n.no.map(x => '- ' + x).join('\n')}\n\nStill here? Then you’re closer to the people it suits:\n\n${c.n.yes.map(x => '- ' + x).join('\n')}\n\nDetails:\n${link}`),
    mail(4, bonuses.length ? `What I’ll add if you buy ${c.name}` : 'A quick question', bonuses.length ? `I made these to help you use ${c.name}:\n\n${bonuses.map(b => `${b.title}\n${b.desc}`).join('\n\n')}\n\nBuy through my link, then forward your receipt to me and I’ll send them over:\n${link}` : `What’s stopping you from deciding on ${c.name}? Hit reply and tell me. I read every answer.\n\nThe page is here if you need it:\n${link}`),
    mail(5, `Last email about ${c.name}`, `This is my last email about ${c.name}.\n\nThree questions:\n\n1. Will you use it this week?\n2. Is it worth it without any upgrades?\n3. Do you already own something that does this?\n\nYes, yes, no? Here’s the link:\n${link}\n\nAnything else, skip it with a clear conscience.`),
  ];
}
export function videoScript(offer, brand, bonuses = []) {
  const c = context(offer, brand);
  return { length: '45–60 seconds', scenes: [
    { time: '0:00–0:05', visual: 'You on camera. Product name on screen.', line: `Thinking about ${c.name}? Give me 45 seconds.` },
    { time: '0:05–0:18', visual: 'Screen recording of the public launch page.', line: `${c.what} ${c.price ? `The front end is ${c.price}.` : ''}`.trim() },
    { time: '0:18–0:30', visual: 'Scorecard image, zoom on the lowest score.', line: `I gave it ${c.s.score} out of 100. ${c.concerns[0]}` },
    { time: '0:30–0:42', visual: 'Split screen: “For you” and “Skip it”.', line: `It’s a fit if ${c.n.yes[0].replace(/^You /, 'you ').replace(/^The /, 'the ')}. Skip it if ${c.n.no[0].replace(/^You /, 'you ')}.` },
    { time: '0:42–0:55', visual: 'Back to you. Point down to the comments.', line: `${offer.usedIt ? 'I’ve used it' : 'I haven’t used it yet, so this is from the public info'}. My full breakdown${bonuses.length ? ' and buyer bonuses are' : ' is'} in the pinned comment. It’s an affiliate link.` },
  ], pinned: `Full ${c.name} breakdown: ${offer.affiliateLink || '[YOUR AFFILIATE LINK]'}\n\n${c.disclosure}` };
}

// Hooks & Keywords page
export const HOOK_BANK = {
  'Honest review': ['I went through the [PRODUCT] launch info so you don’t have to.', '[PRODUCT]: worth it, or one more login you’ll forget?', 'What [PRODUCT] does, in plain English.', 'Where [PRODUCT] lost points on my checklist.'],
  'Who should skip': ['Who should skip [PRODUCT]? More people than you’d think.', 'You probably don’t need [PRODUCT]. Unless this sounds like you.', 'Three reasons I’d pass on [PRODUCT].'],
  'Price clarity': ['What [PRODUCT] really costs, upgrades included.', 'The front end is only the first price you’ll see.', 'Is [PRODUCT] useful without the upgrades?'],
  'Problem first': ['If this job keeps sliding to next week, read this.', 'Tool problem or habit problem? Ask before you buy.', 'The slowest part of my week, and what I’m testing to fix it.'],
  'Curiosity': ['The one question I’d ask before buying [PRODUCT].', 'New launch, same checklist. Here’s the result.', 'I expected to skip this one.'],
  'Conversation': ['What was the last tool you bought and never opened?', 'Demo, price or refund: what matters most to you?', 'Tell me your budget and I’ll tell you if this fits.'],
};
export function expandKeywords(seed) {
  const k = String(seed || '').trim().replace(/\s+/g, ' ').slice(0, 80); if (!k) return null;
  return {
    'Buyer keywords': [`${k} review`, `${k} honest review`, `${k} demo`, `${k} price`, `${k} upsells`, `${k} oto`, `${k} bonus`, `${k} discount`, `is ${k} worth it`, `${k} refund policy`],
    'Comparison keywords': [`${k} vs`, `${k} alternative`, `best ${k} alternatives`, `cheaper than ${k}`, `${k} pros and cons`],
    'Question keywords': [`what is ${k}`, `how does ${k} work`, `who is ${k} for`, `does ${k} work for beginners`, `is ${k} legit`],
    'Content angles': [`${k}: the full cost, upgrades included`, `Who should skip ${k}`, `${k} in 60 seconds`, `Setting up ${k} on day one`, `What ${k} doesn’t do`],
  };
}
export { slug };
