// The Dragon Tower in 3D: the tower room, the ring table and everything on it.
// The game itself stays in the engine and the interface script. This module draws the table and the cards
// on it, and keeps one invisible box over every space of the board, so pointing, dragging and the hover
// cards work through the same page elements as before.
import * as THREE from './vendor/three.min.js';
import { buildTower } from './tower.js';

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
// x.__rs is the scale a canvas is painted at (card faces are painted at RS times their size).
function pixText(x, str, cx, cy, { font = '8px Silkscreen', color = '#f3e4c0', out = '#0b0806', maxW = 999, align = 'center' } = {}) {
  const R = x.__rs || 1, TW = 256 * R, TH = 32 * R;
  if (tc.width !== TW || tc.height !== TH) { tc.width = TW; tc.height = TH; tx.imageSmoothingEnabled = false; }
  tx.clearRect(0, 0, TW, TH); tx.font = font.replace(/(\d+(?:\.\d+)?)px/, (m, n) => n * R + 'px'); tx.textBaseline = 'middle'; tx.fillStyle = '#fff';
  let s = str; while (s.length > 2 && tx.measureText(s).width > maxW * R) s = s.slice(0, -2) + '…';
  const wR = Math.ceil(tx.measureText(s).width), pad = 2 * R; tx.fillText(s, pad, 16 * R);
  const cw = Math.min(TW, wR + 2 * pad), img = tx.getImageData(0, 0, cw, TH), d = img.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
  tx.putImageData(img, 0, 0);
  const w = wR / R, ow = cw / R;
  const ox = Math.round((align === 'center' ? cx - w / 2 - 2 : align === 'right' ? cx - w - 2 : cx - 2) * R) / R, oy = Math.round((cy - 16) * R) / R;
  // tint: draw the mask, then colour it in place
  const [mc, mx] = mkCanvas(cw, TH); mx.drawImage(tc, 0, 0); mx.globalCompositeOperation = 'source-in';
  const o1 = R > 1 ? .75 : 1;
  if (out) { mx.fillStyle = out; mx.fillRect(0, 0, cw, TH); for (const [a, b] of [[-o1, 0], [o1, 0], [0, -o1], [0, o1]]) x.drawImage(mc, ox + a, oy + b, ow, 32); mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, cw, TH); mx.drawImage(tc, 0, 0); mx.globalCompositeOperation = 'source-in'; }
  mx.fillStyle = color; mx.fillRect(0, 0, cw, TH); x.drawImage(mc, ox, oy, ow, 32);
  return w;
}
// A canvas painted at RS times the given size: draw on it in the given units.
const RS = 4;
function hiCanvas(w, h, k = RS) { const [c, x] = mkCanvas(w * k, h * k); x.__rs = k; x.setTransform(k, 0, 0, k, 0, 0); x.imageSmoothingEnabled = false; return [c, x]; }
function hiClear(c, x) { const k = x.__rs || 1; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, 0, 0); }
// Things drawn at the screen's full resolution, over the pixel-filtered room: cards, tokens, arrows, pings.
const CRISP = 1;
const crisp = o => { o.traverse(m => m.layers.set(CRISP)); return o; };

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

// Run fn once the card's picture can be drawn (loaded and decoded).
function whenArt(id, fn) {
  artImg(id); const im = IMG[id]; if (!im) return;
  const go = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(fn);
  if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true });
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
  // a ">" chevron: the arrow's texture runs from the attacker (u = 0) to its target, so it points along the path
  for (let y = 0; y < 16; y++) { const d = Math.abs(y - 7.5); x.fillRect(11 - Math.round(d * .7), y, 5, 1); }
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
// Enemy cards and their spaces are wedges: the edge toward the centre is this much as wide as the outer edge.
const WEDGE = 0.6;
// how far in an enemy card's side edges come at height y (0 = top, toward the centre)
const wcut = y => (1 - WEDGE) * CTW / 2 * (1 - y / CTH);
function trap(x, inset) { x.beginPath(); x.moveTo(inset + wcut(inset), inset); x.lineTo(CTW - inset - wcut(inset), inset); x.lineTo(CTW - inset - wcut(CTH - inset), CTH - inset); x.lineTo(inset + wcut(CTH - inset), CTH - inset); x.closePath(); }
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
// An enemy card that is coming but not here yet: a hollow, dashed outline with the art as a grey silhouette,
// hollow stat numbers and a big INCOMING tag, so it can never be mistaken for a unit on the table.
function drawGhost(x, o) {
  const d = CARDS()[o.id] || {}, wedge = WEDGE < 1, path = i => { if (wedge) trap(x, i); else { x.beginPath(); x.rect(i, i, CTW - 2 * i, CTH - 2 * i); } };
  path(2); x.fillStyle = 'rgba(40,6,4,.55)'; x.fill();
  x.save(); path(6); x.clip(); x.globalAlpha = .55; x.filter = 'grayscale(1) contrast(1.2) brightness(1.15)'; drawArt(x, o.id, 6, 18, CTW - 12, 60); x.filter = 'none'; x.globalAlpha = 1;
  x.fillStyle = 'rgba(255,80,50,.22)'; x.fillRect(0, 0, CTW, CTH); x.restore();
  // The keywords it will have, as plates over the grey picture (more than 3 fold into '+N MORE'), and a mark when it has rules text
  {
    const ks = (o.kw || []).map(k => (k === 'CantAttack' ? 'CAN\'T ATTACK' : k.toUpperCase())), show = ks.length > 3 ? [...ks.slice(0, 2), '+' + (ks.length - 2) + ' MORE'] : ks;
    let y = show.length === 3 ? 20 : show.length === 2 ? 26 : 32;
    for (const k of show) {
      x.fillStyle = '#0b0806'; x.fillRect(10, y, CTW - 20, 16); x.fillStyle = '#4a1a10'; x.fillRect(11, y + 1, CTW - 22, 14); x.fillStyle = '#7a3420'; x.fillRect(11, y + 1, CTW - 22, 1);
      pixText(x, k, CTW / 2, y + 8, { font: '8px Silkscreen', color: '#ffe2b0', maxW: CTW - 26 }); y += 18;
    }
    if (o.tx) pixText(x, show.length ? '+ ABILITY' : 'HAS AN ABILITY', CTW / 2, show.length === 3 ? 75 : y + 5, { font: '8px Tiny5', color: '#ffd27a', maxW: CTW - 20 });
  }
  x.save(); x.setLineDash([7, 5]); x.lineWidth = 3; x.strokeStyle = '#ff7a50'; path(3); x.stroke(); x.restore();
  // INCOMING plate, with Fast or Slow under it
  x.fillStyle = '#0b0806'; x.fillRect(10, 80, CTW - 20, 26); x.fillStyle = '#8a1a10'; x.fillRect(11, 81, CTW - 22, 24);
  pixText(x, 'INCOMING', CTW / 2, 88, { font: '8px Silkscreen', color: '#fff0e0', maxW: CTW - 26 });
  pixText(x, o.ghost === 'FAST' ? 'FAST' : 'SLOW', CTW / 2, 99, { font: '8px Tiny5', color: '#ffc0a0', maxW: CTW - 26 });
  pixText(x, (d.name || '').toUpperCase(), CTW / 2, 10, { font: '8px Tiny5', color: '#ffd8c8', maxW: CTW - 20 });
  // hollow stats: an outline only, nothing solid
  if (o.atk != null) for (const [cx, v] of [[18, o.atk], [CTW - 18, o.rem]]) {
    x.save(); x.setLineDash([3, 2]); x.lineWidth = 2; x.strokeStyle = '#ff9a7a'; x.strokeRect(cx - 10, CTH - 32, 20, 20); x.restore();
    bigDigits(x, String(v), cx, CTH - 22, 2, 'rgba(0,0,0,0)', '#ffb8a0');
  }
}
function drawFace(x, o) {
  if (o.ghost) { drawGhost(x, o); return; }
  const d = CARDS()[o.id] || {}, en = o.side === 'e', col = en ? '#7a2a22' : o.fc || FACE[d.fac] || '#a88848';
  if (en && WEDGE < 1) {
    // a wedge: the side edges lean in toward the top, and everything on the face stays inside them
    trap(x, 0); x.fillStyle = '#0b0806'; x.fill(); trap(x, 1); x.fillStyle = shade(col, -.18); x.fill(); trap(x, 2); x.fillStyle = col; x.fill();
    x.save(); trap(x, 2.5); x.clip(); x.fillStyle = shade(col, .14); x.fillRect(0, 2, CTW, 1); x.restore();
    x.save(); trap(x, 3); x.clip(); drawFaceIn(x, o, d, en, col); x.restore(); return;
  }
  metalBorder(x, CTW, CTH, col);
  drawFaceIn(x, o, d, en, col);
}
function drawFaceIn(x, o, d, en, col) {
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
  if (o.pips) { const n = o.pips.n, w = n * 8; for (let i = 0; i < n; i++) { const px = CTW / 2 - w / 2 + i * 8 + 1; x.fillStyle = '#0b0806'; x.fillRect(px - 1, CTH - 15, 8, 8); x.fillStyle = i < o.pips.on ? (o.pips.idle ? '#8a8070' : '#7fe39a') : '#3a3228'; x.fillRect(px, CTH - 14, 6, 6); } }
  if (o.fresh) pixText(x, 'NEW', CTW / 2, CTH - 42, { font: '8px Tiny5', color: '#b9a98c' });
  if (o.ghost) { x.fillStyle = 'rgba(120,10,10,.35)'; x.fillRect(4, 4, CTW - 8, CTH - 8); pixText(x, o.ghost, CTW / 2, 34, { font: '8px Silkscreen', color: '#ffd0c0', out: '#3a0806' }); pixText(x, 'ENTERS HERE', CTW / 2, 46, { font: '8px Tiny5', color: '#ffc0b0', out: '#3a0806' }); }
  if (o.tg) { x.fillStyle = '#0b0806'; x.fillRect(3, 3, CTW - 6, 13); x.fillStyle = '#7a3a10'; x.fillRect(4, 4, CTW - 8, 11); pixText(x, 'TARGETED', CTW / 2, 9.5, { font: '8px Tiny5', color: '#ffd8a0', maxW: CTW - 12 }); }
  if (o.falls) { x.fillStyle = '#0b0806'; x.fillRect(3, 46, CTW - 6, 14); x.fillStyle = '#8a1a10'; x.fillRect(4, 47, CTW - 8, 12); pixText(x, 'FALLS THIS ROUND', CTW / 2, 53, { font: '8px Tiny5', color: '#fff0e0', maxW: CTW - 12 }); }
  if (o.hit) { x.fillStyle = '#0b0806'; x.fillRect(CTW - 34, 18, 30, 18); x.fillStyle = '#c83a2a'; x.fillRect(CTW - 33, 19, 28, 16); bigDigits(x, '-' + o.hit, CTW - 19, 27.5, 2, '#fff6e0'); }
}
function cardTex(o) {
  const [c, x] = hiCanvas(CTW, CTH); drawFace(x, o);
  const t = texOf(c); t.anisotropy = 8; t.userData = { c, x, o }; return t;
}
function enchTex(id, foe) {
  const [c, x] = hiCanvas(40, 40);
  x.fillStyle = '#0b0806'; x.beginPath(); x.moveTo(20, 0); x.lineTo(40, 20); x.lineTo(20, 40); x.lineTo(0, 20); x.fill();
  x.fillStyle = foe ? '#9a3a2a' : '#c9a24e'; x.beginPath(); x.moveTo(20, 2); x.lineTo(38, 20); x.lineTo(20, 38); x.lineTo(2, 20); x.fill();
  const paint = () => { x.save(); x.beginPath(); x.moveTo(20, 5); x.lineTo(35, 20); x.lineTo(20, 35); x.lineTo(5, 20); x.clip(); drawArt(x, id, 5, 5, 30, 30); x.restore(); };
  paint(); const t = texOf(c);
  // the picture may still be loading: paint it again once it can be drawn
  whenArt(id, () => { paint(); t.needsUpdate = true; st.dirty = true; });
  return t;
}

