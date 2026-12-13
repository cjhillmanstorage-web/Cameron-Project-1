// Pixel-art card illustrations ("Classic 16-bit" style).
// Each scene is drawn with vector shapes in a 100 x 60 unit space, rasterised at 100 x 60,
// snapped to the colours the scene used with 4x4 ordered dithering, and the characters get a
// one-pixel dark outline. Glows and particles are added last and re-snapped to the palette.
'use strict';
const PX = (window.PX = {}); PX.SPEC = {};

// ---------- random ----------
let seed = 11;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a);
const pick = a => a[(rnd() * a.length) | 0];
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
PX.setSeed = s => { seed = s | 0; };

// ---------- colour ----------
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
// Pixel-art shading: shadows drift toward cool purple, highlights toward warm cream.
const DK = '#20123a', LT = '#fff4d8';
const shade = (h, k) => k < 0 ? mix(h, DK, Math.min(.85, -k)) : mix(h, LT, Math.min(.85, k));
let USED = new Set();
const reg = f => { if (typeof f === 'string' && f[0] === '#' && f.length === 7) USED.add(f.toLowerCase()); return f; };
const rgba = (h, a) => { reg(h); const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };

// ---------- canvas helpers (every solid colour used is recorded for the palette) ----------
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const P = (c, d, f) => { c.fillStyle = reg(f); c.fill(typeof d === 'string' ? new Path2D(d) : d); };
const SK = (c, d, s, w, cap = 'round') => { c.strokeStyle = reg(s); c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(typeof d === 'string' ? new Path2D(d) : d); };
const E = (c, x, y, rx, ry, f, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); c.fillStyle = reg(f); c.fill(); };
const R = (c, x, y, w, h, f) => { c.fillStyle = reg(f); c.fillRect(x, y, w, h); };
const LG = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), reg(v))); return g; };
const RG = (c, x, y, r, ...s) => { const g = c.createRadialGradient(x, y, 0, x, y, r); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), reg(v))); return g; };
const poly = (c, pts, f) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = reg(f); c.fill(); };
const line = (c, pts, s, w, cap = 'round') => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = reg(s); c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(); };
const light = (c, x, y, r, col, a) => { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = RG(c, x, y, r, rgba(col, a), rgba(col, 0)); c.fillRect(-300, -300, 700, 700); c.restore(); };
const tint = (c, col, a) => { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = rgba(col, a); c.fillRect(-300, -300, 700, 700); c.restore(); };
// Draw into a temporary canvas the size of the scene so a group can be tinted or faded as one.
const group = (c, fn, post) => { const t = cvs(c.canvas.width, c.canvas.height), tc = t.getContext('2d'); tc.setTransform(c.getTransform()); fn(tc); if (post) post(tc); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t, 0, 0); c.restore(); };
const at = (c, x, y, s, flip, fn, rot = 0) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(flip ? -s : s, s); fn(c); c.restore(); };
const star = (c, x, y, r, f) => { P(c, `M${x} ${y - r}L${x + r * .28} ${y - r * .28}L${x + r} ${y}L${x + r * .28} ${y + r * .28}L${x} ${y + r}L${x - r * .28} ${y + r * .28}L${x - r} ${y}L${x - r * .28} ${y - r * .28}Z`, f); };

Object.assign(PX, { rnd, rr, pick, hash, hex, toHex, mix, shade, reg, rgba, cvs, P, SK, E, R, LG, RG, poly, line, light, tint, group, at, star });

