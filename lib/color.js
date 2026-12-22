const rgb = h => { const m = /^#?([\da-f]{6})$/i.exec(h || ''); const n = m ? parseInt(m[1], 16) : 0x1D4ED8; return [n >> 16, n >> 8 & 255, n & 255]; };
const hex = c => '#' + c.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const lum = h => { const [r, g, b] = rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const isHex = h => /^#[\da-f]{6}$/i.test(h || '');
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
export const inkOn = bg => contrast('#ffffff', bg) >= contrast('#0f172a', bg) ? '#ffffff' : '#0f172a';
// Nudge a brand color toward black or white until it is readable on its background.
export function readable(color, bg, min = 4.5) {
  const to = lum(bg) > .35 ? '#000000' : '#ffffff';
  for (let t = 0; t <= 1; t += .05) { const c = mix(color, to, t); if (contrast(c, bg) >= min) return c; }
  return to;
}
