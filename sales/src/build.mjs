import { PRODUCTS, VIP } from '../../lib/config.js';
import { SELLER, REFUND_DAYS, DEMO_VIDEO, REVIEWS, DECLINE } from './settings.js';
import { UPGRADES } from './copy.js';

const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fe = PRODUCTS[0], ups = PRODUCTS.slice(1), file = id => id === 'fe' ? 'index.html' : id.replace('_', '-') + '.html';
const byId = Object.fromEntries([...PRODUCTS, ...ups.map(p => p.lite), VIP].map(p => [p.id, p]));
const missing = [];
for (const p of Object.values(byId)) if (!p.checkout) missing.push('checkout link: ' + p.name);
for (const k of ['name', 'address', 'support', 'privacyUrl', 'termsUrl', 'download']) if (!SELLER[k]) missing.push('seller ' + k);

const img = (n, alt, cls = '', eager) => `<img src="img/${n}.webp" alt="${e(alt)}" class="${cls}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
const shot = (n, alt, eager, cls = '') => `<figure class="shot ${cls}">${img(n, alt, '', eager)}<figcaption>${e(alt)}</figcaption></figure>`;
const buy = (p, next, label, pos) => `<a class="btn" data-cta="${pos}" data-buy="${p.id}" href="${e(p.checkout || next)}">${label}</a>`;
const support = SELLER.support ? `<a href="mailto:${e(SELLER.support)}">${e(SELLER.support)}</a>` : 'support';
const ticks = (a, c = 'yes') => `<ul class="${c}">${a.map(x => `<li>${Array.isArray(x) ? `<strong>${e(x[0])}.</strong> ${e(x[1])}` : e(x)}</li>`).join('')}</ul>`;
const faq = a => `<section class="col"><h2>Questions</h2>${a.map(([q, t]) => `<details><summary>${e(q)}</summary><p>${t}</p></details>`).join('')}</section>`;
const guarantee = () => `<section class="col promise"><p class="days">${REFUND_DAYS}<span>days</span></p><div><h2>Try it for ${REFUND_DAYS} days</h2><p>If it isn’t for you, email ${support} within ${REFUND_DAYS} days of buying and ask for a refund. You don’t need to give a reason.</p></div></section>`;

function page({ id, title, desc, body, bar = '', index = false }) {
  const legal = [['privacyUrl', 'Privacy'], ['termsUrl', 'Terms']].filter(([k]) => SELLER[k]).map(([k, l]) => `<a href="${e(SELLER[k])}">${l}</a>`).join(' · ');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(title)}</title><meta name="description" content="${e(desc)}">${index ? '' : '<meta name="robots" content="noindex">'}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;700&display=swap"><link rel="stylesheet" href="style.css">
<!-- META PIXEL: paste here -->
<!-- TIKTOK PIXEL: paste here -->
<!-- GA4: paste here -->
</head><body data-page="${id}">
${missing.length ? '<p class="preview">Preview: checkout links or seller details are missing. Until you add them, a button without a link opens the next page.</p>' : ''}${bar}
<main>${body}</main>
<footer><div class="col"><p>Screens show sample products and a sample brand. Launch Copilot is a tool. It doesn’t promise sales, commissions, approvals or income. Your results depend on your audience, your offers and your work.</p>
<p>Launch Copilot is not affiliated with or endorsed by MunchEye, WarriorPlus, JVZoo, Google, OpenAI, Anthropic, Meta or TikTok. Their names belong to their owners.</p>
<p>${[SELLER.name && '© ' + e(SELLER.name), e(SELLER.address), SELLER.support && support, legal].filter(Boolean).join(' · ')}</p></div></footer>
<script src="page.js"></script></body></html>`;
}

const out = {};
const label = `Get Instant Access for Just $${fe.price}`;
const cta = pos => `<div class="cta"><p class="price">${fe.regular ? `<s>$${fe.regular}</s> ` : ''}<b>$${fe.price}</b> <span>one-time launch price</span></p>${buy(fe, file('vip'), label, pos)}<p class="small">Instant download. No monthly fee. ${REFUND_DAYS}-day refund.</p></div>`;

