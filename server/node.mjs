// Node 18+ adapter:  WP_SECURITY_KEY=... PORT=8080 DATA_FILE=./licenses.json node server/node.mjs
// Put it behind HTTPS. For Supabase or Workers, keep license-core.js and replace this file and the store.
import http from 'node:http';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { createLicenseApi } from './license-core.js';
import { itemMap } from '../lib/entitlements.js';

const file = process.env.DATA_FILE || './licenses.json'; let data = {};
try { data = JSON.parse(await readFile(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
let queue = Promise.resolve();
const flush = () => queue = queue.catch(() => {}).then(async () => { await writeFile(file + '.tmp', JSON.stringify(data), { mode: 0o600 }); await rename(file + '.tmp', file); });
const store = { get: async id => data[id], put: async r => { data[r.id] = r; await flush(); }, byEmail: async e => Object.values(data).filter(r => r.email === e) };
if (!process.env.WP_SECURITY_KEY) { console.error('Set WP_SECURITY_KEY to the security key in your WarriorPlus account settings.'); process.exit(1); }
if (!Object.keys(itemMap()).length) console.warn('No wpItem values in lib/config.js yet, so every sale will be ignored.');
const handle = createLicenseApi({ store, securityKey: process.env.WP_SECURITY_KEY, items: itemMap() });

http.createServer(async (req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, GET' };
  const send = (s, j) => { res.writeHead(s, { ...cors, 'content-type': 'application/json' }); res.end(j ? JSON.stringify(j) : ''); };
  if (req.method === 'OPTIONS') return send(204);
  try {
    let body = ''; for await (const c of req) { body += c; if (body.length > 65536) return send(413, { error: 'Too large' }); }
    send(...await handle({ method: req.method, path: req.url.split('?')[0], headers: req.headers, body, ip: req.socket.remoteAddress }));
  } catch (e) { console.error(e.message); send(500, { error: 'Server error' }); }
}).listen(process.env.PORT || 8080);