// ---------- effects (added after the scene is snapped; additive light) ----------
function drawFx(c, list) {
  for (const f of list || []) {
    c.save(); c.globalCompositeOperation = 'lighter';
    if (f.t === 'glow') { c.save(); c.translate(f.x, f.y); c.scale(f.rx, f.ry || f.rx); c.fillStyle = RG(c, 0, 0, 1, rgba(f.col, f.a), rgba(f.col, f.a * .35), rgba(f.col, 0)); c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
    if (f.t === 'motes') { for (let i = 0; i < f.n; i++) { const x = f.box[0] + rnd() * (f.box[1] - f.box[0]), y = f.box[2] + rnd() * (f.box[3] - f.box[2]), r = f.r * (.6 + rnd() * .8); c.fillStyle = RG(c, x, y, r * 3, rgba(f.col, .9), rgba(f.col, .25), rgba(f.col, 0)); c.beginPath(); c.arc(x, y, r * 3, 0, 7); c.fill(); } }
    if (f.t === 'dust') { c.globalCompositeOperation = 'source-over'; const col = f.col || '#c8a878', pts = f.pts || Array.from({ length: f.n || 6 }, () => [f.x + rr(-14, 14), f.y + rr(-3, 1), rr(2, 4)]); for (const [x, y, r] of pts) { c.fillStyle = RG(c, x, y, r, rgba(col, f.a || .75), rgba(col, (f.a || .75) * .45), rgba(col, 0)); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
    if (f.t === 'lines') { for (const [x, y, l] of f.pts) { c.strokeStyle = LG(c, x, y, x + l, y, rgba(f.col, 0), rgba(f.col, f.a)); c.lineWidth = .45; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); } }
    if (f.t === 'streak') { c.strokeStyle = LG(c, f.x0, f.y0, f.x1, f.y1, rgba(f.col, 0), rgba(f.col, f.a)); c.lineWidth = f.w || .7; c.beginPath(); c.moveTo(f.x0, f.y0); c.lineTo(f.x1, f.y1); c.stroke(); }
    if (f.t === 'ring') { c.save(); c.translate(f.x, f.y); c.scale(1, f.sy || .3); c.strokeStyle = rgba(f.col, f.a); c.lineWidth = f.w || 1; c.beginPath(); c.arc(0, 0, f.r, 0, 7); c.stroke(); c.restore(); }
    if (f.t === 'sparkle') { for (let i = 0; i < f.n; i++) { const x = f.box[0] + rnd() * (f.box[1] - f.box[0]), y = f.box[2] + rnd() * (f.box[3] - f.box[2]), r = (f.r || 1.4) * (.6 + rnd() * .7); c.fillStyle = rgba(f.col, .9); star(c, x, y, r, rgba(f.col, .9)); } }
    if (f.t === 'runes') { c.strokeStyle = rgba(f.col, .95); c.lineWidth = .35; for (let i = 0; i < f.n; i++) { const a = i / f.n * Math.PI * 2 + .3, x = f.x + Math.cos(a) * f.r * 1.1, y = f.y + Math.sin(a) * f.r * (f.sy || .55), g = i % 4, r = 1.1;
      c.fillStyle = RG(c, x, y, 2.6, rgba(f.col, .45), rgba(f.col, 0)); c.fillRect(x - 2.6, y - 2.6, 5.2, 5.2); c.beginPath();
      if (g === 0) { c.arc(x, y, r, 0, 7); c.moveTo(x, y - r); c.lineTo(x, y + r); c.moveTo(x - r * .6, y - r * .2); c.lineTo(x + r * .6, y - r * .2); }
      else if (g === 1) { c.moveTo(x, y - r); c.lineTo(x + r, y + r * .8); c.lineTo(x - r, y + r * .8); c.closePath(); c.moveTo(x + .3, y + .2); c.arc(x, y + .2, .3, 0, 7); }
      else if (g === 2) { c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.moveTo(x - r, y); c.lineTo(x + r, y); }
      else { c.moveTo(x - .3, y + r); c.lineTo(x - .3, y - r); c.lineTo(x + .7, y - r * .4); c.moveTo(x - .3, y - r * .2); c.lineTo(x + .7, y + r * .4); }
      c.stroke(); } }
    if (f.t === 'rays' && !PX.noRays) { for (let i = 0; i < f.n; i++) { const a = f.ang - f.spread / 2 + f.spread * (i + .5) / f.n + (rnd() - .5) * .1, w = .05 + rnd() * .06; c.fillStyle = LG(c, f.x, f.y, f.x + Math.cos(a) * f.len, f.y + Math.sin(a) * f.len, rgba(f.col, f.a), rgba(f.col, 0)); c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(a - w) * f.len, f.y + Math.sin(a - w) * f.len); c.lineTo(f.x + Math.cos(a + w) * f.len, f.y + Math.sin(a + w) * f.len); c.fill(); } }
    if (f.t === 'fn') f.fn(c);
    c.restore();
  }
}
PX.drawFx = drawFx;

// ---------- snapping ----------
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .5);
function quant(cv, pal, spread, alpha) {
  const x = cv.getContext('2d'), id = x.getImageData(0, 0, cv.width, cv.height), p = id.data, PP = pal.map(hex), W = cv.width;
  for (let i = 0; i < p.length; i += 4) {
    if (alpha) { if (p[i + 3] < 110) { p[i + 3] = 0; continue; } p[i + 3] = 255; }
    else p[i + 3] = 255;
    const px = (i / 4) % W, py = (i / 4 / W) | 0, b = BAY[(py & 3) * 4 + (px & 3)] * spread;
    const r = p[i] + b, g = p[i + 1] + b, bl = p[i + 2] + b; let best = 0, bd = 1e9;
    for (let k = 0; k < PP.length; k++) { const q = PP[k], dr = r - q[0], dg = g - q[1], db = bl - q[2], d = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (d < bd) { bd = d; best = k; } }
    p[i] = PP[best][0]; p[i + 1] = PP[best][1]; p[i + 2] = PP[best][2];
  }
  x.putImageData(id, 0, 0); return cv;
}
function outline(cv, dark) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, id = x.getImageData(0, 0, W, H), p = id.data, out = new Uint8ClampedArray(p), D = hex(dark);
  const A = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? 0 : p[(j * W + i) * 4 + 3];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; if (p[k + 3]) continue;
    if (!(A(i - 1, j) || A(i + 1, j) || A(i, j - 1) || A(i, j + 1))) continue;
    out[k] = D[0]; out[k + 1] = D[1]; out[k + 2] = D[2]; out[k + 3] = 255; }
  x.putImageData(new ImageData(out, W, H), 0, 0); return cv;
}
// Merge near-identical colours so the palette stays small and the dithering reads as 16-bit.
function tidy(cols, min = 10) {
  const out = [];
  for (const h of cols) { const a = hex(h); if (!out.some(o => { const b = hex(o); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < min; })) out.push(h); }
  return out;
}

