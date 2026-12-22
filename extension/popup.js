import { parseLaunchPage } from '../lib/parser.js';
import { scoreOffer, BADGES } from '../lib/scorer.js';
import { money, niceDate } from '../lib/util.js';
import { openApp, sendOffer } from './open-app.js';
const out = document.getElementById('out'), el = (t, text, cls) => { const e = document.createElement(t); e.textContent = text; if (cls) e.className = cls; return e; };
const say = (...n) => out.replaceChildren(...n);
document.getElementById('open').onclick = async () => { await openApp(); window.close(); };
(async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => ({ html: document.documentElement.outerHTML, url: location.href }) });
    const o = parseLaunchPage(result.html, result.url), s = scoreOffer(o);
    if (!o.name || (o.price == null && !o.vendor && !o.launchDate)) return say(el('p', 'No launch details found here. Open a launch on MunchEye, WarriorPlus or JVZoo, or a vendor’s JV page.'));
    const dl = document.createElement('dl');
    for (const [k, v] of [['Vendor', o.vendor], ['Launch', niceDate(o.launchDate)], ['Price', money(o.price)], ['Commission', o.commission != null ? o.commission + '%' : ''], ['Upsells', o.otos.length ? o.otos.map(x => money(x.price)).join(', ') : '']]) dl.append(el('dt', k), el('dd', v || 'Not found'));
    const go = el('button', 'Send to Launch Wave →', 'primary'); go.onclick = async () => { await sendOffer(o); window.close(); };
    const flags = document.createElement('ul'); for (const f of o.redFlags.slice(0, 4)) flags.append(el('li', f.label));
    say(el('h1', o.name), el('p', `${BADGES[s.badge].icon} ${s.score}/100 ${BADGES[s.badge].text}`, 'score'), dl, ...(o.redFlags.length ? [flags] : []), go);
  } catch { say(el('p', 'Chrome doesn’t let extensions read this page. Open a launch page and try again.')); }
})();