out['index.html'] = page({ id: 'fe', index: true, title: 'Launch Copilot: turn a launch into a ready-to-post promo kit', desc: 'A Chrome extension that scores affiliate launches and builds your posts, cards, email and bonus page.',
  bar: fe.regular ? `<p class="bar">Launch price: <b>$${fe.price}</b>. The regular price is $${fe.regular}.</p>` : '',
  body: `
<header class="hero"><p class="for">For affiliates who promote MunchEye, WarriorPlus and JVZoo launches</p>
<h1>Turn a launch into a ready-to-post promo kit in minutes, even if you hate writing promos</h1>
<p class="lead">Launch Copilot is a Chrome extension. It scores the offer, writes your posts and email, makes your image cards and builds your bonus page.</p>
${cta('hero')}</header>
${DEMO_VIDEO ? `<div class="wide video"><iframe src="${e(DEMO_VIDEO)}" title="Launch Copilot demo" allowfullscreen loading="lazy"></iframe></div>` : ''}
<div class="wide">${shot('create', 'One screen: the offer on the left, its score on the right', true)}</div>

<section class="col"><h2>What if launch day didn’t start with a blank page?</h2>
<p>You find a launch you like. Then the work begins.</p>
<p>You write to the vendor for approval. You write the posts. You make the images. You think up bonuses, build a page for them, and write an email.</p>
<p>By the time you’re done, the launch may be half over.</p>
<p><strong>Launch Copilot does the first draft of all of it.</strong> You check it, change what you like, and post it.</p></section>

<section class="ink"><div class="wide split"><div><h2>One launch in. One full kit out.</h2>
<p>This is a real kit, built from a sample launch. You download it as a ZIP file, with every file named and in order.</p>
<p>No AI account needed. Core writes from built-in outlines, so it works the moment you activate it.</p></div>
<pre class="files" aria-label="Files in a kit"><b>your-launch-kit.zip</b>
START-HERE.txt
1-approval-note.txt      <i>ask the vendor</i>
2-posts/facebook/        <i>4 posts</i>
2-posts/instagram/       <i>4 posts</i>
3-cards/                 <i>4 images, 1080×1350</i>
4-bonuses/               <i>3 bonus files</i>
5-emails/                <i>1 email</i>
bonus-page.html          <i>ready to upload</i></pre></div></section>

<section class="wide"><div class="col"><h2>Here’s what it writes</h2><p>This is one of the Facebook posts from that same kit, just as the app wrote it. The cards came with it.</p></div>
<div class="split sample"><blockquote>{{POST}}</blockquote><div class="cards">${img('card2', 'Teaser card')}${img('card1', 'Scorecard card')}${img('card3', 'For you or skip it card')}${img('card4', 'Poll card')}</div></div></section>
<div class="col">${cta('sample')}</div>

<section class="wide split"><div><h2>It also tells you what not to promote</h2>
<p>Your name goes on every offer you share. So the app checks the offer first.</p>
<p>It gives each launch a score out of 100 on five points: the problem it solves, pricing, the vendor and refunds, how easy it is to promote, and hype.</p>
<p>Then you get a clear answer: <strong class="g">Greenlight</strong>, <strong class="a">Caution</strong> or <strong class="r">Skip</strong>, and the reasons why.</p>
<p>The score is a quick check of the launch page. It isn’t a review of the product, so use your own judgment too.</p></div>
${shot('score-skip', 'A sample launch full of income claims gets a Skip', false, 'narrow')}</section>

<section class="col"><h2>How it works</h2><ol class="steps">
<li><strong>Grab a launch.</strong> Open a MunchEye launch page and click the button. You can also paste a link or the page’s text.</li>
<li><strong>Check the score and details.</strong> Fix anything you like. The score changes as you type.</li>
<li><strong>Press Generate.</strong> Your kit is built in seconds. Edit it, download it and post it.</li></ol></section>
<div class="col">${cta('steps')}</div>

${SELLER.story.length ? `<section class="col story">${SELLER.photo ? `<img src="${e(SELLER.photo)}" alt="${e(SELLER.name)}" loading="lazy">` : ''}<h2>Why I made this</h2>${SELLER.story.map(p => `<p>${e(p)}</p>`).join('')}<p><strong>${e(SELLER.name)}</strong></p></section>` : ''}
${REVIEWS.length ? `<section class="wide"><h2 class="center">What buyers say</h2><div class="reviews">${REVIEWS.map(r => `<blockquote>${e(r.quote)}<cite>${e(r.name)}${r.detail ? ', ' + e(r.detail) : ''}</cite></blockquote>`).join('')}</div></section>` : ''}

<section class="col"><h2>What you get today</h2>
${ticks([['5 Launch Waves a month', 'One wave is one launch turned into a full kit. Rebuilding the same wave is free.'], ['The 5-point scorecard', 'Know what’s weak about an offer before you share it.'], ['4 days of posts', 'A teaser, a breakdown, a “who it’s for” post and a last call, for Facebook and Instagram.'], ['4 image cards per launch', 'Sized for the feed, in 2 designs.'], ['3 bonuses and a bonus page', 'Matched to the type of offer, in files you can hand to your buyers.'], ['An approval note', 'Ready to send to the vendor.'], ['A built-in hype check', 'It warns you about income claims, and adds a disclosure to each post, email and page.']])}
<h3>Also inside the app</h3>
${ticks(['Plain-English Disclosure Guide', 'Approval Note Swipe File', 'Launch-Day Checklist', 'Bonus Delivery Email Pack'])}</section>
<div class="col">${cta('inside')}</div>
${guarantee()}

<section class="col"><h2>What Core doesn’t do</h2><p>So there are no surprises:</p>
${ticks(['It doesn’t post for you. You publish everything yourself.', 'It doesn’t host your bonus page. You upload one file to your own site.', 'It doesn’t get you approved. Vendors decide that.', 'It doesn’t bring traffic or promise sales.'], 'no')}
<p>After checkout you’ll see optional upgrades: ${ups.map(p => `${e(p.name)} ($${p.price})`).join(', ')}, or all of them in a $${VIP.price} bundle. <strong>You don’t need any of them to use Core.</strong></p></section>

${faq([
  ['Is it hard to set up?', 'No. You download a ZIP file, add it to Chrome and enter your email and sale ID. The steps are on the page you see after checkout.'],
  ['What do I need?', 'A computer with Google Chrome. It isn’t made for phones or tablets.'],
  ['Is it a monthly subscription?', `No. You pay $${fe.price} once.`],
  ['Do I need ChatGPT or an AI key?', 'No. Core works without one. AI rewrites are an optional upgrade.'],
  ['Can beginners use it?', 'Yes. You can start with a sample launch and see a full kit before you try a real one. You do need an affiliate account to earn commissions.'],
  ['Where is my work saved?', 'In your own browser. You can export a backup file at any time, and you should, because clearing your browser data deletes your work.'],
  ['What if I don’t like it?', `Ask for a refund within ${REFUND_DAYS} days.`]])}

<section class="ink last"><div class="col"><h2>Stop starting from scratch. Start with a kit.</h2><p>Pick your next launch, check its score and have your first draft ready today.</p>${cta('final')}</div></section>
<section class="col"><p><strong>P.S.</strong> For $${fe.price} you get the scorecard, the posts, the cards, the email, the bonuses and the bonus page, for up to 5 launches every month.${fe.regular ? ` That’s the launch price. The regular price is $${fe.regular}.` : ''} And you have ${REFUND_DAYS} days to try it.</p>${cta('ps')}</section>` });