// ---------- the post filter: posterise with an ordered dither, grade toward moonlight and firelight ----------
const POST_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const POST_FS = `
precision highp float;
uniform sampler2D tDiffuse; uniform vec2 res; uniform float levels; uniform float amount; uniform float hurt; uniform float time;
uniform sampler2D tScen; uniform vec2 resS; uniform float levelsS; uniform float amountS;
varying vec2 vUv;
float bayer(vec2 p){ int x = int(mod(p.x,4.0)); int y = int(mod(p.y,4.0)); int i = x + y*4;
  float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  for (int k=0;k<16;k++) if (k==i) return m[k]/16.0; return 0.0; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
void main(){
  vec2 px = floor(vUv*res); vec4 m = texture2D(tDiffuse, (px+0.5)/res);
  vec3 c = m.rgb; float lv = levels, am = amount;
  // alpha -1: no model was drawn here, so the scenery shows, on its own grid and with its own colour steps
  if (m.a < -0.99) { px = floor(vUv*resS); c = texture2D(tScen, (px+0.5)/resS).rgb; lv = levelsS; am = amountS; }
  c = aces(c*1.15);
  c = pow(c, vec3(1.0/2.2));
  float l = dot(c, vec3(.299,.587,.114));
  c = mix(c, c*vec3(.82,.92,1.18), (1.0-smoothstep(.0,.4,l))*.55);
  c = mix(c, c*vec3(1.08,1.0,.86), smoothstep(.45,1.,l)*.5);
  vec2 q = vUv-.5; float v = 1.0 - dot(q,q)*1.25; c *= mix(1.0, v, .85);
  c = mix(c, c*vec3(1.25,.55,.5), hurt*(.4+.6*length(q)*1.6));
  float d = bayer(px) - .5;
  vec3 p = floor(c*lv + d*am + .5)/lv;
  gl_FragColor = vec4(p, 1.0);
}`;

// The scenery, drawn at its own resolution, copied into the models' target with its depth; alpha -1 marks it as scenery.
const BLIT_FS = `
precision highp float;
uniform sampler2D tS; uniform sampler2D tD; varying vec2 vUv;
void main(){ gl_FragColor = vec4(texture2D(tS, vUv).rgb, -1.0); gl_FragDepth = texture2D(tD, vUv).r; }`;

// ---------- the module ----------
const W = window.World3D = { ok: false };
let renderer, scene, camera, rt, rtS, post, postScene, postCam, blitScene;
const SCENERY = 2; // the layer tower.js puts its scenery on
const canvasEl = document.getElementById('world');
try {
  renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  W.ok = true;
} catch (e) { W.ok = false; }

const st = {
  px: 2, mode: '', t: 0, rot: 0, vel: 0, target: null, drag: null, hover: null,
  layout: null, G: null, key: '', units: new Map(), dying: [], ghosts: new Map(), ench: new Map(), decals: new Map(), pings: [], hl: [], arrows: [], spaceEls: [], foeId: null, hurt: 0, zoom: 1, zoomT: 1,
  view: { cx: 0.5, cy: 0.5, w: 1, h: 1 }, shake: 0, pending: [],
};
// Outdoors (a Full run): the Dragon Tower of tower.js, scaled so its walls fill the ring's middle, standing still while the board turns.
const OUT = { on: false, T: null, sc: null, disp: null, goal: null, rise: null, asc: 0, s: 0, sKey: '', time: -1, fadeK: 1, ptr: null, pull: 0 };
addEventListener('pointermove', e => { OUT.ptr = { x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 }; }, { passive: true });
document.addEventListener('pointerleave', () => { OUT.ptr = null; });
// Two picture settings, each 'pixel', 'chunky' or 'crisp' (Fine): models (the tower, the gatehouse, the board, the room) and scenery
// (sky, land, sea, clouds).
const PXDEF = { models: 'crisp', scenery: 'chunky' };
st.pxM = PXDEF.models; st.pxS = PXDEF.scenery;
try { st.pxM = localStorage.getItem('dt3d-models') || st.pxM; st.pxS = localStorage.getItem('dt3d-scenery') || st.pxS; } catch (e) { /* storage unavailable */ }

function build() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color('#07060c');
  scene.fog = st.roomFog = new THREE.FogExp2('#0b0a14', 0.028); st.roomBg = scene.background;
  camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
  rtS = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(16, 16) });
  post = new THREE.ShaderMaterial({ vertexShader: POST_VS, fragmentShader: POST_FS, depthTest: false, depthWrite: false,
    uniforms: { tDiffuse: { value: rt.texture }, res: { value: new THREE.Vector2(16, 16) }, levels: { value: 28 }, amount: { value: 1 }, hurt: { value: 0 }, time: { value: 0 },
      tScen: { value: rtS.texture }, resS: { value: new THREE.Vector2(16, 16) }, levelsS: { value: 28 }, amountS: { value: 1 } } });
  blitScene = new THREE.Scene();
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: POST_VS, fragmentShader: BLIT_FS, depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, blending: THREE.NoBlending,
    uniforms: { tS: { value: rtS.texture }, tD: { value: rtS.depthTexture } } })); m.frustumCulled = false; blitScene.add(m); }
  postScene = new THREE.Scene(); postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));

  // light: cold moonlight through the windows, warm braziers, a chandelier over the table
  const hemi = new THREE.HemisphereLight('#3a4a7a', '#1a1010', 0.55); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#8fa6ff', 1.1); moon.position.set(-14, 22, -8); scene.add(moon);
  const chand = new THREE.SpotLight('#ffcf8a', 260, 40, 0.62, 0.55, 1.4); chand.position.set(0, 16, 0); chand.target.position.set(0, 0, 0);
  chand.castShadow = true; chand.shadow.mapSize.set(1024, 1024); chand.shadow.bias = -0.0004; chand.shadow.camera.near = 6; chand.shadow.camera.far = 30;
  scene.add(chand, chand.target); st.chand = chand;
  const fill = new THREE.PointLight('#ffb070', 28, 26, 1.3); fill.position.set(0, 6, 12); scene.add(fill); st.fill = fill;
  st.indoor = [hemi, moon, chand, fill]; // the room's own lights, put out when a Full run takes the table outdoors

  st.tex = {
    floor: texOf(stoneTex(7, ['#2a2830', '#302d37', '#36323d', '#2c2a33', '#3b3743'], [20, 18, 24, 22, 20, 24], 18, 26, true), [9, 9]),
    wall: texOf(stoneTex(9, ['#35302e', '#3c3633', '#2f2a28', '#433c37'], [16, 16, 16, 16, 16, 16, 16, 16], 26, 14, false), [14, 3]),
    wood: texOf(woodTex(4, '#4a2e1b'), [12, 1]),
    darkwood: texOf(woodTex(8, '#2c1c12'), [3, 3]),
    fire: fireSheet(), glow: glowTex(64, .9), shaft: shaftTex(), frame: frameTex(), chev: chevronTex(),
  };
  room();
  st.ring = new THREE.Group(); scene.add(st.ring);
  st.chand.shadow.camera.layers.enableAll();
  st.boardGrp = new THREE.Group(); st.ring.add(st.boardGrp);
  particles();
  layoutFor(null);
  resize(); addEventListener('resize', resize);
  W.mode('menu');
  allLights();
  requestAnimationFrame(frame);
}

