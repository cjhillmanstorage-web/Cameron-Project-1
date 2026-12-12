// Card art: small geometric scenes drawn as inline SVG, one composition per card.
// ART(id) returns an <svg> string (cached). Flat colours only, so the same art can
// appear many times on a page without clashing gradient ids.
'use strict';
{
  // ---------- palettes ----------
  // sky: four bands from the top down; far/near: hill ridges; ground; m: main; l: light; d: dark; s: metal; a: accent; b: second accent
  const PAL = {
    W: { sky: ['#183a5a', '#22496d', '#2f5c84', '#44739c'], far: '#2b5378', near: '#1f4062', ground: '#16304b', m: '#3f7fb0', l: '#e9f1f7', d: '#11253a', s: '#c9d6e2', a: '#f2c14e', b: '#e25c5c', glow: '#ffe7a3' },
    R: { sky: ['#3f170f', '#5e2416', '#88391f', '#b85a2e'], far: '#6d2c19', near: '#4f1f12', ground: '#34140b', m: '#c0603a', l: '#fbe5cf', d: '#240d07', s: '#dccfc0', a: '#ffcf5c', b: '#ff8a3d', glow: '#ffdf9a' },
    N: { sky: ['#1f3128', '#2b4537', '#3e5d48', '#5b7b5d'], far: '#34503f', near: '#253b2e', ground: '#19281f', m: '#7f9a62', l: '#eef2df', d: '#121c15', s: '#cfd6c2', a: '#e6b84a', b: '#c96f3b', glow: '#f6e6a6' },
    G: { sky: ['#2e2009', '#46310f', '#664817', '#8c6522'], far: '#57401a', near: '#3f2e12', ground: '#2a1f0b', m: '#d9a52a', l: '#fff4d6', d: '#1f1606', s: '#efe2c0', a: '#ffe07a', b: '#c0603a', glow: '#fff1b8' },
    T: { sky: ['#232a33', '#2f3843', '#3e4855', '#56616e'], far: '#37414c', near: '#2a323b', ground: '#1d2329', m: '#8796a6', l: '#eef2f6', d: '#14181d', s: '#c9d2dc', a: '#9fd3ff', b: '#e25c5c', glow: '#d8efff' },
    // enemy factions, one per encounter
    EB: { sky: ['#2a0d0b', '#40150f', '#5c2016', '#7d2f1f'], far: '#4a1a12', near: '#35120c', ground: '#220a07', m: '#b33a2a', l: '#ffd9cc', d: '#170605', s: '#bfa89a', a: '#ff9f43', b: '#e8d35a', glow: '#ffc27a' },
    EH: { sky: ['#160b22', '#221235', '#331b4d', '#4b286b'], far: '#2a1640', near: '#1e0f2f', ground: '#140a20', m: '#8f52d6', l: '#efe2ff', d: '#0d0716', s: '#b7a6cc', a: '#c6ff5e', b: '#ff5fa2', glow: '#e3ffb0' },
    ES: { sky: ['#0f1a0c', '#172812', '#223b19', '#345623'], far: '#1d3115', near: '#15230f', ground: '#0d1609', m: '#86b33a', l: '#eaf7cf', d: '#0a1206', s: '#b9c7a0', a: '#ffd34d', b: '#e0553b', glow: '#fff0a8' },
    EW: { sky: ['#17171c', '#22222a', '#30303a', '#46454f'], far: '#2a2a33', near: '#1f1f26', ground: '#141418', m: '#7d808c', l: '#e9e9ee', d: '#0e0e12', s: '#b9bcc6', a: '#d0433a', b: '#e0b34a', glow: '#ffd2a0' },
    EC: { sky: ['#1a0e07', '#2d170a', '#48230d', '#6d3410'], far: '#3a1c0b', near: '#2a1408', ground: '#1a0d05', m: '#b8752c', l: '#ffe8c7', d: '#120904', s: '#c9b49a', a: '#ffb12e', b: '#ff5a2a', glow: '#ffd98a' },
  };
  const WOOD = '#7a5232', WOOD2 = '#5c3c22';

  // ---------- tiny SVG helpers ----------
  const g = (x, y, s, r, body, extra = '') => `<g transform="translate(${x} ${y}) rotate(${r || 0}) scale(${s || 1})"${extra}>${body}</g>`;
  const P = (d, f, x = '') => `<path d="${d}" fill="${f}"${x ? ' ' + x : ''}/>`;
  const C = (x, y, r, f, x2 = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${x2 ? ' ' + x2 : ''}/>`;
  const E = (x, y, rx, ry, f, x2 = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${x2 ? ' ' + x2 : ''}/>`;
  const R = (x, y, w, h, f, rx = 0, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"${x2 ? ' ' + x2 : ''}/>`;
  const Q = (pts, f, x = '') => `<polygon points="${pts}" fill="${f}"${x ? ' ' + x : ''}/>`;
  const L = (x1, y1, x2, y2, c, w, x = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${x ? ' ' + x : ''}/>`;
  const S = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x ? ' ' + x : ''}/>`;
  const star4 = (s, f, x = '') => P(`M0 ${-s}L${s / 4} ${-s / 4}L${s} 0L${s / 4} ${s / 4}L0 ${s}L${-s / 4} ${s / 4}L${-s} 0L${-s / 4} ${-s / 4}Z`, f, x);
  const hash = str => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const polyStar = (n, ro, ri, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? ri : ro, a = rot + (Math.PI * i) / n; return `${(r * Math.sin(a)).toFixed(1)},${(-r * Math.cos(a)).toFixed(1)}`; }).join(' ');

  // ---------- backgrounds (viewBox 200 x 120) ----------
  function sky(p) { return p.sky.map((c, i) => R(0, i * 30, 200, 31, c)).join(''); }
  function hills(p, r) {
    const ridge = (y0, amp, n) => { let pts = `0,120 0,${y0}`; for (let i = 1; i <= n; i++) pts += ` ${(200 * i) / n},${(y0 + (r() - 0.5) * amp).toFixed(1)}`; return pts + ' 200,120'; };
    return Q(ridge(82, 14, 5), p.far) + Q(ridge(94, 10, 4), p.near) + R(0, 104, 200, 16, p.ground);
  }
  function stars(p, r, n = 14) { let s = ''; for (let i = 0; i < n; i++) s += g((r() * 200).toFixed(1), (r() * 60).toFixed(1), 0.6 + r() * 0.8, 0, star4(3, p.l, `opacity="${(0.25 + r() * 0.45).toFixed(2)}"`)); return s; }
  function rays(p, cx = 100, cy = 62, n = 14) {
    let s = '';
    for (let i = 0; i < n; i++) { const a0 = (2 * Math.PI * i) / n, a1 = a0 + Math.PI / n; s += Q(`${cx},${cy} ${cx + 240 * Math.cos(a0)},${cy + 240 * Math.sin(a0)} ${cx + 240 * Math.cos(a1)},${cy + 240 * Math.sin(a1)}`, p.l, 'opacity=".07"'); }
    return s + C(cx, cy, 44, p.l, 'opacity=".06"') + C(cx, cy, 30, p.l, 'opacity=".07"');
  }
  function rings(p, cx = 100, cy = 62) { return [58, 44, 30].map((r, i) => C(cx, cy, r, 'none', `stroke="${p.l}" stroke-width="${1.5 - i * 0.3}" opacity="${0.12 + i * 0.04}"`)).join(''); }
  function lattice(p) { let s = ''; for (let x = -120; x < 220; x += 22) s += L(x, 0, x + 120, 120, p.l, 1, 'opacity=".08"') + L(x + 120, 0, x, 120, p.l, 1, 'opacity=".08"'); return s; }
  function floor(p) { let s = R(0, 92, 200, 28, p.ground); for (let i = -6; i <= 6; i++) s += L(100 + i * 10, 92, 100 + i * 36, 120, p.near, 1.2); s += L(0, 100, 200, 100, p.near, 1) + L(0, 110, 200, 110, p.near, 1.2); return s; }
  const BG = { hills: (p, r) => hills(p, r), night: (p, r) => stars(p, r) + hills(p, r), rays: p => rays(p), rings: p => rings(p) + rays(p, 100, 62, 10), lattice: p => lattice(p) + rings(p), floor: p => floor(p), dusk: (p, r) => rays(p, 100, 96, 16) + hills(p, r) };

  // ---------- shapes (drawn around 0,0, roughly 60 units across) ----------
  const F = {
    disc: (p, o) => C(0, 0, o.r || 26, o.c || p.l, o.op ? `opacity="${o.op}"` : ''),
    glow: (p, o) => C(0, 0, 34, o.c || p.glow, 'opacity=".18"') + C(0, 0, 24, o.c || p.glow, 'opacity=".22"'),
    shield: (p, o) => {
      const out = 'M-24 -28H24V0C24 18 10 28 0 34C-10 28 -24 18 -24 0Z', inn = 'M-19 -23H19V0C19 14 8 22 0 27C-8 22 -19 14 -19 0Z';
      let emb = '';
      if (o.emb === 'chev' || !o.emb) emb = P('M-19 -6L0 8L19 -6V4L0 18L-19 4Z', o.e || p.a);
      if (o.emb === 'cross') emb = R(-4, -23, 8, 50, o.e || p.a) + R(-19, -6, 38, 8, o.e || p.a);
      if (o.emb === 'boss') emb = C(0, -2, 8, o.e || p.a) + C(0, -2, 3.5, p.l);
      if (o.emb === 'arrow') emb = Q('-10,-14 10,0 -10,14 -4,0', o.e || p.a);
      if (o.emb === 'crack') emb = S('M-6 -23L2 -10L-4 0L6 12L0 27', p.d, 3);
      if (o.emb === 'skull') emb = C(0, -4, 9, p.l) + R(-5, 3, 10, 7, p.l, 2) + C(-3.5, -5, 2.5, p.d) + C(3.5, -5, 2.5, p.d);
      return P(out, o.rim || p.s) + P(inn, o.c || p.m) + emb + P('M-19 -23H0V27C-8 22 -19 14 -19 0Z', '#fff', 'opacity=".08"');
    },
    tshield: (p, o) => R(-20, -34, 40, 68, p.s, 7) + R(-16, -30, 32, 60, o.c || p.m, 5) + R(-3, -30, 6, 60, p.s, 0, 'opacity=".55"') + C(0, 0, 8, o.e || p.a) + C(0, 0, 3, p.l) + [[-12, -26], [12, -26], [-12, 26], [12, 26]].map(([x, y]) => C(x, y, 2, p.s)).join(''),
    rshield: (p, o) => C(0, 0, 28, p.s) + C(0, 0, 23, o.c || p.m) + [0, 45, 90, 135].map(a => g(0, 0, 1, a, R(-1.5, -23, 3, 46, p.s, 0, 'opacity=".5"'))).join('') + C(0, 0, 8, o.e || p.a) + C(0, 0, 3, p.l),
    sword: (p, o) => { const n = o.len || 48; return Q(`-4.5,${-n + 8} 0,${-n} 4.5,${-n + 8} 4.5,14 -4.5,14`, o.ghost ? p.glow : p.s) + Q(`0,${-n} 4.5,${-n + 8} 4.5,14 0,14`, p.l, 'opacity=".55"') + R(-15, 13, 30, 5, o.g || p.a, 2) + R(-2.6, 18, 5.2, 13, o.ghost ? p.glow : WOOD2, 1.5) + C(0, 33, 4.2, o.g || p.a); },
    dagger: (p, o) => F.sword(p, { ...o, len: 28 }),
    saber: (p, o) => P('M-2 14C-4 -4 0 -26 14 -40C6 -22 4 -6 4 14Z', p.s) + P('M1 14C1 -4 4 -22 14 -40C8 -22 4 -6 4 14Z', p.l, 'opacity=".5"') + R(-10, 13, 20, 4.5, o.g || p.a, 2) + R(-2.4, 17, 4.8, 12, WOOD2, 1.5),
    spear: (p, o) => R(-2, -36, 4, 84, WOOD, 1.5) + R(-3, -36, 6, 5, o.g || p.a, 1) + Q('0,-60 7,-44 0,-34 -7,-44', p.s) + Q('0,-60 7,-44 0,-34', p.l, 'opacity=".5"'),
    axe: (p, o) => R(-2.6, -34, 5.2, 78, WOOD, 2) + P('M2 -32C24 -40 32 -16 26 0C20 -10 10 -12 2 -10Z', p.s) + P('M18 -33C28 -26 30 -12 26 0C24 -12 22 -22 18 -33Z', p.l, 'opacity=".55"') + Q('-2,-28 -14,-22 -2,-16', p.s) + R(-3.5, -36, 7, 6, o.g || p.a, 1.5),
    hammer: (p, o) => R(-3, -18, 6, 62, WOOD, 2) + R(-24, -38, 48, 22, p.s, 3) + R(-24, -38, 48, 6, p.l, 3, 'opacity=".45"') + R(-6, -38, 12, 22, o.g || p.a, 1) + R(-4, 30, 8, 8, o.g || p.a, 2),
    club: (p, o) => P('M-4 40L-6 -10C-8 -26 8 -32 10 -16L4 40Z', WOOD) + [[-6, -18], [8, -22], [-7, -2], [8, -6], [1, -30]].map(([x, y]) => Q(`${x},${y - 4} ${x + (x < 0 ? -6 : 6)},${y} ${x},${y + 4}`, p.s)).join(''),
    bow: (p, o) => S('M-8 -40Q26 0 -8 40', WOOD, 5) + L(-8, -40, -8, 40, p.l, 1.4) + L(-34, 0, 30, 0, p.s, 2.6) + Q('30,0 22,-5 22,5', p.s) + Q('-34,0 -40,-6 -30,-2', o.g || p.a) + Q('-34,0 -40,6 -30,2', o.g || p.a),
    arrow: (p, o) => L(-30, 0, 26, 0, o.c || p.s, 2.6) + Q('34,0 24,-6 24,6', o.c || p.s) + Q('-30,0 -38,-7 -26,-1', o.g || p.a) + Q('-30,0 -38,7 -26,1', o.g || p.a),
    helm: (p, o) => (o.plume ? P('M0 -24C-2 -40 18 -46 30 -38C18 -38 10 -32 6 -22Z', o.pc || p.b) : '') + P('M-22 6V-8C-22 -28 22 -28 22 -8V6Z', o.c || p.s) + R(-22, 4, 44, 22, o.c || p.s, 4) + R(-16, 8, 32, 5, p.d, 2) + R(-2.5, 5, 5, 18, o.c || p.s, 1) + P('M-22 -8C-22 -28 0 -28 0 -26V26H-18C-20 26 -22 24 -22 22Z', '#fff', 'opacity=".12"') + R(-1.5, -26, 3, 30, p.l, 1, 'opacity=".35"') + (o.scar ? L(8, -18, 16, -2, p.b, 2.2) : ''),
    crown: (p, o) => Q('-28,14 -28,-12 -16,2 -8,-20 0,-2 8,-20 16,2 28,-12 28,14', o.c || p.a) + R(-28, 8, 56, 9, o.c2 || p.m, 2) + C(-14, 12.5, 2.6, p.l) + C(0, 12.5, 3, p.b) + C(14, 12.5, 2.6, p.l) + C(-8, -20, 2.4, p.l) + C(8, -20, 2.4, p.l) + C(-28, -12, 2.2, p.l) + C(28, -12, 2.2, p.l),
    tower: (p, o) => Q('-14,42 -11,-20 11,-20 14,42', o.c || p.s) + R(-17, -30, 34, 11, o.c || p.s, 1) + [-17, -5, 7].map(x => R(x, -38, 10, 9, o.c || p.s, 1)).join('') + R(-3.5, -12, 7, 11, p.glow, 3) + P('M-6 42V32C-6 26 6 26 6 32V42Z', p.d) + Q('0,-20 11,-20 14,42 0,42', p.d, 'opacity=".18"') + [0, 14, 28].map(y => L(-10, y, 10, y, p.d, 1, 'opacity=".25"')).join(''),
    beam: (p, o) => Q('0,-6 110,-30 110,22', p.glow, 'opacity=".22"') + Q('0,-4 110,-16 110,8', p.glow, 'opacity=".25"'),
    wall: (p, o) => R(-44, -12, 88, 44, o.c || p.s) + [-44, -26, -8, 10, 28].map(x => R(x, -22, 16, 11, o.c || p.s, 1)).join('') + [0, 11, 22].map((y, i) => L(-44, y, 44, y, p.d, 1, 'opacity=".25"') + [-33, -11, 11, 33].map(x => L(x + (i % 2) * 11, y - 11, x + (i % 2) * 11, y, p.d, 1, 'opacity=".25"')).join('')).join('') + P('M-9 32V14C-9 6 9 6 9 14V32Z', p.d),
    arch: (p, o) => R(-30, -10, 10, 46, p.s) + R(20, -10, 10, 46, p.s) + P('M-30 -10C-30 -40 30 -40 30 -10H20C20 -28 -20 -28 -20 -10Z', p.s) + P('M-20 36V-10C-20 -28 20 -28 20 -10V36Z', p.glow, 'opacity=".55"') + R(-36, 34, 72, 6, p.s, 1) + Q('-34,-12 0,-46 34,-12', p.m),
    banner: (p, o) => R(-2, -44, 4, 88, WOOD, 1.5) + C(0, -45, 3.5, p.a) + P('M2 -40H38L28 -26L38 -12H2Z', o.c || p.m) + P('M2 -40H38L28 -26H2Z', '#fff', 'opacity=".1"') + C(16, -26, 5, o.e || p.l),
    heart: (p, o) => P('M0 26C-30 4 -26 -22 -10 -22C-4 -22 0 -17 0 -12C0 -17 4 -22 10 -22C26 -22 30 4 0 26Z', o.c || p.b) + P('M-10 -16C-16 -14 -18 -6 -14 0', 'none', `stroke="${p.l}" stroke-width="3" stroke-linecap="round" opacity=".5"`),
    plus: (p, o) => R(-7, -22, 14, 44, o.c || p.l, 2) + R(-22, -7, 44, 14, o.c || p.l, 2),
    leaf: (p, o) => P('M0 -24C18 -12 18 12 0 24C-18 12 -18 -12 0 -24Z', o.c || '#5fb36a') + L(0, -20, 0, 22, '#2f6b3a', 1.5),
    sun: (p, o) => Q(polyStar(12, 34, 22), o.c2 || p.a, 'opacity=".75"') + C(0, 0, 18, o.c || p.glow) + C(0, 0, 12, p.l, 'opacity=".6"'),
    moon: (p, o) => P('M6 -22A22 22 0 1 0 6 22A27 27 0 0 1 6 -22Z', o.c || p.l) + C(0, 0, 30, o.c || p.l, 'opacity=".08"'),
    eye: (p, o) => P('M-30 0Q0 -24 30 0Q0 24 -30 0Z', o.c || p.l) + C(0, 0, 10.5, o.i || p.a) + E(0, 0, 3.2, 8, p.d) + C(-3, -4, 2.2, '#fff', 'opacity=".8"'),
    eyes: (p, o) => [-9, 9].map(x => E(x, 0, 5, 3, o.c || p.a) + E(x, 0, 1.6, 2.6, p.d)).join(''),
    bolt: (p, o) => Q('8,-36 -16,4 -2,4 -10,36 16,-6 2,-6', o.c || p.a) + Q('8,-36 -2,-6 2,-6', p.l, 'opacity=".5"'),
    flame: (p, o) => P('M0 -34C10 -18 22 -8 18 10C15 26 -15 26 -18 10C-22 -8 -6 -14 0 -34Z', o.c || p.b) + P('M0 -18C7 -8 13 0 11 11C9 21 -9 21 -11 11C-13 1 -4 -6 0 -18Z', p.a) + P('M0 -2C4 4 6 8 5 13C4 18 -4 18 -5 13C-6 8 -2 4 0 -2Z', p.l),
    drop: (p, o) => P('M0 -26C10 -10 18 0 18 10C18 22 -18 22 -18 10C-18 0 -10 -10 0 -26Z', o.c || p.b) + P('M-9 6C-10 12 -7 16 -3 17', 'none', `stroke="${p.l}" stroke-width="3" stroke-linecap="round" opacity=".6"`),
    potion: (p, o) => R(-5, -32, 10, 6, WOOD, 2) + R(-6, -27, 12, 14, p.l, 3, 'opacity=".55"') + C(0, 4, 20, p.l, 'opacity=".35"') + P('M-19 8A20 20 0 0 0 19 8Z', o.c || '#e25c8c') + C(0, 4, 20, 'none', `stroke="${p.l}" stroke-width="2.4"`) + C(-7, -3, 3, '#fff', 'opacity=".7"') + C(6, 13, 2.4, '#fff', 'opacity=".45"') + C(-2, 16, 1.6, '#fff', 'opacity=".45"'),
    map: (p, o) => Q('-38,-24 -13,-29 13,-23 38,-28 38,24 13,29 -13,23 -38,28', '#e9dcb8') + Q('-13,-29 13,-23 13,29 -13,23', '#000', 'opacity=".08"') + S('M-30 16C-22 4 -12 14 -4 2S12 -12 24 -14', '#7a5232', 2, 'stroke-dasharray="3 4"') + L(20, -20, 30, -10, '#c0392b', 3) + L(30, -20, 20, -10, '#c0392b', 3) + Q('-26,-14 -20,-20 -14,-12', '#6f8b5c') + Q('-22,-12 -16,-18 -10,-10', '#5a7a4a'),
    coin: (p, o) => C(0, 0, 12, o.c || p.a) + C(0, 0, 8.5, 'none', `stroke="${p.d}" stroke-width="1.4" opacity=".35"`) + R(-2.6, -2.6, 5.2, 5.2, p.d, 0, 'opacity=".4"') + P('M-8 -6A10 10 0 0 1 2 -10', 'none', `stroke="#fff" stroke-width="2" opacity=".5"`),
    chest: (p, o) => R(-30, -4, 60, 34, WOOD, 3) + P('M-30 -4V-14C-30 -30 30 -30 30 -14V-4Z', WOOD2) + R(-30, -6, 60, 5, p.a) + R(-22, -26, 5, 56, p.a, 0, 'opacity=".85"') + R(17, -26, 5, 56, p.a, 0, 'opacity=".85"') + R(-5, -4, 10, 12, p.a, 2) + C(0, 2, 2, p.d) + g(-10, -30, 0.7, 0, F.coin(p, {})) + g(8, -34, 0.6, 0, F.coin(p, {})) + g(18, -28, 0.55, 0, F.coin(p, {})),
    gear: (p, o) => { const n = o.n || 9, pts = []; for (let i = 0; i < n * 4; i++) { const a = (2 * Math.PI * i) / (n * 4), r = i % 4 < 2 ? 28 : 21; pts.push(`${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`); } return Q(pts.join(' '), o.c || p.s) + C(0, 0, 13, o.c2 || p.m) + C(0, 0, 6, o.h || p.d); },
    golem: (p, o) => R(-26, -14, 52, 40, o.c || p.s, 6) + R(-16, -38, 32, 24, o.c || p.s, 5) + R(-11, -30, 22, 5, o.e || p.a, 2) + R(-40, -12, 14, 34, o.c2 || p.m, 5) + R(26, -12, 14, 34, o.c2 || p.m, 5) + R(-20, 26, 14, 14, o.c2 || p.m, 3) + R(6, 26, 14, 14, o.c2 || p.m, 3) + g(0, 6, 0.42, 0, F.gear(p, { c: o.e || p.a, c2: p.d, h: o.e || p.a })) + R(-26, -14, 26, 40, '#fff', 6, 'opacity=".08"'),
    bug: (p, o) => [-1, 1].map(sy => [-10, 0, 10].map((x, i) => S(`M${x} 0L${x + (i - 1) * 6} ${sy * 13}L${x + (i - 1) * 10 - 2} ${sy * 20}`, o.leg || p.d, 2.6)).join('')).join('') + E(-4, 0, 17, 11, o.c || p.m) + [-12, -4, 4].map(x => L(x, -10, x, 10, p.d, 1.4, 'opacity=".35"')).join('') + C(15, 0, 8.5, o.h || p.d) + C(18, -3.5, 2.4, o.e || p.a) + C(18, 3.5, 2.4, o.e || p.a) + S('M22 -5Q28 -6 29 -1M22 5Q28 6 29 1', p.l, 1.8) + E(-6, -4, 9, 4, '#fff', 'opacity=".12"'),
    jaws: (p, o) => P('M-34 -6C-30 -30 30 -30 34 -6Z', o.c || p.m) + P('M-34 6C-30 30 30 30 34 6Z', o.c || p.m) + E(0, 0, 32, 7, p.d) + Q(Array.from({ length: 7 }, (_, i) => `${-27 + i * 9},-6 ${-22.5 + i * 9},6 ${-18 + i * 9},-6`).join(' '), p.l) + Q(Array.from({ length: 6 }, (_, i) => `${-22.5 + i * 9},6 ${-18 + i * 9},-4 ${-13.5 + i * 9},6`).join(' '), p.l) + C(-16, -18, 3, o.e || p.a) + C(16, -18, 3, o.e || p.a),
    claw: (p, o) => [-14, 0, 14].map(x => P(`M${x - 6} 28C${x - 4} 8 ${x + 2} -12 ${x + 10} -30C${x + 6} -10 ${x + 2} 10 ${x - 2} 28Z`, o.c || p.l)).join(''),
    hood: (p, o) => P('M0 -36C16 -30 30 0 30 34H-30C-30 0 -16 -30 0 -36Z', o.c || p.d) + P('M0 -36C16 -30 30 0 30 34H0Z', '#fff', 'opacity=".06"') + E(0, 4, 13, 16, '#000', 'opacity=".85"') + E(-5, 2, 2.8, 2, o.e || p.a) + E(5, 2, 2.8, 2, o.e || p.a) + C(-5, 2, 6, o.e || p.a, 'opacity=".18"') + C(5, 2, 6, o.e || p.a, 'opacity=".18"'),
    orb: (p, o) => C(0, 0, 22, o.c || p.a, 'opacity=".15"') + C(0, 0, 14, o.c || p.a) + C(-4, -4, 5, '#fff', 'opacity=".55"') + C(0, 0, 19, 'none', `stroke="${o.c || p.a}" stroke-width="1.5" opacity=".5"`),
    rune: (p, o) => { const c = o.c || p.a; return C(0, 0, 30, 'none', `stroke="${c}" stroke-width="2.6"`) + C(0, 0, 24, 'none', `stroke="${c}" stroke-width="1.2" opacity=".6"`) + Q(polyStar(3, 24, 24, 0).split(' ').filter((_, i) => i % 2 === 0).join(' '), 'none', `stroke="${c}" stroke-width="2"`) + Q(polyStar(3, 24, 24, Math.PI).split(' ').filter((_, i) => i % 2 === 0).join(' '), 'none', `stroke="${c}" stroke-width="2"`) + Array.from({ length: 12 }, (_, i) => g(0, 0, 1, i * 30, L(0, -30, 0, -35, c, 2))).join('') + C(0, 0, 5, c); },
    target: (p, o) => [26, 16].map(r => C(0, 0, r, 'none', `stroke="${o.c || p.a}" stroke-width="3.2"`)).join('') + C(0, 0, 6, o.c2 || p.b) + L(-36, 0, -10, 0, o.c || p.a, 2.6) + L(10, 0, 36, 0, o.c || p.a, 2.6) + L(0, -36, 0, -10, o.c || p.a, 2.6) + L(0, 10, 0, 36, o.c || p.a, 2.6),
    smoke: (p, o) => [[-22, 6, 14], [-6, -6, 17], [14, 2, 15], [26, 12, 10], [-12, 16, 12], [6, 18, 12]].map(([x, y, r]) => C(x, y, r, o.c || p.s, 'opacity=".78"')).join('') + [[-8, -10, 8], [12, -2, 7]].map(([x, y, r]) => C(x, y, r, '#fff', 'opacity=".2"')).join(''),
    horn: (p, o) => P('M-32 12C-12 12 8 2 20 -22L32 -10C18 12 -4 24 -32 24Z', o.c || p.l) + [-18, -4, 10].map(x => L(x, 26 - (x + 18) * 0.5, x + 3, 10 - (x + 18) * 0.55, o.b || p.a, 3)).join('') + E(26, -16, 5, 9, p.d, 'transform="rotate(45 26 -16)"') + S('M38 -30Q46 -16 40 -2', p.l, 2.4, 'opacity=".6"') + S('M44 -38Q56 -16 46 6', p.l, 2.4, 'opacity=".4"'),
    drum: (p, o) => R(-26, -8, 52, 30, o.c || p.m, 2) + E(0, -8, 26, 8, p.l) + E(0, 22, 26, 8, o.c || p.m) + S('M-24 -4L-12 20L0 -4L12 20L24 -4', p.l, 1.6, 'opacity=".7"') + L(-30, -34, -6, -12, WOOD, 3.4) + L(30, -34, 6, -12, WOOD, 3.4) + C(-30, -34, 4, p.l) + C(30, -34, 4, p.l),
    crack: (p, o) => Q('-60,-4 -30,-8 -18,2 0,-6 12,4 34,-2 60,4 60,10 34,6 12,12 0,4 -18,10 -30,0 -60,4', o.c || p.d) + [[-40, -12], [22, -10], [46, -8]].map(([x, y]) => Q(`${x},${y} ${x + 6},${y - 7} ${x + 11},${y + 1}`, p.s)).join(''),
    burst: (p, o) => Q(polyStar(o.n || 10, o.ro || 34, o.ri || 16, 0.2), o.c || p.a) + Q(polyStar(o.n || 10, (o.ro || 34) * 0.6, (o.ri || 16) * 0.6, 0.5), o.c2 || p.l),
    figure: (p, o) => C(0, -24, 8, o.c || p.d, o.op ? `opacity="${o.op}"` : '') + Q('-13,-14 13,-14 17,26 -17,26', o.c || p.d, o.op ? `opacity="${o.op}"` : '') + (o.eyes ? E(-3, -25, 1.8, 1.2, o.e || p.a) + E(3, -25, 1.8, 1.2, o.e || p.a) : ''),
    chain: (p, o) => Array.from({ length: 7 }, (_, i) => i % 2 ? R(-36 + i * 11 - 6, -1.6, 12, 3.2, o.c || p.s, 1.6) : E(-36 + i * 11, 0, 7, 4.6, 'none', `stroke="${o.c || p.s}" stroke-width="2.6"`)).join(''),
    egg: (p, o) => E(0, 0, 14, 18, o.c || p.l) + C(-5, -6, 2.4, p.m, 'opacity=".5"') + C(4, 4, 3, p.m, 'opacity=".5"') + (o.cracked ? S('M-14 -2L-6 -8L0 0L6 -8L14 -2', p.d, 2) : ''),
    hexdrone: (p, o) => R(-32, -3, 18, 6, p.s, 2, 'opacity=".8"') + R(14, -3, 18, 6, p.s, 2, 'opacity=".8"') + Q('-14,-8 0,-16 14,-8 14,8 0,16 -14,8', o.c || p.m) + Q('-14,-8 0,-16 0,0 -14,8', '#fff', 'opacity=".1"') + C(0, 0, 10, p.a, 'opacity=".25"') + C(0, 0, 6, p.a) + L(-6, 16, -10, 24, p.s, 2) + L(6, 16, 10, 24, p.s, 2),
    fist: (p, o) => R(-20, -10, 40, 34, o.c || p.m, 9) + [-18, -8, 2, 12].map(x => R(x, -22, 10, 18, o.c || p.m, 5) + L(x + 2, -6, x + 8, -6, p.d, 1.4, 'opacity=".35"')).join('') + R(-26, 0, 12, 16, o.c || p.m, 6) + R(-14, 24, 28, 14, o.c2 || p.s, 3),
    mask: (p, o) => P('M-22 -20C-22 -34 22 -34 22 -20V6C22 24 10 32 0 32C-10 32 -22 24 -22 6Z', o.c || p.l) + Q('-15,-10 -4,-8 -6,-2 -15,-4', p.d) + Q('15,-10 4,-8 6,-2 15,-4', p.d) + S('M-10 14Q0 22 10 14', p.d, 2.4) + Q('-22,-14 -34,-22 -24,-4', o.c2 || p.b) + Q('22,-14 34,-22 24,-4', o.c2 || p.b),
    bones: (p, o) => [45, -45].map(a => g(0, 0, 1, a, R(-3.5, -26, 7, 52, o.c || p.l, 2) + C(-4, -27, 5, o.c || p.l) + C(4, -27, 5, o.c || p.l) + C(-4, 27, 5, o.c || p.l) + C(4, 27, 5, o.c || p.l))).join(''),
    bomb: (p, o) => C(0, 6, 22, o.c || p.d) + C(-7, -1, 6, '#fff', 'opacity=".15"') + R(-6, -20, 12, 8, p.s, 2) + S('M0 -20Q4 -30 14 -32', WOOD, 2.6) + g(16, -33, 1, 0, star4(8, p.a) + star4(4, p.l)),
    furnace: (p, o) => R(-30, -26, 60, 56, o.c || p.s, 4) + R(-30, -32, 60, 8, o.c2 || p.m, 2) + R(-20, -12, 40, 30, p.d, 3) + g(0, 4, 0.55, 0, F.flame(p, {})) + [-12, -4, 4, 12].map(x => R(x - 1.2, -12, 2.4, 30, o.c || p.s)).join('') + R(-6, -50, 12, 18, o.c2 || p.m, 2),
    speed: (p, o) => [[-10, 0, 30], [0, 14, 22], [-4, -14, 24], [6, 26, 14]].map(([x, y, w]) => L(x - w, y, x, y, o.c || p.l, 2.4, 'opacity=".55"')).join(''),
    waves: (p, o) => [10, 20, 30].map((r, i) => S(`M${r * 0.6} ${-r}Q${r * 1.4} 0 ${r * 0.6} ${r}`, o.c || p.l, 2.6, `opacity="${0.7 - i * 0.18}"`)).join(''),
    swirl: (p, o) => S('M0 -30A30 30 0 1 1 -26 15', o.c || p.l, 2.4, 'opacity=".5"') + S('M0 -20A20 20 0 1 0 17 10', o.c || p.l, 2, 'opacity=".35"'),
    spiral: (p, o) => S('M0 0C4 -2 6 4 2 7C-4 11 -10 4 -8 -3C-5 -12 8 -14 13 -5C19 6 10 18 -2 18C-16 18 -22 4 -18 -8', o.c || p.a, 2.6),
    arcdots: (p, o) => S('M-44 18Q0 -42 44 18', o.c || p.l, 2.4, 'stroke-dasharray="2 7" opacity=".7"'),
    grass: (p, o) => Array.from({ length: 14 }, (_, i) => Q(`${-70 + i * 10},14 ${-66 + i * 10 + (i % 3) * 2},${-8 - (i % 4) * 5} ${-60 + i * 10},14`, o.c || p.near)).join(''),
    spark: (p, o) => star4(o.r || 8, o.c || p.glow) + star4((o.r || 8) * 0.45, '#fff', 'opacity=".8"'),
    horns: (p, o) => P('M-10 4C-30 0 -38 -20 -30 -36C-26 -22 -18 -14 -6 -12Z', o.c || p.l) + P('M10 4C30 0 38 -20 30 -36C26 -22 18 -14 6 -12Z', o.c || p.l),
    wings: (p, o) => [-1, 1].map(sx => P(`M0 0C${sx * 20} -26 ${sx * 44} -20 ${sx * 50} -8C${sx * 40} -8 ${sx * 34} 0 ${sx * 34} 6C${sx * 24} 2 ${sx * 12} 4 0 10Z`, o.c || p.l, 'opacity=".85"')).join(''),
    tree: (p, o) => R(-3, 0, 6, 20, WOOD2) + Q('0,-30 18,2 -18,2', o.c || '#3f6b48') + Q('0,-40 14,-12 -14,-12', o.c || '#4d7f57'),
  };

  // ---------- one composition per card ----------
  // [shape, x, y, scale, rotation, options]
  const A = {
    // Wardens
    shieldbearer: ['W', 'hills', [['glow', 100, 62, 1.1], ['sword', 78, 60, 0.95, -38], ['shield', 104, 64, 1.15, 0, { emb: 'chev' }]]],
    sentry: ['W', 'night', [['tower', 158, 58, 0.75], ['spear', 64, 66, 0.9, 0], ['helm', 100, 60, 1.05], ['shield', 62, 82, 0.4, -8, { emb: 'boss' }], ['shield', 138, 82, 0.4, 8, { emb: 'boss' }]]],
    spearman: ['W', 'hills', [['spear', 100, 66, 1, -32], ['spear', 100, 66, 1, 32], ['rshield', 100, 74, 0.72]]],
    medic: ['W', 'rays', [['disc', 100, 62, 1, 0, { r: 28, c: '#f2f6f9' }], ['plus', 100, 62, 0.85, 0, { c: '#d0433a' }], ['leaf', 140, 76, 0.75, 40], ['leaf', 60, 76, 0.75, -40], ['spark', 138, 34, 0.9], ['spark', 64, 38, 0.6]]],
    bastion: ['W', 'hills', [['wall', 100, 84, 1.15], ['tower', 66, 60, 0.85], ['tower', 134, 60, 0.85], ['shield', 100, 66, 0.55, 0, { emb: 'cross' }]]],
    captain: ['W', 'hills', [['banner', 124, 62, 1.1, 0, { c: '#f2c14e', e: '#3f7fb0' }], ['helm', 86, 68, 1, 0, { plume: 1, pc: '#e25c5c' }]]],
    pikewall: ['W', 'hills', [['wall', 100, 96, 1.2, 0, { c: '#9fb2c4' }], ['spear', 44, 70, 0.85, 28], ['spear', 74, 70, 0.85, 28], ['spear', 104, 70, 0.85, 28], ['spear', 134, 70, 0.85, 28], ['spear', 164, 70, 0.85, 28]]],
    watchtower: ['W', 'night', [['beam', 104, 44, 1], ['tower', 100, 62, 1.25]]],
    mend: ['W', 'rays', [['glow', 100, 62, 1.2], ['heart', 100, 64, 1.1, 0, { c: '#e25c5c' }], ['plus', 100, 60, 0.35, 0, { c: '#fff' }], ['spark', 136, 36, 0.9], ['spark', 62, 42, 0.7], ['spark', 144, 82, 0.5]]],
    holdline: ['W', 'hills', [['glow', 100, 64, 1.4], ['shield', 58, 68, 0.78, -6], ['shield', 142, 68, 0.78, 6], ['shield', 100, 64, 0.95]]],
    towershield: ['W', 'rays', [['glow', 100, 62, 1.2], ['tshield', 100, 64, 1.1], ['spark', 140, 34, 0.8], ['spark', 62, 86, 0.6]]],
    sanctuary: ['W', 'lattice', [['glow', 100, 62, 1.3], ['arch', 100, 66, 1.15], ['spark', 100, 58, 0.9], ['spark', 60, 40, 0.5], ['spark', 142, 36, 0.6]]],
    vanguard: ['W', 'hills', [['speed', 66, 58, 1], ['shield', 100, 64, 1.05, 0, { emb: 'arrow' }], ['sword', 132, 58, 0.8, 40]]],
    titan: ['W', 'night', [['glow', 100, 58, 1.5], ['golem', 100, 64, 1.05, 0, { c: '#c9d6e2', c2: '#3f7fb0', e: '#f2c14e' }], ['tshield', 146, 70, 0.6]]],
    laststand: ['W', 'dusk', [['sword', 100, 54, 1.1, 180], ['shield', 100, 72, 0.95, 0, { emb: 'crack' }]]],
    rampart: ['G', 'hills', [['wall', 100, 84, 1.2, 0, { c: '#e6d7b3' }], ['shield', 100, 52, 0.75, 0, { emb: 'boss', c: '#3f7fb0' }], ['spark', 140, 34, 0.8], ['spark', 60, 36, 0.6]]],
    renewal: ['G', 'rays', [['sun', 100, 56, 1.05], ['leaf', 70, 84, 0.8, -50, { c: '#6fbf73' }], ['leaf', 130, 84, 0.8, 50, { c: '#6fbf73' }], ['heart', 100, 58, 0.45, 0, { c: '#e25c5c' }]]],
    sentinel: ['T', 'hills', [['tshield', 100, 76, 0.7], ['helm', 100, 50, 0.8]]],
    steward: ['G', 'rays', [['shield', 100, 76, 0.95, 0, { c: '#3f7fb0', emb: 'chev' }], ['crown', 100, 38, 0.9]]],
    matron: ['G', 'rays', [['heart', 100, 76, 0.95, 0, { c: '#e25c5c' }], ['crown', 100, 38, 0.9], ['leaf', 64, 82, 0.6, -40, { c: '#6fbf73' }], ['leaf', 136, 82, 0.6, 40, { c: '#6fbf73' }]]],
    // Raiders
    cutpurse: ['R', 'night', [['figure', 82, 70, 1.05, 0, { eyes: 1 }], ['dagger', 106, 60, 0.9, 30], ['coin', 130, 78, 0.9], ['coin', 146, 66, 0.7], ['coin', 124, 94, 0.6]]],
    outrider: ['R', 'dusk', [['speed', 64, 64, 1.2], ['spear', 104, 66, 1.05, 90], ['rshield', 92, 74, 0.6, 0, { c: '#c0603a' }], ['spark', 162, 66, 0.6]]],
    skirmisher: ['R', 'hills', [['swirl', 100, 62, 1.3], ['dagger', 100, 66, 1.45, -38], ['dagger', 100, 66, 1.45, 38]]],
    berserker: ['R', 'rays', [['burst', 100, 60, 1.25, 0, { c: '#ff8a3d', c2: '#ffcf5c', n: 12 }], ['axe', 100, 66, 1.05, 32], ['axe', 100, 66, 1.05, -32, { flip: 1 }]]],
    scout: ['R', 'night', [['arcdots', 100, 70, 1.2], ['eye', 100, 56, 1.05, 0, { i: '#ffcf5c' }], ['spark', 48, 88, 0.6], ['spark', 152, 88, 0.6]]],
    raidcaptain: ['R', 'dusk', [['banner', 116, 60, 1.1, 0, { c: '#c0603a', e: '#ffcf5c' }], ['axe', 84, 66, 1, -20]]],
    marked: ['R', 'rings', [['target', 100, 62, 1.15, 0, { c: '#fbe5cf', c2: '#ff5a3d' }], ['dagger', 138, 40, 0.7, 135]]],
    ambush: ['R', 'night', [['eyes', 58, 92, 0.9], ['eyes', 146, 96, 0.8], ['dagger', 100, 58, 1.05, 24], ['grass', 100, 106, 1.1, 0, { c: '#3a1a10' }]]],
    warcry: ['R', 'rays', [['horn', 78, 70, 1.4]]],
    smoketrap: ['R', 'lattice', [['smoke', 100, 64, 1.2, 0, { c: '#d8cbbd' }], ['spark', 64, 40, 0.7], ['spark', 144, 44, 0.5]]],
    feint: ['R', 'hills', [['figure', 116, 68, 1.05, 0, { c: '#fbe5cf', op: 0.28 }], ['figure', 88, 68, 1.05, 0, { c: '#2a0f09', eyes: 1 }], ['arcdots', 104, 58, 0.6]]],
    bladedancer: ['R', 'rings', [['swirl', 100, 62, 1.2], ['saber', 100, 62, 0.9, 0], ['saber', 100, 62, 0.9, 120], ['saber', 100, 62, 0.9, 240]]],
    plunder: ['R', 'rays', [['chest', 100, 72, 1.05], ['spark', 136, 36, 0.8], ['spark', 64, 42, 0.6]]],
    reaver: ['R', 'rays', [['flame', 100, 62, 1.35, 0, { c: '#ff5a2a' }], ['axe', 100, 66, 1.15, -12]]],
    ghostblade: ['R', 'night', [['moon', 150, 36, 0.8, 0, { c: '#fbe5cf' }], ['sword', 96, 64, 1.15, 24, { ghost: 1, g: '#bfe6ff' }]]],
    blitz: ['G', 'rays', [['speed', 64, 64, 1.1, 0, { c: '#fff4d6' }], ['bolt', 104, 62, 1.3, 0, { c: '#ffe07a' }]]],
    shadeswarm: ['G', 'night', [['figure', 70, 70, 0.85, 0, { c: '#1f1606', eyes: 1, e: '#ffe07a' }], ['figure', 130, 70, 0.85, 0, { c: '#1f1606', eyes: 1, e: '#ffe07a' }], ['figure', 100, 66, 1, 0, { c: '#120d04', eyes: 1, e: '#ffe07a' }]]],
    shade: ['T', 'night', [['figure', 100, 66, 1.05, 0, { c: '#14181d', eyes: 1, e: '#9fd3ff' }], ['speed', 72, 62, 0.8]]],
    raidlord: ['G', 'rays', [['axe', 100, 84, 0.75, 34], ['axe', 100, 84, 0.75, -34, { flip: 1 }], ['crown', 100, 34, 0.85]]],
    shadow: ['G', 'night', [['moon', 100, 74, 1, 0, { c: '#fff4d6' }], ['crown', 100, 36, 0.85]]],
    // Neutral
    merc: ['N', 'hills', [['sword', 88, 62, 1.05, -22], ['coin', 128, 78, 0.85], ['coin', 142, 68, 0.65], ['tree', 166, 90, 0.8]]],
    draught: ['N', 'rays', [['potion', 100, 64, 1.15, 0, { c: '#e25c8c' }], ['spark', 136, 38, 0.6]]],
    oldmap: ['N', 'floor', [['map', 100, 62, 1.25]]],
    golem: ['N', 'hills', [['golem', 100, 64, 1, 0, { c: '#cfd6c2', c2: '#7f9a62', e: '#e6b84a' }]]],
    // Tokens made by enemies
    mite: ['ES', 'hills', [['bug', 100, 70, 0.95]]],
    drone: ['EC', 'night', [['hexdrone', 100, 62, 1.1]]],
    // Scrappers
    e_grunt: ['EB', 'hills', [['club', 120, 58, 0.95, 20], ['figure', 92, 70, 1.15, 0, { c: '#170605', eyes: 1 }]]],
    e_skulker: ['EB', 'night', [['grass', 100, 104, 1.2, 0, { c: '#2a0b08' }], ['eyes', 100, 80, 1.1], ['dagger', 140, 64, 0.7, 40]]],
    e_brute: ['EB', 'rays', [['burst', 100, 58, 1, 0, { c: '#ff9f43', c2: '#ffd9cc' }], ['fist', 100, 66, 1.1, 0, { c: '#b33a2a', c2: '#bfa89a' }]]],
    e_rusher: ['EB', 'dusk', [['speed', 74, 62, 1.2], ['figure', 108, 66, 1.05, 12, { c: '#170605', eyes: 1 }], ['arrow', 120, 92, 0.6]]],
    e_firebomb: ['EB', 'rays', [['bomb', 100, 66, 1.15], ['flame', 140, 84, 0.45], ['flame', 60, 88, 0.35]]],
    e_whoop: ['EB', 'rays', [['horn', 78, 70, 1.35, 0, { c: '#e8d35a', b: '#b33a2a' }]]],
    e_ringleader: ['EB', 'rings', [['mask', 100, 64, 1.05, 0, { c: '#ffd9cc' }], ['crown', 100, 30, 0.6, 0, { c: '#ff9f43', c2: '#b33a2a' }]]],
    e_scavenge: ['EB', 'floor', [['bones', 100, 62, 0.95], ['coin', 136, 80, 0.7], ['coin', 64, 84, 0.6]]],
    // Hexers
    e_cultist: ['EH', 'lattice', [['hood', 100, 66, 1.1]]],
    e_glyph: ['EH', 'lattice', [['rune', 100, 62, 1.15]]],
    e_stunbolt: ['EH', 'rays', [['bolt', 100, 62, 1.2], ['spark', 66, 40, 0.8, 0, { c: '#c6ff5e' }], ['spark', 136, 44, 0.6, 0, { c: '#c6ff5e' }], ['spark', 140, 86, 0.5, 0, { c: '#c6ff5e' }]]],
    e_stalker: ['EH', 'night', [['claw', 130, 70, 0.85, 0, { c: '#ff5fa2' }], ['eye', 84, 58, 0.9, 0, { c: '#efe2ff', i: '#c6ff5e' }]]],
    e_warlock: ['EH', 'rings', [['hood', 96, 70, 1.05], ['orb', 138, 46, 0.9]]],
    e_drain: ['EH', 'rings', [['spiral', 100, 58, 1.3, 0, { c: '#ff5fa2' }], ['drop', 100, 88, 0.55, 0, { c: '#ff5fa2' }]]],
    e_ritual: ['EH', 'lattice', [['rune', 100, 62, 1, 0, { c: '#ff5fa2' }], ['flame', 56, 88, 0.35, 0, { c: '#c6ff5e' }], ['flame', 144, 88, 0.35, 0, { c: '#c6ff5e' }], ['flame', 100, 22, 0.3, 0, { c: '#c6ff5e' }]]],
    // Swarm
    e_brood: ['ES', 'hills', [['egg', 48, 94, 0.55], ['egg', 152, 94, 0.5], ['egg', 64, 100, 0.45], ['bug', 100, 66, 1.45, 0, { c: '#6a9330' }]]],
    e_mites: ['ES', 'hills', [['bug', 66, 84, 0.6, -10], ['bug', 138, 84, 0.6, 12], ['bug', 102, 64, 0.75, 4]]],
    e_leaper: ['ES', 'night', [['arcdots', 92, 76, 1], ['bug', 128, 54, 0.85, -24]]],
    e_gnasher: ['ES', 'rays', [['jaws', 100, 62, 1.15]]],
    e_spitter: ['ES', 'hills', [['bug', 74, 76, 0.85, -12], ['drop', 140, 52, 0.55, 70, { c: '#c6ff5e' }], ['drop', 160, 44, 0.35, 70, { c: '#c6ff5e' }]]],
    e_frenzy: ['ES', 'rays', [['jaws', 100, 60, 0.95, 0, { c: '#6a9330' }], ['drop', 56, 86, 0.45, 0, { c: '#e0553b' }], ['drop', 146, 90, 0.4, 0, { c: '#e0553b' }]]],
    e_spawning: ['ES', 'rings', [['egg', 100, 66, 1.4, 0, { cracked: 1 }], ['bug', 136, 92, 0.45]]],
    // Warband
    e_shieldguard: ['EW', 'hills', [['spear', 136, 60, 0.85, 14], ['shield', 98, 66, 1.1, 0, { emb: 'skull', c: '#46454f', rim: '#b9bcc6' }]]],
    e_veteran: ['EW', 'hills', [['sword', 132, 64, 0.9, 28], ['helm', 94, 62, 1.15, 0, { scar: 1 }]]],
    e_archer: ['EW', 'night', [['bow', 96, 62, 1.1]]],
    e_drums: ['EW', 'rays', [['drum', 100, 70, 1.1, 0, { c: '#d0433a' }]]],
    e_knight: ['EW', 'dusk', [['spear', 132, 64, 0.9, 20], ['helm', 94, 64, 1.1, 0, { plume: 1, pc: '#d0433a' }]]],
    e_shieldwall: ['EW', 'hills', [['shield', 56, 70, 0.8, -6, { emb: 'skull', c: '#46454f' }], ['shield', 144, 70, 0.8, 6, { emb: 'skull', c: '#46454f' }], ['shield', 100, 66, 0.95, 0, { emb: 'skull', c: '#46454f' }]]],
    e_warlord: ['EW', 'rays', [['axe', 136, 66, 0.9, 24, { flip: 1 }], ['helm', 92, 70, 1, 0, { c: '#b9bcc6' }], ['crown', 92, 36, 0.6, 0, { c: '#e0b34a', c2: '#d0433a' }]]],
    e_muster: ['EW', 'dusk', [['banner', 56, 64, 0.8, 0, { c: '#d0433a' }], ['banner', 136, 64, 0.8, 0, { c: '#d0433a' }], ['banner', 96, 58, 1, 0, { c: '#e0b34a', e: '#d0433a' }]]],
    // Colossus
    e_golem: ['EC', 'floor', [['golem', 100, 60, 1.1, 0, { c: '#c9b49a', c2: '#b8752c', e: '#ffb12e' }]]],
    e_drones: ['EC', 'night', [['hexdrone', 72, 58, 0.85, -8], ['hexdrone', 132, 70, 0.85, 8], ['spark', 102, 44, 0.7, 0, { c: '#ffb12e' }], ['spark', 104, 90, 0.5, 0, { c: '#ffb12e' }]]],
    e_hammer: ['EC', 'floor', [['burst', 100, 92, 0.9, 0, { c: '#ffb12e', c2: '#ffe8c7' }], ['hammer', 100, 58, 1.05, 18]]],
    e_quake: ['EC', 'floor', [['crack', 100, 98, 1.7, 0, { c: '#0a0502' }], ['burst', 100, 56, 0.7, 0, { c: '#ffb12e', c2: '#ffe8c7', n: 8 }]]],
    e_enforcer: ['EC', 'floor', [['chain', 100, 90, 1.3], ['hammer', 100, 54, 1, -18]]],
    e_overload: ['EC', 'rays', [['gear', 100, 62, 1.05, 0, { c: '#c9b49a', c2: '#b8752c' }], ['bolt', 100, 62, 1.05, 0, { c: '#ffe07a' }]]],
    e_rampage: ['EC', 'rays', [['burst', 100, 60, 1.2, 0, { c: '#ff5a2a', c2: '#ffb12e', n: 12 }], ['horns', 100, 56, 1.05, 0, { c: '#ffe8c7' }], ['eyes', 100, 64, 1, 0, { c: '#ffe8c7' }]]],
    e_stoke: ['EC', 'floor', [['furnace', 100, 64, 1.05]]],
  };
  const KIND_BG = { unit: 'hills', spell: 'rays', enchant: 'lattice', ruler: 'rays' };

  const cache = {};
  window.ART = function (id) {
    if (cache[id]) return cache[id];
    const d = CARDS[id] || {};
    const spec = A[id] || [d.enemy ? 'EB' : d.fac === 'R' ? 'R' : d.fac === 'N' ? 'N' : 'W', KIND_BG[d.type] || 'hills', [['disc', 100, 62, 0.8]]];
    const [pk, bg, parts] = spec, p = PAL[pk], r = rng(hash(id));
    const body = parts.map(([k, x, y, s, rot, o]) => { const b = F[k](p, o || {}); return g(x, y, s, rot, o && o.flip ? `<g transform="scale(-1 1)">${b}</g>` : b); }).join('');
    // Each picture becomes one cached image, so cards on screen cost no more than a plain <img>.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120" viewBox="0 0 200 120">${sky(p)}${BG[bg](p, r)}${body}</svg>`;
    let src;
    try { src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); } catch (e) { src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
    return (cache[id] = `<img src="${src}" alt="" draggable="false" decoding="async">`);
  };
  window.ART_IDS = Object.keys(A);
}
