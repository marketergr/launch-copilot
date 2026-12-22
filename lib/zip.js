// Small store-only ZIP writer. files: [{ name, data: string | Uint8Array }]
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
export const crc32 = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
export const utf8 = s => typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s) : Uint8Array.from(unescape(encodeURIComponent(s)), c => c.charCodeAt(0));
export function makeZip(files, date = new Date()) {
  const time = date.getHours() << 11 | date.getMinutes() << 5 | date.getSeconds() >> 1, day = (date.getFullYear() - 1980) << 9 | (date.getMonth() + 1) << 5 | date.getDate();
  const out = [], central = []; let pos = 0;
  const rec = f => { const a = new Uint8Array(f.reduce((s, [n]) => s + n, 0)), v = new DataView(a.buffer); let p = 0; for (const [n, x] of f) { n === 2 ? v.setUint16(p, x, true) : v.setUint32(p, x, true); p += n; } return a; };
  for (const f of files) {
    const name = utf8(f.name), data = typeof f.data === 'string' ? utf8(f.data) : f.data, crc = crc32(data);
    const common = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, day], [4, crc], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
    const head = rec([[4, 0x04034b50], ...common]);
    central.push(rec([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), name);
    out.push(head, name, data); pos += head.length + name.length + data.length;
  }
  const size = central.reduce((s, a) => s + a.length, 0);
  const all = [...out, ...central, rec([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, pos], [2, 0]])];
  const zip = new Uint8Array(pos + size + 22); let p = 0; for (const a of all) { zip.set(a, p); p += a.length; }
  return zip;
}