// A glow in the shape of the characters, laid into the background before it is dithered, so it
// reads as a 16-bit aura: a wide soft halo, a hot inner edge, and optionally tongues rising off it.
// aura: { col, r = 6, a = .9, r2 = 1.6, a2 = .8, rise = 0 }
function aura(b, ch, A, w, h) {
  const sil = (blur, col, dy = 0) => { const t = cvs(w, h), tc = t.getContext('2d'); tc.filter = `blur(${blur}px)`; tc.drawImage(ch, 0, dy); tc.filter = 'none'; tc.globalCompositeOperation = 'source-in'; tc.fillStyle = col; tc.fillRect(0, 0, w, h); return t; };
  b.save(); b.globalCompositeOperation = 'screen';
  const wide = sil(A.r || 6, A.col); b.globalAlpha = A.a === undefined ? .9 : A.a; b.drawImage(wide, 0, 0); b.drawImage(wide, 0, 0);
  for (let i = 1; i <= (A.rise || 0); i++) { b.globalAlpha = (A.a === undefined ? .9 : A.a) * (1 - i / (A.rise + 1)) * .8; b.drawImage(sil((A.r || 6) * .7, A.col, -i * 2.2), 0, 0); }
  b.globalCompositeOperation = 'lighter'; b.globalAlpha = A.a2 === undefined ? .8 : A.a2; b.drawImage(sil(A.r2 || 1.6, shade(A.col, .35)), 0, 0);
  b.restore();
}
// Back-lighting: character pixels on an open edge (facing the given directions) take the rim colour.
// rim: { col, k = .6, dirs = [[-1,0],[1,0],[0,-1]] }
function rimLight(cv, Rm) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, id = x.getImageData(0, 0, W, H), p = id.data, src = new Uint8ClampedArray(p), C = hex(Rm.col), k = Rm.k === undefined ? .6 : Rm.k;
  const dirs = Rm.dirs || [[-1, 0], [1, 0], [0, -1]], A = (i, j) => (i < 0 || j < 0 || i >= W || j >= H) ? 0 : src[(j * W + i) * 4 + 3];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 4; if (src[q + 3] < 110) continue; if (!dirs.some(([dx, dy]) => A(i + dx, j + dy) < 110)) continue;
    for (let n = 0; n < 3; n++) p[q + n] = p[q + n] + (C[n] - p[q + n]) * k; }
  x.putImageData(id, 0, 0);
}
// Darken the edges of the background so the eye goes to the middle.
function vignette(b, col, a, w, h) { b.save(); b.fillStyle = RG(b, w / 2, h * .45, w * .62, rgba(col, 0), rgba(col, 0), rgba(col, a)); b.fillRect(0, 0, w, h); b.restore(); }


