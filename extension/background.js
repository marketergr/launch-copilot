import { parseLaunchPage } from '../lib/parser.js';
import { sendOffer } from './open-app.js';
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (sender.id !== chrome.runtime.id || m?.type !== 'grab') return;
  (async () => {
    const o = parseLaunchPage(m.html, m.url);
    if (!o.name || (o.price == null && !o.vendor && !o.launchDate)) return reply({ ok: false, error: 'No launch found on this page' });
    await sendOffer(o); reply({ ok: true });
  })().catch(() => reply({ ok: false }));
  return true;
});
