// The Dragon Tower in 3D: the tower room, the ring table and everything on it.
// The game itself stays in the engine and the interface script. This module draws the table and the cards
// on it, and keeps one invisible box over every space of the board, so pointing, dragging and the hover
// cards work through the same page elements as before.
import * as THREE from './vendor/three.min.js';

const PI2 = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % PI2; if (d > Math.PI) d -= PI2; if (d < -Math.PI) d += PI2; return d; };
const rng = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const CARDS = () => window.CARDS || {};

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
function texOf(c, rep) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };

// ---------- pixel lettering ----------
const DIG = { 0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111', 3: '11110000010000101110000010000111110',
  4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000',
  8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', '-': '00000000000000011111000000000000000', '+': '00000001000010011111001000010000000', '?': '01110100010000100010001000000000100' };
function bigDigits(x, s, cx, cy, scale, fill, out = '#0b0806') {
  const w = s.length * 6 * scale - scale, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - 3.5 * scale);
  const plot = (col, o) => { x.fillStyle = col; [...s].forEach((ch, i) => { const g = DIG[ch]; if (!g) return; for (let k = 0; k < 35; k++) if (g[k] === '1') x.fillRect(x0 + (i * 6 + (k % 5)) * scale + o[0], y0 + ((k / 5) | 0) * scale + o[1], scale, scale); }); };
  for (const o of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) plot(out, o.map(v => v * Math.max(1, scale >> 1)));
  plot(fill, [0, 0]);
}
// Text in a web font, with its edges made hard so it reads as pixel lettering.
const [tc, tx] = mkCanvas(256, 32);
function pixText(x, str, cx, cy, { font = '8px Silkscreen', color = '#f3e4c0', out = '#0b0806', maxW = 999, align = 'center' } = {}) {
  tx.clearRect(0, 0, 256, 32); tx.font = font; tx.textBaseline = 'middle'; tx.fillStyle = '#fff';
  let s = str; while (s.length > 2 && tx.measureText(s).width > maxW) s = s.slice(0, -2) + '…';
  const w = Math.ceil(tx.measureText(s).width); tx.fillText(s, 2, 16);
  const img = tx.getImageData(0, 0, Math.min(256, w + 4), 32), d = img.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
  tx.putImageData(img, 0, 0);
  const ox = Math.round(align === 'center' ? cx - w / 2 - 2 : align === 'right' ? cx - w - 2 : cx - 2), oy = Math.round(cy - 16);
  // tint: draw the mask, then colour it in place
  const [mc, mx] = mkCanvas(w + 4, 32); mx.drawImage(tc, 0, 0); mx.globalCompositeOperation = 'source-in';
  if (out) { mx.fillStyle = out; mx.fillRect(0, 0, w + 4, 32); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) x.drawImage(mc, ox + a, oy + b); mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, w + 4, 32); mx.drawImage(tc, 0, 0); mx.globalCompositeOperation = 'source-in'; }
  mx.fillStyle = color; mx.fillRect(0, 0, w + 4, 32); x.drawImage(mc, ox, oy);
  return w;
}

// ---------- pictures ----------
const IMG = {}, waiting = new Set();
function artSrc(id) {
  const d = CARDS()[id] || {}, list = window.PIXART || [], ver = window.PIXV || [];
  const px = list.includes(id) ? id : list.includes(d.art) ? d.art : null; if (!px) return null;
  const i = list.indexOf(px); return (window.ART_BASE || '') + 'art/' + px + '.png' + (ver[i] ? '?v=' + ver[i] : '');
}
function artImg(id) {
  if (IMG[id]) return IMG[id].complete && IMG[id].naturalWidth ? IMG[id] : null;
  const src = artSrc(id); if (!src) return null;
  const im = new Image(); im.onload = () => { for (const f of waiting) f(); waiting.clear(); }; im.src = src; IMG[id] = im; return null;
}

