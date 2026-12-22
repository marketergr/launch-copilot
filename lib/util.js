export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = u => /^https?:\/\/[^\s"'<>]+$/i.test(String(u ?? '').trim()) ? String(u).trim() : '';
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const pick = (arr, seed) => arr[hash(seed) % arr.length];
export const slug = s => String(s || 'launch').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'launch';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const money = n => n == null || n === '' ? '' : '$' + (Number.isInteger(+n) ? +n : (+n).toFixed(2));
export const sentence = s => { s = String(s || '').trim(); return !s ? '' : /[.!?]$/.test(s) ? s : s + '.'; };

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = n => String(n).padStart(2, '0');
export const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return isoDate(new Date(y, m - 1, d + n)); };
export const daysBetween = (a, b) => { const t = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((t(b) - t(a)) / 864e5); };
export const niceDate = iso => { if (!/^\d{4}-\d\d-\d\d$/.test(iso || '')) return ''; const [y, m, d] = iso.split('-').map(Number); return `${MON[m - 1]} ${d}, ${y}`; };
export const niceTime = t => { if (!/^\d\d:\d\d$/.test(t || '')) return ''; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };

export function parseDate(s) {
  s = String(s || '');
  let m, y, mo, d;
  const mi = w => MON.findIndex(x => x.toLowerCase() === w.slice(0, 3).toLowerCase()) + 1;
  const names = '(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?';
  if ((m = s.match(/\b(20\d\d)-(\d\d?)-(\d\d?)\b/))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = s.match(new RegExp(`\\b(20\\d\\d)[- ]${names}[- ](\\d\\d?)\\b`, 'i')))) [y, mo, d] = [+m[1], mi(m[2]), +m[3]];
  else if ((m = s.match(new RegExp(`\\b${names}\\s+(\\d\\d?)(?:st|nd|rd|th)?,?\\s+(20\\d\\d)`, 'i')))) [mo, d, y] = [mi(m[1]), +m[2], +m[3]];
  else if ((m = s.match(new RegExp(`\\b(\\d\\d?)(?:st|nd|rd|th)?\\s+(?:of\\s+)?${names},?\\s+(20\\d\\d)`, 'i')))) [d, mo, y] = [+m[1], mi(m[2]), +m[3]];
  else if ((m = s.match(/\b(\d\d?)\/(\d\d?)\/(20\d\d)\b/))) [mo, d, y] = [+m[1], +m[2], +m[3]];
  else return '';
  return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? `${y}-${pad(mo)}-${pad(d)}` : '';
}
export function parseTime(s) {
  const m = String(s || '').match(/\b(\d\d?)(?::(\d\d))?\s*(am|pm)?\s*(?:\(?(?:EST|EDT|ET|Eastern)\b)/i) || String(s || '').match(/\b(\d\d?)(?::(\d\d))?\s*(am|pm)\b/i) || String(s || '').match(/\b(\d\d?):(\d\d)\b()/);
  if (!m) return '';
  let h = +m[1]; const ap = (m[3] || '').toLowerCase();
  if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
  return h < 24 && +(m[2] || 0) < 60 ? `${pad(h)}:${m[2] || '00'}` : '';
}
// Launch times are listed in US Eastern. Returns the UTC epoch, allowing for daylight saving.
export function easternEpoch(date, time) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date || '')) return null;
  const [y, m, d] = date.split('-').map(Number), [h, mi] = (time || '11:00').split(':').map(Number);
  const nth = (mon, n) => { const first = new Date(Date.UTC(y, mon, 1)).getUTCDay(); return 1 + (7 - first) % 7 + 7 * (n - 1); };
  const at = Date.UTC(y, m - 1, d, h, mi);
  const dst = at >= Date.UTC(y, 2, nth(2, 2), 2) && at < Date.UTC(y, 10, nth(10, 1), 2);
  return at + (dst ? 4 : 5) * 36e5;
}
