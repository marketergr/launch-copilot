// License logic with no framework or runtime dependencies. Adapters pass in { method, path, headers, body } and a store:
//   store.get(id) -> record | undefined,  store.put(record),  store.byEmail(email) -> record[]
// Field names follow WarriorPlus's "IPN and Keygen Variables" help article.
const GRANT = ['sale', 'subscr_created', 'subscr_completed', 'subscr_reactivated'], REVOKE = ['refund', 'rfnd', 'dispute', 'subscr_refunded', 'subscr_cancelled', 'subscr_ended', 'subscr_suspended'];
const same = (a, b) => { a = String(a ?? ''); b = String(b ?? ''); let d = a.length ^ b.length; for (let i = 0; i < b.length; i++) d |= a.charCodeAt(i % (a.length || 1)) ^ b.charCodeAt(i); return d === 0; };
const mail = e => String(e || '').trim().toLowerCase();
export function parseBody(body, type = '') {
  if (/json/i.test(type)) { try { const j = JSON.parse(body); return j && typeof j === 'object' ? j : {}; } catch { return {}; } }
  const o = {}; for (const p of String(body || '').split('&')) { if (!p) continue; const i = p.indexOf('='), d = s => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return ''; } }; o[d(i < 0 ? p : p.slice(0, i))] = i < 0 ? '' : d(p.slice(i + 1)); } return o;
}

export function createLicenseApi({ store, securityKey, items, now = Date.now }) {
  const fails = new Map();
  async function ipn(b) {
    if (!securityKey) return [500, { error: 'WP_SECURITY_KEY is not configured' }];
    if (!same(b.WP_SECURITYKEY, securityKey)) return [403, { error: 'Bad security key' }];
    if (b.IPN_RCPT_TYPE && b.IPN_RCPT_TYPE !== 'vend') return [200, { ignored: 'not a vendor notification' }];
    const entitlement = items[b.WP_ITEM_NUMBER], sale = b.WP_SALE || b.WP_SALEID, action = String(b.WP_ACTION || '').toLowerCase();
    if (!entitlement) return [200, { ignored: 'unknown item number' }];
    if (!sale || !mail(b.WP_BUYER_EMAIL)) return [400, { error: 'Missing sale ID or buyer email' }];
    const id = `${sale}:${b.WP_ITEM_NUMBER}`, old = await store.get(id);
    const rec = { id, email: mail(b.WP_BUYER_EMAIL), entitlement, receipts: [...new Set([...(old?.receipts || []), b.WP_SALE, b.WP_SALEID, b.WP_TXNID].filter(Boolean))], updated: now(), status: old?.status || 'pending' };
    if (REVOKE.includes(action) || /refund/i.test(b.WP_PAYMENT_STATUS || '')) rec.status = action === 'subscr_suspended' ? 'suspended' : 'revoked';
    else if (GRANT.includes(action)) {
      if (old?.status === 'revoked' && action !== 'subscr_reactivated') return [200, { ok: true, status: 'revoked' }]; // a late or repeated sale never undoes a refund
      rec.status = /pending/i.test(b.WP_PAYMENT_STATUS || '') ? 'pending' : 'active';
    } else return [200, { ignored: 'action not used' }];
    await store.put(rec); return [200, { ok: true, status: rec.status }];
  }
  async function verify(b, ip = '') {
    const email = mail(b.email), receipt = String(b.receipt || '').trim(), k = ip + '|' + email, f = fails.get(k);
    if (!email || !receipt) return [400, { error: 'Enter your email and sale ID.' }];
    if (f && f.n >= 10 && now() - f.t < 9e5) return [429, { error: 'Too many tries. Wait 15 minutes and try again.' }];
    const mine = (await store.byEmail(email)).filter(r => r.status === 'active');
    if (!mine.some(r => r.receipts.includes(receipt))) { if (fails.size > 5000) fails.clear(); fails.set(k, { n: f && now() - f.t < 9e5 ? f.n + 1 : 1, t: now() }); return [404, { error: 'We couldn’t find an active purchase with that email and sale ID.' }]; }
    fails.delete(k); return [200, { entitlements: [...new Set(mine.map(r => r.entitlement))] }];
  }
  return async ({ method, path, headers = {}, body = '', ip }) => {
    const b = parseBody(body, headers['content-type']);
    if (method === 'POST' && path === '/api/wplus-ipn') return ipn(b);
    if (method === 'POST' && path === '/api/license/verify') return verify(b, ip);
    return method === 'GET' && path === '/health' ? [200, { ok: true }] : [404, { error: 'Not found' }];
  };
}
export function memoryStore() { const m = new Map(); return { get: async id => m.get(id), put: async r => void m.set(r.id, r), byEmail: async e => [...m.values()].filter(r => r.email === e) }; }