// ---------- textures for the room ----------
function stoneTex(seed, cols, rowsH, minW, varW, moss) {
  const [c, x] = mkCanvas(128, 128), r = rng(seed);
  x.fillStyle = '#100e12'; x.fillRect(0, 0, 128, 128);
  let y = 0;
  for (const h of rowsH) {
    let xx = (r() * 40) | 0;
    const ws = []; let tot = 0; while (tot < 128) { const w = minW + ((r() * varW) | 0); ws.push(w); tot += w; } ws[ws.length - 1] -= tot - 128;
    for (const w of ws) {
      const base = cols[(r() * cols.length) | 0];
      for (const ox of [xx, xx - 128]) {
        x.fillStyle = base; x.fillRect(ox + 1, y + 1, w - 2, h - 2);
        x.fillStyle = shade(base, .05); x.fillRect(ox + 1, y + 1, w - 2, 1); x.fillRect(ox + 1, y + 1, 1, h - 2);
        x.fillStyle = shade(base, -.05); x.fillRect(ox + 1, y + h - 2, w - 2, 1); x.fillRect(ox + w - 2, y + 1, 1, h - 2);
      }
      const rr = rng((r() * 1e9) | 0);
      for (let k = 0; k < (w * h) / 9; k++) { const px = xx + 2 + ((rr() * (w - 4)) | 0), py = y + 2 + ((rr() * (h - 4)) | 0); x.fillStyle = rr() < .5 ? shade(base, .03) : shade(base, -.035); x.fillRect(px % 128, py, 2, 1); }
      if (r() < .25) { x.fillStyle = shade(base, -.09); let px = xx + 4 + ((r() * (w - 8)) | 0), py = y + 2; for (let k = 0; k < h - 4; k++) { x.fillRect(px % 128, py + k, 1, 1); if (r() < .4) px += r() < .5 ? -1 : 1; } }
      if (moss && r() < .3) { x.fillStyle = r() < .5 ? '#2a3a22' : '#22301d'; for (let k = 0; k < 6; k++) x.fillRect((xx + ((r() * w) | 0)) % 128, y + h - 2 - ((r() * 3) | 0), 2, 1); }
      xx += w;
    }
    y += h;
  }
  return c;
}
function woodTex(seed, base) {
  const [c, x] = mkCanvas(128, 128), r = rng(seed);
  let xx = 0;
  while (xx < 128) {
    const w = Math.min(128 - xx, 14 + ((r() * 10) | 0)), b = shade(base, (r() - .5) * .06);
    x.fillStyle = b; x.fillRect(xx, 0, w, 128);
    for (let g = 0; g < w / 3; g++) { let gx = xx + 1 + ((r() * (w - 2)) | 0); x.fillStyle = r() < .6 ? shade(b, -.04) : shade(b, .03); for (let y = 0; y < 128; y++) { x.fillRect(gx, y, 1, 1); if (r() < .08) gx = clamp(gx + (r() < .5 ? -1 : 1), xx + 1, xx + w - 2); } }
    if (r() < .5) { const ky = (r() * 120) | 0, kx = xx + 3 + ((r() * (w - 6)) | 0); x.fillStyle = shade(b, -.08); x.fillRect(kx - 1, ky, 3, 4); x.fillStyle = shade(b, -.12); x.fillRect(kx, ky + 1, 1, 2); }
    x.fillStyle = shade(b, -.12); x.fillRect(xx, 0, 1, 128);
    x.fillStyle = shade(b, .05); x.fillRect(xx + 1, 0, 1, 128);
    xx += w;
  }
  return c;
}
function skyTex(moon) {
  const [c, x] = mkCanvas(32, 64), r = rng(moon ? 3 : 11);
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#060a1c'); g.addColorStop(.6, '#15214a'); g.addColorStop(1, '#2c3d70');
  x.fillStyle = g; x.fillRect(0, 0, 32, 64);
  for (let k = 0; k < 18; k++) { x.fillStyle = r() < .3 ? '#ffffff' : '#9fb4e8'; x.fillRect((r() * 32) | 0, (r() * 44) | 0, 1, 1); }
  if (moon) { x.fillStyle = '#e8ecff'; x.beginPath(); x.arc(20, 16, 6, 0, PI2); x.fill(); x.fillStyle = '#c3cbe8'; x.fillRect(17, 14, 2, 2); x.fillRect(21, 18, 2, 1); }
  // distant mountains and a far tower
  x.fillStyle = '#0a1028'; x.beginPath(); x.moveTo(0, 64); for (let i = 0; i <= 32; i += 2) x.lineTo(i, 50 + Math.sin(i * .5 + (moon ? 1 : 3)) * 4 + (r() * 2)); x.lineTo(32, 64); x.fill();
  // the arch: everything outside it is cut away
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; x.beginPath(); x.moveTo(0, 64); x.lineTo(0, 16); x.arc(16, 16, 16, Math.PI, 0); x.lineTo(32, 64); x.fill();
  x.globalCompositeOperation = 'source-over';
  // mullions
  x.fillStyle = '#1a1612'; x.fillRect(15, 0, 2, 64); x.fillRect(0, 34, 32, 2);
  return c;
}
function fireSheet() {
  const F = 4, [c, x] = mkCanvas(16 * F, 32), r = rng(5);
  const cols = ['#7a1d0e', '#d2451e', '#f08a24', '#ffd25a', '#fff4c2'];
  for (let f = 0; f < F; f++) {
    for (let y = 0; y < 32; y++) {
      const t = y / 31, w = (1 - t) * 7.2 * (0.7 + 0.3 * Math.sin(t * 6 + f * 1.7)) + (t > .85 ? 0 : 0), sway = Math.sin(t * 5 + f * 1.6) * t * 2.5;
      for (let i = -8; i < 8; i++) {
        const dx = (i + .5 - sway) / Math.max(.5, w); if (Math.abs(dx) > 1 || r() < t * .25) continue;
        const heat = (1 - Math.abs(dx)) * (1 - t * .8) + (r() - .5) * .2, k = clamp(Math.floor(heat * 5.5), 0, 4);
        x.fillStyle = cols[k]; x.fillRect(f * 16 + 8 + i, 31 - y, 1, 1);
      }
    }
  }
  const t = texOf(c); t.repeat.set(1 / F, 1); t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
}
function glowTex(sz, inner) {
  const [c, x] = mkCanvas(sz, sz), g = x.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
  g.addColorStop(0, `rgba(255,255,255,${inner})`); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, sz, sz); const t = new THREE.CanvasTexture(c); return t;
}
function shaftTex() {
  const [c, x] = mkCanvas(32, 128), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 128);
  x.globalCompositeOperation = 'destination-in'; const h = x.createLinearGradient(0, 0, 32, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.25, '#000'); h.addColorStop(.75, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.fillRect(0, 0, 32, 128);
  return new THREE.CanvasTexture(c);
}
// A glowing frame for the spaces: the colour comes from the material.
function frameTex() {
  const [c, x] = mkCanvas(64, 84);
  for (let i = 0; i < 8; i++) { x.strokeStyle = `rgba(255,255,255,${(0.08 + 0.12 * (i / 7)).toFixed(3)})`; x.lineWidth = 2; x.strokeRect(1 + (7 - i), 1 + (7 - i), 62 - 2 * (7 - i), 82 - 2 * (7 - i)); }
  x.fillStyle = 'rgba(255,255,255,.95)'; x.fillRect(8, 8, 48, 2); x.fillRect(8, 74, 48, 2); x.fillRect(8, 8, 2, 68); x.fillRect(54, 8, 2, 68);
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(10, 10, 44, 64);
  // corner studs
  x.fillStyle = '#fff'; for (const [a, b] of [[6, 6], [54, 6], [6, 74], [54, 74]]) x.fillRect(a, b, 4, 4);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t;
}
function chevronTex() {
  const [c, x] = mkCanvas(16, 16);
  x.fillStyle = 'rgba(255,255,255,1)';
  for (let y = 0; y < 16; y++) { const d = Math.abs(y - 7.5); x.fillRect(Math.round(d * .7), y, 5, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t;
}
const SIGILS = {
  D: x => { x.fillRect(6, 2, 4, 2); x.fillRect(4, 4, 8, 2); x.fillRect(2, 6, 12, 2); x.fillRect(4, 8, 2, 6); x.fillRect(10, 8, 2, 6); x.fillRect(7, 8, 2, 4); },
  A: x => { x.fillRect(7, 1, 2, 14); x.fillRect(1, 7, 14, 2); x.fillRect(4, 4, 2, 2); x.fillRect(10, 4, 2, 2); x.fillRect(4, 10, 2, 2); x.fillRect(10, 10, 2, 2); },
  I: x => { x.fillRect(5, 8, 6, 6); x.fillRect(2, 5, 3, 3); x.fillRect(11, 5, 3, 3); x.fillRect(5, 2, 2, 3); x.fillRect(9, 2, 2, 3); },
  L: x => { x.fillRect(5, 2, 4, 2); x.fillRect(3, 4, 3, 8); x.fillRect(5, 12, 4, 2); x.fillRect(9, 11, 3, 2); x.fillRect(9, 3, 3, 2); },
  W: x => { x.fillRect(4, 2, 8, 7); x.fillRect(5, 9, 6, 3); x.fillStyle = '#000'; x.fillRect(5, 4, 2, 2); x.fillRect(9, 4, 2, 2); x.fillRect(7, 10, 2, 2); },
};
const FCOL = { D: '#c8463a', A: '#7f6de6', I: '#d49a32', L: '#3aae84', W: '#86b444' };
function bannerTex(f) {
  const [c, x] = mkCanvas(32, 64), base = FCOL[f] || '#8a6a3a';
  x.fillStyle = shade(base, -.22); x.fillRect(0, 0, 32, 56);
  for (let i = 0; i < 4; i++) { x.fillRect(i * 8, 56, 8, 4); x.beginPath(); x.moveTo(i * 8, 60); x.lineTo(i * 8 + 4, 64); x.lineTo(i * 8 + 8, 60); x.fill(); }
  x.fillStyle = shade(base, -.1); x.fillRect(2, 0, 28, 54);
  x.fillStyle = '#d9b25e'; x.fillRect(2, 4, 28, 1); x.fillRect(2, 50, 28, 1);
  x.fillStyle = shade(base, -.3); for (let y = 6; y < 50; y += 3) x.fillRect(4 + (y % 2), y, 1, 1);
  x.save(); x.translate(8, 18); x.fillStyle = '#f0d48a'; (SIGILS[f] || SIGILS.D)(x); x.restore();
  return texOf(c);
}

// ---------- card faces ----------
const CTW = 104, CTH = 140;
const FACE = { D: '#c34a3c', A: '#7c68e0', I: '#cf9632', L: '#36a982', W: '#7fae3f' };
function metalBorder(x, w, h, col) {
  x.fillStyle = '#0b0806'; x.fillRect(0, 0, w, h);
  x.fillStyle = shade(col, -.18); x.fillRect(1, 1, w - 2, h - 2);
  x.fillStyle = col; x.fillRect(2, 2, w - 4, h - 4);
  x.fillStyle = shade(col, .14); x.fillRect(2, 2, w - 4, 1); x.fillRect(2, 2, 1, h - 4);
  x.fillStyle = shade(col, -.28); x.fillRect(2, h - 3, w - 4, 1); x.fillRect(w - 3, 2, 1, h - 4);
}
function drawArt(x, id, dx, dy, dw, dh) {
  const im = artImg(id);
  if (!im) { const g = x.createLinearGradient(0, dy, 0, dy + dh); g.addColorStop(0, '#2a2236'); g.addColorStop(1, '#120e16'); x.fillStyle = g; x.fillRect(dx, dy, dw, dh); return false; }
  const sw = im.naturalWidth, sh = im.naturalHeight, s = Math.max(dw / sw, dh / sh), cw = dw / s, ch = dh / s;
  x.drawImage(im, (sw - cw) / 2, (sh - ch) / 2, cw, ch, dx, dy, dw, dh); return true;
}
// A gem with a number: red sword for Atk, a shield for Def, a blue coin for cost.
function statGem(x, kind, cx, cy, val, col) {
  if (kind === 'atk') {
    x.fillStyle = '#0b0806'; x.beginPath(); x.moveTo(cx, cy - 15); x.lineTo(cx + 14, cy); x.lineTo(cx, cy + 15); x.lineTo(cx - 14, cy); x.closePath(); x.fill();
    x.fillStyle = '#8a2a16'; x.beginPath(); x.moveTo(cx, cy - 13); x.lineTo(cx + 12, cy); x.lineTo(cx, cy + 13); x.lineTo(cx - 12, cy); x.closePath(); x.fill();
    x.fillStyle = '#c9542a'; x.beginPath(); x.moveTo(cx, cy - 13); x.lineTo(cx + 12, cy); x.lineTo(cx, cy); x.lineTo(cx - 12, cy); x.closePath(); x.fill();
    x.fillStyle = '#ffb27a'; x.fillRect(cx - 1, cy - 12, 2, 3);
  } else {
    x.fillStyle = '#0b0806'; x.beginPath(); x.moveTo(cx - 13, cy - 13); x.lineTo(cx + 13, cy - 13); x.lineTo(cx + 13, cy + 2); x.lineTo(cx, cy + 15); x.lineTo(cx - 13, cy + 2); x.closePath(); x.fill();
    x.fillStyle = '#5b6878'; x.beginPath(); x.moveTo(cx - 11, cy - 11); x.lineTo(cx + 11, cy - 11); x.lineTo(cx + 11, cy + 1); x.lineTo(cx, cy + 12); x.lineTo(cx - 11, cy + 1); x.closePath(); x.fill();
    x.fillStyle = '#8796a8'; x.fillRect(cx - 11, cy - 11, 22, 2); x.fillRect(cx - 11, cy - 11, 2, 12);
  }
  bigDigits(x, String(val), cx, cy + 1, 3, col);
}
const STI = { stun: '#f1d04a', shield: '#69b8ff', emp: '#ff9a4a', weak: '#9b8cff', exp: '#ff5a5a' };
function drawFace(x, o) {
  const d = CARDS()[o.id] || {}, en = o.side === 'e', col = en ? '#7a2a22' : o.fc || FACE[d.fac] || '#a88848';
  metalBorder(x, CTW, CTH, col);
  if (o.back) {
    x.fillStyle = '#1a1210'; x.fillRect(4, 4, CTW - 8, CTH - 8);
    x.fillStyle = '#2b1d16'; for (let y = 6; y < CTH - 6; y += 6) for (let i = 6 + (y % 12 ? 3 : 0); i < CTW - 6; i += 6) x.fillRect(i, y, 2, 2);
    x.fillStyle = '#b08a46'; x.fillRect(CTW / 2 - 12, CTH / 2 - 18, 24, 36); x.fillStyle = '#1a1210'; x.fillRect(CTW / 2 - 9, CTH / 2 - 15, 18, 30);
    x.fillStyle = '#d4a54e'; x.fillRect(CTW / 2 - 2, CTH / 2 - 10, 4, 20); x.fillRect(CTW / 2 - 7, CTH / 2 - 3, 14, 4);
    pixText(x, 'AMBUSH', CTW / 2, CTH - 16, { color: '#d4a54e' });
    return;
  }
  x.fillStyle = '#0b0806'; x.fillRect(3, 3, CTW - 6, 66);
  drawArt(x, o.id, 4, 4, CTW - 8, 64);
  // a soft shade at the foot of the picture, so the name reads over it
  const g = x.createLinearGradient(0, 44, 0, 68); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(4, 44, CTW - 8, 24);
  // name plate
  x.fillStyle = '#0b0806'; x.fillRect(3, 66, CTW - 6, 14);
  x.fillStyle = en ? '#3a1612' : '#2a2018'; x.fillRect(4, 67, CTW - 8, 12);
  x.fillStyle = shade(col, .08); x.fillRect(4, 67, CTW - 8, 1);
  pixText(x, (d.name || '').toUpperCase(), CTW / 2, 73.5, { font: '8px Tiny5', color: '#f6e7c4', maxW: CTW - 12 });
  // body: dark stone panel
  x.fillStyle = en ? '#1c0f0d' : '#17120e'; x.fillRect(4, 80, CTW - 8, CTH - 84);
  x.fillStyle = en ? '#24120f' : '#1e1812'; for (let y = 82; y < CTH - 6; y += 4) x.fillRect(6 + ((y / 4) % 2) * 2, y, CTW - 14, 1);
  // keywords, up to two
  const kw = (o.kw || []).filter(k => k !== 'CantAttack').slice(0, 2).map(k => k.toUpperCase());
  if (kw.length) pixText(x, kw.join(' · '), CTW / 2, 87, { font: '8px Tiny5', color: '#d9c59a', maxW: CTW - 14 });
  // status pips along the foot of the picture
  let sx = 8; for (const k of Object.keys(STI)) if (o.st && o.st[k]) { x.fillStyle = '#0b0806'; x.fillRect(sx - 1, 57, 10, 10); x.fillStyle = STI[k]; x.fillRect(sx, 58, 8, 8); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(sx, 58, 8, 2); sx += 11; }
  if (o.locked) { x.fillStyle = '#0b0806'; x.fillRect(sx - 1, 57, 10, 10); x.fillStyle = '#9aa0aa'; x.fillRect(sx, 58, 8, 8); x.fillStyle = '#3a3f48'; x.fillRect(sx + 2, 60, 4, 4); }
  if (d.type === 'unit' || o.atk != null) {
    statGem(x, 'atk', 18, CTH - 22, o.atk, o.atkMod > 0 ? '#9cf29a' : o.atkMod < 0 ? '#ffb0a0' : '#fff6e0');
    statGem(x, 'def', CTW - 18, CTH - 22, o.rem, o.hurt ? '#ff8a7a' : o.defMod > 0 ? '#9cf29a' : '#fff6e0');
  }
  // Mobilise pips for your units: lit while it can still act this round
  if (o.pips) { const n = o.pips.n, w = n * 8; for (let i = 0; i < n; i++) { const px = CTW / 2 - w / 2 + i * 8 + 1; x.fillStyle = '#0b0806'; x.fillRect(px - 1, CTH - 15, 8, 8); x.fillStyle = i < o.pips.on ? '#7fe39a' : '#3a3228'; x.fillRect(px, CTH - 14, 6, 6); } }
  if (o.fresh) pixText(x, 'NEW', CTW / 2, CTH - 30, { font: '8px Tiny5', color: '#b9a98c' });
  if (o.ghost) { x.fillStyle = 'rgba(120,10,10,.35)'; x.fillRect(4, 4, CTW - 8, CTH - 8); pixText(x, o.ghost, CTW / 2, 40, { font: '8px Silkscreen', color: '#ffd0c0', out: '#3a0806' }); }
}
function cardTex(o) {
  const [c, x] = mkCanvas(CTW, CTH); drawFace(x, o);
  const t = texOf(c); t.userData = { c, x, o }; return t;
}
function enchTex(id, foe) {
  const [c, x] = mkCanvas(40, 40);
  x.fillStyle = '#0b0806'; x.beginPath(); x.moveTo(20, 0); x.lineTo(40, 20); x.lineTo(20, 40); x.lineTo(0, 20); x.fill();
  x.fillStyle = foe ? '#9a3a2a' : '#c9a24e'; x.beginPath(); x.moveTo(20, 2); x.lineTo(38, 20); x.lineTo(20, 38); x.lineTo(2, 20); x.fill();
  x.save(); x.beginPath(); x.moveTo(20, 5); x.lineTo(35, 20); x.lineTo(20, 35); x.lineTo(5, 20); x.clip(); drawArt(x, id, 5, 5, 30, 30); x.restore();
  return texOf(c);
}

// ---------- the post filter: posterise with an ordered dither, grade toward moonlight and firelight ----------
const POST_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const POST_FS = `
precision highp float;
uniform sampler2D tDiffuse; uniform vec2 res; uniform float levels; uniform float amount; uniform float hurt; uniform float time;
varying vec2 vUv;
float bayer(vec2 p){ int x = int(mod(p.x,4.0)); int y = int(mod(p.y,4.0)); int i = x + y*4;
  float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  for (int k=0;k<16;k++) if (k==i) return m[k]/16.0; return 0.0; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
void main(){
  vec2 px = floor(vUv*res); vec2 uv = (px+0.5)/res;
  vec3 c = texture2D(tDiffuse, uv).rgb;
  c = aces(c*1.15);
  c = pow(c, vec3(1.0/2.2));
  float l = dot(c, vec3(.299,.587,.114));
  c = mix(c, c*vec3(.82,.92,1.18), (1.0-smoothstep(.0,.4,l))*.55);
  c = mix(c, c*vec3(1.08,1.0,.86), smoothstep(.45,1.,l)*.5);
  vec2 q = vUv-.5; float v = 1.0 - dot(q,q)*1.25; c *= mix(1.0, v, .85);
  c = mix(c, c*vec3(1.25,.55,.5), hurt*(.4+.6*length(q)*1.6));
  float d = bayer(px) - .5;
  vec3 p = floor(c*levels + d*amount + .5)/levels;
  gl_FragColor = vec4(p, 1.0);
}`;

// ---------- the module ----------
const W = window.World3D = { ok: false };
let renderer, scene, camera, rt, post, postScene, postCam;
const canvasEl = document.getElementById('world');
try {
  renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  W.ok = true;
} catch (e) { W.ok = false; }

const st = {
  px: 2, mode: '', t: 0, rot: 0, vel: 0, target: null, drag: null, hover: null,
  layout: null, G: null, key: '', units: new Map(), dying: [], ghosts: new Map(), ench: new Map(), hl: [], arrows: [], spaceEls: [], foeId: null, hurt: 0,
  view: { cx: 0.5, cy: 0.5, w: 1, h: 1 }, shake: 0, pending: [],
};
try { const p = localStorage.getItem('dt3d-pixel'); if (p) st.pxMode = p; } catch (e) { /* storage unavailable */ }
st.pxMode = st.pxMode || 'pixel';

function build() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#07060c');
  scene.fog = new THREE.FogExp2('#0b0a14', 0.028);
  camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
  post = new THREE.ShaderMaterial({ vertexShader: POST_VS, fragmentShader: POST_FS, depthTest: false, depthWrite: false,
    uniforms: { tDiffuse: { value: rt.texture }, res: { value: new THREE.Vector2(16, 16) }, levels: { value: 28 }, amount: { value: 1 }, hurt: { value: 0 }, time: { value: 0 } } });
  postScene = new THREE.Scene(); postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

  // light: cold moonlight through the windows, warm braziers, a chandelier over the table
  scene.add(new THREE.HemisphereLight('#3a4a7a', '#1a1010', 0.55));
  const moon = new THREE.DirectionalLight('#8fa6ff', 1.1); moon.position.set(-14, 22, -8); scene.add(moon);
  const chand = new THREE.SpotLight('#ffcf8a', 260, 40, 0.62, 0.55, 1.4); chand.position.set(0, 16, 0); chand.target.position.set(0, 0, 0);
  chand.castShadow = true; chand.shadow.mapSize.set(1024, 1024); chand.shadow.bias = -0.0004; chand.shadow.camera.near = 6; chand.shadow.camera.far = 30;
  scene.add(chand, chand.target); st.chand = chand;
  const fill = new THREE.PointLight('#ffb070', 28, 26, 1.3); fill.position.set(0, 6, 12); scene.add(fill); st.fill = fill;

  st.tex = {
    floor: texOf(stoneTex(7, ['#2a2830', '#302d37', '#36323d', '#2c2a33', '#3b3743'], [20, 18, 24, 22, 20, 24], 18, 26, true), [9, 9]),
    wall: texOf(stoneTex(9, ['#35302e', '#3c3633', '#2f2a28', '#433c37'], [16, 16, 16, 16, 16, 16, 16, 16], 26, 14, false), [14, 3]),
    wood: texOf(woodTex(4, '#4a2e1b'), [12, 1]),
    darkwood: texOf(woodTex(8, '#2c1c12'), [3, 3]),
    fire: fireSheet(), glow: glowTex(64, .9), shaft: shaftTex(), frame: frameTex(), chev: chevronTex(),
  };
  room();
  st.ring = new THREE.Group(); scene.add(st.ring);
  st.boardGrp = new THREE.Group(); st.ring.add(st.boardGrp);
  particles();
  layoutFor(null);
  resize(); addEventListener('resize', resize);
  W.mode('menu');
  requestAnimationFrame(frame);
}

// ---------- the room ----------
function room() {
  const T = st.tex;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshLambertMaterial({ map: T.floor }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3.4; floor.receiveShadow = true; scene.add(floor);
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 30, 48, 1, true), new THREE.MeshLambertMaterial({ map: T.wall, side: THREE.BackSide }));
  walls.position.y = 11.6; scene.add(walls);
  // a ring of pillars and arched windows full of night sky
  const pil = new THREE.MeshLambertMaterial({ map: texOf(stoneTex(21, ['#3a3431', '#423b37', '#332e2b'], [16, 16, 16, 16, 16, 16, 16, 16], 30, 10, false), [1, 4]) });
  const skyA = new THREE.MeshBasicMaterial({ map: texOf(skyTex(true)), transparent: true, alphaTest: .5, fog: false });
  const skyB = new THREE.MeshBasicMaterial({ map: texOf(skyTex(false)), transparent: true, alphaTest: .5, fog: false });
  const shaftM = new THREE.MeshBasicMaterial({ map: T.shaft, color: '#6f86d8', transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI2 + PI2 / 24;
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 30, 2.2), pil); p.position.set(Math.sin(a) * 23, 11.6, Math.cos(a) * 23); p.rotation.y = a; scene.add(p);
    const wa = a + PI2 / 24;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 8.4), i % 4 === 1 ? skyA : skyB);
    win.position.set(Math.sin(wa) * 23.8, 7.5, Math.cos(wa) * 23.8); win.lookAt(0, 7.5, 0); scene.add(win);
    if (i % 3 === 0) {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(5, 22), shaftM);
      sh.position.set(Math.sin(wa) * 17, 2, Math.cos(wa) * 17); sh.lookAt(Math.sin(wa) * 30, 18, Math.cos(wa) * 30); sh.rotateX(-0.1); scene.add(sh);
    }
  }
  // banners of the five factions between the windows, behind the foe
  ['D', 'A', 'I', 'L', 'W'].forEach((f, k) => {
    const a = Math.PI + (k - 2) * 0.42, b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.8), new THREE.MeshLambertMaterial({ map: bannerTex(f), transparent: true, alphaTest: .5, side: THREE.DoubleSide }));
    b.position.set(Math.sin(a) * 22.6, 13, Math.cos(a) * 22.6); b.lookAt(0, 13, 0); scene.add(b);
  });
  // a stone plinth under the table
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.4, 3.4, 32), new THREE.MeshLambertMaterial({ map: texOf(stoneTex(13, ['#2e2a2a', '#353030', '#29252a'], [16, 16, 16, 16, 16, 16, 16, 16], 22, 16, true), [6, 1]) }));
  base.position.y = -1.75; scene.add(base);
  // braziers around the room: bowls of fire with flickering light
  st.fires = [];
  const bowlM = new THREE.MeshLambertMaterial({ color: '#4a3a2a' });
  const fireAt = (x, y, z, s, light) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.fire.clone(), color: '#ffffff', blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.material.map.repeat.set(1 / 4, 1); sp.material.map.needsUpdate = true;
    sp.scale.set(s * .7, s * 1.4, 1); sp.position.set(x, y + s * .6, z); scene.add(sp);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.glow, color: '#ff8a3a', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .35, fog: false }));
    gl.scale.set(s * 4, s * 4, 1); gl.position.set(x, y + s * .5, z); scene.add(gl);
    let L = null; if (light) { L = new THREE.PointLight('#ff8a3a', light, 16, 1.5); L.position.set(x, y + s, z); scene.add(L); }
    st.fires.push({ sp, gl, L, base: light, ph: Math.random() * 10, f: Math.random() * 4 });
  };
  for (const a of [Math.PI - 0.62, Math.PI + 0.62, 0.95, -0.95]) {
    const r = a > 2 ? 13 : 15, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, 3.4, 8), bowlM); stand.position.set(x, -1.7, z); scene.add(stand);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.9, .45, .6, 10), bowlM); bowl.position.set(x, .2, z); scene.add(bowl);
    fireAt(x, .4, z, 1.5, 34);
  }
  st.fireAt = fireAt;
  // a chandelier ring of candles over the table
  const ch = new THREE.Group(); ch.position.y = 12.5; scene.add(ch);
  const iron = new THREE.MeshLambertMaterial({ color: '#2a2622' });
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(3.2, .08, 6, 40), iron); hoop.rotation.x = Math.PI / 2; ch.add(hoop);
  for (let i = 0; i < 4; i++) { const ch2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 12, 4), iron); const a = i * Math.PI / 2; ch2.position.set(Math.sin(a) * 1.6, 6, Math.cos(a) * 1.6); ch2.rotation.z = Math.sin(a) * .26; ch2.rotation.x = -Math.cos(a) * .26; ch.add(ch2); }
  st.candles = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI2, c = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .4, 6), new THREE.MeshLambertMaterial({ color: '#e8dcc0' }));
    c.position.set(Math.sin(a) * 3.2, .22, Math.cos(a) * 3.2); ch.add(c);
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.glow, color: '#ffc870', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .9, fog: false }));
    f.scale.set(.35, .5, 1); f.position.set(Math.sin(a) * 3.2, .55, Math.cos(a) * 3.2); ch.add(f); st.candles.push(f);
  }
}