// Upgrade pages
const oto = (p, next, decline, no, yes, pos) => `<div class="cta"><p class="price"><b>$${p.price}</b> <span>one-time</span></p>${buy(p, next, `${e(yes)} for $${p.price}`, pos)}<a class="no" data-no href="${e(DECLINE[p.id] || decline)}">${e(no)}</a></div>`;
const done = '<p class="bar">Your Launch Copilot purchase is complete. This page is an optional extra.</p>';
const later = 'You can also add it later from the Upgrade page in the app.';

const sep = ups.reduce((s, p) => s + p.price, 0), save = sep - VIP.price;
const vipCta = pos => oto(VIP, 'thank-you.html', file(ups[0].id), 'No thanks, show me the upgrades one at a time', 'Yes, unlock everything', pos);
out['vip.html'] = page({ id: 'vip', title: 'Launch Copilot VIP Bundle', desc: 'All five upgrades in one payment.', bar: done, body: `
<header class="hero"><h1>Get all five upgrades for $${VIP.price}</h1><p class="lead">Bought one by one, they cost $${sep}. The VIP Bundle saves you <strong>$${save}</strong>.</p>${vipCta('hero')}</header>
<section class="col"><h2>What’s in the bundle</h2><table><thead><tr><th>Upgrade</th><th>On its own</th></tr></thead><tbody>${ups.map(p => `<tr><td><strong>${e(p.name)}</strong><br>${e(p.tagline)}</td><td>$${p.price}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total bought separately</td><td>$${sep}</td></tr><tr class="sum"><td>VIP Bundle today</td><td>$${VIP.price}</td></tr></tfoot></table></section>
${ups.map((p, i) => { const u = UPGRADES[p.id]; return `<section class="wide split ${i % 2 ? 'flip' : ''}"><div><h2>${e(p.name)}</h2>${ticks(p.bullets)}</div>${shot(u.img[0], u.img[1], false, u.img[2] || '')}</section>${i === 2 ? `<div class="col">${vipCta('mid')}</div>` : ''}`; }).join('')}
<section class="col"><h2>Is the bundle right for you?</h2><p>If you’d buy three or more of the upgrades, the bundle usually costs less. If you only want one or two, buy those instead.</p><p>AI rewrites need your own API key, and the AI company may charge you for use. Everything else works without one.</p></section>
${guarantee()}
<section class="ink last"><div class="col"><h2>Unlock everything in one step</h2><p>One payment of $${VIP.price}. No monthly fee.</p>${vipCta('final')}</div></section>` });

ups.forEach((p, i) => {
  const u = UPGRADES[p.id], l = p.lite, next = ups[i + 1] ? file(ups[i + 1].id) : 'thank-you.html', c = pos => oto(p, next, file(l.id), u.no, u.yes, pos);
  out[file(p.id)] = page({ id: p.id, title: p.name + ' for Launch Copilot', desc: u.sub, bar: done, body: `
<header class="hero"><h1>${e(u.h1)}</h1><p class="lead">${e(u.sub)}</p>${c('hero')}</header>
<div class="${u.img[2] ? 'col' : 'wide'}">${shot(u.img[0], u.img[1], true)}</div>
<section class="col"><h2>Why add this?</h2>${u.why.map(t => `<p>${e(t)}</p>`).join('')}</section>
<section class="col"><h2>${e(p.name)}</h2>${ticks(u.items.map(([a, b]) => [a, b.replace(/\.$/, '') + '.']))}</section>
${u.extra ? `<div class="${u.extra[2] ? 'col' : 'wide'}">${shot(u.extra[0], u.extra[1])}</div>` : ''}
<section class="col">${c('mid')}</section>
<section class="col"><h2>Before you decide</h2>${u.note ? `<p>${e(u.note)}</p>` : ''}<p>${e(u.skip)}</p></section>
${guarantee()}
${faq([...u.faq.filter(([q]) => q !== 'Can I add this later?').map(([q, t]) => [q, e(t)]), ['Can I add this later?', later], ['Is it a monthly fee?', `No. You pay $${p.price} once.`]])}
<section class="ink last"><div class="col"><h2>${e(p.tagline)}</h2>${c('final')}</div></section>` });
  const lc = pos => oto(l, next, next, u.lite.no, u.lite.yes, pos);
  out[file(l.id)] = page({ id: l.id, title: l.name + ' for Launch Copilot', desc: u.lite.sub, bar: done, body: `
<header class="hero"><h1>${e(u.lite.h1)}</h1><p class="lead">${e(u.lite.sub)}</p>${lc('hero')}</header>
<section class="wide pair"><div><h2>What you get for $${l.price}</h2>${ticks(u.lite.get)}</div><div><h2>Only in the $${p.price} version</h2>${ticks(u.lite.not, 'no')}</div></section>
<section class="col">${u.lite.note ? `<p>${e(u.lite.note)}</p>` : ''}<p>Changed your mind? <a href="${file(p.id)}">Go back to the full version for $${p.price}</a>.</p></section>
${guarantee()}
<section class="col">${lc('final')}</section>` });
});

out['thank-you.html'] = page({ id: 'thanks', title: 'Set up Launch Copilot', desc: 'Download and activate Launch Copilot.', body: `
<header class="hero"><h1>Thank you. Let’s get you set up.</h1><p class="lead">It takes a few minutes. Use Google Chrome on a computer.</p>
<div class="cta"><a class="btn" data-cta="download" href="${e(SELLER.download || '#download')}">Download Launch Copilot</a>${SELLER.download ? '' : '<p class="small">Preview: add your download link in the settings file.</p>'}</div></header>
<section class="col" id="download"><h2>Install it</h2><ol class="steps">
<li><strong>Unzip the file.</strong> Keep the folder somewhere safe, like Documents. Chrome uses it every time, so don’t delete it.</li>
<li><strong>Open Chrome’s extensions page.</strong> Type <code>chrome://extensions</code> in the address bar and press Enter.</li>
<li><strong>Turn on Developer mode.</strong> The switch is at the top right.</li>
<li><strong>Click Load unpacked.</strong> Choose the folder you unzipped.</li>
<li><strong>Click the Launch Copilot icon.</strong> If you don’t see it, click the puzzle piece next to the address bar.</li></ol></section>
<section class="col"><h2>Activate it</h2><p>Open Settings in the app. Enter the email you used at checkout and the sale ID from your WarriorPlus receipt.</p><p>Bought an upgrade? Activate again with the same details and it unlocks.</p></section>
<section class="col"><h2>Make your first kit</h2><p>Click Create Launch Wave, choose a sample launch and press Generate. You’ll see a finished kit before you try a real one.</p></section>
<section class="col"><h2>Need help?</h2><p>Email ${support} with your sale ID.</p></section>` });

for (const [f, h] of Object.entries(out)) print('@@FILE ' + f + '\n' + h);
print('@@MISSING\n' + missing.join('\n'));