// ---------- cinematic pass: one key light shapes the figures, grounds them and grades the scene ----------
// S.key = [x, y, col, a]: where the light comes from (scene units); S.shc: the colour shadows fall to.
// Figures in the character layer, found as 8-connected blobs.
function figures(ch, w, h) {
  const a = ch.getContext('2d').getImageData(0, 0, w, h).data, lab = new Int32Array(w * h).fill(-1), list = [];
  for (let s = 0; s < w * h; s++) {
    if (lab[s] >= 0 || a[s * 4 + 3] < 110) continue;
    const st = [s], f = { n: 0, x0: w, x1: 0, y0: h, y1: 0, sx: 0, px: [] }; lab[s] = list.length;
    while (st.length) { const p = st.pop(), x = p % w, y = (p / w) | 0; f.n++; f.sx += x; f.px.push(p); if (x < f.x0) f.x0 = x; if (x > f.x1) f.x1 = x; if (y < f.y0) f.y0 = y; if (y > f.y1) f.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (lab[q] < 0 && a[q * 4 + 3] >= 110) { lab[q] = list.length; st.push(q); } } }
    f.cx = f.sx / f.n; list.push(f);
  }
  return { lab, list, a };
}
// Scene units to pixels for the key light (the layers are drawn around the scene's focus).
const keyPx = (S, w, h) => { const [fx, fy] = S.focus || [50, 30]; return [(S.key[0] - fx + 50) * w / 100, (S.key[1] - fy + 30) * h / 60]; };
// A soft shadow of each standing figure, laid on the ground and thrown away from the light.
function castShadows(S, b, F, w, h) {
  const [lx, ly] = keyPx(S, w, h), t = cvs(w, h), tc = t.getContext('2d'), sc = hex(S.shc || '#100810');
  const id = tc.createImageData(w, h), d = id.data;
  for (const f of F.list) {
    if (f.n < 24 || f.y1 < h * .78 || f.y1 - f.y0 < 6) continue; // skip sparks and anything in the air
    const k = ly > f.y0 + (f.y1 - f.y0) * .4 ? .5 : .3, sk = Math.max(-1.2, Math.min(1.2, (f.cx - lx) / 28));
    for (const p of f.px) { const x = p % w, y = (p / w) | 0, up = f.y1 - y, X = Math.round(x + up * sk * k * 1.6), Y = Math.round(f.y1 + up * k * .55);
      if (X < 0 || X >= w || Y >= h) continue; const q = (Y * w + X) * 4; d[q] = sc[0]; d[q + 1] = sc[1]; d[q + 2] = sc[2]; d[q + 3] = 255; }
  }
  tc.putImageData(id, 0, 0);
  b.save(); b.globalAlpha = S.castA || .5; b.filter = 'blur(.6px)'; b.drawImage(t, 0, 0); b.restore();
}
// Light the figures as forms: the edges that face the key light catch it, the far edges and the feet fall into shadow.
function formLight(S, ch, F, w, h) {
  const [lx, ly] = keyPx(S, w, h), x = ch.getContext('2d'), id = x.getImageData(0, 0, w, h), p = id.data, A = F.a, K = hex(S.key[2]), D = hex(S.shc || '#100810');
  const op = (i, j) => i >= 0 && j >= 0 && i < w && j < h && A[(j * w + i) * 4 + 3] >= 110;
  const mixTo = (q, C, t) => { for (let n = 0; n < 3; n++) p[q + n] += (C[n] - p[q + n]) * t; };
  const kl = S.keyK === undefined ? .5 : S.keyK;
  for (const f of F.list) {
    const cy = (f.y0 + f.y1) / 2; let dx = lx - f.cx, dy = ly - cy; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
    const r1x = Math.round(dx * 1.4), r1y = Math.round(dy * 1.4), r2x = Math.round(dx * 2.6), r2y = Math.round(dy * 2.6), hgt = Math.max(1, f.y1 - f.y0);
    for (const q0 of f.px) { const i = q0 % w, j = (q0 / w) | 0, q = q0 * 4;
      if (!op(i + r1x, j + r1y)) mixTo(q, K, .42 * kl * 2);          // the lit edge
      else if (!op(i + r2x, j + r2y)) mixTo(q, K, .16 * kl * 2);     // the light wrapping round it
      if (!op(i - r1x, j - r1y) || !op(i - r2x, j - r2y)) mixTo(q, D, .32); // the shadow side
      const t = (j - f.y0) / hgt; if (t > .62 && f.y1 > h * .7) mixTo(q, D, (t - .62) * .55); // feet sit in the ground's shade
      if ((i - f.cx) * dx < -1) mixTo(q, D, .1);
    }
  }
  x.putImageData(id, 0, 0);
}
// Atmospheric depth and a value plan: far things fade toward the light's haze, edges and floor fall off.
function grade0(S, far, w, h) {
  const fc = far.getContext('2d'), hz = S.hz || .72;
  fc.save(); fc.setTransform(1, 0, 0, 1, 0, 0); fc.globalCompositeOperation = 'source-atop'; fc.fillStyle = LG(fc, 0, h * (hz - .32), 0, h * hz, rgba(S.key[2], 0), rgba(S.key[2], S.haze === undefined ? .2 : S.haze)); fc.fillRect(0, 0, w, h * hz); fc.restore();
}
function grade(S, _, b, w, h) {
  const [lx, ly] = keyPx(S, w, h);
  b.save(); b.setTransform(1, 0, 0, 1, 0, 0);
  const ex = (lx + w / 2) / 2, ey = Math.min(h * .5, Math.max(h * .2, (ly + h * .45) / 2));
  b.fillStyle = RG(b, ex, ey, w * .7, rgba(S.shc, 0), rgba(S.shc, 0), rgba(S.shc, S.edge === undefined ? .5 : S.edge)); b.fillRect(0, 0, w, h);
  b.fillStyle = LG(b, 0, h * .8, 0, h, rgba(S.shc, 0), rgba(S.shc, .38)); b.fillRect(0, h * .8, w, h * .2);
  b.restore();
}

