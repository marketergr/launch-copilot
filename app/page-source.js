// Gets the HTML of a launch page: directly in the extension, or through the site's helper on the web.
import { isExtension } from './store.js';

const HOSTS = /^https:\/\/(?:[\w-]+\.)?(muncheye|warriorplus|jvzoo)\.com\//i, MUNCHEYE = /^https:\/\/(?:www\.)?muncheye\.com(?:\/|$)/i;
export const canOpen = url => (isExtension ? HOSTS : MUNCHEYE).test(url || '');

export async function pageSource(url, ms = 20000) {
  let r;
  try { r = await fetch(isExtension ? url : '/api/launch?url=' + encodeURIComponent(url), { credentials: isExtension ? 'include' : 'omit', signal: AbortSignal.timeout(ms) }); }
  catch { throw new Error('Couldn’t open that page. It may be slow or down, so try again or paste its text.'); }
  if (!isExtension && r.status === 404) throw Object.assign(new Error('This copy of the app can’t open links.'), { noHelper: true });
  if (!r.ok) throw new Error(isExtension ? `That page returned an error (${r.status}).` : `${(await r.text()).slice(0, 120)} You can paste the page’s text instead.`);
  return r.text();
}
