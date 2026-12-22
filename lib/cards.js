// Card renderer. buildCard() returns plain drawing operations, so layout can be tested without a canvas; paintCard() draws them.
import { STYLES } from './templates.js';
import { readable, inkOn, mix, isHex } from './color.js';
export const W = 1080, H = 1350, M = 84;

export const roughMeasure = (t, f) => { let w = 0; for (const c of t) w += /[ilI.,:;'’|! ]/.test(c) ? .3 : /[mwMW@%]/.test(c) ? .92 : /[A-Z0-9]/.test(c) ? .68 : c.codePointAt(0) > 0x2fff ? 1.1 : .55; return w * f.size * (f.weight >= 700 ? 1.05 : 1); };

function wrap(text, font, max, measure) {
  const lines = []; let line = '';
  const push = w => {
    const next = line ? line + ' ' + w : w;
    if (measure(next, font) <= max) { line = next; return; }
    if (line) { lines.push(line); line = ''; }
    if (measure(w, font) <= max) { line = w; return; }
    for (const ch of w) { if (measure(line + ch, font) > max && line) { lines.push(line); line = ''; } line += ch; } // very long single word
  };
  String(text || '').trim().split(/\s+/).filter(Boolean).forEach(push);
  if (line) lines.push(line);
  return lines;
}
function fit(text, { max, min, weight = 400, family, width, height, lead = 1.25 }, measure) {
  for (let size = max; ; size -= 2) {
    const font = { size, weight, family }, lines = wrap(text, font, width, measure), lh = Math.round(size * lead);
    if (lines.length * lh <= height) return { font, lines, lh, h: lines.length * lh };
    if (size <= min) {
      const keep = Math.max(1, Math.floor(height / lh)), cut = lines.slice(0, keep); let last = cut[keep - 1];
      while (last && measure(last + '…', font) > width) last = last.slice(0, -1);
      cut[keep - 1] = last.trimEnd() + '…';
      return { font, lines: cut, lh, h: keep * lh };
    }
  }
}

export function buildCard(copy, { template, brand = {}, branding = false, background = false }, measure = roughMeasure) {
  const { pal, style } = template, family = STYLES[style].font, ops = [];
  const { bg, panel, ink, muted } = pal, raw = branding && isHex(brand.primary) ? brand.primary : pal.accent;
  const accent = readable(raw, bg, 3), accentText = readable(raw, bg), onPanel = readable(raw, panel), onAccent = inkOn(accent);
  const rect = (x, y, w, h, fill, r = 0, extra = {}) => ops.push({ type: 'rect', x, y, w, h, fill, r, ...extra });
  const text = (block, x, y, fill, align = 'left') => { block.lines.forEach((t, i) => ops.push({ type: 'text', text: t, x, y: Math.round(y + block.lh * i + block.font.size * .95), font: block.font, fill, align, w: measure(t, block.font) })); return y + block.h; };
  const block = (t, o) => fit(t, { family, ...o }, measure);
  const mark = (ok, x, y, s, fill) => ops.push({ type: ok ? 'check' : 'cross', x, y, s, fill });

  rect(0, 0, W, H, bg);
  if (background) { ops.push({ type: 'image', slot: 'bg', x: 0, y: 0, w: W, h: H, fit: 'cover' }); rect(0, 0, W, H, bg, 0, { alpha: .84 }); }
  if (style === 'grid') for (let y = 60; y < H; y += 60) for (let x = 60; x < W; x += 60) ops.push({ type: 'dot', x, y, r: 2, fill: mix(bg, ink, .16) });
  if (style === 'clean') rect(0, 0, 18, H, accent);
  if (style === 'corner') ops.push({ type: 'dot', x: W - 30, y: 20, r: 250, fill: mix(bg, accent, .3) });
  if (style === 'frame') rect(36, 36, W - 72, H - 72, null, 28, { stroke: accent, sw: 6 });

  // Header
  const center = style === 'editorial', x0 = M, cw = W - 2 * M, ax = center ? W / 2 : x0, al = center ? 'center' : 'left';
  let y = style === 'frame' ? 100 : 92;
  const kick = block(copy.kicker, { max: 34, min: 26, weight: 700, width: cw, height: 48 });
  const titleMax = copy.kind === 'teaser' ? 104 : copy.kind === 'poll' ? 72 : 64, titleH = copy.kind === 'teaser' ? 340 : copy.kind === 'poll' ? 270 : 150;
  const head = block(copy.title, { max: titleMax, min: 38, weight: 800, width: style === 'corner' ? cw - 130 : cw, height: titleH, lead: 1.1 });
  if (style === 'bold') { rect(0, 0, W, y + kick.h + 24 + head.h + 56, accent); }
  const hc = style === 'bold' ? onAccent : ink, kc = style === 'bold' ? onAccent : accentText;
  y = text(kick, ax, y, kc, al) + 24;
  y = text(head, ax, y, hc, al) + (style === 'bold' ? 56 + 44 : 40);
  if (center) { rect(M, y - 14, cw, 3, ink); y += 26; }

  const bottom = 1206, noteTop = bottom - 62, area = noteTop - 30 - y; // room between header and note
  if (copy.kind === 'teaser') {
    const cta = block(copy.cta, { max: 40, min: 30, weight: 700, width: cw - 80, height: 54 });
    const sub = block(copy.sub, { max: 54, min: 34, weight: 400, width: cw, height: Math.max(120, area - 160), lead: 1.35 });
    text(sub, ax, y, ink, al);
    const bw = Math.min(cw, Math.max(...cta.lines.map(l => measure(l, cta.font))) + 88), bx = center ? (W - bw) / 2 : x0, by = noteTop - 130;
    rect(bx, by, bw, 92, accent, style === 'editorial' ? 0 : 18); text(cta, bx + bw / 2, by + (92 - cta.lh) / 2, onAccent, 'center');
  } else if (copy.kind === 'scorecard') {
    const topH = 190, color = readable({ GREENLIGHT: '#10b981', CAUTION: '#f59e0b', SKIP: '#ef4444' }[copy.badge], panel);
    rect(x0, y, cw, topH, panel, 24);
    const big = block(String(copy.score), { max: 128, min: 100, weight: 800, width: 260, height: 160, lead: 1 }); text(big, x0 + 44, y + 32, color);
    const nw = measure(String(copy.score), big.font);
    text(block('out of 100', { max: 34, min: 28, width: 220, height: 50 }), x0 + 44 + nw + 24, y + 98, muted);
    text(block({ GREENLIGHT: 'Greenlight', CAUTION: 'Caution', SKIP: 'Skip' }[copy.badge], { max: 52, min: 36, weight: 800, width: 330, height: 70 }), W - M - 44, y + 62, color, 'right');
    const y1 = y + topH + 36, rh = Math.min(126, (noteTop - 24 - y1) / copy.rows.length);
    copy.rows.forEach((r, i) => {
      const ry = y1 + rh * i; text(block(r.label, { max: 36, min: 28, weight: 600, width: cw - 150, height: 48 }), x0, ry, ink);
      text(block(`${r.score}/20`, { max: 36, min: 28, weight: 700, width: 140, height: 48 }), W - M, ry, accentText, 'right');
      rect(x0, ry + 54, cw, 14, mix(bg, ink, .14), 7); if (r.score) rect(x0, ry + 54, Math.max(14, cw * r.score / 20), 14, accent, 7);
    });
  } else if (copy.kind === 'fit') {
    const ph = (area - 28) / 2;
    [[true, 'Good fit if', copy.yes, readable('#10b981', panel)], [false, 'Skip it if', copy.no, readable('#ef4444', panel)]].forEach(([ok, label, items, color], i) => {
      const py = y + i * (ph + 28); rect(x0, py, cw, ph, panel, 24);
      text(block(label, { max: 40, min: 32, weight: 800, width: cw - 80, height: 56 }), x0 + 40, py + 26, color);
      const ih = (ph - 98) / items.length;
      items.forEach((t, j) => { const iy = py + 86 + ih * j; mark(ok, x0 + 42, iy + 8, 30, color); text(block(t, { max: 36, min: 26, width: cw - 150, height: ih - 4, lead: 1.2 }), x0 + 96, iy, ink); });
    });
  } else {
    const gap = 26, oh = Math.min(200, (area - gap * 2) / 3);
    copy.options.forEach((t, i) => {
      const oy = y + i * (oh + gap); rect(x0, oy, cw, oh, panel, 24); ops.push({ type: 'dot', x: x0 + 86, y: oy + oh / 2, r: 44, fill: accent });
      const l = block('ABC'[i], { max: 48, min: 48, weight: 800, width: 88, height: 64 }); text(l, x0 + 86, oy + oh / 2 - l.lh / 2, onAccent, 'center');
      const b = block(t, { max: 46, min: 32, weight: 600, width: cw - 210, height: oh - 30 }); text(b, x0 + 164, oy + (oh - b.h) / 2, readable(ink, panel));
    });
  }
  text(block(copy.note, { max: 34, min: 26, weight: 600, width: cw, height: 50 }), ax, noteTop, accentText, al);

  // Footer: who is speaking, plus the disclosure
  rect(M, 1222, cw, 2, mix(bg, ink, .22));
  let fx = M; if (branding && brand.logo) { ops.push({ type: 'image', slot: 'logo', x: M, y: 1236, w: 150, h: 44, fit: 'contain' }); fx += 170; }
  const who = [branding && brand.domain, brand.handle, brand.name].find(Boolean) || '';
  const tag = block('Affiliate content', { max: 26, min: 26, width: 300, height: 40 }); text(tag, W - M, 1240, muted, 'right');
  if (who) text(block(who, { max: 28, min: 22, weight: 600, width: W - M - 260 - fx, height: 40 }), fx, 1239, ink);
  return { width: W, height: H, kind: copy.kind, template: template.id, ops, accentPanel: onPanel };
}

// Anything outside the safe margin, or text overlapping text, counts as a layout fault.
export function checkCard(card) {
  const faults = [], t = card.ops.filter(o => o.type === 'text').map(o => { const l = o.align === 'center' ? o.x - o.w / 2 : o.align === 'right' ? o.x - o.w : o.x; return { s: o.text, l, r: l + o.w, t: o.y - o.font.size * .75, b: o.y + o.font.size * .2, size: o.font.size }; });
  for (const a of t) { if (a.l < 60 || a.r > W - 60 || a.t < 60 || a.b > H - 50) faults.push(`outside margin: ${a.s}`); if (a.size < 22) faults.push(`too small: ${a.s}`); }
  t.forEach((a, i) => t.slice(i + 1).forEach(b => { if (a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) faults.push(`overlap: ${a.s} / ${b.s}`); }));
  return faults;
}

export const fontCss = f => `${f.weight} ${f.size}px ${f.family}`;
export const canvasMeasure = ctx => (t, f) => { ctx.font = fontCss(f); return ctx.measureText(t).width; };
export function paintCard(ctx, card, images = {}) {
  for (const o of card.ops) {
    ctx.save(); ctx.globalAlpha = o.alpha ?? 1; if (o.fill) ctx.fillStyle = o.fill;
    if (o.type === 'rect') { ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, Math.min(o.r || 0, o.w / 2, o.h / 2)); if (o.fill) ctx.fill(); if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.sw; ctx.stroke(); } }
    else if (o.type === 'dot') { ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); }
    else if (o.type === 'text') { ctx.font = fontCss(o.font); ctx.textAlign = o.align; ctx.textBaseline = 'alphabetic'; ctx.fillText(o.text, o.x, o.y); }
    else if (o.type === 'check' || o.type === 'cross') {
      ctx.strokeStyle = o.fill; ctx.lineWidth = 6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); const { x, y, s } = o;
      if (o.type === 'check') { ctx.moveTo(x, y + s * .55); ctx.lineTo(x + s * .38, y + s * .9); ctx.lineTo(x + s, y + s * .15); } else { ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + s - 3, y + s - 3); ctx.moveTo(x + s - 3, y + 3); ctx.lineTo(x + 3, y + s - 3); } ctx.stroke();
    } else if (o.type === 'image' && images[o.slot]) {
      const im = images[o.slot], iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = o.fit === 'cover' ? Math.max(o.w / iw, o.h / ih) : Math.min(o.w / iw, o.h / ih), w = iw * k, h = ih * k;
      if (o.fit === 'cover') { ctx.beginPath(); ctx.rect(o.x, o.y, o.w, o.h); ctx.clip(); ctx.drawImage(im, o.x + (o.w - w) / 2, o.y + (o.h - h) / 2, w, h); } else ctx.drawImage(im, o.x, o.y + (o.h - h) / 2, w, h);
    }
    ctx.restore();
  }
}
