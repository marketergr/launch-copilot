// Lets the web version read public MunchEye pages. It opens nothing else, and sends no cookies.
export const config = { path: '/api/launch' };

const MAX = 6 * 1048576;
export const allowed = raw => {
  let u; try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || !/^(www\.)?muncheye\.com$/.test(u.hostname) || u.port || u.username || u.password) return null;
  return 'https://' + u.hostname + u.pathname; // the query string isn't needed, so it's dropped
};
const reply = (status, body, cache = 'no-store') => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': cache } });

export default async req => {
  if (req.method !== 'GET') return reply(405, 'Use GET.');
  let url = allowed(new URL(req.url).searchParams.get('url'));
  if (!url) return reply(400, 'Only public MunchEye pages can be opened here.');
  try {
    for (let hop = 0; hop < 4; hop++) {
      const r = await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'Mozilla/5.0 (compatible; LaunchCopilot/1.0)', accept: 'text/html' }, signal: AbortSignal.timeout(9000) });
      if (r.status >= 300 && r.status < 400) {
        url = allowed(new URL(r.headers.get('location') || '', url).href);
        if (!url) return reply(502, 'That page moved to another site.');
        continue;
      }
      if (!r.ok) return reply(502, `MunchEye returned an error (${r.status}).`);
      const text = await r.text();
      return text.length > MAX ? reply(502, 'That page is too large.') : reply(200, text, 'public, max-age=300');
    }
    return reply(502, 'That page moved too many times.');
  } catch { return reply(504, 'MunchEye didn’t answer in time.'); }
};