// ---------- drifting embers and dust ----------
function particles() {
  const N = 420, g = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), alpha = new Float32Array(N);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('pcol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { scale: { value: 300 } },
    vertexShader: 'attribute float size; attribute float alpha; attribute vec3 pcol; varying vec3 vC; varying float vA; uniform float scale; void main(){ vC=pcol; vA=alpha; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = max(1.0, size*scale/-mv.z); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ vec2 d = abs(gl_PointCoord-.5); if (max(d.x,d.y) > .5) discard; gl_FragColor = vec4(vC*vA, 1.0); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  const P = [];
  for (let i = 0; i < N; i++) P.push({ life: 0, max: 1, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, s: .05, kind: 0 });
  st.ptc = { P, pos, col, size, alpha, g, next: 0 };
  // ambient dust: these never die, they wander
  for (let i = 0; i < 120; i++) { const p = P[i]; p.kind = 1; p.life = 1; p.max = 1; p.x = (Math.random() - .5) * 30; p.y = Math.random() * 12 - 2; p.z = (Math.random() - .5) * 30; p.r = .8; p.g = .78; p.b = .9; p.s = .05; }
  st.ptc.next = 120;
}
function emit(x, y, z, n, o = {}) {
  const T = st.ptc; if (!T) return;
  for (let i = 0; i < n; i++) {
    let k = T.next++; if (T.next >= T.P.length) T.next = 120; if (k < 120) k = 120;
    const p = T.P[k], a = Math.random() * PI2, sp = (o.speed || 1.5) * (0.4 + Math.random() * .6);
    p.kind = 2; p.max = p.life = (o.life || .8) * (0.6 + Math.random() * .6);
    p.x = x + (Math.random() - .5) * (o.spread || .3); p.y = y; p.z = z + (Math.random() - .5) * (o.spread || .3);
    p.vx = Math.cos(a) * sp * (o.flat ? 1 : .6); p.vz = Math.sin(a) * sp * (o.flat ? 1 : .6); p.vy = (o.up != null ? o.up : 1.5) * (0.5 + Math.random());
    const c = new THREE.Color(o.color || '#ffb050'); const v = 0.75 + Math.random() * .5; p.r = c.r * v; p.g = c.g * v; p.b = c.b * v; p.s = (o.size || .09) * (0.6 + Math.random() * .8); p.grav = o.grav != null ? o.grav : -1;
  }
}
function stepParticles(dt) {
  const T = st.ptc; if (!T) return;
  for (let i = 0; i < T.P.length; i++) {
    const p = T.P[i];
    if (p.kind === 1) {
      p.x += Math.sin(st.t * .3 + i) * dt * .12; p.y += dt * .08 * Math.sin(st.t * .2 + i * 3); p.z += Math.cos(st.t * .25 + i) * dt * .12;
      const tw = .35 + .25 * Math.sin(st.t * 1.3 + i * 7.1);
      T.alpha[i] = tw * .5;
    } else if (p.life > 0) {
      p.life -= dt; p.vy -= (p.grav || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .97; p.vz *= .97;
      T.alpha[i] = Math.max(0, p.life / p.max);
    } else { T.alpha[i] = 0; p.y = -99; }
    T.pos[i * 3] = p.x; T.pos[i * 3 + 1] = p.y; T.pos[i * 3 + 2] = p.z;
    T.col[i * 3] = p.r; T.col[i * 3 + 1] = p.g; T.col[i * 3 + 2] = p.b; T.size[i] = p.s;
  }
  // embers from the braziers
  for (const f of st.fires || []) if (Math.random() < dt * 5) emit(f.sp.position.x, f.sp.position.y + .4, f.sp.position.z, 1, { color: '#ff9a3a', up: 1.4, speed: .25, life: 2.2, size: .07, grav: -.15 });
  T.g.attributes.position.needsUpdate = true; T.g.attributes.pcol.needsUpdate = true; T.g.attributes.size.needsUpdate = true; T.g.attributes.alpha.needsUpdate = true;
}

// ---------- the ring table ----------
// Lane l sits at angle th(l): x = r·sin, z = r·cos, so angles grow to the viewer's right with the camera at +z.
function layoutFor(G) {
  const N = G ? G.N : 28, wrap = G ? !!G.wrap : true;
  let s, Ra, D, th;
  if (wrap) {
    D = PI2 / N; s = N <= 14 ? 1.25 : N <= 21 ? 1.1 : 1;
    Ra = Math.max(5.2, (1.42 * s) / D, (0.98 * s) / D + 1.95 * s);
    th = l => l * D;
  } else {
    s = N <= 7 ? 1.15 : 1; Ra = Math.max(8, (N * 1.5 * s) / (PI2 * .82)); D = (1.5 * s) / Ra;
    th = l => (l - (N - 1) / 2) * D;
  }
  const Re = Ra - 1.95 * s;
  const L = { N, wrap, s, Ra, Re, D, th, Rin: Re - 0.65 * s - 0.55, Rout: Ra + 0.75 * s + 0.62, aw: 1.12 * s, ah: 1.5 * s, ew: 0.9 * s, eh: 1.28 * s };
  st.layout = L;
  return L;
}
function lanePos(side, l, lift = 0) { const L = st.layout, r = side === 'a' ? L.Ra : L.Re, a = L.th(l); return { x: Math.sin(a) * r, y: lift, z: Math.cos(a) * r, a }; }

function tableTexture(G, pc, pi) {
  const L = st.layout, S = 1024, [c, x] = mkCanvas(S, S), k = S / (2 * L.Rout), cx = S / 2;
  const img = x.createImageData(S, S), d = img.data, r = rng(17);
  const noise = new Float32Array(64 * 64); for (let i = 0; i < noise.length; i++) noise[i] = r();
  const nz = (u, v) => noise[((v & 63) * 64 + (u & 63))];
  const rowA = [L.Ra - L.ah / 2 - .1, L.Ra + L.ah / 2 + .1], rowE = [L.Re - L.eh / 2 - .1, L.Re + L.eh / 2 + .1];
  for (let py = 0; py < S; py += 2) for (let px = 0; px < S; px += 2) {
    const wx = (px - cx) / k, wz = (py - cx) / k, rr = Math.hypot(wx, wz);
    if (rr < L.Rin - .05 || rr > L.Rout + .05) continue;
    const a = Math.atan2(wx, wz);
    let R, Gc, B;
    const grain = Math.sin(rr * 26 + Math.sin(a * 9 + rr) * 1.6 + nz(px >> 3, py >> 3) * 2.2) * .5 + .5;
    if (rr < L.Re - L.eh / 2 - .18) { // inner band: dark stone with a rune circle
      const n = nz(px >> 2, py >> 2); R = 38 + n * 14; Gc = 34 + n * 12; B = 40 + n * 14;
    } else if (rr > L.Ra + L.ah / 2 + .2) { // outer rim: leather in the seat colour
      R = 70 + grain * 18; Gc = 44 + grain * 12; B = 28 + grain * 8;
    } else { // the wood of the board
      const inE = rr >= rowE[0] && rr <= rowE[1], inA = rr >= rowA[0] && rr <= rowA[1];
      const base = inE ? [58, 32, 24] : inA ? [86, 56, 34] : [70, 44, 28];
      R = base[0] + grain * 22; Gc = base[1] + grain * 14; B = base[2] + grain * 8;
      if (nz(px >> 1, py >> 1) > .93) { R -= 12; Gc -= 9; B -= 6; }
    }
    for (let oy = 0; oy < 2; oy++) for (let ox = 0; ox < 2; ox++) { const i = ((py + oy) * S + px + ox) * 4; d[i] = R; d[i + 1] = Gc; d[i + 2] = B; d[i + 3] = 255; }
  }
  x.putImageData(img, 0, 0);
  const P = (rr, a) => [cx + Math.sin(a) * rr * k, cx + Math.cos(a) * rr * k];
  // seat colours along the rim, a name on each seat
  const lanes = G ? G.lanes : null;
  const arcBand = (a0, a1, r0, r1, fill) => { x.fillStyle = fill; x.beginPath(); const n = 24; for (let i = 0; i <= n; i++) { const [u, v] = P(r1, lerp(a0, a1, i / n)); i ? x.lineTo(u, v) : x.moveTo(u, v); } for (let i = n; i >= 0; i--) { const [u, v] = P(r0, lerp(a0, a1, i / n)); x.lineTo(u, v); } x.closePath(); x.fill(); };
  const rimIn = L.Ra + L.ah / 2 + .22, rimOut = L.Rout - .1;
  if (lanes) for (let l = 0; l < L.N; l++) {
    const own = lanes[l].owners, a = L.th(l);
    if (own.length > 1) { arcBand(a - L.D / 2, a, rimIn, rimOut, pc(own[0]) + 'cc'); arcBand(a, a + L.D / 2, rimIn, rimOut, pc(own[1]) + 'cc'); }
    else arcBand(a - L.D / 2, a + L.D / 2, rimIn, rimOut, pc(own[0]) + (own[0] === pi ? 'ee' : '99'));
  }
  // dark gaps where the solo arc ends
  if (!L.wrap) { arcBand(L.th(L.N - 1) + L.D / 2, L.th(0) - L.D / 2 + PI2, L.Re - L.eh / 2 - .15, L.Rout, 'rgba(10,6,4,.55)'); }
  // brass rings
  for (const rr of [L.Rin + .04, rimIn - .02, L.Rout - .06]) { x.strokeStyle = '#b8893c'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cx, rr * k, 0, PI2); x.stroke(); x.strokeStyle = '#5a3c14'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cx, rr * k + 2, 0, PI2); x.stroke(); }
  // lane dividers, slots and numbers
  const slot = (rr, a, w, h, fill) => {
    x.save(); x.translate(...P(rr, a)); x.rotate(-a);
    const W2 = w * k, H2 = h * k;
    x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(-W2 / 2, -H2 / 2, W2, H2);
    x.fillStyle = fill; x.fillRect(-W2 / 2 + 3, -H2 / 2 + 3, W2 - 6, H2 - 6);
    x.strokeStyle = 'rgba(255,210,140,.22)'; x.lineWidth = 2; x.strokeRect(-W2 / 2 + 1, -H2 / 2 + 1, W2 - 2, H2 - 2);
    x.fillStyle = 'rgba(255,220,160,.14)'; x.fillRect(-W2 / 2 + 3, H2 / 2 - 5, W2 - 6, 2);
    x.restore();
  };
  for (let l = 0; l < L.N; l++) {
    const a = L.th(l);
    slot(L.Ra, a, L.aw + .1, L.ah + .1, 'rgba(40,24,14,.55)');
    slot(L.Re, a, L.ew + .1, L.eh + .1, 'rgba(30,10,8,.6)');
    if (L.wrap || l < L.N - 1) { // divider: a groove with a brass stud at each end
      const b = a + L.D / 2; x.strokeStyle = 'rgba(14,8,4,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(...P(L.Re - L.eh / 2, b)); x.lineTo(...P(rimIn - .05, b)); x.stroke();
      for (const rr of [L.Re - L.eh / 2, (L.Re + L.Ra) / 2, rimIn - .05]) { const [u, v] = P(rr, b); x.fillStyle = '#d8b060'; x.fillRect(u - 3, v - 3, 6, 6); x.fillStyle = '#6a4818'; x.fillRect(u - 1, v + 1, 4, 2); }
    }
    x.save(); x.translate(...P((L.Re + L.eh / 2 + L.Ra - L.ah / 2) / 2, a)); x.rotate(-a);
    x.fillStyle = 'rgba(255,214,140,.55)'; x.font = `${Math.round(.26 * k)}px "Jacquarda Bastarda 9", serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(l + 1), 0, 0); x.restore();
  }
  // seat names on the rim, written along the curve
  if (G && G.players.length > 1) for (const p of G.players) {
    const ls = window.E ? window.E.lanesOf(G, p.i) : []; if (!ls.length) continue;
    const mid = L.th(ls[0]) + ((ls.length - 1) / 2) * L.D, name = p.name.toUpperCase();
    x.font = `${Math.round(.3 * k)}px Silkscreen, monospace`; x.fillStyle = 'rgba(255,240,210,.85)'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const step = (.24 * 1) / ((rimIn + rimOut) / 2);
    [...name].forEach((ch, i) => { const aa = mid + (i - (name.length - 1) / 2) * step; x.save(); x.translate(...P((rimIn + rimOut) / 2, aa)); x.rotate(-aa); x.fillText(ch, 0, 0); x.restore(); });
  }
  // runes around the inner band
  const rr0 = (L.Rin + L.Re - L.eh / 2) / 2 - .05, nR = Math.floor((PI2 * rr0) / .34);
  for (let i = 0; i < nR; i++) {
    const a = (i / nR) * PI2; x.save(); x.translate(...P(rr0, a)); x.rotate(-a); x.fillStyle = 'rgba(255,150,80,.22)';
    const g = (r() * 4096) | 0; for (let b = 0; b < 12; b++) if (g & (1 << b)) x.fillRect(((b % 3) - 1.5) * 3, ((b / 3 | 0) - 2) * 3, 2, 2);
    x.restore();
  }
  const t = texOf(c); t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}
function buildBoard(G, pc, pi) {
  const L = st.layout, grp = st.boardGrp;
  for (const ch of [...grp.children]) { grp.remove(ch); ch.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map && m.map !== st.tex.wood && m.map !== st.tex.frame && m.map !== st.tex.darkwood) m.map.dispose(); m.dispose(); }); }); }
  const top = new THREE.Mesh(new THREE.RingGeometry(L.Rin, L.Rout, 160, 1), new THREE.MeshLambertMaterial({ map: tableTexture(G, pc, pi) }));
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; grp.add(top);
  const wood = new THREE.MeshLambertMaterial({ map: st.tex.wood });
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(L.Rout, L.Rout - .15, .6, 160, 1, true), wood); outer.position.y = -.3; grp.add(outer);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(L.Rin, L.Rin, .6, 120, 1, true), new THREE.MeshLambertMaterial({ map: st.tex.wood, side: THREE.BackSide })); inner.position.y = -.3; grp.add(inner);
  const brass = new THREE.MeshLambertMaterial({ color: '#b98a3e', emissive: '#2a1a06' });
  const t1 = new THREE.Mesh(new THREE.TorusGeometry(L.Rout, .07, 6, 160), brass); t1.rotation.x = Math.PI / 2; grp.add(t1);
  const t2 = new THREE.Mesh(new THREE.TorusGeometry(L.Rin, .06, 6, 120), brass); t2.rotation.x = Math.PI / 2; grp.add(t2);
  // slot glows, one per space, lit when it's a target
  st.hl = [];
  for (const side of ['e', 'a']) for (let l = 0; l < L.N; l++) {
    const p = lanePos(side, l), w = (side === 'a' ? L.aw : L.ew) * 1.22, h = (side === 'a' ? L.ah : L.eh) * 1.18;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: st.tex.frame, color: '#fff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, p.a, 0); m.position.set(p.x, .015, p.z); m.renderOrder = 2; grp.add(m);
    st.hl.push({ side, l, m, cur: 0, col: new THREE.Color('#fff') });
  }
}
// The foe, painted on a standing frame in the middle of the ring.
function buildFoe(id) {
  if (st.foe) { scene.remove(st.foe.g); st.foe = null; }
  st.fires = st.fires.filter(f => !f.local);
  const g = new THREE.Group(); scene.add(g);
  const L = st.layout;
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(L.Rin - .3, L.Rin - .1, .5, 40), new THREE.MeshLambertMaterial({ map: texOf(stoneTex(31, ['#2a2626', '#312c2c'], [16, 16, 16, 16, 16, 16, 16, 16], 20, 16, true), [4, 1]) }));
  dais.position.y = -.4; g.add(dais);
  const fr = new THREE.Group(); g.add(fr);
  const [c, x] = mkCanvas(116, 92);
  x.fillStyle = '#0b0806'; x.fillRect(0, 0, 116, 92);
  x.fillStyle = '#5a1e16'; x.fillRect(2, 2, 112, 88); x.fillStyle = '#8a2e20'; x.fillRect(4, 4, 108, 84);
  x.fillStyle = '#c7963e'; x.fillRect(4, 4, 108, 2); x.fillRect(4, 86, 108, 2);
  drawArt(x, id, 8, 8, 100, 60);
  x.fillStyle = '#1a0806'; x.fillRect(8, 70, 100, 14);
  const d = CARDS()[id] || {};
  const name = (st.foeName || d.name || '').toUpperCase();
  pixText(x, name, 58, 77, { font: '8px Silkscreen', color: '#ffd9a8', maxW: 96 });
  const tex = texOf(c);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4 * 92 / 116), new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35 }));
  pic.position.y = 1.55; fr.add(pic);
  const post = new THREE.MeshLambertMaterial({ color: '#3a2a1c' });
  for (const sx of [-1.55, 1.55]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.14, 3.4, .14), post); p.position.set(sx, .9, -.05); fr.add(p); }
  st.foe = { g, fr, pic, tex, shake: 0, flash: 0 };
  // two red fires flanking the foe
  for (const sx of [-2.1, 2.1]) {
    const fi = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.fire.clone(), color: '#ff6a4a', blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    fi.material.map.repeat.set(1 / 4, 1); fi.material.map.needsUpdate = true; fi.scale.set(.6, 1.1, 1); fi.position.set(sx, .5, 0); fr.add(fi);
    st.fires.push({ sp: fi, gl: null, L: null, ph: Math.random() * 10, f: 0, local: true });
  }
  const red = new THREE.PointLight('#ff4a2a', 18, 9, 1.4); red.position.set(0, 1.6, .8); fr.add(red); st.foe.light = red;
}

// ---------- cards on the table ----------
const geoCache = {};
function cardGeo(w, h) { const k = w.toFixed(3) + 'x' + h.toFixed(3); if (!geoCache[k]) { const g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); const b = new THREE.BoxGeometry(w, .05, h); b.translate(0, -.026, 0); geoCache[k] = [g, b]; } return geoCache[k]; }
const edgeM = new THREE.MeshLambertMaterial({ color: '#1a120c' });
class CardView {
  constructor(side, w, h) {
    this.g = new THREE.Group(); this.side = side;
    const [gt, gb] = cardGeo(w, h);
    this.mat = new THREE.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: .5, transparent: true });
    this.top = new THREE.Mesh(gt, this.mat); this.top.position.y = .052; this.top.castShadow = true;
    this.body = new THREE.Mesh(gb, edgeM); this.body.position.y = .05; this.body.castShadow = true;
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, h * 1.38), new THREE.MeshBasicMaterial({ map: st.tex.frame, color: '#fff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.glow.rotation.x = -Math.PI / 2; this.glow.position.y = .02; this.glow.renderOrder = 3;
    this.g.add(this.body, this.top, this.glow);
    this.cur = null; this.tgt = null; this.lift = 0; this.liftT = 0; this.anims = []; this.key = ''; this.flash = 0; this.flashCol = new THREE.Color('#ff4030'); this.glowCol = new THREE.Color('#fff'); this.glowA = 0; this.glowT = 0;
  }
  setFace(o) {
    const key = JSON.stringify(o); if (key === this.key && !this.pendingArt) return; this.key = key;
    if (!this.tex) { this.tex = cardTex(o); this.mat.map = this.tex; this.mat.emissiveMap = this.tex; this.mat.needsUpdate = true; }
    else { this.tex.userData.x.clearRect(0, 0, CTW, CTH); drawFace(this.tex.userData.x, o); this.tex.needsUpdate = true; }
    this.pendingArt = !artImg(o.id) && !!artSrc(o.id); if (this.pendingArt) waiting.add(() => { this.key = ''; st.dirty = true; });
  }
  dispose() { if (this.tex) this.tex.dispose(); this.mat.dispose(); this.glow.material.dispose(); this.glow.geometry.dispose(); }
}
function toWorld(p) { const r = st.ring.rotation.y; return { x: Math.cos(r) * p.x + Math.sin(r) * p.z, z: -Math.sin(r) * p.x + Math.cos(r) * p.z }; }
function placeAt(v, pos, dt, snap) {
  if (!v.cur || snap) v.cur = { a: pos.a, r: pos.r }; else { const k = 1 - Math.exp(-dt * 9); v.cur.a += angDiff(v.cur.a, pos.a) * k; v.cur.r = lerp(v.cur.r, pos.r, k); }
  v.g.position.set(Math.sin(v.cur.a) * v.cur.r, 0, Math.cos(v.cur.a) * v.cur.r); v.g.rotation.y = v.cur.a;
}

// ---------- reading the board from the page ----------
function readBoard(boardEl) {
  const out = { sp: {}, ghost: {}, ench: [] };
  if (!boardEl) return out;
  for (const el of boardEl.querySelectorAll('.sp')) {
    const k = el.dataset.sp, u = el.querySelector('.u[data-uid]'), gh = el.querySelector('.ghost');
    out.sp[k] = { el, cls: el.className, side: el.dataset.side, lane: +el.dataset.lane, uid: u ? u.dataset.uid : null, ucls: u ? u.className : '', ghost: gh ? +gh.dataset.h.split(':')[1] : null, gcls: gh ? gh.className : '' };
    for (const en of el.querySelectorAll('.ench[data-h]')) out.ench.push({ uid: en.dataset.h.split(':')[1], side: el.dataset.side, lane: +el.dataset.lane, foe: en.classList.contains('f'), el: en });
  }
  return out;
}

// ---------- public: draw this game state ----------
W.sync = function (G, o = {}) {
  if (!W.ok) return;
  st.ctx = o; st.boardEl = o.board || null;
  if (!G) { W.mode('menu'); return; }
  W.mode('battle');
  const key = G.N + ':' + (G.wrap ? 1 : 0) + ':' + (o.pi != null ? o.pi : '') + ':' + G.players.map(p => p.name).join('|') + ':' + (G.lanes || []).map(l => l.owners.join('')).join(',');
  const key2 = key + ':' + (o.gid || '');
  if (key2 !== st.key) {
    st.key = key2; layoutFor(G); buildBoard(G, o.pc || (() => '#888'), o.pi);
    for (const v of st.units.values()) { st.ring.remove(v.g); v.dispose(); } st.units.clear();
    for (const v of st.ghosts.values()) { st.ring.remove(v.g); v.dispose(); } st.ghosts.clear();
    for (const v of st.ench.values()) { st.ring.remove(v.m); } st.ench.clear();
    st.snapRot = true;
  }
  st.G = G;
  if (o.foe && (o.foe !== st.foeId || !st.foe)) { st.foeId = o.foe; st.foeName = o.foeName; buildFoe(o.foe); }
  const B = readBoard(st.boardEl); st.B = B;
  const L = st.layout, E = window.E;
  const seen = new Set();
  for (const side of ['a', 'e']) for (let l = 0; l < G.N; l++) {
    const uid = (side === 'a' ? G.ally : G.enemy)[l]; if (!uid) continue;
    const c = G.c[uid]; if (!c) continue; seen.add(uid);
    let v = st.units.get(uid);
    const w = side === 'a' ? L.aw : L.ew, h = side === 'a' ? L.ah : L.eh;
    if (!v || v.side !== side) { if (v) { st.ring.remove(v.g); v.dispose(); } v = new CardView(side, w, h); st.units.set(uid, v); st.ring.add(v.g); v.isNew = true; }
    v.uid = uid; v.lane = l; v.tgt = { a: L.th(l), r: side === 'a' ? L.Ra : L.Re };
    const s = E.stats(G, uid), d = CARDS()[c.id] || {}, ctl = side === 'a' ? E.ctl(G, uid) : null;
    const fresh = side === 'a' && c.entered === G.round && !s.kw.includes('Charge');
    const face = { id: c.id, side, kw: s.kw, atk: s.atk, rem: s.rem, hurt: !!c.dmg, atkMod: s.atk - (d.atk || 0), defMod: s.def - (d.def || 0), st: c.st || {}, locked: E.locked(G, uid), back: !!c.hidden, fresh };
    if (side === 'a' && !fresh) { const mx = E.maxMob(G, uid); face.pips = { n: mx, on: c.st && c.st.stun ? 0 : Math.max(0, mx - c.mob) }; }
    v.setFace(face);
    const sp = B.sp[side + '-' + l] || {}, uc = ' ' + (sp.ucls || '') + ' ';
    v.state = { sel: uc.includes(' sel '), can: uc.includes(' can '), qsrc: uc.includes(' qsrc '), qtgt: uc.includes(' qtgt '), falls: uc.includes(' falls '), aim: uc.includes(' aiming '), tg: uc.includes(' tg '), pc: side === 'a' && o.pc ? o.pc(ctl) : null };
  }
  for (const [uid, v] of st.units) if (!seen.has(uid)) { st.units.delete(uid); v.die = 0; st.dying.push(v); const p = toWorld(v.g.position); emit(p.x, .3, p.z, 26, { color: v.side === 'a' ? '#c9b8ff' : '#ff8a5a', up: 2.2, speed: 1.4, life: .9, size: .08, grav: 2 }); }
  // intent ghosts: where a revealed enemy card will land
  const gseen = new Set();
  for (const k in B.sp) {
    const sp = B.sp[k]; if (sp.ghost == null || sp.side !== 'e') continue;
    const I = G.intents[sp.ghost]; if (!I) continue; const gk = 'g' + sp.ghost; gseen.add(gk);
    let v = st.ghosts.get(gk); if (!v) { v = new CardView('e', L.ew, L.eh); st.ghosts.set(gk, v); st.ring.add(v.g); v.mat.opacity = 0; }
    v.lane = sp.lane; v.tgt = { a: L.th(sp.lane), r: L.Re };
    const d = CARDS()[G.c[I.uid].id] || {};
    v.setFace({ id: d.id || G.c[I.uid].id, side: 'e', kw: d.kw || [], atk: d.atk, rem: d.def, ghost: d.speed === 'fast' ? 'FAST' : 'SLOW' });
    v.state = { ghost: true, qsrc: / qsrc /.test(' ' + sp.gcls + ' ') };
  }
  for (const [k, v] of st.ghosts) if (!gseen.has(k)) { st.ring.remove(v.g); v.dispose(); st.ghosts.delete(k); }
  // lane enchantments: a small diamond token at the outer corner of the space
  const eseen = new Set();
  for (const e of B.ench) {
    const ek = e.uid; eseen.add(ek);
    let v = st.ench.get(ek);
    if (!v) { const c = G.c[e.uid]; const m = new THREE.Mesh(new THREE.PlaneGeometry(.46 * L.s, .46 * L.s), new THREE.MeshLambertMaterial({ map: enchTex(c ? c.id : '', e.foe), transparent: true, alphaTest: .4, emissive: '#fff', emissiveIntensity: .3 })); m.rotation.order = 'YXZ'; m.renderOrder = 4; v = { m }; st.ench.set(ek, v); st.ring.add(m); m.material.emissiveMap = m.material.map; }
    const r = e.side === 'a' ? L.Ra + L.ah / 2 - .05 : L.Re - L.eh / 2 + .05, a = L.th(e.lane) + ((e.side === 'a' ? L.aw : L.ew) / 2) / r;
    v.m.position.set(Math.sin(a) * r, .1, Math.cos(a) * r); v.m.rotation.set(-Math.PI / 2, a, 0); v.side = e.side; v.lane = e.lane; v.a = a; v.r = r;
  }
  for (const [k, v] of st.ench) if (!eseen.has(k)) { st.ring.remove(v.m); v.m.geometry.dispose(); v.m.material.map.dispose(); v.m.material.dispose(); st.ench.delete(k); }
  if (st.snapRot && o.focus) { W.focus(o.focus, true); st.snapRot = false; }
  positionSpaces();
};
W.arrows = function (list) {
  if (!W.ok || !st.layout) return;
  const ak = JSON.stringify(list || []) + st.key; if (ak === st.arrowKey) return; st.arrowKey = ak;
  for (const a of st.arrows) { st.ring.remove(a.m); a.m.geometry.dispose(); a.m.material.dispose(); }
  st.arrows = [];
  const L = st.layout;
  for (const A of list || []) {
    const p0 = lanePos('e', A.from), p1 = A.life ? { a: L.th(A.to), r: L.Rout - .3 } : lanePos('a', A.to);
    const a0 = L.th(A.from), a1 = p1.a, r0 = L.Re + L.eh * .2, r1 = A.life ? L.Rout - .35 : L.Ra - L.ah * .3;
    const da = angDiff(a0, a1), n = 24, pos = [], uv = [], idx = [];
    let len = 0, prev = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = a0 + da * t, r = lerp(r0, r1, t), y = .2 + Math.sin(t * Math.PI) * .55;
      const c = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
      if (prev) len += c.distanceTo(prev); prev = c;
      const tan = new THREE.Vector3(Math.sin(a + da / n) * lerp(r0, r1, Math.min(1, t + 1 / n)), 0, Math.cos(a + da / n) * lerp(r0, r1, Math.min(1, t + 1 / n))).sub(new THREE.Vector3(c.x, 0, c.z)).normalize();
      const side = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(.11 * L.s * (1 - t * .35));
      pos.push(c.x + side.x, y, c.z + side.z, c.x - side.x, y, c.z - side.z); uv.push(len, 0, len, 1);
      if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.map((v, i) => (i % 2 === 0 ? v * 2.2 : v)), 2)); g.setIndex(idx);
    const tex = st.tex.chev.clone(); tex.needsUpdate = true;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, color: A.life ? '#ff3a2a' : '#ff6a3a', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.renderOrder = 5; st.ring.add(m); st.arrows.push({ m, tex });
  }
};

// ---------- the invisible boxes over the spaces ----------
const vA = new THREE.Vector3();
function positionSpaces() {
  const B = st.B; if (!B || !st.layout || st.mode !== 'battle') return;
  const L = st.layout, rot = st.ring.rotation.y, Wd = innerWidth, Ht = innerHeight;
  camera.updateMatrixWorld();
  for (const k in B.sp) {
    const sp = B.sp[k]; if (!sp.el.isConnected) continue;
    const side = sp.side, l = sp.lane, w = (side === 'a' ? L.aw : L.ew) * .96, h = (side === 'a' ? L.ah : L.eh) * .96, r = side === 'a' ? L.Ra : L.Re, a = L.th(l) + rot;
    const lift = (st.units.get(sp.uid) || {}).liftNow || 0;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = u * w / 2, lz = v * h / 2;
      vA.set(Math.sin(a) * r + Math.cos(a) * lx + Math.sin(a) * lz, .06 + lift, Math.cos(a) * r - Math.sin(a) * lx + Math.cos(a) * lz).project(camera);
      const sx = (vA.x + 1) / 2 * Wd, sy = (1 - vA.y) / 2 * Ht; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    // only the near half of the ring takes the pointer: the far side is seen from behind
    const facing = Math.cos(a) > 0.2;
    const s = sp.el.style, key = [x0, y0, x1, y1].map(Math.round).join(',') + (facing ? '' : 'h');
    if (sp.pk !== key) { sp.pk = key; s.left = Math.round(x0) + 'px'; s.top = Math.round(y0) + 'px'; s.width = Math.round(x1 - x0) + 'px'; s.height = Math.round(y1 - y0) + 'px'; sp.el.classList.toggle('far', !facing); }
  }
}

// ---------- spinning the ring ----------
W.spinStart = x => { if (!W.ok || st.mode !== 'battle') return false; st.drag = { x0: x, r0: st.rot, last: x, t: performance.now(), v: 0 }; st.target = null; return true; };
W.spinMove = x => {
  const d = st.drag; if (!d) return;
  const k = 2.6 / Math.max(500, innerWidth * st.view.w) * (st.layout.wrap ? 1 : .6);
  const now = performance.now(), dt = Math.max(1, now - d.t);
  d.v = lerp(d.v, ((x - d.last) * k) / (dt / 1000), .5); d.last = x; d.t = now;
  st.rot = clampRot(d.r0 + (x - d.x0) * k);
};
W.spinEnd = () => { const d = st.drag; st.drag = null; if (d) st.vel = clamp(d.v, -6, 6); };
W.nudge = dir => { st.target = null; st.vel = dir * 1.4; };
W.turn = dir => { if (!st.layout) return; st.vel = 0; const L = st.layout; st.target = clampRot((st.target != null ? st.target : st.rot) - dir * L.D * (L.wrap ? 3 : 2)); };
W.focus = (lanes, snap) => {
  if (!W.ok || !st.layout || !lanes || !lanes.length) return; const L = st.layout;
  const mid = L.th(lanes[0]) + ((lanes.length - 1) / 2) * (L.wrap ? L.D : L.D);
  const t = L.wrap ? -mid : 0; st.vel = 0;
  if (snap) { st.rot = t; st.target = null; } else st.target = st.rot + angDiff(st.rot, t);
};
function clampRot(r) { const L = st.layout; if (!L || L.wrap) return r; const lim = Math.max(0, (L.N - 1) / 2 * L.D - .3); return clamp(r, -lim, lim); }

// ---------- events from the engine: lunges, hits, deaths ----------
W.events = function (evs, wait = 0, dur = 550) {
  if (!W.ok || !st.G) return;
  const L = st.layout, G = st.G;
  const unitPos = uid => { const v = st.units.get(uid); if (v && v.cur) return { a: v.cur.a, r: v.cur.r }; const c = G.c[uid]; if (c && c.lane != null) return { a: L.th(c.lane), r: c.side === 'a' ? L.Ra : L.Re }; return null; };
  const world = p => { const a = p.a + st.ring.rotation.y; return new THREE.Vector3(Math.sin(a) * p.r, .3, Math.cos(a) * p.r); };
  for (const e of evs) {
    if (e.k === 'atk') {
      const v = st.units.get(e.uid); if (!v || !v.cur) continue;
      let to = null; if (e.tgt && e.tgt.k === 'unit') to = unitPos(e.tgt.uid); else if (e.tgt) to = { a: L.th(e.tgt.lane), r: e.side === 'e' ? L.Ra : L.Re };
      if (!to) to = { a: v.cur.a, r: v.side === 'e' ? L.Ra : L.Re };
      v.anims.push({ k: 'lunge', t: -wait / 1000, d: dur / 1000, to });
    } else if (e.k === 'dmg') {
      const v = st.units.get(e.uid); if (v) { v.anims.push({ k: 'hit', t: -wait / 1000 - .2, d: .45 }); }
      const p = unitPos(e.uid); if (p) { const w = world(p); later(wait + 200, () => emit(w.x, .3, w.z, 14, { color: '#ff5a3a', up: 1.6, speed: 2, life: .5, size: .07, grav: 4, flat: true })); }
    } else if (e.k === 'heal' || (e.k === 'status' && e.s !== 'stun' && e.s !== 'exp')) {
      const p = unitPos(e.uid); if (p) { const w = world(p); later(wait, () => emit(w.x, .2, w.z, 12, { color: e.k === 'heal' ? '#7dffa0' : '#8fc8ff', up: 1.2, speed: .4, life: 1, size: .07, grav: -.3 })); }
    } else if (e.k === 'enter') {
      const v = st.units.get(e.uid); if (v) { v.anims.push({ k: 'drop', t: -wait / 1000, d: .5 }); v.isNew = false; const p = unitPos(e.uid); if (p) { const w = world(p); later(wait + 380, () => emit(w.x, .05, w.z, 18, { color: '#d8c8a8', up: .5, speed: 1.6, life: .55, size: .06, grav: 1, flat: true })); } }
    } else if (e.k === 'life') {
      if (e.side === 'e' && e.n < 0 && st.foe) later(wait, () => { st.foe.shake = .5; st.foe.flash = 1; emit(0, 1.6, 0, 22, { color: '#ff7040', up: 1.5, speed: 2, life: .7, size: .09, grav: 3 }); });
      if (e.side === 'a' && e.n < 0) later(wait, () => { st.hurt = 1; st.shake = .35; });
    }
  }
};
const timers = [];
function later(ms, fn) { timers.push({ at: performance.now() + ms, fn }); }

// ---------- modes ----------
W.mode = function (m) {
  if (!W.ok || st.mode === m) return; st.mode = m;
  if (m === 'menu') {
    st.G = null; st.B = null; st.key = '';
    for (const v of st.units.values()) { st.ring.remove(v.g); v.dispose(); } st.units.clear();
    for (const v of st.ghosts.values()) { st.ring.remove(v.g); v.dispose(); } st.ghosts.clear();
    for (const v of st.ench.values()) st.ring.remove(v.m); st.ench.clear();
    W.arrows([]);
    if (st.foe) { scene.remove(st.foe.g); st.foe = null; st.foeId = null; st.fires = st.fires.filter(f => !f.local); }
    layoutFor(null); buildBoard(null, () => '#6a5a4a', -1);
    menuHeart(true);
  } else menuHeart(false);
};
// In the menus the ring is empty and a dragon's heart hangs over it.
function menuHeart(on) {
  if (on && !st.heart) {
    const g = new THREE.Group(); g.position.y = 2.2;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(.9, 0), new THREE.MeshLambertMaterial({ color: '#ff5a2a', emissive: '#c0200a', emissiveIntensity: 1.2, flatShading: true }));
    m.scale.y = 1.5; g.add(m);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.glow, color: '#ff5a2a', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55, fog: false })); halo.scale.set(5, 5, 1); g.add(halo);
    const L = new THREE.PointLight('#ff4a1a', 30, 14, 1.3); g.add(L);
    scene.add(g); st.heart = { g, m };
  }
  if (st.heart) st.heart.g.visible = on;
}

// ---------- size, camera and view ----------
W.setView = rect => { if (!rect) return; st.view = { cx: (rect.x + rect.w / 2) / innerWidth, cy: (rect.y + rect.h / 2) / innerHeight, w: rect.w / innerWidth, h: rect.h / innerHeight }; frameCamera(); };
W.setPixel = m => { st.pxMode = m; try { localStorage.setItem('dt3d-pixel', m); } catch (e) { /* storage unavailable */ } resize(); };
W.pixel = () => st.pxMode;
function resize() {
  if (!W.ok) return;
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  const base = st.pxMode === 'crisp' ? 1 : st.pxMode === 'chunky' ? Math.max(3, Math.round(h / 300)) : Math.max(2, Math.round(h / 480));
  st.px = base;
  rt.setSize(Math.ceil(w / base), Math.ceil(h / base)); post.uniforms.res.value.set(Math.ceil(w / base), Math.ceil(h / base));
  post.uniforms.levels.value = st.pxMode === 'crisp' ? 64 : 26;
  post.uniforms.amount.value = st.pxMode === 'crisp' ? .5 : 1;
  frameCamera();
}
function frameCamera() {
  if (!camera) return;
  const w = innerWidth, h = innerHeight; camera.aspect = w / h;
  const vx = st.view.cx * w, vy = st.view.cy * h;
  camera.setViewOffset(w, h, w / 2 - vx, h / 2 - vy, w, h);
  camera.updateProjectionMatrix();
}
function placeCamera(dt) {
  const L = st.layout;
  if (st.mode === 'menu') {
    const a = st.t * .05, R = 21;
    camera.position.set(Math.sin(a) * R, 8.5 + Math.sin(st.t * .1) * 1.2, Math.cos(a) * R);
    camera.lookAt(0, 1, 0);
    camera.fov = 40;
  } else {
    // Look down at the near arc from outside the ring. The distance is whatever fits seven lanes across
    // the board region, and the depth from the enemy row to your row down it.
    const H = innerHeight, rw = Math.max(200, st.view.w * innerWidth), rh = Math.max(160, st.view.h * H), tv = Math.tan((36 * Math.PI / 180) / 2);
    const half = L.Ra * Math.sin(Math.min(3.5 * L.D, 1.05)) + L.aw * .7, deep = (L.Ra + L.ah / 2) - (L.Re - L.eh / 2) + 1.6;
    const pitch = 0.76, dh = half / (tv * rw / H), dv = (deep * Math.sin(pitch) * .62) / (tv * rh / H);
    const d = clamp(Math.max(dh, dv) * .92, 7, 40), tz = (L.Ra + L.Re) / 2 - .25;
    const sx = st.shake > 0 ? (Math.random() - .5) * st.shake * .3 : 0;
    camera.position.set(sx, Math.sin(pitch) * d, tz + Math.cos(pitch) * d);
    camera.lookAt(sx * .5, 0, tz);
    camera.fov = 36;
  }
  camera.updateProjectionMatrix();
}

// ---------- the frame loop ----------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; st.t += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (now >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  if (st.dirty) { st.dirty = false; if (st.G && st.ctx) W.sync(st.G, st.ctx); }
  // ring spin: drag, then glide, then settle on a target if one was asked for
  const before = st.ring.rotation.y;
  if (!st.drag) {
    if (Math.abs(st.vel) > .001) { st.rot = clampRot(st.rot + st.vel * dt); st.vel *= Math.exp(-dt * 3.2); if (Math.abs(st.vel) < .02) st.vel = 0; }
    else if (st.target != null) { st.rot = lerp(st.rot, st.target, 1 - Math.exp(-dt * 6)); if (Math.abs(st.rot - st.target) < .0005) { st.rot = st.target; st.target = null; } }
  }
  st.ring.rotation.y = st.mode === 'menu' ? st.t * .03 : st.rot;
  placeCamera(dt);
  st.shake = Math.max(0, st.shake - dt); st.hurt = Math.max(0, st.hurt - dt * 1.6); post.uniforms.hurt.value = st.hurt * .6; post.uniforms.time.value = st.t;
  // fires flicker
  for (const f of st.fires || []) {
    f.f += dt * 10; const fr = Math.floor(f.f) % 4; f.sp.material.map.offset.x = fr / 4;
    const fl = .85 + .15 * Math.sin(st.t * 13 + f.ph) * Math.sin(st.t * 7.3 + f.ph * 2);
    if (f.L) f.L.intensity = f.base * fl; if (f.gl) f.gl.material.opacity = .3 * fl;
  }
  for (const c of st.candles || []) c.material.opacity = .75 + .2 * Math.sin(st.t * 11 + c.id);
  if (st.heart && st.heart.g.visible) { st.heart.m.rotation.y += dt * .6; st.heart.g.position.y = 2.2 + Math.sin(st.t * 1.2) * .18; }
  if (st.foe && camera) {
    const f = st.foe; f.fr.rotation.y = Math.atan2(camera.position.x, camera.position.z);
    f.shake = Math.max(0, f.shake - dt); f.flash = Math.max(0, f.flash - dt * 2.2);
    f.fr.position.x = f.shake > 0 ? Math.sin(st.t * 70) * f.shake * .25 : 0;
    f.pic.material.emissive.setRGB(1, 1 - f.flash * .8, 1 - f.flash * .8); f.pic.material.emissiveIntensity = .35 + f.flash * .8;
    f.light.intensity = 18 + Math.sin(st.t * 9) * 3 + f.flash * 40;
  }
  stepUnits(dt);
  stepHighlights(dt);
  for (const a of st.arrows) a.tex.offset.x -= dt * 1.6;
  stepParticles(dt);
  if (st.mode === 'battle' && (Math.abs(before - st.ring.rotation.y) > 1e-5 || st.movedUnits)) positionSpaces();
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
function stepUnits(dt) {
  const L = st.layout; st.movedUnits = false;
  const all = [...st.units.values(), ...st.ghosts.values()];
  for (const v of all) {
    if (!v.tgt) continue;
    placeAt(v, v.tgt, dt, !v.cur);
    const S = v.state || {};
    const hoverK = st.hover === (v.side + '-' + v.lane);
    v.liftT = S.aim ? .5 : S.sel ? .32 : hoverK ? .18 : S.qsrc ? .14 : 0;
    const lb = v.lift; v.lift = lerp(v.lift, v.liftT, 1 - Math.exp(-dt * 12)); if (Math.abs(v.lift - lb) > .002) st.movedUnits = true;
    let ox = 0, oy = v.lift, oz = 0, tilt = 0, sc = 1;
    for (let i = v.anims.length - 1; i >= 0; i--) {
      const A = v.anims[i]; A.t += dt; const p = A.t / A.d; if (p < 0) { if (A.k === 'drop') { oy += 4; sc = 0; } continue; }
      if (p >= 1) { v.anims.splice(i, 1); continue; }
      if (A.k === 'lunge') {
        const f = p < .42 ? Math.pow(p / .42, 2) : 1 - ease((p - .42) / .58);
        const tx = Math.sin(A.to.a) * A.to.r - v.g.position.x, tz = Math.cos(A.to.a) * A.to.r - v.g.position.z;
        const reach = .62;
        const lx = tx * reach * f, lz = tz * reach * f;
        v.worldOff = [lx, lz]; oy += Math.sin(p * Math.PI) * .45; tilt = (v.side === 'a' ? 1 : -1) * Math.sin(p * Math.PI) * .25;
      } else if (A.k === 'hit') { ox += Math.sin(A.t * 60) * (1 - p) * .09; v.flash = Math.max(v.flash, 1 - p); }
      else if (A.k === 'drop') { const q = ease(p); oy += (1 - q) * 4; sc = .6 + .4 * q; tilt = (1 - q) * .4; }
    }
    if (v.worldOff && !v.anims.some(A => A.k === 'lunge')) v.worldOff = null;
    if (v.worldOff) { v.g.position.x += v.worldOff[0]; v.g.position.z += v.worldOff[1]; st.movedUnits = true; }
    v.top.position.y = .052 + oy; v.body.position.y = .05 + oy; v.top.position.x = ox; v.body.position.x = ox;
    v.top.rotation.x = tilt; v.body.rotation.x = tilt; v.top.scale.setScalar(sc); v.body.scale.setScalar(sc);
    v.liftNow = oy;
    if (v.anims.length) st.movedUnits = true;
    // glow: gold when chosen, green when it can still act, amber pulse at the front of the Queue, red when it falls
    v.flash = Math.max(0, v.flash - dt * 2.5);
    let gc = null, ga = 0;
    const pulse = .6 + .4 * Math.sin(st.t * 5);
    if (S.sel || S.aim) { gc = '#ffd36a'; ga = .95; }
    else if (S.qsrc || S.qtgt) { gc = '#ffb040'; ga = .55 + .4 * pulse; }
    else if (S.falls) { gc = '#ff3a2a'; ga = .45 + .35 * pulse; }
    else if (S.ghost) { gc = '#ff4a30'; ga = .3 + .25 * pulse; }
    else if (S.can) { gc = '#7dffa8'; ga = .55; }
    else if (S.tg) { gc = '#ff6a4a'; ga = .3; }
    if (hoverK && !ga) { gc = '#fff0c0'; ga = .35; }
    if (gc) v.glowCol.set(gc); v.glowA = lerp(v.glowA, ga, 1 - Math.exp(-dt * 10));
    v.glow.material.color.copy(v.glowCol); v.glow.material.opacity = v.glowA; v.glow.position.y = .02 + oy * .2; v.glow.visible = v.glowA > .01;
    if (S.ghost) v.mat.opacity = .5 + .18 * pulse; else v.mat.opacity = 1;
    v.mat.emissive.setRGB(1, 1 - v.flash * .85, 1 - v.flash * .85); v.mat.emissiveIntensity = .5 + v.flash * .9;
  }
  for (let i = st.dying.length - 1; i >= 0; i--) {
    const v = st.dying[i]; v.die += dt / .7; const p = v.die;
    if (p >= 1) { st.ring.remove(v.g); v.dispose(); st.dying.splice(i, 1); continue; }
    v.top.position.y = .05 + p * .6; v.body.position.y = v.top.position.y - .002; v.top.rotation.z = p * .5; v.body.rotation.z = p * .5;
    v.mat.opacity = 1 - p; v.mat.emissive.setRGB(1, .5, .3); v.mat.emissiveIntensity = .3 + p * 1.5; v.glow.visible = false;
    if (Math.random() < .5) { const a = toWorld(v.g.position); emit(a.x, v.top.position.y, a.z, 1, { color: '#ffa060', up: 1, speed: .5, life: .6, size: .06, grav: -.5 }); }
  }
}
function stepHighlights(dt) {
  const B = st.B, pulse = .7 + .3 * Math.sin(st.t * 4);
  for (const h of st.hl) {
    let a = 0, col = '#ffffff';
    const sp = B && B.sp[h.side + '-' + h.l];
    if (sp) {
      const c = ' ' + sp.cls + ' ', drop = sp.el.classList.contains('dropover');
      if (c.includes(' t-atk ')) { col = '#ff4a34'; a = .75; } else if (c.includes(' t-move ')) { col = '#4aa8ff'; a = .75; } else if (c.includes(' t-play ')) { col = '#ffd060'; a = .7; } else if (c.includes(' t-spell ')) { col = '#9a7aff'; a = .75; }
      else if (c.includes(' qtgt ')) { col = '#ffb040'; a = .6; }
      if (a) a *= pulse; if (drop) a = 1.25;
      if (!a && st.hover === h.side + '-' + h.l) { col = '#fff2c8'; a = .18; }
      if (!a && c.includes(' mine ') && !sp.uid) { col = '#d0b080'; a = .06; }
    }
    h.cur = lerp(h.cur, a, 1 - Math.exp(-dt * 12)); h.col.set(col);
    h.m.material.opacity = h.cur; h.m.material.color.copy(h.col); h.m.visible = h.cur > .01;
  }
}
// The pointer over a space lifts its card a little.
document.addEventListener('pointerover', e => { const sp = e.target.closest && e.target.closest('.board .sp'); st.hover = sp ? sp.dataset.sp : null; });
if (document.fonts) document.fonts.ready.then(() => { st.key = ''; for (const v of st.units.values()) v.key = ''; st.dirty = true; if (st.mode === 'menu') { st.mode = ''; W.mode('menu'); } });
W.state = st;
if (W.ok) build();