// ---------- the room ----------
function room() {
  const T = st.tex, RG = st.roomGrp = new THREE.Group(); scene.add(RG);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshLambertMaterial({ map: T.floor }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3.4; floor.receiveShadow = true; RG.add(floor);
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 30, 48, 1, true), new THREE.MeshLambertMaterial({ map: T.wall, side: THREE.BackSide }));
  walls.position.y = 11.6; RG.add(walls);
  // a ring of pillars and arched windows full of night sky
  const pil = new THREE.MeshLambertMaterial({ map: texOf(stoneTex(21, ['#3a3431', '#423b37', '#332e2b'], [16, 16, 16, 16, 16, 16, 16, 16], 30, 10, false), [1, 4]) });
  const skyA = new THREE.MeshBasicMaterial({ map: texOf(skyTex(true)), transparent: true, alphaTest: .5, fog: false });
  const skyB = new THREE.MeshBasicMaterial({ map: texOf(skyTex(false)), transparent: true, alphaTest: .5, fog: false });
  const shaftM = new THREE.MeshBasicMaterial({ map: T.shaft, color: '#6f86d8', transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI2 + PI2 / 24;
    const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 30, 2.2), pil); p.position.set(Math.sin(a) * 23, 11.6, Math.cos(a) * 23); p.rotation.y = a; RG.add(p);
    const wa = a + PI2 / 24;
    const win = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 8.4), i % 4 === 1 ? skyA : skyB);
    win.position.set(Math.sin(wa) * 23.8, 7.5, Math.cos(wa) * 23.8); win.lookAt(0, 7.5, 0); RG.add(win);
    if (i % 3 === 0) {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(5, 22), shaftM);
      sh.position.set(Math.sin(wa) * 17, 2, Math.cos(wa) * 17); sh.lookAt(Math.sin(wa) * 30, 18, Math.cos(wa) * 30); sh.rotateX(-0.1); RG.add(sh);
    }
  }
  // banners of the five factions between the windows, behind the foe
  ['D', 'A', 'I', 'L', 'W'].forEach((f, k) => {
    const a = Math.PI + (k - 2) * 0.42, b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.8), new THREE.MeshLambertMaterial({ map: bannerTex(f), transparent: true, alphaTest: .5, side: THREE.DoubleSide }));
    b.position.set(Math.sin(a) * 22.6, 13, Math.cos(a) * 22.6); b.lookAt(0, 13, 0); RG.add(b);
  });
  // a stone plinth under the table
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.4, 3.4, 32), new THREE.MeshLambertMaterial({ map: texOf(stoneTex(13, ['#2e2a2a', '#353030', '#29252a'], [16, 16, 16, 16, 16, 16, 16, 16], 22, 16, true), [6, 1]) }));
  base.position.y = -1.75; RG.add(base);
  // braziers around the room: bowls of fire with flickering light
  st.fires = [];
  const bowlM = new THREE.MeshLambertMaterial({ color: '#4a3a2a' });
  const fireAt = (x, y, z, s, light) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.fire.clone(), color: '#ffffff', blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sp.material.map.repeat.set(1 / 4, 1); sp.material.map.needsUpdate = true;
    sp.scale.set(s * .7, s * 1.4, 1); sp.position.set(x, y + s * .6, z); RG.add(sp);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.glow, color: '#ff8a3a', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .35, fog: false }));
    gl.scale.set(s * 4, s * 4, 1); gl.position.set(x, y + s * .5, z); RG.add(gl);
    let L = null; if (light) { L = new THREE.PointLight('#ff8a3a', light, 16, 1.5); L.position.set(x, y + s, z); RG.add(L); }
    st.fires.push({ sp, gl, L, base: light, ph: Math.random() * 10, f: Math.random() * 4 });
  };
  for (const a of [Math.PI - 0.62, Math.PI + 0.62, 0.95, -0.95]) {
    const r = a > 2 ? 13 : 15, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, 3.4, 8), bowlM); stand.position.set(x, -1.7, z); RG.add(stand);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.9, .45, .6, 10), bowlM); bowl.position.set(x, .2, z); RG.add(bowl);
    fireAt(x, .4, z, 1.5, 34);
  }
  st.fireAt = fireAt;
  // a chandelier ring of candles over the table
  const ch = new THREE.Group(); ch.position.y = 12.5; RG.add(ch);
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
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; crisp(pts); scene.add(pts); st.ptsM = m;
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
      T.alpha[i] = OUT.on ? 0 : tw * .5;
    } else if (p.life > 0) {
      p.life -= dt; p.vy -= (p.grav || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .97; p.vz *= .97;
      T.alpha[i] = Math.max(0, p.life / p.max);
    } else { T.alpha[i] = 0; p.y = -99; }
    T.pos[i * 3] = p.x; T.pos[i * 3 + 1] = p.y; T.pos[i * 3 + 2] = p.z;
    T.col[i * 3] = p.r; T.col[i * 3 + 1] = p.g; T.col[i * 3 + 2] = p.b; T.size[i] = p.s;
  }
  // embers from the braziers
  for (const f of st.fires || []) if (!(OUT.on && !f.local) && Math.random() < dt * 5) emit(f.sp.position.x, f.sp.position.y + .4, f.sp.position.z, 1, { color: '#ff9a3a', up: 1.4, speed: .25, life: 2.2, size: .07, grav: -.15 });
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
  const slot = (rr, a, w, h, fill, t = 1) => {
    x.save(); x.translate(...P(rr, a)); x.rotate(-a);
    const W2 = w * k, H2 = h * k;
    if (t < 1) { // a wedge-shaped space: narrow toward the centre (up the canvas here is toward the rim)
      const tz = (iw, ih) => { x.beginPath(); x.moveTo(-iw / 2, ih / 2); x.lineTo(iw / 2, ih / 2); x.lineTo(iw * t / 2, -ih / 2); x.lineTo(-iw * t / 2, -ih / 2); x.closePath(); };
      tz(W2, H2); x.fillStyle = 'rgba(0,0,0,.45)'; x.fill(); tz(W2 - 6, H2 - 6); x.fillStyle = fill; x.fill(); tz(W2 - 2, H2 - 2); x.strokeStyle = 'rgba(255,210,140,.22)'; x.lineWidth = 2; x.stroke();
      x.fillStyle = 'rgba(255,220,160,.14)'; x.fillRect(-W2 / 2 + 3, H2 / 2 - 5, W2 - 6, 2); x.restore(); return;
    }
    x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(-W2 / 2, -H2 / 2, W2, H2);
    x.fillStyle = fill; x.fillRect(-W2 / 2 + 3, -H2 / 2 + 3, W2 - 6, H2 - 6);
    x.strokeStyle = 'rgba(255,210,140,.22)'; x.lineWidth = 2; x.strokeRect(-W2 / 2 + 1, -H2 / 2 + 1, W2 - 2, H2 - 2);
    x.fillStyle = 'rgba(255,220,160,.14)'; x.fillRect(-W2 / 2 + 3, H2 / 2 - 5, W2 - 6, 2);
    x.restore();
  };
  // Shared lanes: a thin gold inlay set into the wood, following the lane's wedge (narrow toward the
  // centre, wide toward the rim), with a faint gold wash between the card spaces, never over them.
  const goldLane = (a) => {
    const r0 = L.Re - L.eh / 2 - .1, r1 = L.Ra + L.ah / 2 + .12, inset = .07, n = 20;
    const edge = (rr, side) => a + side * (L.D / 2 - inset / rr);
    const wedge = (grow = 0) => {
      const q0 = r0 - grow, q1 = r1 + grow, g = grow / ((q0 + q1) / 2);
      x.moveTo(...P(q0, edge(q0, -1) - g));
      for (let i = 1; i <= n; i++) { const t = i / n; x.lineTo(...P(q0, lerp(edge(q0, -1) - g, edge(q0, 1) + g, t))); }
      for (let i = 1; i <= n; i++) { const rr = lerp(q0, q1, i / n); x.lineTo(...P(rr, edge(rr, 1) + g)); }
      for (let i = 1; i <= n; i++) { const t = i / n; x.lineTo(...P(q1, lerp(edge(q1, 1) + g, edge(q1, -1) - g, t))); }
      for (let i = 1; i < n; i++) { const rr = lerp(q1, q0, i / n); x.lineTo(...P(rr, edge(rr, -1) - g)); }
      x.closePath();
    };
    const hole = (rr, w, h) => { x.save(); x.translate(...P(rr, a)); x.rotate(-a); x.rect(-w * k / 2, -h * k / 2, w * k, h * k); x.restore(); };
    // the wash: the wedge less the two card spaces
    x.save(); x.beginPath(); wedge(); hole(L.Ra, L.aw + .14, L.ah + .14); hole(L.Re, L.ew + .14, L.eh + .14);
    const gw = x.createRadialGradient(cx, cx, r0 * k, cx, cx, r1 * k); gw.addColorStop(0, 'rgba(214,164,70,.18)'); gw.addColorStop(1, 'rgba(236,190,96,.3)');
    x.fillStyle = gw; x.fill('evenodd'); x.restore();
    // The card spaces are wider than the wedge where the lane narrows, so the inlay stops short of them
    // and a fine gold edge runs round each space instead.
    const sp = [[L.Ra, L.aw + .1, L.ah + .1], [L.Re, L.ew + .1, L.eh + .1]], m = .1;
    x.save(); x.beginPath(); x.rect(0, 0, S, S); for (const [rr, w, h] of sp) hole(rr, w + m * 2, h + m * 2); x.clip('evenodd');
    // the inlay: a fine gold line, lit on one side and shaded on the other so it reads as raised
    x.save(); x.lineJoin = 'round';
    for (const [dx, dy, col, lw] of [[1.6, 1.6, 'rgba(30,14,2,.75)', 3.5], [0, 0, '#c29032', 3], [-.9, -.9, 'rgba(255,236,170,.85)', 1.2]]) {
      x.save(); x.translate(dx, dy); x.beginPath(); wedge(); x.strokeStyle = col; x.lineWidth = lw; x.stroke(); x.restore();
    }
    // a hairline echo just inside, and a small gold lozenge where the lane narrows
    x.beginPath(); wedge(-.06); x.strokeStyle = 'rgba(214,170,80,.35)'; x.lineWidth = 1; x.stroke();
    const [ux, uy] = P(r0 - .02, a); x.translate(ux, uy); x.rotate(-a); x.rotate(Math.PI / 4); x.fillStyle = 'rgba(30,14,2,.75)'; x.fillRect(-5, -5, 10, 10);
    x.fillStyle = '#d4a548'; x.fillRect(-3.5, -3.5, 7, 7); x.fillStyle = 'rgba(255,240,190,.9)'; x.fillRect(-3.5, -3.5, 7, 1.5);
    x.restore(); x.restore();
    // a fine gold edge round each card space, just outside it
    for (const [rr, w, h] of sp) for (const [dx, dy, col, lw] of [[1, 1, 'rgba(30,14,2,.7)', 2.5], [0, 0, '#b8862e', 1.6], [-.6, -.6, 'rgba(255,236,170,.7)', .8]]) {
      x.save(); x.translate(dx, dy); x.beginPath(); hole(rr, w + .1, h + .1); x.strokeStyle = col; x.lineWidth = lw; x.stroke(); x.restore();
    }
  };
  if (lanes) for (let l = 0; l < L.N; l++) if (lanes[l].owners.length > 1) goldLane(L.th(l));
  for (let l = 0; l < L.N; l++) {
    const a = L.th(l);
    slot(L.Ra, a, L.aw + .1, L.ah + .1, 'rgba(40,24,14,.55)');
    slot(L.Re, a, L.ew + .1, L.eh + .1, 'rgba(30,10,8,.6)', WEDGE);
    if (L.wrap || l < L.N - 1) { // divider: a groove with a brass stud at each end
      const b = a + L.D / 2; x.strokeStyle = 'rgba(14,8,4,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(...P(L.Re - L.eh / 2, b)); x.lineTo(...P(rimIn - .05, b)); x.stroke();
      for (const rr of [L.Re - L.eh / 2, (L.Re + L.Ra) / 2, rimIn - .05]) { const [u, v] = P(rr, b); x.fillStyle = '#d8b060'; x.fillRect(u - 3, v - 3, 6, 6); x.fillStyle = '#6a4818'; x.fillRect(u - 1, v + 1, 4, 2); }
    }
    x.save(); x.translate(...P((L.Re + L.eh / 2 + L.Ra - L.ah / 2) / 2, a)); x.rotate(-a);
    x.fillStyle = lanes && lanes[l].owners.length > 1 ? 'rgba(246,212,128,.9)' : 'rgba(255,214,140,.55)'; x.font = `${Math.round(.26 * k)}px "Jacquarda Bastarda 9", serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(l + 1), 0, 0); x.restore();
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
    const m = new THREE.Mesh(side === 'e' ? wedgePlane(w, h, L.ew, L.eh, WEDGE) : new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: st.tex.frame, color: '#fff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, p.a, 0); m.position.set(p.x, .015, p.z); m.renderOrder = 2; grp.add(m);
    st.hl.push({ side, l, m, cur: 0, col: new THREE.Color('#fff') });
  }
}
// The foe, painted on a standing frame in the middle of the ring.
function buildFoe(id) {
  if (st.foe) { st.foe.g.parent.remove(st.foe.g); st.foe = null; }
  st.fires = st.fires.filter(f => !f.local);
  // The foe stands on the table, so it turns with the ring; it faces this player's seat.
  const g = new THREE.Group(); st.ring.add(g);
  const L = st.layout;
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(L.Rin - .3, L.Rin - .1, .5, 40), new THREE.MeshLambertMaterial({ map: texOf(stoneTex(31, ['#2a2626', '#312c2c'], [16, 16, 16, 16, 16, 16, 16, 16], 20, 16, true), [4, 1]) }));
  dais.position.y = -.4; g.add(dais);
  // a rune disc on the dais, so its turning can be seen
  { const S2 = 256, [dc, dx] = mkCanvas(S2, S2), h = S2 / 2, r0 = rng(5);
    dx.fillStyle = '#1e1a1c'; dx.beginPath(); dx.arc(h, h, h, 0, PI2); dx.fill();
    for (const [rr, col, lw] of [[h - 6, '#b8893c', 4], [h - 30, '#6a4818', 2], [h * .42, '#b8893c', 3]]) { dx.strokeStyle = col; dx.lineWidth = lw; dx.beginPath(); dx.arc(h, h, rr, 0, PI2); dx.stroke(); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * PI2; dx.save(); dx.translate(h + Math.sin(a) * (h - 18), h + Math.cos(a) * (h - 18)); dx.rotate(-a); dx.fillStyle = 'rgba(255,170,90,.55)'; const gl = (r0() * 4096) | 0; for (let b = 0; b < 12; b++) if (gl & (1 << b)) dx.fillRect(((b % 3) - 1.5) * 3, ((b / 3 | 0) - 2) * 3, 2, 2); dx.restore(); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI2; dx.strokeStyle = 'rgba(184,137,60,.6)'; dx.lineWidth = 2; dx.beginPath(); dx.moveTo(h + Math.sin(a) * h * .42, h + Math.cos(a) * h * .42); dx.lineTo(h + Math.sin(a) * (h - 30), h + Math.cos(a) * (h - 30)); dx.stroke(); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(L.Rin - .32, 48), new THREE.MeshLambertMaterial({ map: texOf(dc) })); disc.rotation.x = -Math.PI / 2; disc.position.y = -.14; disc.receiveShadow = true; g.add(disc); }
  const fr = new THREE.Group(); g.add(fr);
  const [c, x] = hiCanvas(116, 92);
  const paint = () => {
    hiClear(c, x);
    x.fillStyle = '#0b0806'; x.fillRect(0, 0, 116, 92);
    x.fillStyle = '#5a1e16'; x.fillRect(2, 2, 112, 88); x.fillStyle = '#8a2e20'; x.fillRect(4, 4, 108, 84);
    x.fillStyle = '#c7963e'; x.fillRect(4, 4, 108, 2); x.fillRect(4, 86, 108, 2);
    const ok = drawArt(x, id, 8, 8, 100, 60);
    x.fillStyle = '#1a0806'; x.fillRect(8, 70, 100, 14);
    const d = CARDS()[id] || {};
    const name = (st.foeName || d.name || '').toUpperCase();
    pixText(x, name, 58, 77, { font: '8px Silkscreen', color: '#ffd9a8', maxW: 96 });
    return ok;
  };
  const tex = texOf(c);
  // paint again once the picture is in, and once it is decoded
  const again = () => { if (st.foe && st.foe.tex === tex) { paint(); tex.needsUpdate = true; } };
  paint(); whenArt(id, again);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4 * 92 / 116), new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35 }));
  pic.position.y = 1.55; fr.add(pic); crisp(pic);
  const post = new THREE.MeshLambertMaterial({ color: '#3a2a1c' });
  // the posts stand on the table (not through it), each with a little iron bowl of fire on top
  const iron = new THREE.MeshLambertMaterial({ color: '#2a2420' });
  for (const sx of [-1.55, 1.55]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.14, 3.0, .14), post); p.position.set(sx, 1.5, -.05); fr.add(p);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.2, .1, .16, 10), iron); bowl.position.set(sx, 3.06, -.05); fr.add(bowl); }
  // the back of the board: dark wood with a brass rim, seen when the ring is turned
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.44, 3.44 * 92 / 116 + .04, .07), [post, post, post, post, new THREE.MeshLambertMaterial({ color: '#1a120c' }), new THREE.MeshLambertMaterial({ map: st.tex.darkwood })]);
  back.position.set(0, 1.55, -.045); fr.add(back);
  st.foe = { g, fr, pic, tex, shake: 0, flash: 0 };
  fr.rotation.y = st.foeFace || 0;
  // the whole board is drawn sharp, so cards beyond it never paint over its posts
  fr.traverse(o => { if (o.isMesh) o.layers.set(CRISP); });
  // two red fires flanking the foe
  for (const sx of [-2.1, 2.1]) {
    const fi = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.fire.clone(), color: '#ff6a4a', blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    fi.material.map.repeat.set(1 / 4, 1); fi.material.map.needsUpdate = true; fi.scale.set(.36, .66, 1); fi.position.set(sx * 1.55 / 2.1, 3.42, -.05); fr.add(fi);
    st.fires.push({ sp: fi, gl: null, L: null, ph: Math.random() * 10, f: 0, local: true });
  }
  const red = new THREE.PointLight('#ff4a2a', 18, 9, 1.4); red.position.set(0, 1.6, .8); fr.add(red); st.foe.light = red;
  allLights();
}

// ---------- cards on the table ----------
const geoCache = {};
// A flat w×h plane whose sides lean in like those of a wedge card cw×ch (t: its narrow edge over its wide one),
// stretched rather than cut, so a glowing frame drawn on it follows the wedge. The narrow end is at +y.
function wedgePlane(w, h, cw, ch, t) {
  const g = new THREE.PlaneGeometry(w, h, 1, 8), ps = g.attributes.position;
  for (let i = 0; i < ps.count; i++) { const y = ps.getY(i), half = cw / 2 * (1 - (1 - t) * (y / ch + .5)) + (w - cw) / 2; ps.setX(i, Math.sign(ps.getX(i)) * half); }
  return g;
}
function cardGeo(w, h, t = 1) { const k = w.toFixed(3) + 'x' + h.toFixed(3) + 'x' + t; if (!geoCache[k] && t < 1) {
  const sh = new THREE.Shape([new THREE.Vector2(-w / 2, -h / 2), new THREE.Vector2(w / 2, -h / 2), new THREE.Vector2(w * t / 2, h / 2), new THREE.Vector2(-w * t / 2, h / 2)]);
  const g = new THREE.ShapeGeometry(sh), uv = g.attributes.uv, ps = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / w + .5, ps.getY(i) / h + .5);
  g.rotateX(-Math.PI / 2);
  const b = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false }); b.rotateX(-Math.PI / 2); b.translate(0, -.051, 0);
  geoCache[k] = [g, b];
} if (!geoCache[k]) { const g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); const b = new THREE.BoxGeometry(w, .05, h); b.translate(0, -.026, 0); geoCache[k] = [g, b]; } return geoCache[k]; }
const edgeM = new THREE.MeshLambertMaterial({ color: '#1a120c' });
class CardView {
  constructor(side, w, h) {
    this.g = new THREE.Group(); this.side = side;
    const [gt, gb] = cardGeo(w, h, side === 'e' ? WEDGE : 1);
    this.mat = new THREE.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: .5, transparent: true });
    this.top = new THREE.Mesh(gt, this.mat); this.top.position.y = .052; this.top.castShadow = true;
    this.body = new THREE.Mesh(gb, edgeM); this.body.position.y = .05; this.body.castShadow = true;
    this.glow = new THREE.Mesh(side === 'e' ? wedgePlane(w * 1.5, h * 1.38, w, h, WEDGE) : new THREE.PlaneGeometry(w * 1.5, h * 1.38), new THREE.MeshBasicMaterial({ map: st.tex.frame, color: '#fff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.glow.rotation.x = -Math.PI / 2; this.glow.position.y = .02; this.glow.renderOrder = 3;
    this.g.add(this.body, this.top, this.glow); crisp(this.top); crisp(this.body);
    this.cur = null; this.tgt = null; this.lift = 0; this.liftT = 0; this.anims = []; this.key = ''; this.flash = 0; this.flashCol = new THREE.Color('#ff4030'); this.glowCol = new THREE.Color('#fff'); this.glowA = 0; this.glowT = 0;
  }
  setFace(o) {
    const key = JSON.stringify(o); if (key === this.key && !this.pendingArt) return; this.key = key;
    if (!this.tex) { this.tex = cardTex(o); this.mat.map = this.tex; this.mat.emissiveMap = this.tex; this.mat.needsUpdate = true; }
    else { const U = this.tex.userData; U.o = o; hiClear(U.c, U.x); drawFace(U.x, o); this.tex.needsUpdate = true; }
    this.pendingArt = !artImg(o.id) && !!artSrc(o.id); if (this.pendingArt) waiting.add(() => { this.key = ''; st.dirty = true; });
    // A picture can report itself loaded before it can be drawn: paint the face once more when it is decoded.
    if (this.artOk !== o.id) { this.artOk = o.id; whenArt(o.id, () => { if (this.tex) { const U = this.tex.userData; hiClear(U.c, U.x); drawFace(U.x, U.o); this.tex.needsUpdate = true; } }); }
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
    const ht = el.querySelector('.hit'), hit = ht ? Math.abs(parseInt(ht.textContent.replace(/[^0-9]/g, ''), 10)) || 0 : 0;
    out.sp[k] = { el, cls: el.className, side: el.dataset.side, lane: +el.dataset.lane, uid: u ? u.dataset.uid : null, ucls: u ? u.className : '', ghost: gh ? +gh.dataset.h.split(':')[1] : null, gcls: gh ? gh.className : '', hit };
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
    for (const v of st.decals.values()) st.ring.remove(v.m); st.decals.clear();
    st.snapRot = true;
  }
  st.G = G;
  if (o.focus && o.focus.length) { const L0 = st.layout; st.foeFace = L0.wrap ? L0.th(o.focus[0]) + ((o.focus.length - 1) / 2) * L0.D : 0; }
  if (o.foe && (o.foe !== st.foeId || !st.foe)) { st.foeId = o.foe; st.foeName = o.foeName; buildFoe(o.foe); }
  if (!o.foe && st.foe) dropFoe(); // a Full run shows its foe only in the panel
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
    // Pips only for units that could ever act; lit green only in the Main Phase when there's a legal move or attack.
    if (side === 'a' && !fresh && !E.neverMobs(G, uid)) { const mx = E.maxMob(G, uid), left = c.st && c.st.stun ? 0 : Math.max(0, mx - c.mob); face.pips = { n: mx, on: left, idle: !(G.phase === 'main' && E.hasMobChoice(G, uid)) }; }
    const sp = B.sp[side + '-' + l] || {}, uc = ' ' + (sp.ucls || '') + ' ';
    if (uc.includes(' falls ')) face.falls = 1; if (uc.includes(' tg ')) face.tg = 1; if (sp.hit) face.hit = sp.hit;
    v.setFace(face);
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
    const tx = !!(d.text || ['onPlay', 'ambush', 'act', 'slay', 'onAttack', 'breach', 'onEnter', 'onDie', 'onDeath', 'startRound', 'endMain', 'endRound', 'aura', 'spaceAura'].some(h => d[h] && d[h].text));
    v.setFace({ id: d.id || G.c[I.uid].id, side: 'e', kw: d.kw || [], atk: d.atk, rem: d.def, ghost: d.speed === 'fast' ? 'FAST' : 'SLOW', tx });
    v.state = { ghost: true, qsrc: / qsrc /.test(' ' + sp.gcls + ' ') };
  }
  for (const [k, v] of st.ghosts) if (!gseen.has(k)) { st.ring.remove(v.g); v.dispose(); st.ghosts.delete(k); }
  // lane enchantments: a small diamond token at the outer corner of the space
  const eseen = new Set();
  for (const e of B.ench) {
    const ek = e.uid; eseen.add(ek);
    let v = st.ench.get(ek);
    if (!v) { const c = G.c[e.uid]; const m = new THREE.Mesh(new THREE.PlaneGeometry(.46 * L.s, .46 * L.s), new THREE.MeshLambertMaterial({ map: enchTex(c ? c.id : '', e.foe), transparent: true, alphaTest: .4, emissive: '#fff', emissiveIntensity: .3 })); m.rotation.order = 'YXZ'; m.renderOrder = 4; crisp(m); v = { m }; st.ench.set(ek, v); st.ring.add(m); m.material.emissiveMap = m.material.map; }
    // On an empty space the Enchant is a large rune in the middle of it. Under a unit it is a small token on
    // the card's foot, centred between the Atk and Def gems (just above the Mobilise pips), so it hides neither.
    const occ = !!(B.sp[e.side + '-' + e.lane] && (B.sp[e.side + '-' + e.lane].uid || B.sp[e.side + '-' + e.lane].ghost != null));
    const rc = e.side === 'a' ? L.Ra : L.Re, ch = e.side === 'a' ? L.ah : L.eh;
    const r = occ ? rc + ch / 2 - ch * (26 / CTH) : rc, a = L.th(e.lane);
    const sc = occ ? .48 : 2.6; v.m.scale.set(sc, sc, sc);
    v.m.position.set(Math.sin(a) * r, occ ? .1 : .03, Math.cos(a) * r); v.m.rotation.set(-Math.PI / 2, a, 0); v.side = e.side; v.lane = e.lane; v.a = a; v.r = r; v.occ = occ;
    const hov = st.hover && +st.hover.split('-')[1] === e.lane; v.m.material.emissiveIntensity = hov ? .9 : .45;
  }
  for (const [k, v] of st.ench) if (!eseen.has(k)) { st.ring.remove(v.m); v.m.geometry.dispose(); v.m.material.map.dispose(); v.m.material.dispose(); st.ench.delete(k); }
  const dseen = new Set();
  for (const k in B.sp) {
    const sp = B.sp[k]; if (sp.side !== 'a' || sp.uid || !sp.hit) continue; dseen.add(k);
    let v = st.decals.get(k);
    if (!v || v.n !== sp.hit) {
      if (v) { st.ring.remove(v.m); v.m.material.map.dispose(); v.m.material.dispose(); }
      const [c, x] = hiCanvas(64, 40); x.fillStyle = 'rgba(11,8,6,.85)'; x.fillRect(0, 0, 64, 40); x.fillStyle = '#a82a1c'; x.fillRect(2, 2, 60, 36);
      bigDigits(x, '-' + sp.hit, 32, 15, 2, '#fff6e0'); pixText(x, 'LIFE', 32, 31, { font: '8px Tiny5', color: '#ffd8c8' });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.78 * L.s, .49 * L.s), new THREE.MeshBasicMaterial({ map: texOf(c), transparent: true, fog: false }));
      m.rotation.order = 'YXZ'; const pp = lanePos('a', sp.lane); m.rotation.set(-Math.PI / 2, pp.a, 0); m.position.set(pp.x, .03, pp.z); m.renderOrder = 4; crisp(m); st.ring.add(m);
      v = { m, n: sp.hit }; st.decals.set(k, v);
    }
  }
  for (const [k, v] of st.decals) if (!dseen.has(k)) { st.ring.remove(v.m); v.m.geometry.dispose(); v.m.material.map.dispose(); v.m.material.dispose(); st.decals.delete(k); }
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
      const t = i / n, a = a0 + da * t, r = lerp(r0, r1, t), y = .12 + Math.sin(t * Math.PI) * (A.life ? .14 : .32);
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
    m.renderOrder = 5; crisp(m); st.ring.add(m); st.arrows.push({ m, tex });
  }
};

// ---------- the invisible boxes over the spaces ----------
const vA = new THREE.Vector3(), vB = new THREE.Vector3(), ray = new THREE.Raycaster();
// Is this point on the table hidden from the camera, behind the foe and its stand?
function hidden(p) {
  if (!st.foe) return false;
  const d = camera.position.distanceTo(p); ray.set(camera.position, vA.clone().copy(p).sub(camera.position).normalize()); ray.far = d - .05;
  if (!st.foeMeshes || st.foeMeshes.g !== st.foe.g) { const m = []; st.foe.g.traverse(o => { if (o.isMesh && o.visible) m.push(o); }); st.foeMeshes = { g: st.foe.g, m }; }
  return ray.intersectObjects(st.foeMeshes.m, false).length > 0;
}
function positionSpaces() {
  const B = st.B; if (!B || !st.layout || st.mode !== 'battle') return;
  const L = st.layout, rot = st.ring.rotation.y, Wd = innerWidth, Ht = innerHeight;
  camera.updateMatrixWorld(); st.ring.updateMatrixWorld();
  for (const k in B.sp) {
    const sp = B.sp[k]; if (!sp.el.isConnected) continue;
    const side = sp.side, l = sp.lane, w = (side === 'a' ? L.aw : L.ew) * .96, h = (side === 'a' ? L.ah : L.eh) * .96, r = side === 'a' ? L.Ra : L.Re, a = L.th(l) + rot;
    const lift = (st.units.get(sp.uid) || {}).liftNow || 0;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, behind = false, seen = false;
    // the corners and the middle: a space takes the pointer while any of them can be seen
    for (const [u, v] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = u * w / 2 * .9, lz = v * h / 2 * .9;
      vB.set(Math.sin(a) * r + Math.cos(a) * lx + Math.sin(a) * lz, .06 + lift, Math.cos(a) * r - Math.sin(a) * lx + Math.cos(a) * lz);
      vA.copy(vB).project(camera); if (vA.z > 1 || vA.z < -1) behind = true;
      const sx = (vA.x + 1) / 2 * Wd, sy = (1 - vA.y) / 2 * Ht; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      if (!seen && sx > 0 && sx < Wd && sy > 0 && sy < Ht && !hidden(vB)) seen = true;
    }
    const facing = seen && !behind;
    // where spaces overlap on the screen, the nearer one is on top
    const dist = Math.hypot(Math.sin(a) * r - camera.position.x, Math.cos(a) * r - camera.position.z), zi = Math.max(2, Math.round(400 - dist * 10));
    const s = sp.el.style, key = [x0, y0, x1, y1].map(Math.round).join(',') + (facing ? '' : 'h') + zi;
    if (sp.pk !== key) { sp.pk = key; s.left = Math.round(x0) + 'px'; s.top = Math.round(y0) + 'px'; s.width = Math.round(x1 - x0) + 'px'; s.height = Math.round(y1 - y0) + 'px'; s.zIndex = zi; sp.el.classList.toggle('far', !facing); }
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
// A release after holding still is no fling: only a recent move carries speed.
W.spinEnd = () => { const d = st.drag; st.drag = null; if (d) st.vel = performance.now() - d.t > 90 ? 0 : clamp(d.v, -6, 6); };
W.spinning = () => !!st.drag;
W.zoom = dy => { if (!W.ok || st.mode !== 'battle') return; st.zoomT = clamp(st.zoomT * Math.exp(dy * .0011), .45, 1.6); };
W.nudge = dir => { st.target = null; st.vel = dir * 1.4; };
W.turn = dir => { if (!st.layout) return; st.vel = 0; const L = st.layout; st.target = clampRot((st.target != null ? st.target : st.rot) - dir * L.D * (L.wrap ? 3 : 2)); };
W.focus = (lanes, snap) => {
  if (!W.ok || !st.layout || !lanes || !lanes.length) return; const L = st.layout;
  const mid = L.th(lanes[0]) + ((lanes.length - 1) / 2) * (L.wrap ? L.D : L.D);
  const t = L.wrap ? -mid : 0; st.vel = 0;
  if (snap) { st.rot = t; st.target = null; } else st.target = st.rot + angDiff(st.rot, t);
};
// Turn the ring until this lane is straight ahead.
W.face = l => {
  if (!W.ok || !st.layout || st.mode !== 'battle') return; const L = st.layout; st.vel = 0;
  const t = clampRot(-L.th(l)); st.target = L.wrap ? st.rot + angDiff(st.rot, t) : t;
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
    for (const v of st.decals.values()) st.ring.remove(v.m); st.decals.clear();
    W.arrows([]);
    dropFoe();
    // outdoors, between fights the board keeps its size and stays at its floor, empty
    if (!OUT.on) layoutFor(null); buildBoard(null, () => '#6a5a4a', -1);
    menuHeart(!OUT.on);
  } else menuHeart(false);
};
function dropFoe() { if (st.foe) { st.foe.g.parent.remove(st.foe.g); st.foe = null; st.foeId = null; st.foeMeshes = null; st.fires = st.fires.filter(f => !f.local); } }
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
// kind: 'models' or 'scenery'; m: 'pixel', 'chunky' or 'crisp'
W.setPixel = (kind, m) => { if (!['pixel', 'chunky', 'crisp'].includes(m)) return; if (kind === 'scenery') st.pxS = m; else st.pxM = m;
  try { localStorage.setItem(kind === 'scenery' ? 'dt3d-scenery' : 'dt3d-models', m); } catch (e) { /* storage unavailable */ } resize(); };
W.pixel = kind => (kind === 'scenery' ? st.pxS : st.pxM);
function resize() {
  if (!W.ok) return;
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false);
  const baseOf = m => (m === 'crisp' ? 1 : m === 'chunky' ? Math.max(3, Math.round(h / 300)) : Math.max(2, Math.round(h / 480)));
  const bM = baseOf(st.pxM), bS = baseOf(st.pxS), U = post.uniforms;
  st.px = bM;
  rt.setSize(Math.ceil(w / bM), Math.ceil(h / bM)); U.res.value.set(Math.ceil(w / bM), Math.ceil(h / bM));
  rtS.setSize(Math.ceil(w / bS), Math.ceil(h / bS)); U.resS.value.set(Math.ceil(w / bS), Math.ceil(h / bS));
  U.levels.value = st.pxM === 'crisp' ? 64 : 26; U.amount.value = st.pxM === 'crisp' ? .5 : 1;
  U.levelsS.value = st.pxS === 'crisp' ? 64 : 26; U.amountS.value = st.pxS === 'crisp' ? .5 : 1;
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
  camera.far = OUT.on ? camera.far : 200;
  if (st.mode === 'menu' && OUT.on) {
    // between fights outdoors: a slow turn round the empty board at its floor, the tower rising out of the frame
    const a = st.t * .04 + .5, R = L.Rout * 2.1 + 2;
    camera.position.set(Math.sin(a) * R, L.Rout * .75 + 1, Math.cos(a) * R);
    camera.lookAt(0, L.Rout * .45, 0);
    camera.fov = 44;
  } else if (st.mode === 'menu') {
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
    const d = clamp(Math.max(dh, dv) * .92, 7, 40) * st.zoom * (1 + OUT.pull), tz = (L.Ra + L.Re) / 2 - .25;
    const sx = st.shake > 0 ? (Math.random() - .5) * st.shake * .3 : 0;
    camera.position.set(sx, Math.sin(pitch) * d, tz + Math.cos(pitch) * d);
    camera.lookAt(sx * .5, 0, tz);
    camera.fov = 36;
  }
  camera.updateProjectionMatrix();
}

// ---------- the title intro: the tower from outside, then in to the room ----------
// Plays once, on the title screen at page load. The page shows the title in stages through
// body[data-intro]: 0 nothing, 1 the logo, 2 the logo and the sign-in panel. Then the view goes dark and
// comes back up in the tower room, which stays the title's background from then on.
const intro = { on: false, done: false };
const INTRO = { logo: 1.6, panel: 3.6, out: 7.4, room: 8.3 };
W.intro = function () {
  if (!W.ok || intro.done || intro.on || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { intro.T = buildTower(THREE, { look: 'dusk' }); } catch (e) { intro.done = true; return false; }
  intro.cam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 2, 30000);
  intro.t = 0; intro.on = true; intro.stage = 0;
  document.body.dataset.intro = '0';
  const fade = document.createElement('div'); fade.id = 'introfade'; canvasEl.after(fade); intro.fade = fade;
  requestAnimationFrame(() => requestAnimationFrame(() => fade.classList.add('clear')));
  // a click or a key shows the title at once, and goes in to the room soon after
  intro.skip = e => { if (e.type === 'keydown' && (e.key === 'Shift' || e.key === 'Tab')) return; if (intro.t < INTRO.panel) intro.t = INTRO.out - 1.4; };
  addEventListener('pointerdown', intro.skip, true); addEventListener('keydown', intro.skip, true);
  return true;
};
W.introOn = () => intro.on;
// The developer tools jump straight into a battle: end the intro there and then.
W.skipIntro = () => { if (intro.on) endIntro(); };
function stepIntro(dt) {
  const t = intro.t += dt, T = intro.T, c = intro.cam;
  const stage = t >= INTRO.panel ? 2 : t >= INTRO.logo ? 1 : 0;
  if (stage !== intro.stage) { intro.stage = stage; document.body.dataset.intro = String(stage); }
  if (t >= INTRO.out && !intro.fade.classList.contains('dark')) intro.fade.classList.add('dark');
  if (t >= INTRO.room) { endIntro(); return false; }
  // a slow crane shot: up from the valley floor beside the bridge, round, and up the face of the tower
  const k = t / INTRO.room, e = k * k * (3 - 2 * k);
  const th = lerp(.5, .82, e), r = lerp(1300, 1620, e), y = lerp(240, 720, e);
  c.position.set(Math.sin(th) * r, y, 160 + Math.cos(th) * r);
  c.position.y = Math.max(c.position.y, T.H(c.position.x, c.position.z) + 8);
  c.lookAt(0, lerp(820, 1450, e), 160);
  c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix();
  T.tick(dt, st.t);
  return true;
}
function endIntro() {
  intro.on = false; intro.done = true;
  removeEventListener('pointerdown', intro.skip, true); removeEventListener('keydown', intro.skip, true);
  intro.T.dispose(); intro.T = null;
  delete document.body.dataset.intro;
  const fade = intro.fade; fade.classList.remove('dark'); setTimeout(() => fade.remove(), 1500);
}

// ---------- outdoors: the Full run's setting ----------
// W.scene(sc) comes from the run state alone (see towerScene in ui.js), so every page at a table shows the same:
//   sc = { floor, asc, rings: [{ floor, state: 'won' | 'now' | 'future', boss }], time: 0 (dawn) .. 1 (dusk) } or null (indoors)
W.scene = function (sc) {
  if (!W.ok) return;
  if (!sc) { if (OUT.on) outdoors(false); OUT.sc = null; return; }
  if (!OUT.T) { try { buildOutdoors(); } catch (e) { console.error(e); return; } }
  OUT.sc = sc;
  if (!OUT.on) outdoors(true);
};
W.outdoors = () => OUT.on;
W.out = OUT; // for the testing harness
const RINGCOL = { won: '#ffc84a', now: '#ff3b2b', future: '#dfe9ff' };
// a 16x16 pixel skull with red eyes, drawn once for the boss ring's skulls
function skullTex() {
  const rows = [
    '................',
    '....KKKKKKKK....',
    '..KKBBBBBBBBKK..',
    '.KBBHHBBBBBBBSK.',
    '.KBHBBBBBBBBBSK.',
    'KBBBBBBBBBBBBBSK',
    'KBBEEEBBBBEEEBSK',
    'KBEERREBBERREEBK',
    'KBEERREBBERREESK',
    'KBBEEEBBBBEEEBSK',
    '.KBBBBBNNBBBBSK.',
    '..KSBBBNNBBBSK..',
    '...KBKBKBKBKBK..',
    '...KBBBBBBBBSK..',
    '....KKKKKKKKK...',
    '................'];
  const P = { K: '#1a0e0c', B: '#efe6cf', H: '#ffffff', S: '#b8a988', E: '#2a1210', R: '#ff4a2a', N: '#3a2018' };
  const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, i) => { if (P[ch]) { x.fillStyle = P[ch]; x.fillRect(i, y, 1, 1); } }));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
}
function buildOutdoors() {
  const T = OUT.T = buildTower(THREE, { look: 'colour' });
  const g = OUT.grp = new THREE.Group(); g.add(...T.scene.children); g.visible = false; scene.add(g);
  T.sun.shadow.mapSize.set(2048, 2048); T.sun.shadow.bias = -.0005; T.sun.shadow.normalBias = .02; T.sun.shadow.camera.layers.enableAll();
  OUT.fog = new THREE.Fog('#dfe6ef', 20, 90);
  // Depth only, drawn first in the sharp pass: cards beyond the tower stay hidden behind it (unless it's faded).
  const prof = []; for (let y = T.floorY(1) - 120; y <= T.floorY(100) + 700; y += 8) prof.push(new THREE.Vector2(Math.max(.01, coreAt(T, y)), y));
  OUT.occ = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshBasicMaterial({ colorWrite: false }));
  OUT.occ.layers.set(CRISP); OUT.occ.renderOrder = -10; OUT.occ.frustumCulled = false; g.add(OUT.occ);
  OUT.ringG = new THREE.Group(); OUT.ringG.visible = false; scene.add(OUT.ringG);
  // four flat pixel skulls that circle just outside the boss's ring, each facing out from the tower
  OUT.skulls = [];
  const skull = skullTex();
  for (let i = 0; i < 4; i++) {
    const k = new THREE.Group();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: st.tex.glow, color: '#ff4a2a', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .4, fog: false })); glow.scale.set(2, 2, 1); k.add(glow);
    // a flat upright plaque, turned below so it always faces out from the tower (the skull is symmetrical, so its back reads the same)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: skull, alphaTest: .5, side: THREE.DoubleSide, fog: false })); k.add(face);
    OUT.ringG.add(k); OUT.skulls.push(k);
  }
  allLights();
}
// the solid body of the tower at a height (its core or ring of columns), for the depth stand-in and the hover test
function coreAt(T, y) { const B = T.TOP - 4; if (y < B + 68) return 160; if (y < B + 1080) return 136; if (y < B + 1980) return 108; if (y < B + 2820) return 77; if (y < B + 2900) return 60; return 0; }
function outdoors(on) {
  OUT.on = on; OUT.grp.visible = on; OUT.ringG.visible = on;
  st.roomGrp.visible = !on; for (const l of st.indoor) l.visible = !on;
  scene.fog = on ? OUT.fog : st.roomFog; scene.background = on ? null : st.roomBg;
  if (!on) { OUT.disp = OUT.goal = null; OUT.rise = null; OUT.sKey = ''; OUT.time = -1; OUT.T.setAir(null); OUT.T.fade(1); OUT.fadeK = 1; if (st.mode === 'menu') { layoutFor(null); buildBoard(null, () => '#6a5a4a', -1); } }
  menuHeart(st.mode === 'menu' && !on);
  allLights();
}
function ringsFor(sc, L) {
  const key = sc.asc + ':' + L.Rin.toFixed(3);
  if (OUT.ringKey === key) return; OUT.ringKey = key;
  for (const r of OUT.rings || []) { OUT.ringG.remove(r.g); r.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  const R = L.Rin - .035, tube = .028 * Math.sqrt(L.Rin / 1.4) + .012;
  OUT.rings = sc.rings.map(() => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 6, 120), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, fog: false }));
    const glow = new THREE.Mesh(new THREE.TorusGeometry(R, tube * 3.2, 6, 120), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    core.rotation.x = glow.rotation.x = Math.PI / 2; g.add(core, glow); OUT.ringG.add(g);
    return { g, core, glow, col: new THREE.Color(RINGCOL.future), op: .3 };
  });
}
function stepOutdoors(dt) {
  const T = OUT.T, sc = OUT.sc, L = st.layout; if (!OUT.on || !T || !sc || !L) return;
  // the floor shown: a new one in the same Ascension is reached by rising smoothly; another Ascension is a cut
  if (OUT.disp == null || sc.asc !== OUT.asc) { OUT.disp = OUT.goal = sc.floor; OUT.rise = null; OUT.asc = sc.asc; OUT.snap = true; }
  else if (sc.floor !== OUT.goal) { OUT.rise = { a: OUT.disp, b: sc.floor, t: 0, d: clamp(2.6 + .4 * Math.abs(sc.floor - OUT.disp), 3, 6) }; OUT.goal = sc.floor; }
  OUT.pull = 0;
  if (OUT.rise) { const r = OUT.rise; r.t += dt; const k = clamp(r.t / r.d, 0, 1), e = k * k * (3 - 2 * k); OUT.disp = lerp(r.a, r.b, e); OUT.pull = Math.sin(Math.PI * k) * .14; if (k >= 1) OUT.rise = null; }
  // the scale: the widest part of the tower over this Ascension's five floors just clears the ring's inner edge
  const fl = sc.rings.map(r => r.floor), y0 = T.floorY(fl[0]), y4 = T.floorY(fl[fl.length - 1]);
  const key = sc.asc + ':' + L.Rin.toFixed(3);
  if (OUT.sKey !== key) { let s = L.Rin * .9 / T.radiusAt(y0 - 60, y4 + 60); for (let i = 0; i < 3; i++) s = L.Rin * .9 / T.radiusAt(y0 - .75 / s, y4 + .6 / s); OUT.s = s; OUT.sKey = key; }
  const s = OUT.s, fy = T.floorY(OUT.disp);
  OUT.grp.scale.setScalar(s); OUT.grp.position.set(0, -fy * s, 0);
  // fog, sky and the far clip follow the scale
  OUT.fog.near = 2600 * s; OUT.fog.far = 12500 * s; camera.far = 23000 * s;
  const sh = T.sun.shadow.camera, ext = L.Rout + 1.2; if (sh.right !== ext || OUT.shS !== s) { OUT.shS = s; Object.assign(sh, { left: -ext, right: ext, top: ext, bottom: -ext, near: 200 * s, far: 6000 * s }); sh.updateProjectionMatrix(); }
  // the hour: blended smoothly towards the run's
  OUT.time = OUT.time < 0 || OUT.snap ? sc.time : OUT.time + (sc.time - OUT.time) * Math.min(1, dt * 1.1);
  T.setTime(OUT.time); OUT.fog.color.copy(T.scene.fog ? T.scene.fog.color : OUT.fog.color);
  T.focus(fy);
  // keep the air round the board clear, up past the camera, and send flyers past further out
  const cr = Math.hypot(camera.position.x, camera.position.z);
  T.setAir({ y: fy, up: (camera.position.y + 3) / s, down: 6 / s, r: (Math.max(cr, L.Rout) + 8) / s, floor: OUT.disp, snap: !!OUT.snap }); OUT.snap = false;
  T.tick(dt, st.t);
  // the five rings of this Ascension: won gold, the current floor red, those to come pale
  ringsFor(sc, L);
  sc.rings.forEach((r, i) => {
    const o = OUT.rings[i]; if (!o) return;
    o.g.position.y = (T.floorY(r.floor) - fy) * s + .02;
    const want = RINGCOL[r.state], op = r.state === 'future' ? .3 : 1; o.col.lerp(cA.set(want), Math.min(1, dt * 5)); o.op = lerp(o.op, op, Math.min(1, dt * 5));
    const pulse = r.state === 'now' ? .75 + .25 * Math.sin(st.t * 4) : 1;
    o.core.material.color.copy(o.col); o.core.material.opacity = o.op; o.glow.material.color.copy(o.col); o.glow.material.opacity = (r.state === 'future' ? .08 : .34) * pulse;
  });
  // the skulls round the boss's ring
  const bi = sc.rings.findIndex(r => r.boss);
  OUT.skulls.forEach((k, i) => { k.visible = bi >= 0; if (bi < 0) return; const sz = .2 * Math.sqrt(L.Rin / 1.4) + .05, a = st.t * .35 + i * Math.PI / 2, R = L.Rin - .035 + sz * .75;
    k.scale.setScalar(sz); k.position.set(Math.sin(a) * R, OUT.rings[bi].g.position.y + sz * .55 + Math.sin(st.t * 2 + i) * .03, Math.cos(a) * R); k.rotation.y = a; });
  // hovering the tower where the board lies behind it shows the board through it
  let behind = false;
  if (OUT.ptr && st.mode === 'battle') {
    vA.set(OUT.ptr.x, OUT.ptr.y, .5).unproject(camera).sub(camera.position).normalize(); const o = camera.position;
    const tb = o.y > 0 && vA.y < 0 ? -o.y / vA.y : 0;
    if (tb > 0) { const bx = o.x + vA.x * tb, bz = o.z + vA.z * tb, br = Math.hypot(bx, bz);
      if (br > L.Rin * .9 && br < L.Rout) for (let i = 1; i < 48; i++) { const t = tb * i / 48, x = o.x + vA.x * t, y = o.y + vA.y * t, z = o.z + vA.z * t; if (Math.hypot(x, z) < coreAt(T, fy + y / s) * s) { behind = true; break; } } }
  }
  OUT.fadeK = lerp(OUT.fadeK, behind ? .2 : 1, Math.min(1, dt * 9)); if (Math.abs(OUT.fadeK - (behind ? .2 : 1)) < .01) OUT.fadeK = behind ? .2 : 1;
  T.fade(OUT.fadeK); OUT.occ.visible = OUT.fadeK > .95;
}
const cA = new THREE.Color();

// ---------- the frame loop ----------
let last = performance.now();
// Lights reach every layer, and their shadows come from models and scenery alike, whichever is being drawn.
function allLights() { scene.traverse(o => { if (o.isLight) { o.layers.enableAll(); if (o.shadow) o.shadow.camera.layers.enable(SCENERY); } }); }
// The scenery at its own resolution, then the models over it at theirs (hidden behind hills by the scenery's depth),
// then the filter that gives each its pixels.
function renderTiers(scn, cam) {
  const bg = scn.background;
  cam.layers.set(SCENERY); renderer.setRenderTarget(rtS); renderer.render(scn, cam);
  renderer.setRenderTarget(rt); renderer.render(blitScene, postCam);
  scn.background = null; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
  cam.layers.set(0); renderer.render(scn, cam);
  renderer.autoClear = true; renderer.shadowMap.autoUpdate = true; scn.background = bg;
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now; st.t += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (now >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  if (st.dirty) { st.dirty = false; if (st.G && st.ctx) W.sync(st.G, st.ctx); }
  if (intro.on && stepIntro(dt)) {
    renderTiers(intro.T.scene, intro.cam);
    return;
  }
  // ring spin: drag, then glide, then settle on a target if one was asked for
  const before = st.ring.rotation.y;
  if (!st.drag) {
    if (Math.abs(st.vel) > .001) { st.rot = clampRot(st.rot + st.vel * dt); st.vel *= Math.exp(-dt * 3.2); if (Math.abs(st.vel) < .02) st.vel = 0; }
    else if (st.target != null) { st.rot = lerp(st.rot, st.target, 1 - Math.exp(-dt * 6)); if (Math.abs(st.rot - st.target) < .0005) { st.rot = st.target; st.target = null; } }
  }
  st.ring.rotation.y = st.mode === 'menu' ? st.t * .03 : st.rot;
  const zb = st.zoom; st.zoom = lerp(st.zoom, st.zoomT, 1 - Math.exp(-dt * 10)); if (Math.abs(st.zoom - st.zoomT) < 1e-4) st.zoom = st.zoomT;
  const zoomed = Math.abs(zb - st.zoom) > 1e-5;
  stepOutdoors(dt);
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
    const f = st.foe; f.fr.rotation.y += angDiff(f.fr.rotation.y, st.foeFace || 0) * (1 - Math.exp(-dt * 6));
    f.shake = Math.max(0, f.shake - dt); f.flash = Math.max(0, f.flash - dt * 2.2);
    f.fr.position.x = f.shake > 0 ? Math.sin(st.t * 70) * f.shake * .25 : 0;
    f.pic.material.emissive.setRGB(1, 1 - f.flash * .8, 1 - f.flash * .8); f.pic.material.emissiveIntensity = .35 + f.flash * .8;
    f.light.intensity = 18 + Math.sin(st.t * 9) * 3 + f.flash * 40;
  }
  stepUnits(dt);
  stepHighlights(dt);
  for (const a of st.arrows) a.tex.offset.x -= dt * 1.6;
  stepParticles(dt);
  stepPings(dt);
  if (st.mode === 'battle' && (Math.abs(before - st.ring.rotation.y) > 1e-5 || st.movedUnits || zoomed)) positionSpaces();
  renderTiers(scene, camera);
  // Cards, tokens, arrows, pings and sparks at the screen's own resolution, over the filtered room.
  const bg = scene.background; scene.background = null;
  renderer.autoClear = false; renderer.clearDepth(); renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .86;
  if (st.ptsM) st.ptsM.uniforms.scale.value = 300 * st.px * renderer.getPixelRatio();
  if ((st.lightTick = (st.lightTick || 0) + 1) % 20 === 1) allLights();
  camera.layers.set(CRISP); renderer.render(scene, camera); camera.layers.set(0);
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = true; renderer.autoClear = true; scene.background = bg;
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
    // ghosts hover above their space and bob, with no card body under them: not on the table yet
    if (S.ghost) { v.liftT = Math.max(v.liftT, .42 + .07 * Math.sin(st.t * 2.4 + (v.lane || 0))); st.movedUnits = true; }
    v.body.visible = !S.ghost; v.top.castShadow = !S.ghost;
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
    if (S.ghost) v.mat.opacity = .8 + .15 * pulse; else v.mat.opacity = 1;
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
      if (!a && st.hover === h.side + '-' + h.l) { col = '#fff2c8'; a = .32; }
      else if (!a && st.hover && +st.hover.split('-')[1] === h.l) { col = '#fff2c8'; a = .2; } // the rest of the hovered lane
      if (!a && c.includes(' mine ') && !sp.uid) { col = '#d0b080'; a = .06; }
    }
    h.cur = lerp(h.cur, a, 1 - Math.exp(-dt * 12)); h.col.set(col);
    h.m.material.opacity = h.cur; h.m.material.color.copy(h.col); h.m.visible = h.cur > .01;
  }
}
// The pointer over a space lifts its card a little.
document.addEventListener('pointerover', e => { const sp = e.target.closest && e.target.closest('.board .sp'); st.hover = sp ? sp.dataset.sp : null; });
document.addEventListener('focusin', e => { const sp = e.target.closest && e.target.closest('.board .sp'); if (sp) st.hover = sp.dataset.sp; });

// ---------- pings: a ring of light and a marker over a space, in the pinger's colour ----------
W.ping = function (key, col) {
  if (!W.ok || !st.layout || st.mode !== 'battle') return;
  const m = /^([ae])-(\d+)$/.exec(key || ''); if (!m) return;
  const L = st.layout, side = m[1], l = +m[2]; if (l >= L.N) return;
  const p = lanePos(side, l), g = new THREE.Group(), c = new THREE.Color(col || '#ffd36a');
  g.position.set(p.x, 0, p.z); g.rotation.y = p.a;
  const rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); r.rotation.x = -Math.PI / 2; r.position.y = .09; r.renderOrder = 6; g.add(r); return r; });
  const pin = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.2 * L.s, .5 * L.s, 4), new THREE.MeshBasicMaterial({ color: c, fog: false })); cone.rotation.x = Math.PI; pin.add(cone);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.14 * L.s, 0), new THREE.MeshBasicMaterial({ color: '#fff7dc', fog: false })); gem.position.y = .34 * L.s; pin.add(gem);
  g.add(pin); crisp(g); st.ring.add(g);
  st.pings.push({ g, rings, pin, t: 0, life: 3.2 });
  const w = toWorld(p); emit(w.x, .2, w.z, 16, { color: '#' + c.getHexString(), up: 1.4, speed: .9, life: .8, size: .06, grav: 1.2 });
};
function stepPings(dt) {
  for (let i = st.pings.length - 1; i >= 0; i--) {
    const P = st.pings[i]; P.t += dt; const f = P.t / P.life;
    if (f >= 1) { st.ring.remove(P.g); P.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); st.pings.splice(i, 1); continue; }
    P.rings.forEach((r, k) => { const q = ((P.t - k * .35) % 1.05) / 1.05; const on = P.t >= k * .35 && f < .85; r.scale.setScalar(.6 + q * 2.2); r.material.opacity = on ? (1 - q) * .95 : 0; });
    const drop = Math.min(1, P.t / .25), fade = f > .8 ? 1 - (f - .8) / .2 : 1;
    P.pin.position.y = 1.15 + (1 - ease(drop)) * 1.4 + Math.sin(P.t * 5) * .08; P.pin.rotation.y = P.t * 2.4; P.pin.scale.setScalar(Math.max(.01, fade));
  }
}
if (document.fonts) document.fonts.ready.then(() => { st.key = ''; for (const v of st.units.values()) v.key = ''; st.dirty = true; if (st.mode === 'menu') { st.mode = ''; W.mode('menu'); } });
W.state = st;
if (W.ok) build();