// A scene: { focus:[x,y], far(c), mid(c), char(c), fxBack:[], fxFront:[], pal?:[], ink?, seed?, aura?, rim?, vig? }
const W0 = 100, H0 = 60, DITHER = 22;
function layer(S, fn, w, h) {
  const cv = cvs(w, h), c = cv.getContext('2d'), kx = w / 100, ky = h / 60, [fx, fy] = S.focus || [50, 30];
  c.setTransform(kx, 0, 0, ky, (50 - fx) * kx, (30 - fy) * ky); PX.base = c.getTransform(); seed = (S.seed || 11) + fn.length + w; if (S[fn]) S[fn](c); return cv;
}
function fxLayer(S, list, w, h) { const cv = cvs(w, h), c = cv.getContext('2d'), kx = w / 100, ky = h / 60, [fx, fy] = S.focus || [50, 30]; c.setTransform(kx, 0, 0, ky, (50 - fx) * kx, (30 - fy) * ky); PX.base = c.getTransform(); seed = S.fxSeed !== undefined ? S.fxSeed : (S.seed || 11) + 77; PX.noRays = !!S.noRays; drawFx(c, list); return cv; }

PX.render = function (S) {
  const w = W0, h = H0;
  let pal = S.pal;
  if (!pal) { // dry run: collect every colour the scene draws with, and the glows its characters ask for
    USED = new Set(); if (S.aura) for (const k of [-.3, 0, .35, .7]) reg(shade(S.aura.col, k)); if (S.rim) reg(S.rim.col); layer(S, 'far', w, h); layer(S, 'mid', w, h); const pre = new Set(USED); PX.collect = []; layer(S, 'char', w, h);
    if (S.cine) { for (const c of [...USED]) if (!pre.has(c)) { reg(mix(c, S.key[2], .38)); reg(mix(c, S.shc, .34)); reg(mix(c, S.shc, .55)); } reg(S.shc); reg(S.key[2]); if (S.fore) layer(S, 'fore', w, h); } S.fxFront = [...(S.fxFront || []), ...PX.collect]; PX.collect = null;
    fxLayer(S, S.fxBack, w, h); fxLayer(S, S.fxFront, w, h);
    let tol = S.tidy || 10; pal = tidy([...USED], tol); while (pal.length > 200) pal = tidy([...USED], tol += 3);
  }
  const ink = S.ink || pal.reduce((a, b) => (hex(a).reduce((x, y) => x + y) < hex(b).reduce((x, y) => x + y) ? a : b));
  if (!pal.includes(ink)) pal = [...pal, ink];
  const far = layer(S, 'far', w, h), mid = layer(S, 'mid', w, h), ch = layer(S, 'char', w, h);
  const F = S.cine ? figures(ch, w, h) : null; if (S.cine) grade0(S, far, w, h);
  const bg = cvs(w, h), b = bg.getContext('2d'); b.fillStyle = ink; b.fillRect(0, 0, w, h); b.drawImage(far, 0, 0); b.drawImage(mid, 0, 0); b.drawImage(fxLayer(S, S.fxBack, w, h), 0, 0);
  if (S.cine) { if (S.cast !== false) castShadows(S, b, F, w, h); grade(S, null, b, w, h); formLight(S, ch, F, w, h); }
  if (S.vig) vignette(b, ink, S.vig, w, h);
  if (S.aura) aura(b, ch, S.aura, w, h);
  if (S.rim) rimLight(ch, S.rim);
  const dz = S.cine ? DITHER * .75 : DITHER; quant(bg, pal, dz); quant(ch, pal, dz * .45, true); outline(ch, ink);
  const before = cvs(w, h), bc = before.getContext('2d'); bc.drawImage(bg, 0, 0); bc.drawImage(ch, 0, 0);
  if (S.cine && S.fore) { const fo = layer(S, 'fore', w, h); quant(fo, pal, DITHER * .45, true); outline(fo, ink); bc.drawImage(fo, 0, 0); }
  const comp = cvs(w, h), cc = comp.getContext('2d'); cc.drawImage(before, 0, 0);
  const fx = fxLayer(S, S.fxFront, w, h); cc.drawImage(fx, 0, 0); quant(comp, pal, DITHER);
  const fd = fx.getContext('2d').getImageData(0, 0, w, h).data, sd = cc.getImageData(0, 0, w, h).data, bd = bc.getImageData(0, 0, w, h);
  for (let i = 0; i < sd.length; i += 4) if (fd[i + 3] > 6) { bd.data[i] = sd[i]; bd.data[i + 1] = sd[i + 1]; bd.data[i + 2] = sd[i + 2]; }
  bc.putImageData(bd, 0, 0);
  return before;
};
Object.assign(PX, { quant, outline, tidy, DK, LT });
