// Turns a MunchEye, WarriorPlus, JVZoo or JV page (HTML or pasted text) into an offer.
// String-based on purpose: the same code runs in the popup, the service worker, the app and the tests.
import { parseDate, parseTime, safeUrl } from './util.js';
import { textFlags, cleanVendorText } from './compliance.js';
import { nicheFrom, NICHES } from './niches.js';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', middot: '·', bull: '•' };
export const decode = s => String(s).replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') return ENT[e.toLowerCase()] ?? m;
  const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
});
const strip = h => decode(h.replace(/<[^>]*>/g, ' ')).replace(/[ \t\u00a0\r\n]+/g, ' ').trim();
export function toLines(html) {
  const h = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/t[dh]>\s*<t[dh][^>]*>/gi, ' | ');
  const isHtml = /<\w+[^>]*>/.test(h);
  return (isHtml ? h.replace(/[\r\n]+/g, ' ').replace(/<br\s*\/?>|<\/?(?:p|div|li|tr|h[1-6]|table|section|ul|ol|article|header|footer)\b[^>]*>/gi, '\n') : h)
    .split('\n').map(strip).filter(Boolean);
}
const absolute = (href, base) => {
  href = decode(href || '').trim();
  if (/^https?:/i.test(href)) return safeUrl(href);
  const origin = (base || '').match(/^https?:\/\/[^/]+/i)?.[0];
  if (/^\/\//.test(href)) return safeUrl('https:' + href);
  return origin && href.startsWith('/') ? safeUrl(origin + href) : '';
};
const num = s => { const n = parseFloat(String(s).replace(/,/g, '')); return Number.isFinite(n) ? n : null; };
const attr = (html, re) => { const m = html.match(re); return m ? decode(m[1]).trim() : ''; };
const NOISE = /^(?:\d+|home|menu|login|sign up|share|subscribe)$/i;

export function parseLaunchPage(html, url = '') {
  html = String(html || '');
  const lines = toLines(html), text = lines.join('\n');
  const host = (url.match(/^https?:\/\/(?:www\.)?([^/:]+)/i)?.[1] || '').toLowerCase();
  const isMunchEye = /muncheye\.com$/.test(host) || /class=["']product_info/.test(html);

  // Labelled values: "Vendor: | Jane" table cells or "Vendor: Jane" text.
  const field = (...labels) => {
    for (const l of labels) {
      const re = new RegExp(`^(?:[•*\\-–]\\s*)?${l}\\s*(?::\\s*\\|?|\\|)\\s*(.+)$`, 'i');
      for (const line of lines) { const m = line.match(re); if (m && m[1].trim()) return m[1].split(' | ')[0].trim(); }
    }
    return '';
  };
  const links = [...html.matchAll(/<a\b[^>]*?href\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi)].map(m => ({ href: absolute(m[2], url), text: strip(m[3]) })).filter(l => l.href);
  if (!links.length) for (const line of lines) for (const m of line.matchAll(/https?:\/\/[^\s"'<>)]+/g)) links.push({ href: m[0], text: line.replace(m[0], '') });
  const link = test => links.find(l => test(l))?.href || '';

  const title = attr(html, /<title[^>]*>([\s\S]*?)<\/title>/i).replace(/\s+/g, ' ');
  const og = attr(html, /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i);
  const h1 = strip(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '');
  let name = field('product(?: name)?', 'offer(?: name)?', 'launch name');
  let vendor = field('vendor(?: name)?', 'vendors', 'seller', 'by', 'creator', 'from the desk of');
  if (!name) name = (og || h1 || title).split(/\s+[|–—]\s+|\s+-\s+/)[0].replace(/\b(?:JV|affiliate)\s*(?:page|invite|invitation|info|doc)?\b.*$/i, '').trim();
  if (!vendor && isMunchEye) vendor = title.split(/\s+-\s+/)[1]?.trim() || '';
  if (!vendor) vendor = text.match(/\b(?:[Cc]reated|[Pp]resented|[Bb]rought to you) by:?\s+([A-Z][\w.'’&-]*(?:[ ][A-Z&][\w.'’-]*){0,4})/)?.[1] || '';
  if (NOISE.test(name)) name = '';

  const dateLine = field('launch date(?: (?:&|and) time)?', 'launch(?:es|ing)?(?: on)?', 'cart opens?', 'goes live', 'date');
  const launchDate = parseDate(dateLine) || parseDate(lines.find(l => /launch|cart open|live/i.test(l) && parseDate(l)) || '');
  const launchTime = parseTime(field('launch time', 'time')) || parseTime(dateLine) || parseTime(lines.find(l => /launch|cart open/i.test(l) && /\b(?:am|pm|est|edt)\b/i.test(l)) || '');

  const otos = []; let price = null;
  const dollar = s => num(s.match(/\$\s?(\d[\d,]*(?:\.\d\d?)?)/)?.[1]);
  for (const l of lines) {
    if (l.length > 220) continue;
    const m = l.match(/^[^a-z0-9]*(OTO|upsell|upgrade|bump|order bump|downsell|bundle)\s*#?\s*(\d*)\b\s*[:|.\-–—(]*\s*(.*)$/i), p = dollar(l);
    if (m && p != null) {
      const label = m[3].replace(/\$\s?\d[\s\S]*$/, '').replace(/[|:\-–—(]+\s*$/, '').trim();
      otos.push({ name: `${m[1].toUpperCase() === 'OTO' ? 'OTO' : m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()}${m[2] ? ' ' + m[2] : ''}${label ? ': ' + label.replace(/\s*\|\s*/g, ' ') : ''}`, price: p });
    } else if (price == null && p != null && /front[- ]?end|\bFE\b|launch price|main offer|^price/i.test(l)) price = p;
  }
  if (price == null) { const v = field("front[- ]?end price", "price").match(/^\$?\s?(\d[\d,]*(?:\.\d+)?)/); if (v) price = num(v[1]); } // MunchEye's hidden price tag drops the decimal point
  if (price == null) price = num(attr(html, /itemprop=["']price["'][^>]*content=["']([\d.,]+)/i) || NaN);
  const cm = field('commissions?', 'affiliate commissions?').match(/(\d{1,3})\s*%/) || text.match(/(\d{1,3})\s*%\s*(?:instant\s+)?(?:affiliate\s+)?commissions?/i) || text.match(/commissions?[^\n%]{0,40}?(\d{1,3})\s*%/i);
  const commission = cm && +cm[1] <= 100 ? +cm[1] : null;

  const networkText = field('affiliate network', 'network', 'platform') || host + ' ' + links.map(l => l.href).join(' ');
  const network = /warrior/i.test(networkText) ? 'WarriorPlus' : /jvzoo/i.test(networkText) ? 'JVZoo' : /clickbank/i.test(networkText) ? 'ClickBank' : /launchpad/i.test(networkText) ? 'Launchpad' : '';

  const affRequestUrl = link(l => /warriorplus\.com\/(?:aff-sell|as\/|affiliate|wsopro)|jvzoo\.com\/affiliate/i.test(l.href)) || link(l => /(?:request|grab|get|apply)[^.]{0,30}(?:affiliate|approval|link)/i.test(l.text));
  const jvUrl = safeUrl(field('jv page', 'jv doc(?: url)?', 'affiliate page')) || link(l => /^(?:see the )?jv (?:page|doc)/i.test(l.text)) || link(l => /docs\.google\.com\/document/i.test(l.href)) || (/\bjv\b/i.test(title + ' ' + url) && !isMunchEye ? safeUrl(url) : '');
  const salesUrl = link(l => /(?:visit|view|see|preview)?[^.]{0,12}\b(?:sales page|preview page|live preview)\b/i.test(l.text)) || safeUrl(field('sales page', 'preview(?: url| page)?'));

  // Body copy: on MunchEye it sits between the info table and the Facebook invite.
  let body = lines;
  if (isMunchEye) {
    const at = html.search(/class=["']product_info/), cut = at < 0 ? '' : html.slice(at).replace(/^[\s\S]*?<\/table>/i, '').split(/Invite your friends to this launch/i)[0];
    body = toLines(cut);
  }
  const bodyText = body.join('\n');
  const metaDesc = attr(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i);
  const prose = body.filter(l => l.length > 60 && !/\bcookies?\b|privacy|©|commission|affiliates?\b|\bJV\b|contest|swipes?|webinar|every sale|your list\b|\bE[SD]T\b/i.test(l) && !/\|/.test(l));
  const description = ([prose.slice(0, 4).join(" "), metaDesc].find(s => s && s.length > 40) || metaDesc || "").replace(/https?:\/\/\S+/g, ". ").replace(/[:\s>]*(?:\.\s+)+/g, ". ").replace(/\s+([.,!?])/g, "$1").replace(/\bYour (?:subscribers|audience|customers|buyers|readers) (?:will )?get\s+/g, "It gives you ").replace(/\b(lets|helps|gives|allows) your (?:subscribers|audience|customers|buyers|readers|list)\b/g, "$1 people");
  const hasDemo = /\bdemo\b|walk-?through|youtube\.com\/(?:embed|watch)|youtu\.be|player\.vimeo|<video\b/i.test(isMunchEye ? bodyText + ' ' + html.slice(html.search(/product_info/)).match(/<iframe[^>]+(?:youtube|vimeo)[^>]*>/i) : html);
  const rf = text.match(/(\d{1,3})[- ]?days?,?\s+(?:100%\s+)?(?:no[- ]questions[- ]asked\s+)?(?:money[- ]?back|refund|satisfaction|guarantee)/i);

  const offer = {
    name, vendor, launchDate, launchTime, price, commission, otos: otos.slice(0, 12), network,
    niche: nicheFrom([field('niche'), name, description].join(' ')), jvUrl, salesUrl, affRequestUrl, sourceUrl: safeUrl(url),
    description: description.slice(0, 1200), hasDemo, refundDays: rf ? +rf[1] : null, noUpsells: /\bno (?:upsells?|otos?)\b/i.test(bodyText), vendorLaunches: null, usedIt: false, affiliateLink: '', parsed: true,
  };
  offer.redFlags = findRedFlags(offer, bodyText + '\n' + title + '\n' + metaDesc);
  return enrichOffer(offer);
}

export function findRedFlags(offer, text) {
  const flags = textFlags(text ?? offer.description);
  const add = (id, label, severity, evidence) => flags.push({ id, label, severity, evidence });
  if (offer.parsed && offer.hasDemo === false) add('demo', 'No demo found', 'low', 'No demo or walkthrough on the grabbed page');
  if (offer.parsed && !offer.otos?.length && !offer.noUpsells) add('funnel', 'Funnel prices not listed', 'low', 'No upsell prices on the grabbed page');
  if (offer.otos?.some(o => o.price > 297)) add('steep', 'Steep upsell', 'med', offer.otos.filter(o => o.price > 297).map(o => `${o.name} $${o.price}`).join(', '));
  if (offer.commission != null && offer.commission < 30) add('lowcomm', 'Low commission', 'low', offer.commission + '% front-end commission');
  return flags;
}
// Sales talk that isn't a claim we lint for, but still reads as the vendor's voice.
const PUFF = /\b[A-Z]{4,}\s+[A-Z]{4,}\b|\b(?:whole|brand)[- ]new (?:category|level|breed|way)|\b(?:truly|ultimate|amazing|incredible|insane|mind-?blowing|scorching|unstoppable)\b/;
// Fill the plain-language fields the copy engine relies on. Never overwrites what the user typed.
export function enrichOffer(o) {
  const clean = cleanVendorText(o.description), n = NICHES[o.niche] || NICHES.general;
  const good = clean.split(/(?<=[.!?])\s+/).filter(s => s.length > 30 && s.length < 190 && /[.!?]$/.test(s) && !PUFF.test(s));
  const first = good.find(s => o.name && s.toLowerCase().includes(o.name.toLowerCase())) || good.find(s => /^It /.test(s)) || ""; // a blank the user fills in beats a wrong line in every post
  return { ...o, what: o.what || first || '', audience: o.audience || n.audience };
}

export function parseMunchEyeList(html) {
  const out = new Map();
  for (const block of String(html || '').split(/<div class=['"]item\s/).slice(1)) {
    const a = block.match(/class=['"]item_info([^'"]*)['"]\s*><a href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/); if (!a) continue;
    const label = strip(a[3]), split = label.match(/^(.*?)\s*:\s+(.+)$/) || [];
    const metaName = attr(block, /itemprop=['"]name['"] content=(?:'([^']*)'|"[^"]*")/), details = strip(block.match(/class=['"]item_details['"]>([\s\S]*?)<\/div>/)?.[1] || '');
    const url = absolute(a[2], 'https://muncheye.com'), launchDate = parseDate(attr(block, /releaseDate['"] content=['"]([^'"]+)/));
    if (!url || !launchDate || out.has(url)) continue;
    const cut = /(?:...|…|Fffd)/.test(label), name = ((cut ? metaName : split[2]) || split[2] || metaName || label).replace(/s*Fffd+/g, ''), m = details.match(/([\d.,]+)?\s*at\s*(\d{1,3})\s*%/i);
    out.set(url, { id: url, name, vendor: split[1]?.trim() || '', launchDate, launchTime: '', price: m?.[1] ? num(m[1]) : null, commission: m ? +m[2] : null,
      network: attr(block, /<img[^>]+title=['"]([^'"]+)/), featured: /featured/.test(a[1]) || /^[^'"]*mega_item/.test(block), sourceUrl: url, niche: nicheFrom(name), otos: [], description: '', redFlags: textFlags(name) });
  }
  return [...out.values()].map(enrichOffer);
}
