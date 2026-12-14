// Card art: small geometric scenes drawn as inline SVG, one composition per card.
// ART(id) returns an <svg> string (cached). Flat colours only, so the same art can
// appear many times on a page without clashing gradient ids.
'use strict';
{
  // ---------- palettes ----------
  // sky: four bands from the top down; far/near: hill ridges; ground; m: main; l: light; d: dark; s: metal; a: accent; b: second accent
  const PAL = {
    // Dragontierra factions
    D: { sky: ['#3a0d12', '#561520', '#7a2129', '#a13a2c'], far: '#5c1a1e', near: '#421216', ground: '#2a0b0d', m: '#b8323a', l: '#fbe9d2', d: '#1f0709', s: '#d9cbb8', a: '#f2c14e', b: '#ff7a2a', glow: '#ffd98a' },
    A: { sky: ['#141a3a', '#1d2652', '#283670', '#3a4c92'], far: '#22305e', near: '#18224a', ground: '#101733', m: '#6a5ad6', l: '#eae8ff', d: '#0b0f24', s: '#c3c8e6', a: '#5fe0d6', b: '#d36cff', glow: '#b8fff6' },
    I: { sky: ['#2d4a6b', '#3f6688', '#6b93a8', '#a9c6b4'], far: '#5f8f4a', near: '#4a7a3a', ground: '#355a2a', m: '#c98a3a', l: '#fbf3df', d: '#2a2012', s: '#d8cdb0', a: '#f2d04e', b: '#d0573a', glow: '#fff2b0' },
    L: { sky: ['#0c1f22', '#12302f', '#1a4440', '#285c52'], far: '#163a33', near: '#0f2a25', ground: '#0a1d19', m: '#4fb38a', l: '#e6fbf2', d: '#06120f', s: '#bfe0d6', a: '#d9e8ff', b: '#9be36a', glow: '#e9fff0' },
    W: { sky: ['#16201a', '#223026', '#2f4434', '#47624a'], far: '#26362a', near: '#1b271f', ground: '#121a14', m: '#6f8a5a', l: '#e8eedc', d: '#080b09', s: '#b8c0ad', a: '#a6ff5c', b: '#a04ad6', glow: '#d6ff9e' },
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
    // ----- creatures and things of Dragontierra -----
    dragon: (p, o) => { const c = o.c || p.m, l = o.l || p.l; return P('M2 -18C-8 -34 -22 -40 -32 -36C-22 -30 -14 -22 -8 -12Z', o.h || p.s) + P('M-34 44C-32 14 -20 -8 -2 -18L20 -22L38 -12L34 -5L16 -4L30 4L14 8C0 10 -12 22 -14 44Z', c) + P('M-26 44C-24 20 -14 4 0 -4L6 2C-6 10 -12 26 -14 44Z', l, 'opacity=".22"') + [[-18, 18], [-14, 8], [-8, -1]].map(([x, y]) => Q(`${x},${y} ${x - 9},${y - 6} ${x - 3},${y + 3}`, o.h || p.s)).join('') + C(14, -13, 3, o.e || p.a) + E(14.5, -13, 0.9, 2.4, p.d) + (o.fire ? Q('32,2 70,-8 70,16', p.b, 'opacity=".85"') + Q('32,3 60,-1 60,9', p.a) : ''); },
    wyrm: (p, o) => F.wings(p, { c: o.w || p.s }) + E(0, 12, 22, 14, o.c || p.m) + g(14, -10, 0.7, 0, F.dragon(p, o)) + P('M-20 18C-40 22 -50 10 -56 -2C-46 6 -36 10 -22 8Z', o.c || p.m),
    scales: (p, o) => Array.from({ length: 12 }, (_, i) => { const x = -30 + (i % 4) * 20 + (Math.floor(i / 4) % 2) * 10, y = -18 + Math.floor(i / 4) * 16; return P(`M${x - 10} ${y}A10 10 0 0 0 ${x + 10} ${y}Z`, o.c || p.m) + P(`M${x - 7} ${y + 1}A7 7 0 0 0 ${x + 7} ${y + 1}Z`, p.l, 'opacity=".15"'); }).join(''),
    mouse: (p, o) => { const c = o.c || '#a89a8a'; return C(-17, -16, 12, c) + C(17, -16, 12, c) + C(-17, -16, 7, '#e8a5a5') + C(17, -16, 7, '#e8a5a5') + E(0, 4, 19, 17, c) + E(0, 13, 9, 7, '#d9cdbf') + C(0, 15, 3, p.d) + C(-7, 1, 2.8, p.d) + C(7, 1, 2.8, p.d) + C(-6, 0, 0.9, '#fff') + C(8, 0, 0.9, '#fff') + [-1, 1].map(s => L(s * 6, 15, s * 26, 11, p.d, 0.8, 'opacity=".6"') + L(s * 6, 16, s * 26, 18, p.d, 0.8, 'opacity=".6"')).join(''); },
    hare: (p, o) => { const c = o.c || '#c9a77c'; return [-1, 1].map(s => g(s * 9, -22, 1, s * 12, E(0, 0, 6, 20, c) + E(0, 1, 3, 15, '#e8b5a5'))).join('') + E(0, 6, 17, 16, c) + E(0, 14, 8, 6, '#efe2cf') + C(0, 13, 2.4, '#7a4a3a') + C(-7, 3, 2.8, p.d) + C(7, 3, 2.8, p.d); },
    badger: (p, o) => P('M-22 -8C-22 -24 22 -24 22 -8L12 22C6 28 -6 28 -12 22Z', '#e9e6df') + P('M-22 -8C-22 -20 -14 -24 -8 -24L-4 20L-12 22Z', '#2b2b2e') + P('M22 -8C22 -20 14 -24 8 -24L4 20L12 22Z', '#2b2b2e') + C(-18, -20, 5, '#2b2b2e') + C(18, -20, 5, '#2b2b2e') + C(0, 22, 4, p.d) + C(-8, 2, 2.4, p.d) + C(8, 2, 2.4, p.d),
    fox: (p, o) => { const c = o.c || '#d9692a'; return Q('-24,-30 -10,-10 -24,-4', c) + Q('24,-30 10,-10 24,-4', c) + Q('-20,-24 -12,-12 -20,-8', p.d, 'opacity=".5"') + Q('20,-24 12,-12 20,-8', p.d, 'opacity=".5"') + P('M-26 -8C-20 -18 20 -18 26 -8L0 28Z', c) + P('M-26 -8L-8 6L0 28Z', '#f6ead8') + P('M26 -8L8 6L0 28Z', '#f6ead8') + C(0, 26, 3, p.d) + E(-9, -2, 2.6, 2, p.d) + E(9, -2, 2.6, 2, p.d); },
    owl: (p, o) => { const c = o.c || '#8a6a48'; return Q('-20,-26 -12,-14 -22,-12', c) + Q('20,-26 12,-14 22,-12', c) + E(0, 4, 24, 28, c) + E(0, 12, 14, 18, '#d9c4a0') + C(-10, -6, 9, '#f2e8d0') + C(10, -6, 9, '#f2e8d0') + C(-10, -6, 4.5, o.e || p.a) + C(10, -6, 4.5, o.e || p.a) + C(-10, -6, 2, p.d) + C(10, -6, 2, p.d) + Q('-3,2 3,2 0,9', '#e0a03a'); },
    stag: (p, o) => { const c = o.c || '#9a6a40', a = o.a2 || '#e9dcc0'; return [-1, 1].map(s => S(`M${s * 8} -16C${s * 14} -30 ${s * 24} -36 ${s * 34} -44M${s * 18} -30L${s * 14} -44M${s * 26} -38L${s * 30} -52M${s * 28} -40L${s * 40} -36`, a, 3.4)).join('') + [-1, 1].map(s => E(s * 16, -12, 8, 4, c)).join('') + P('M-12 -18C-14 -4 -8 18 0 26C8 18 14 -4 12 -18C6 -22 -6 -22 -12 -18Z', c) + E(0, 22, 6, 5, p.d) + C(-6, -6, 2.4, p.d) + C(6, -6, 2.4, p.d); },
    bear: (p, o) => { const c = o.c || '#6b4a30'; return C(-18, -18, 9, c) + C(18, -18, 9, c) + C(-18, -18, 4.5, p.d, 'opacity=".4"') + C(18, -18, 4.5, p.d, 'opacity=".4"') + E(0, 2, 26, 24, c) + E(0, 12, 12, 9, '#c9a77c') + E(0, 8, 4.5, 3.5, p.d) + C(-10, -4, 2.8, p.d) + C(10, -4, 2.8, p.d); },
    boar: (p, o) => { const c = o.c || '#5a3a2a'; return Q('-20,-24 -10,-12 -24,-8', c) + Q('20,-24 10,-12 24,-8', c) + P('M-22 -12C-22 -24 22 -24 22 -12L16 18C10 26 -10 26 -16 18Z', c) + R(-12, 10, 24, 14, '#b88a7a', 7) + C(-5, 17, 2.4, p.d) + C(5, 17, 2.4, p.d) + P('M-14 18C-22 14 -24 4 -20 -2C-18 6 -16 10 -10 14Z', '#f2ead8') + P('M14 18C22 14 24 4 20 -2C18 6 16 10 10 14Z', '#f2ead8') + C(-8, -4, 2.6, o.e || '#ff6a3a') + C(8, -4, 2.6, o.e || '#ff6a3a') + Q(Array.from({ length: 5 }, (_, i) => `${-10 + i * 5},-22 ${-7.5 + i * 5},-32`).join(' ') + ' 10,-22', c); },
    chitter: (p, o) => { const c = o.c || '#4a8a6a'; return [-1, 1].map(s => S(`M${s * 5} -34C${s * 10} -46 ${s * 18} -50 ${s * 24} -48`, c, 2.4)).join('') + [-1, 1].map(s => S(`M${s * 12} -6L${s * 28} -14L${s * 34} -2M${s * 12} 6L${s * 26} 12L${s * 30} 24`, c, 3.2)).join('') + E(0, 10, 13, 22, c) + E(0, -24, 10, 11, c) + E(-4, -26, 3.6, 4.6, o.e || p.a) + E(4, -26, 3.6, 4.6, o.e || p.a) + P('M-12 -4H12L8 20H-8Z', o.arm || p.s, 'opacity=".9"') + L(-8, 4, 8, 4, p.d, 1, 'opacity=".3"') + L(-8, 12, 8, 12, p.d, 1, 'opacity=".3"'); },
    elf: (p, o) => { const c = o.c || p.m, sk = o.sk || '#efd9c3', h = o.hair || '#e9dca0'; return P('M-18 -14C-20 -38 20 -38 18 -14L22 30H-22Z', h) + Q('-13,-20 -28,-28 -13,-12', sk) + Q('13,-20 28,-28 13,-12', sk) + E(0, -18, 12, 14, sk) + Q('-20,4 20,4 26,44 -26,44', c) + Q('-6,4 6,4 0,18', sk) + C(-4.5, -18, 1.6, p.d) + C(4.5, -18, 1.6, p.d) + (o.circlet ? S('M-12 -26Q0 -30 12 -26', p.a, 2) + C(0, -28, 2, o.e || p.a) : ''); },
    witch: (p, o) => { const c = o.c || '#2a1a32'; return Q('-6,-60 -26,-14 18,-14', c) + Q('-6,-60 0,-40 8,-48', c) + E(-4, -14, 32, 6, c) + R(-20, -18, 32, 4, o.band || p.b) + P('M-16 -10C-16 4 8 4 8 -10Z', o.sk || '#9fb08a') + C(-9, -6, 1.6, o.e || p.a) + C(1, -6, 1.6, o.e || p.a) + Q('-4,-4 -2,2 -6,0', o.sk || '#9fb08a') + Q('-22,-8 14,-8 24,40 -32,40', c); },
    skull: (p, o) => { const c = o.c || p.l; return P('M-20 2C-24 -26 24 -26 20 2C20 10 14 12 12 18H-12C-14 12 -20 10 -20 2Z', c) + E(-8, -2, 6, 7, p.d) + E(8, -2, 6, 7, p.d) + (o.e ? C(-8, -1, 2.4, o.e) + C(8, -1, 2.4, o.e) : '') + Q('0,6 -3,12 3,12', p.d) + R(-11, 18, 22, 9, c, 2) + [-6, -2, 2, 6].map(x => L(x, 19, x, 26, p.d, 1, 'opacity=".5"')).join(''); },
    book: (p, o) => P('M0 -16C-12 -24 -30 -24 -40 -18V22C-30 16 -12 16 0 24Z', o.c || '#f2ead8') + P('M0 -16C12 -24 30 -24 40 -18V22C30 16 12 16 0 24Z', o.c || '#e6dcc4') + L(0, -16, 0, 24, p.d, 1.2, 'opacity=".4"') + [-8, -2, 4, 10].map(y => L(-32, y - 4, -8, y - 2, p.d, 1, 'opacity=".25"') + L(8, y - 2, 32, y - 4, p.d, 1, 'opacity=".25"')).join('') + (o.glow ? C(0, -30, 12, p.glow, 'opacity=".5"') + g(0, -30, 1, 0, star4(9, p.a)) : ''),
    staff: (p, o) => R(-2.4, -30, 4.8, 74, WOOD, 2) + S('M0 -30C-10 -36 -10 -48 0 -50C10 -48 10 -36 0 -30', WOOD2, 3) + C(0, -42, 7, o.c || p.a) + C(0, -42, 12, o.c || p.a, 'opacity=".25"') + C(-2, -44, 2.4, '#fff', 'opacity=".7"'),
    cauldron: (p, o) => E(0, -12, 30, 8, o.brew || p.a) + [[-12, -18, 5], [6, -22, 4], [16, -16, 3]].map(([x, y, r]) => C(x, y, r, o.brew || p.a, 'opacity=".7"')).join('') + P('M-32 -12C-34 20 34 20 32 -12Z', '#26262a') + E(0, -12, 32, 6, 'none', 'stroke="#3a3a40" stroke-width="3"') + R(-26, 14, 6, 10, '#26262a') + R(20, 14, 6, 10, '#26262a') + g(0, 30, 0.6, 0, F.flame(p, { c: p.b })),
    tomb: (p, o) => P('M-18 34V-14C-18 -32 18 -32 18 -14V34Z', o.c || '#8a8f88') + P('M-18 34V-14C-18 -32 0 -32 0 -32V34Z', '#fff', 'opacity=".08"') + R(-2.5, -20, 5, 24, p.d, 1, 'opacity=".5"') + R(-9, -13, 18, 5, p.d, 1, 'opacity=".5"') + R(-28, 30, 56, 6, p.ground || p.d),
    ghost: (p, o) => P('M-18 30C-22 4 -20 -30 0 -30C20 -30 22 4 18 30L12 22L6 30L0 22L-6 30L-12 22Z', o.c || p.l, 'opacity=".8"') + E(-7, -12, 3.6, 5, p.d) + E(7, -12, 3.6, 5, p.d) + E(0, 2, 4, 6, p.d, 'opacity=".7"'),
    hand: (p, o) => P('M-14 40V6C-16 -4 -20 -14 -18 -18C-14 -20 -10 -10 -8 -4V-26C-8 -32 -2 -32 -2 -26V-6V-32C-2 -38 4 -38 4 -32V-6V-28C4 -34 10 -34 10 -28V-4V-20C10 -26 16 -26 16 -20V14C16 26 8 40 8 40Z', o.c || p.l),
    mushroom: (p, o) => R(-5, -2, 10, 24, '#efe6d0', 3) + P('M-22 0C-22 -26 22 -26 22 0Z', o.c || '#c0453a') + [[-10, -10, 3], [6, -14, 2.6], [12, -5, 2.2], [-2, -4, 2]].map(([x, y, r]) => C(x, y, r, '#f6ead8')).join(''),
    vine: (p, o) => S('M-50 20C-30 -10 -10 30 10 0S40 -10 50 -20', o.c || '#3f8a4a', 3.4) + [[-36, 4, -30], [-8, 12, 30], [18, -4, -40], [40, -14, 20]].map(([x, y, r]) => g(x, y, 0.35, r, F.leaf(p, { c: o.lc || '#6fbf73' }))).join('') + [[-24, 8], [4, 6], [30, -8]].map(([x, y]) => Q(`${x},${y} ${x + 3},${y - 7} ${x + 6},${y}`, o.c || '#3f8a4a')).join(''),
    spire: (p, o) => Q('0,-56 12,-30 10,40 -10,40 -12,-30', o.c || p.s) + Q('0,-56 12,-30 10,40 0,40', '#fff', 'opacity=".12"') + R(-16, -30, 32, 6, o.c2 || p.m, 1) + R(-14, 4, 28, 5, o.c2 || p.m, 1) + C(0, -40, 4, o.e || p.a) + C(0, -40, 9, o.e || p.a, 'opacity=".3"') + R(-3, 14, 6, 10, p.glow, 3, 'opacity=".8"'),
    crystal: (p, o) => Q('0,-30 14,-8 8,28 -8,28 -14,-8', o.c || p.a) + Q('0,-30 14,-8 8,28 0,28', '#fff', 'opacity=".25"') + Q('0,-30 -14,-8 0,-4 14,-8', '#fff', 'opacity=".2"'),
    scroll: (p, o) => R(-26, -18, 52, 36, '#efe2c0', 2) + R(-30, -22, 8, 44, '#d9c79a', 4) + R(22, -22, 8, 44, '#d9c79a', 4) + [-8, 0, 8].map(y => L(-16, y, 16, y, p.d, 1.2, 'opacity=".3"')).join('') + (o.seal ? C(10, 12, 6, o.seal) : ''),
    lance: (p, o) => R(-2.4, -40, 4.8, 80, WOOD, 2) + Q('0,-60 6,-36 -6,-36', p.s) + Q('-12,-6 12,-6 6,6 -6,6', o.g || p.a) + R(-3, 10, 6, 14, o.g || p.m, 2) + P('M2 -36H20L14 -30L20 -24H2Z', o.pen || p.b),
    trap: (p, o) => E(0, 8, 34, 8, p.d, 'opacity=".5"') + [-1, 1].map(s => P(`M-30 4C-26 ${s * -22} 26 ${s * -22} 30 4Z`, o.c || p.s, `transform="scale(1 ${s === 1 ? 1 : 0.6}) translate(0 ${s === 1 ? 0 : 6})"`)).join('') + Q(Array.from({ length: 7 }, (_, i) => `${-24 + i * 8},2 ${-20 + i * 8},-8`).join(' ') + ' 28,2', p.l),
    feather: (p, o) => P('M-20 30C-10 0 8 -24 24 -34C18 -16 6 10 -14 28Z', o.c || p.l) + S('M-22 34C-6 4 10 -18 24 -34', p.d, 1.2, 'opacity=".4"'),
    paw: (p, o) => E(0, 8, 12, 10, o.c || p.l) + [[-12, -6], [-4, -12], [4, -12], [12, -6]].map(([x, y]) => E(x, y, 4.2, 5, o.c || p.l)).join(''),
    hourglass: (p, o) => R(-18, -30, 36, 5, WOOD, 2) + R(-18, 25, 36, 5, WOOD, 2) + P('M-14 -25H14L2 0L14 25H-14L-2 0Z', p.l, 'opacity=".6"') + Q('-10,-22 10,-22 0,-4', o.c || p.a) + Q('-12,24 12,24 0,10', o.c || p.a),
    web: (p, o) => [0, 45, 90, 135].map(a => g(0, 0, 1, a, L(-34, 0, 34, 0, o.c || p.l, 1, 'opacity=".5"'))).join('') + [12, 22, 32].map(r => Q(polyStar(4, r, r * 0.92, Math.PI / 8), 'none', `stroke="${o.c || p.l}" stroke-width="1" opacity=".5"`)).join(''),
  };

  // ---------- one composition per card ----------
  // [shape, x, y, scale, rotation, options]
  const A = {
    // ---------- Drakengarde ----------
    d_recruit: ['D', 'hills', [['spear', 70, 64, 0.85, -8], ['helm', 104, 58, 0.9], ['shield', 104, 84, 0.55, 0, { emb: 'chev' }]]],
    d_sergeant: ['D', 'hills', [['spear', 92, 64, 1, -28], ['spear', 108, 64, 1, 28], ['helm', 100, 74, 0.7, 0, { plume: 1, pc: '#f2c14e' }]]],
    d_marksman: ['D', 'night', [['bow', 92, 62, 1.05, 90], ['target', 152, 40, 0.5, 0, { c: '#fbe9d2', c2: '#ff7a2a' }]]],
    d_shieldknight: ['D', 'hills', [['shield', 62, 70, 0.75, -8, { emb: 'boss' }], ['shield', 138, 70, 0.75, 8, { emb: 'boss' }], ['shield', 100, 64, 1.05, 0, { emb: 'cross' }]]],
    d_squire: ['D', 'dusk', [['flame', 140, 74, 0.6], ['helm', 92, 62, 1], ['sword', 140, 60, 0.6, 30]]],
    d_initiate: ['D', 'rays', [['egg', 100, 70, 1.2, 0, { cracked: 1, c: '#f2c14e' }], ['flame', 100, 40, 0.45]]],
    d_herald: ['D', 'rays', [['horn', 84, 70, 1.15, 0, { c: '#f2c14e', b: '#b8323a' }], ['banner', 150, 64, 0.7]]],
    d_lancer: ['D', 'dusk', [['speed', 56, 64, 1.1], ['lance', 108, 64, 1, 72], ['helm', 92, 76, 0.6, 0, { plume: 1 }]]],
    d_gate: ['D', 'hills', [['wall', 100, 86, 1.15, 0, { c: '#c9b8a0' }], ['arch', 100, 70, 0.9], ['banner', 58, 50, 0.6], ['banner', 150, 50, 0.6]]],
    d_chaplain: ['D', 'rays', [['glow', 100, 60, 1.2], ['book', 100, 72, 0.9, 0, { glow: 1 }], ['hood', 100, 42, 0.5, 0, { c: '#b8323a' }]]],
    d_volley: ['D', 'night', [['arrow', 60, 40, 0.7, 20, { c: '#ff7a2a' }], ['arrow', 92, 52, 0.7, 25, { c: '#ff7a2a' }], ['arrow', 124, 40, 0.7, 20, { c: '#ff7a2a' }], ['flame', 140, 92, 0.5], ['flame', 76, 96, 0.4]]],
    d_valour: ['D', 'rays', [['scroll', 100, 62, 1.15, 0, { seal: '#b8323a' }], ['sword', 100, 62, 0.6, 90]]],
    d_rally: ['D', 'hills', [['banner', 100, 62, 1.1, 0, { c: '#b8323a', e: '#f2c14e' }], ['shield', 62, 84, 0.45], ['shield', 138, 84, 0.45]]],
    d_banner: ['D', 'lattice', [['banner', 100, 62, 1.2, 0, { c: '#f2c14e', e: '#b8323a' }], ['dragon', 118, 38, 0.28, 0, { c: '#b8323a' }]]],
    d_dragonknight: ['D', 'dusk', [['wings', 100, 58, 1, 0, { c: '#b8323a' }], ['helm', 100, 62, 1, 0, { plume: 1, pc: '#ff7a2a' }], ['lance', 148, 64, 0.7, 20]]],
    d_veteran: ['D', 'hills', [['sword', 130, 62, 0.9, 30], ['helm', 92, 62, 1.1, 0, { scar: 1, plume: 1 }], ['shield', 70, 86, 0.4]]],
    d_duelist: ['D', 'rings', [['saber', 90, 62, 1, -20], ['saber', 110, 62, 1, 20, { flip: 1 }], ['flame', 100, 92, 0.4]]],
    d_scales: ['D', 'rays', [['scales', 100, 62, 1.1, 0, { c: '#b8323a' }], ['glow', 100, 62, 0.9]]],
    d_edict: ['D', 'rays', [['scroll', 100, 66, 1, 0, { seal: '#f2c14e' }], ['crown', 100, 30, 0.6]]],
    d_wyvern: ['D', 'night', [['wyrm', 100, 58, 0.85, 0, { c: '#7a2129', w: '#d9cbb8' }], ['lance', 128, 56, 0.45, 60]]],
    d_captain: ['D', 'hills', [['tower', 150, 60, 0.8], ['helm', 90, 62, 1.05, 0, { plume: 1, pc: '#f2c14e' }], ['banner', 56, 62, 0.7]]],
    d_awaken: ['D', 'rays', [['glow', 100, 62, 1.4], ['dragon', 100, 64, 0.9, 0, { c: '#ff7a2a' }], ['spark', 52, 40, 0.8]]],
    d_ballista: ['D', 'floor', [['arrow', 110, 54, 1.3, -8], ['gear', 74, 82, 0.6], ['gear', 130, 82, 0.6]]],
    d_courier: ['D', 'dusk', [['speed', 62, 62, 1.1], ['scroll', 112, 60, 0.75, -10, { seal: '#b8323a' }]]],
    d_coronation: ['D', 'rays', [['crown', 100, 36, 0.8], ['shield', 100, 76, 0.85, 0, { emb: 'boss', c: '#f2c14e', e: '#b8323a' }]]],
    d_breath: ['D', 'dusk', [['dragon', 60, 62, 1, 0, { fire: 1 }], ['burst', 156, 60, 0.6, 0, { c: '#ff7a2a', c2: '#ffd98a' }]]],
    d_matriarch: ['D', 'rays', [['glow', 100, 62, 1.5], ['dragon', 96, 62, 1.1, 0, { c: '#b8323a', e: '#ffd98a' }], ['crown', 112, 28, 0.45]]],
    d_mandate: ['D', 'rays', [['dragon', 62, 66, 0.7, 0, { c: '#b8323a' }], ['dragon', 140, 66, 0.7, 0, { c: '#ff7a2a', flip: 1 }], ['crown', 100, 30, 0.6]]],
    d_phalanx: ['D', 'hills', [['shield', 44, 72, 0.6], ['shield', 78, 70, 0.66], ['shield', 122, 70, 0.66], ['shield', 156, 72, 0.6], ['spear', 100, 60, 1, 0]]],
    d_charge: ['D', 'dusk', [['speed', 52, 66, 1.2], ['lance', 100, 62, 1, 70], ['lance', 118, 80, 0.8, 70], ['banner', 150, 52, 0.6]]],
    d_pilgrim: ['D', 'night', [['tower', 140, 60, 1.05, 0, { c: '#c9b8a0' }], ['figure', 76, 72, 0.9, 0, { c: '#1f0709' }], ['staff', 92, 72, 0.6]]],
    d_treasury: ['D', 'floor', [['chest', 100, 72, 1.05], ['coin', 64, 92, 0.7], ['coin', 140, 94, 0.6], ['crown', 100, 36, 0.5]]],
    d_scion: ['D', 'rays', [['glow', 100, 58, 1.6], ['wyrm', 100, 62, 1.1, 0, { c: '#b8323a', w: '#ff7a2a', e: '#fff' }]]],
    d_commander: ['D', 'rays', [['banner', 140, 60, 0.9, 0, { c: '#b8323a', e: '#f2c14e' }], ['helm', 90, 66, 1.05, 0, { plume: 1, pc: '#f2c14e' }], ['crown', 90, 30, 0.45]]],
    d_ashguard: ['D', 'hills', [['shield', 84, 70, 0.85, -6, { emb: 'cross' }], ['scales', 132, 60, 0.5, 0, { c: '#8a8a8a' }], ['flame', 132, 94, 0.35]]],
    d_tracker: ['D', 'dusk', [['eye', 100, 54, 0.9, 0, { c: '#ff7a2a' }], ['bow', 62, 70, 0.8, 90], ['arrow', 140, 74, 0.6, -10, { c: '#ff7a2a' }]]],
    d_skyherald: ['D', 'night', [['wings', 100, 58, 0.9, 0, { c: '#d9502a' }], ['horn', 100, 70, 0.8, 0, { c: '#f2c14e', b: '#b8323a' }]]],
    d_towerkeeper: ['D', 'night', [['tower', 100, 62, 1.05, 0, { c: '#c9b8a0' }], ['glow', 100, 40, 0.8], ['flame', 100, 40, 0.4]]],
    d_heir: ['D', 'rays', [['glow', 100, 62, 1.3], ['helm', 100, 64, 1, 0, { plume: 1, pc: '#b8323a' }], ['crown', 100, 28, 0.45], ['wings', 100, 62, 0.7, 0, { c: '#ff7a2a' }]]],
    s_rescue: ['D', 'night', [['tower', 140, 60, 0.9], ['shield', 74, 70, 0.7], ['spark', 110, 36, 0.8]]],
    s_peace: ['D', 'rays', [['glow', 100, 62, 1.5], ['crown', 100, 46, 0.9], ['leaf', 70, 84, 0.6, -40], ['leaf', 130, 84, 0.6, 40]]],
    s_wings: ['D', 'rays', [['wings', 100, 62, 1.4, 0, { c: '#ff7a2a' }], ['flame', 100, 66, 0.6]]],
    // ---------- Archaviosa ----------
    a_apprentice: ['A', 'lattice', [['hood', 100, 70, 0.9, 0, { c: '#6a5ad6' }], ['book', 142, 86, 0.45, 0, { glow: 1 }]]],
    a_spirewarden: ['A', 'night', [['spire', 70, 62, 0.9], ['shield', 124, 70, 0.85, 0, { emb: 'boss', c: '#6a5ad6', e: '#5fe0d6' }]]],
    a_bolt: ['A', 'rays', [['orb', 70, 64, 0.8], ['bolt', 120, 62, 1, 60, { c: '#5fe0d6' }]]],
    a_barrier: ['A', 'rings', [['rshield', 100, 62, 1, 0, { c: '#6a5ad6', e: '#5fe0d6' }], ['swirl', 100, 62, 1.3, 0, { c: '#b8fff6' }]]],
    a_knight: ['A', 'hills', [['chitter', 96, 66, 1.05], ['sword', 132, 60, 0.6, 30, { g: '#5fe0d6' }]]],
    a_scribe: ['A', 'lattice', [['chitter', 80, 66, 0.95, 0, { c: '#3f7a8a' }], ['scroll', 140, 74, 0.55]]],
    a_weaver: ['A', 'rings', [['spiral', 100, 58, 1.3, 0, { c: '#d36cff' }], ['hood', 100, 80, 0.55, 0, { c: '#3a4c92' }]]],
    a_frost: ['A', 'rays', [['spear', 100, 62, 1, 60], ['crystal', 150, 44, 0.5, 0, { c: '#b8fff6' }], ['crystal', 54, 84, 0.4, 0, { c: '#b8fff6' }]]],
    a_study: ['A', 'floor', [['book', 100, 70, 1.1, 0, { glow: 1 }], ['staff', 158, 70, 0.6]]],
    a_summon: ['A', 'rings', [['rune', 100, 62, 1, 0, { c: '#5fe0d6' }], ['hood', 76, 80, 0.45, 0, { c: '#6a5ad6' }], ['hood', 124, 80, 0.45, 0, { c: '#6a5ad6' }]]],
    a_glyph: ['A', 'lattice', [['rune', 100, 62, 1.15, 0, { c: '#5fe0d6' }], ['spark', 100, 62, 0.7]]],
    a_battlemage: ['A', 'dusk', [['staff', 70, 66, 1], ['hood', 104, 70, 0.9, 0, { c: '#3a4c92' }], ['bolt', 146, 56, 0.6, 0, { c: '#5fe0d6' }]]],
    a_lancer: ['A', 'dusk', [['speed', 52, 66, 1], ['chitter', 100, 66, 0.95, 0, { c: '#4a8a6a' }], ['lance', 140, 64, 0.7, 70]]],
    a_invigilator: ['A', 'rings', [['eye', 100, 56, 1.1, 0, { i: '#5fe0d6' }], ['scroll', 100, 92, 0.5]]],
    a_torrent: ['A', 'rays', [['waves', 60, 62, 1.4, 0, { c: '#5fe0d6' }], ['waves', 100, 62, 1.4, 0, { c: '#d36cff' }], ['orb', 150, 62, 0.7]]],
    a_captain: ['A', 'hills', [['chitter', 100, 66, 1.15, 0, { c: '#2f6a50', arm: '#c3c8e6' }], ['banner', 150, 62, 0.7, 0, { c: '#6a5ad6' }]]],
    a_spellblade: ['A', 'rays', [['sword', 100, 62, 1.2, 0, { ghost: 1, g: '#5fe0d6' }], ['swirl', 100, 62, 1.1, 0, { c: '#5fe0d6' }]]],
    a_dispel: ['A', 'rings', [['rune', 100, 62, 1, 0, { c: '#d36cff' }], ['crack', 100, 62, 0.7, 30, { c: '#eae8ff' }]]],
    a_lecture: ['A', 'floor', [['book', 66, 74, 0.7, -10], ['book', 134, 74, 0.7, 10], ['spark', 100, 40, 0.8]]],
    a_crystal: ['A', 'lattice', [['crystal', 100, 62, 1.3], ['crystal', 66, 80, 0.6, -20, { c: '#d36cff' }], ['crystal', 136, 80, 0.6, 20, { c: '#d36cff' }]]],
    a_golem: ['A', 'floor', [['golem', 100, 62, 1, 0, { c: '#c3c8e6', c2: '#6a5ad6', e: '#5fe0d6' }], ['book', 150, 92, 0.4]]],
    a_chain: ['A', 'night', [['bolt', 60, 62, 0.8, -20, { c: '#b8fff6' }], ['bolt', 100, 62, 0.9, 10, { c: '#b8fff6' }], ['bolt', 140, 62, 0.8, -10, { c: '#b8fff6' }]]],
    a_phantasm: ['A', 'night', [['figure', 100, 66, 1.1, 0, { c: '#b8fff6', op: 0.45, eyes: 1 }], ['sword', 130, 60, 0.7, 30, { ghost: 1 }]]],
    a_siphon: ['A', 'rings', [['spiral', 100, 62, 1.2, 0, { c: '#5fe0d6' }], ['orb', 100, 62, 0.5]]],
    a_rune: ['A', 'lattice', [['rune', 100, 62, 1.1, 0, { c: '#b8fff6' }], ['shield', 100, 64, 0.5, 0, { emb: 'boss', c: '#6a5ad6' }]]],
    a_sorcerer: ['A', 'rays', [['hood', 96, 70, 1, 0, { c: '#6a5ad6' }], ['orb', 140, 44, 0.8, 0, { c: '#d36cff' }]]],
    a_lectern: ['A', 'floor', [['book', 100, 56, 1, 0, { glow: 1 }], ['tower', 100, 96, 0.6, 0, { c: '#7a5232' }]]],
    a_paladin: ['A', 'rays', [['glow', 100, 62, 1.4], ['chitter', 100, 66, 1.2, 0, { c: '#2f6a50', arm: '#f2c14e', e: '#b8fff6' }], ['sword', 140, 52, 0.7, 30, { g: '#5fe0d6' }]]],
    a_storm: ['A', 'night', [['smoke', 100, 34, 1.1, 0, { c: '#3a4c92' }], ['bolt', 64, 80, 0.8, 10, { c: '#b8fff6' }], ['bolt', 104, 84, 0.9, -10, { c: '#b8fff6' }], ['bolt', 144, 80, 0.8, 10, { c: '#b8fff6' }]]],
    a_bulwark: ['A', 'night', [['spire', 100, 66, 1.1], ['swirl', 100, 62, 1.6, 0, { c: '#5fe0d6' }], ['disc', 100, 62, 1.8, 0, { c: '#5fe0d6', op: 0.12 }]]],
    a_prodigy: ['A', 'rays', [['glow', 100, 62, 1.2], ['hood', 100, 70, 0.8, 0, { c: '#d36cff' }], ['spark', 70, 40, 0.8], ['spark', 134, 46, 0.6]]],
    a_recall: ['A', 'rings', [['swirl', 100, 62, 1.4, 0, { c: '#d36cff' }], ['figure', 100, 66, 0.8, 0, { c: '#eae8ff', op: 0.5 }]]],
    a_lens: ['A', 'rays', [['eye', 100, 62, 1.2, 0, { i: '#f2c14e' }], ['swirl', 100, 62, 1.3, 0, { c: '#5fe0d6' }]]],
    a_colossus: ['A', 'night', [['golem', 100, 62, 1.25, 0, { c: '#c3c8e6', c2: '#3a4c92', e: '#d36cff' }], ['rune', 100, 62, 1.6, 0, { c: '#d36cff' }]]],
    s_sorcery: ['A', 'rays', [['flame', 100, 62, 1.2, 0, { c: '#d36cff' }], ['crown', 100, 26, 0.45]]],
    s_arcbarrier: ['A', 'rings', [['chitter', 100, 66, 0.8, 0, { c: '#2f6a50' }], ['disc', 100, 62, 1.6, 0, { c: '#5fe0d6', op: 0.2 }], ['rune', 100, 62, 1.4, 0, { c: '#b8fff6' }]]],
    s_oath: ['A', 'rays', [['flame', 100, 58, 1.1, 0, { c: '#f2f6ff' }], ['book', 100, 92, 0.5]]],
    // ---------- Idavale ----------
    i_squire: ['I', 'hills', [['mouse', 92, 62, 0.95], ['sword', 134, 66, 0.55, 30]]],
    i_courier: ['I', 'hills', [['speed', 56, 66, 1], ['hare', 108, 60, 0.95], ['scroll', 150, 84, 0.35]]],
    i_badger: ['I', 'hills', [['shield', 140, 70, 0.7, 6, { c: '#5a7a3a' }], ['badger', 90, 64, 1.1]]],
    i_fox: ['I', 'night', [['grass', 100, 104, 1.2], ['fox', 100, 62, 1.05], ['dagger', 146, 70, 0.6, 40]]],
    i_longbow: ['I', 'hills', [['bow', 132, 62, 0.85], ['mouse', 80, 66, 0.8]]],
    i_stag: ['I', 'hills', [['stag', 100, 70, 1.05], ['lance', 152, 66, 0.55, 20]]],
    i_shieldmice: ['I', 'hills', [['mouse', 70, 66, 0.6], ['mouse', 130, 66, 0.6], ['shield', 100, 76, 0.75, 0, { c: '#5a7a3a', emb: 'chev' }]]],
    i_callkin: ['I', 'dusk', [['mouse', 60, 72, 0.55], ['mouse', 100, 66, 0.65], ['mouse', 140, 72, 0.55], ['horn', 100, 32, 0.4]]],
    i_healer: ['I', 'rays', [['hare', 90, 64, 0.9, 0, { c: '#e9dcc0' }], ['leaf', 140, 70, 0.6, 30], ['plus', 140, 40, 0.35, 0, { c: '#d0573a' }]]],
    i_charge: ['I', 'dusk', [['speed', 58, 64, 1.1], ['sword', 110, 62, 1, 60], ['mouse', 134, 82, 0.4]]],
    i_hedge: ['I', 'lattice', [['tree', 60, 78, 0.9, 0, { c: '#4a7a3a' }], ['tree', 100, 74, 1, 0, { c: '#5f8f4a' }], ['tree', 140, 78, 0.9, 0, { c: '#4a7a3a' }], ['leaf', 100, 100, 0.4]]],
    i_owl: ['I', 'night', [['moon', 150, 34, 0.6], ['owl', 96, 66, 1.05]]],
    i_boar: ['I', 'dusk', [['speed', 52, 66, 1], ['boar', 110, 64, 1.05, 0, { c: '#7a5a3a' }]]],
    i_feast: ['I', 'floor', [['mushroom', 70, 76, 0.7], ['coin', 110, 80, 0.8, 0, { c: '#e9a03a' }], ['potion', 146, 72, 0.6, 0, { c: '#d0573a' }], ['leaf', 100, 50, 0.6]]],
    i_bear: ['I', 'hills', [['bear', 100, 62, 1.15], ['shield', 154, 78, 0.5, 0, { c: '#5a7a3a' }]]],
    i_knight: ['I', 'rays', [['mouse', 100, 70, 0.9], ['helm', 100, 40, 0.55, 0, { plume: 1, pc: '#d0573a' }], ['sword', 140, 66, 0.6, 30]]],
    i_oath: ['I', 'rays', [['paw', 70, 66, 0.7], ['paw', 130, 66, 0.7], ['heart', 100, 56, 0.6, 0, { c: '#d0573a' }]]],
    i_trickster: ['I', 'night', [['fox', 90, 64, 1, 0, { c: '#e07a3a' }], ['coin', 140, 82, 0.6], ['mask', 146, 44, 0.4]]],
    i_muster: ['I', 'hills', [['banner', 150, 60, 0.8, 0, { c: '#5a7a3a' }], ['mouse', 50, 80, 0.45], ['mouse', 84, 80, 0.45], ['mouse', 118, 80, 0.45]]],
    i_warren: ['I', 'hills', [['arch', 100, 82, 0.8, 0], ['hare', 100, 50, 0.6]]],
    i_hawk: ['I', 'rays', [['wings', 100, 56, 1, 0, { c: '#8a6a48' }], ['owl', 100, 62, 0.55, 0, { c: '#a87a48' }]]],
    i_blessing: ['I', 'rays', [['glow', 100, 62, 1.5], ['sun', 100, 52, 0.8], ['grass', 100, 104, 1.2, 0, { c: '#5f8f4a' }]]],
    i_sappers: ['I', 'floor', [['badger', 80, 62, 0.85], ['hammer', 136, 62, 0.6, 20], ['bomb', 150, 92, 0.4]]],
    i_captain: ['I', 'rays', [['banner', 138, 60, 0.8, 0, { c: '#d0573a', e: '#f2d04e' }], ['mouse', 88, 66, 0.9, 0, { c: '#8a7a6a' }], ['crown', 88, 36, 0.35, 0]]],
    i_together: ['I', 'rays', [['paw', 60, 70, 0.55], ['paw', 100, 64, 0.65], ['paw', 140, 70, 0.55], ['rshield', 100, 30, 0.4, 0, { c: '#5a7a3a' }]]],
    i_bard: ['I', 'dusk', [['fox', 94, 64, 0.95, 0, { c: '#c96a3a' }], ['feather', 140, 44, 0.6], ['spark', 54, 40, 0.6]]],
    i_greatstag: ['I', 'rays', [['glow', 100, 60, 1.6], ['stag', 100, 70, 1.25, 0, { a2: '#f2d04e' }]]],
    i_standard: ['I', 'rays', [['banner', 120, 54, 1.15, 0, { c: '#d0573a', e: '#f2d04e' }], ['mouse', 80, 80, 0.6]]],
    i_champion: ['I', 'rays', [['glow', 100, 60, 1.5], ['bear', 100, 62, 1.25, 0, { c: '#4a3020' }], ['axe', 156, 66, 0.55, 20]]],
    i_bigfeast: ['I', 'floor', [['mushroom', 56, 80, 0.6], ['potion', 90, 72, 0.6, 0, { c: '#e9a03a' }], ['chest', 136, 82, 0.6], ['sun', 100, 30, 0.5]]],
    i_hero: ['I', 'rays', [['glow', 100, 62, 1.2], ['mouse', 100, 66, 0.9, 0, { c: '#c9b9a8' }], ['sword', 100, 26, 0.5, 90], ['spark', 150, 40, 0.6]]],
    i_lastlight: ['I', 'dusk', [['sun', 100, 92, 1], ['mouse', 50, 84, 0.4], ['mouse', 80, 84, 0.4], ['mouse', 120, 84, 0.4], ['mouse', 150, 84, 0.4]]],
    i_motherhare: ['I', 'hills', [['hare', 90, 60, 1, 0, { c: '#b8977c' }], ['hare', 144, 80, 0.45], ['hare', 50, 84, 0.4]]],
    i_owlsage: ['I', 'night', [['owl', 96, 64, 1.1, 0, { c: '#6a5a48', e: '#f2d04e' }], ['book', 150, 90, 0.4], ['moon', 150, 34, 0.5]]],
    s_longsword: ['I', 'hills', [['sword', 80, 62, 1, -20], ['bow', 130, 62, 0.8]]],
    s_hedgerow: ['I', 'hills', [['tree', 56, 80, 0.8, 0, { c: '#4a7a3a' }], ['badger', 100, 66, 0.8], ['tree', 144, 80, 0.8, 0, { c: '#4a7a3a' }]]],
    s_rallyvale: ['I', 'rays', [['horn', 80, 66, 1.1, 0, { c: '#f2d04e', b: '#5a7a3a' }], ['feather', 146, 50, 0.6, 0, { c: '#d0573a' }]]],
    // ---------- Lómen ----------
    l_sapling: ['L', 'night', [['tree', 100, 70, 1.2, 0, { c: '#4fb38a' }], ['spark', 70, 46, 0.5], ['spark', 130, 40, 0.6]]],
    l_ranger: ['L', 'night', [['elf', 92, 64, 0.95, 0, { c: '#285c52' }], ['bow', 140, 62, 0.7]]],
    l_snare: ['L', 'floor', [['vine', 100, 76, 1, 0, { c: '#2f6a50' }], ['trap', 100, 66, 0.7, 0, { c: '#7a5232' }]]],
    l_pit: ['L', 'floor', [['trap', 100, 74, 1.1, 0, { c: '#2f4a3a' }], ['vine', 100, 92, 0.8]]],
    l_glimpse: ['L', 'night', [['moon', 100, 50, 1.1], ['eye', 100, 54, 0.6, 0, { i: '#d9e8ff' }]]],
    l_keeper: ['L', 'hills', [['tree', 140, 76, 1], ['elf', 84, 64, 0.9, 0, { c: '#2f6a50', hair: '#c9a46a' }]]],
    l_archer: ['L', 'night', [['moon', 150, 36, 0.7], ['bow', 96, 62, 1, 20], ['arrow', 96, 62, 0.8, 20, { c: '#d9e8ff' }]]],
    l_wildgrowth: ['L', 'rays', [['vine', 100, 70, 1.1], ['leaf', 100, 40, 0.8], ['spark', 140, 40, 0.6]]],
    l_scout: ['L', 'night', [['grass', 100, 104, 1.2, 0, { c: '#0f2a25' }], ['eyes', 100, 76, 1, 0, { c: '#9be36a' }], ['feather', 150, 44, 0.5]]],
    l_dream: ['L', 'night', [['moon', 100, 56, 1], ['spark', 64, 40, 0.6], ['spark', 140, 72, 0.5], ['swirl', 100, 62, 1.2]]],
    l_warden: ['L', 'hills', [['elf', 92, 64, 1, 0, { c: '#1a4440', hair: '#e9e9f2' }], ['shield', 140, 76, 0.6, 0, { c: '#4fb38a', emb: 'boss' }]]],
    l_rampage: ['L', 'dusk', [['boar', 100, 62, 1.15, 0, { c: '#3a2a22', e: '#9be36a' }], ['speed', 46, 62, 0.8]]],
    l_boarling: ['L', 'hills', [['boar', 100, 66, 0.8, 0, { c: '#6a4a32' }], ['leaf', 144, 82, 0.5]]],
    l_moss: ['L', 'lattice', [['mushroom', 70, 80, 0.6, 0, { c: '#9be36a' }], ['mushroom', 130, 82, 0.5, 0, { c: '#4fb38a' }], ['grass', 100, 102, 1.2, 0, { c: '#4fb38a' }]]],
    l_boar: ['L', 'hills', [['boar', 100, 64, 1.1, 0, { c: '#3f3328' }], ['vine', 100, 40, 0.6, 0, { c: '#2f6a50' }]]],
    l_unweave: ['L', 'rays', [['web', 100, 62, 1.2, 0, { c: '#d9e8ff' }], ['moon', 100, 62, 0.6]]],
    l_entangle: ['L', 'floor', [['vine', 100, 62, 1.1], ['vine', 100, 72, 1, 180], ['figure', 100, 66, 0.7, 0, { c: '#06120f', op: 0.7 }]]],
    l_treant: ['L', 'night', [['tree', 100, 66, 1.8, 0, { c: '#2f6a50' }], ['eyes', 100, 52, 0.8, 0, { c: '#9be36a' }]]],
    l_bloom: ['L', 'rays', [['sun', 100, 60, 0.8, 0, { c: '#e9fff0', c2: '#9be36a' }], ['leaf', 64, 84, 0.6, -40], ['leaf', 136, 84, 0.6, 40]]],
    l_stag: ['L', 'night', [['glow', 100, 62, 1.2], ['stag', 100, 70, 1.05, 0, { c: '#bfe0d6', a2: '#e9fff0' }]]],
    l_snareline: ['L', 'floor', [['vine', 100, 70, 1.2, 0, { c: '#7a5232', lc: '#4fb38a' }], ['trap', 56, 90, 0.4], ['trap', 144, 90, 0.4]]],
    l_duelist: ['L', 'rings', [['elf', 100, 64, 0.95, 0, { c: '#4fb38a', hair: '#2a2012' }], ['saber', 140, 62, 0.7, 20]]],
    l_feral: ['L', 'dusk', [['horn', 74, 70, 1, 0, { c: '#e6fbf2', b: '#4fb38a' }], ['boar', 146, 70, 0.6]]],
    l_rootbind: ['L', 'floor', [['chain', 100, 70, 1.3, 0, { c: '#7a5232' }], ['vine', 100, 66, 1.2]]],
    l_acolyte: ['L', 'rings', [['elf', 100, 64, 0.9, 0, { c: '#d9e8ff', hair: '#e9e9f2' }], ['moon', 100, 22, 0.35]]],
    l_seer: ['L', 'rays', [['elf', 100, 66, 1, 0, { c: '#285c52', circlet: 1 }], ['eye', 100, 22, 0.4, 0, { i: '#9be36a' }]]],
    l_herald: ['L', 'rays', [['glow', 100, 62, 1.5], ['boar', 100, 64, 1.25, 0, { c: '#2a221c', e: '#9be36a' }], ['vine', 100, 34, 0.7]]],
    l_prophecy: ['L', 'night', [['moon', 100, 50, 1.3], ['eye', 100, 54, 0.7], ['web', 100, 54, 1.4, 0, { c: '#d9e8ff' }]]],
    l_ancient: ['L', 'rays', [['glow', 100, 60, 1.6], ['tree', 100, 66, 2, 0, { c: '#1a4440' }], ['eyes', 100, 52, 0.9, 0, { c: '#e9fff0' }]]],
    l_council: ['L', 'night', [['elf', 60, 70, 0.7, 0, { c: '#285c52', circlet: 1 }], ['elf', 100, 64, 0.8, 0, { c: '#4fb38a', circlet: 1 }], ['elf', 140, 70, 0.7, 0, { c: '#285c52', circlet: 1 }], ['moon', 100, 20, 0.35]]],
    l_equinox: ['L', 'rays', [['sun', 70, 56, 0.7], ['moon', 134, 56, 0.8], ['leaf', 100, 92, 0.6]]],
    l_moonwell: ['L', 'night', [['moon', 100, 34, 0.7], ['disc', 100, 86, 1, 0, { c: '#d9e8ff', op: 0.5, r: 30 }], ['wall', 100, 96, 0.6, 0, { c: '#bfe0d6' }]]],
    l_blademaster: ['L', 'rings', [['vine', 100, 92, 0.9], ['elf', 100, 62, 0.95, 0, { c: '#1a4440', hair: '#c9a46a' }], ['sword', 136, 62, 0.7, 30], ['sword', 64, 62, 0.7, -30]]],
    l_wrath: ['L', 'dusk', [['burst', 100, 86, 1.1, 0, { c: '#9be36a', c2: '#e6fbf2' }], ['boar', 100, 58, 1.1, 0, { c: '#2a221c', e: '#ff6a3a' }]]],
    s_heart: ['L', 'rays', [['tree', 100, 70, 1.5, 0, { c: '#4fb38a' }], ['heart', 100, 56, 0.45, 0, { c: '#9be36a' }]]],
    s_dream: ['L', 'night', [['moon', 100, 50, 1.2], ['spark', 60, 40, 0.7], ['spark', 140, 40, 0.7], ['hourglass', 100, 86, 0.5, 0, { c: '#d9e8ff' }]]],
    s_boarwakes: ['L', 'dusk', [['speed', 46, 66, 1], ['boar', 100, 64, 1, 0, { c: '#2a221c' }], ['elf', 100, 30, 0.45, 0, { c: '#1a4440' }], ['spear', 140, 54, 0.6, 60]]],
    // ---------- The West Reaches ----------
    w_husk: ['W', 'night', [['tomb', 150, 76, 0.6], ['hand', 92, 80, 0.8, 0, { c: '#9fb08a' }]]],
    w_thrall: ['W', 'hills', [['skull', 100, 54, 0.9], ['bones', 100, 90, 0.6], ['shield', 146, 76, 0.5, 0, { c: '#344235', emb: 'skull' }]]],
    w_hag: ['W', 'night', [['moon', 150, 34, 0.6, 0, { c: '#d6ff9e' }], ['witch', 96, 60, 0.95]]],
    w_hex: ['W', 'lattice', [['rune', 100, 62, 1.1, 0, { c: '#a04ad6' }], ['skull', 100, 62, 0.45, 0, { e: '#a6ff5c' }]]],
    w_curse: ['W', 'lattice', [['spiral', 100, 60, 1.3, 0, { c: '#a6ff5c' }], ['drop', 100, 92, 0.45, 0, { c: '#a04ad6' }]]],
    w_pact: ['W', 'rays', [['hand', 70, 70, 0.7, -20], ['hand', 130, 70, 0.7, 20, { flip: 1 }], ['drop', 100, 40, 0.5, 0, { c: '#b8323a' }]]],
    w_raise: ['W', 'night', [['tomb', 100, 70, 0.9], ['hand', 64, 88, 0.55], ['hand', 140, 90, 0.5], ['spark', 100, 30, 0.6, 0, { c: '#a6ff5c' }]]],
    w_ghoul: ['W', 'night', [['figure', 96, 70, 1.05, 0, { c: '#5a6a4a', eyes: 1, e: '#a6ff5c' }], ['claw', 140, 70, 0.6, 0, { c: '#e8eedc' }]]],
    w_feeder: ['W', 'floor', [['jaws', 100, 58, 1, 0, { c: '#4a3a3a' }], ['bones', 100, 96, 0.5]]],
    w_bolt: ['W', 'rays', [['bolt', 100, 62, 1.2, 0, { c: '#a6ff5c' }], ['skull', 60, 40, 0.35]]],
    w_digger: ['W', 'night', [['tomb', 146, 74, 0.6], ['figure', 86, 72, 0.9, 0, { c: '#4a5a46' }], ['spear', 110, 66, 0.7, 20]]],
    w_bats: ['W', 'night', [['moon', 100, 40, 0.9, 0, { c: '#d6ff9e' }], ['wings', 70, 60, 0.4, 0, { c: '#5a3a6a' }], ['wings', 130, 70, 0.45, 0, { c: '#5a3a6a' }], ['wings', 104, 86, 0.35, 0, { c: '#5a3a6a' }]]],
    w_offering: ['W', 'lattice', [['drop', 100, 58, 1.1, 0, { c: '#b8323a' }], ['dagger', 140, 62, 0.7, 40]]],
    w_necro: ['W', 'rings', [['hood', 100, 68, 0.95, 0, { c: '#3a4a3c' }], ['skull', 146, 44, 0.4, 0, { e: '#a6ff5c' }]]],
    w_golem: ['W', 'night', [['golem', 100, 62, 1.05, 0, { c: '#e8eedc', c2: '#b8c0ad', e: '#a6ff5c' }], ['bones', 100, 96, 0.5]]],
    w_rats: ['W', 'floor', [['mouse', 70, 74, 0.6, 0, { c: '#4a4a3a' }], ['mouse', 130, 74, 0.6, 0, { c: '#4a4a3a' }], ['smoke', 100, 46, 0.6, 0, { c: '#a6ff5c' }]]],
    w_harvest: ['W', 'night', [['ghost', 70, 56, 0.6, -10], ['ghost', 130, 56, 0.6, 10], ['book', 100, 88, 0.6]]],
    w_witch: ['W', 'night', [['waves', 100, 100, 1.2, 90, { c: '#6f8a5a' }], ['witch', 100, 60, 0.95, 0, { c: '#2f4a56', sk: '#8ab0b0' }]]],
    w_massgrave: ['W', 'night', [['tomb', 56, 76, 0.55], ['tomb', 144, 76, 0.55], ['hand', 80, 88, 0.5], ['hand', 120, 88, 0.5], ['skull', 100, 60, 0.4, 0, { e: '#a6ff5c' }]]],
    w_rot: ['W', 'lattice', [['mushroom', 70, 72, 0.7, 0, { c: '#6f8a5a' }], ['drop', 128, 70, 0.6, 0, { c: '#a6ff5c' }], ['smoke', 100, 96, 0.6, 0, { c: '#344235' }]]],
    w_manticore: ['W', 'dusk', [['wings', 100, 58, 1, 0, { c: '#4a2a32' }], ['bear', 100, 66, 0.85, 0, { c: '#8a5a3a' }], ['claw', 150, 70, 0.5]]],
    w_knight: ['W', 'night', [['helm', 100, 62, 1.05, 0, { c: '#3a3a40' }], ['eyes', 100, 64, 0.6, 0, { c: '#a6ff5c' }], ['sword', 144, 62, 0.7, 30]]],
    w_circle: ['W', 'lattice', [['rune', 100, 62, 1.1, 0, { c: '#a6ff5c' }], ['flame', 64, 30, 0.3, 0, { c: '#a6ff5c' }], ['flame', 136, 30, 0.3, 0, { c: '#a6ff5c' }], ['flame', 100, 96, 0.3, 0, { c: '#a6ff5c' }]]],
    w_exhume: ['W', 'night', [['tomb', 100, 72, 0.8, 15], ['hand', 136, 84, 0.6]]],
    w_hound: ['W', 'night', [['smoke', 100, 82, 0.8, 0, { c: '#141b16' }], ['fox', 100, 60, 0.95, 0, { c: '#5a5a66' }], ['eyes', 100, 58, 0.5, 0, { c: '#a6ff5c' }]]],
    w_ritual: ['W', 'lattice', [['rune', 100, 62, 1.1, 0, { c: '#b8323a' }], ['drop', 100, 62, 0.5, 0, { c: '#b8323a' }], ['flame', 56, 88, 0.3, 0, { c: '#a04ad6' }], ['flame', 144, 88, 0.3, 0, { c: '#a04ad6' }]]],
    w_lich: ['W', 'rays', [['glow', 100, 60, 1.5, 0, { c: '#a6ff5c' }], ['skull', 100, 62, 1, 0, { e: '#a6ff5c' }], ['crown', 100, 30, 0.55, 0, { c: '#b8c0ad', c2: '#344235' }], ['waves', 100, 104, 1, 90, { c: '#6f8a5a' }]]],
    w_bonewyrm: ['W', 'night', [['wyrm', 100, 62, 1, 0, { c: '#e8eedc', w: '#b8c0ad', e: '#a6ff5c' }]]],
    w_tide: ['W', 'dusk', [['waves', 60, 62, 1.4, 0, { c: '#a6ff5c' }], ['waves', 100, 62, 1.4, 0, { c: '#a04ad6' }], ['skull', 150, 62, 0.5]]],
    w_cauldron: ['W', 'floor', [['cauldron', 100, 62, 1.05]]],
    w_abomination: ['W', 'night', [['golem', 100, 64, 1.15, 0, { c: '#8a9a7a', c2: '#6a4a4a', e: '#a6ff5c' }], ['chain', 100, 70, 0.9, 20, { c: '#b8c0ad' }]]],
    w_matriarch: ['W', 'rays', [['witch', 100, 60, 1.05, 0, { c: '#341a3a', band: '#a6ff5c' }], ['crown', 92, 26, 0.35]]],
    w_legion: ['W', 'dusk', [['skull', 50, 80, 0.4], ['skull', 82, 74, 0.45], ['skull', 118, 74, 0.45], ['skull', 150, 80, 0.4], ['banner', 100, 52, 0.7, 0, { c: '#344235', e: '#a6ff5c' }]]],
    w_nightmare: ['W', 'night', [['horns', 100, 50, 1.1, 0, { c: '#e8eedc' }], ['eyes', 100, 62, 1.3, 0, { c: '#a04ad6' }], ['jaws', 100, 92, 0.6]]],
    s_riseagain: ['W', 'rays', [['hand', 100, 72, 1, 0, { c: '#e8eedc' }], ['glow', 100, 40, 1, 0, { c: '#a6ff5c' }]]],
    s_covencurse: ['W', 'night', [['witch', 60, 66, 0.6], ['witch', 100, 60, 0.7, 0, { band: '#a6ff5c' }], ['witch', 140, 66, 0.6], ['spiral', 100, 30, 0.6, 0, { c: '#a04ad6' }]]],
    s_frenzy: ['W', 'dusk', [['jaws', 100, 62, 1.15, 0, { c: '#4a2a32' }], ['drop', 60, 92, 0.4, 0, { c: '#b8323a' }], ['drop', 140, 92, 0.4, 0, { c: '#b8323a' }]]],
    // ---------- tokens and forms ----------
    t_guard: ['D', 'hills', [['shield', 100, 70, 0.85, 0, { emb: 'cross' }], ['helm', 100, 36, 0.55]]],
    t_apprentice: ['A', 'lattice', [['hood', 100, 70, 0.8, 0, { c: '#6a5ad6' }]]],
    t_phantasm: ['A', 'night', [['figure', 100, 66, 1, 0, { c: '#b8fff6', op: 0.4, eyes: 1, e: '#d36cff' }], ['speed', 70, 62, 0.8]]],
    t_mouse: ['I', 'hills', [['mouse', 100, 66, 0.8]]],
    t_hare: ['I', 'hills', [['speed', 62, 66, 0.8], ['hare', 108, 62, 0.8]]],
    t_badger: ['I', 'hills', [['badger', 100, 62, 0.9], ['shield', 146, 80, 0.45, 0, { c: '#5a7a3a' }]]],
    t_boar: ['L', 'hills', [['boar', 100, 64, 0.95, 0, { c: '#5a3a2a' }]]],
    husk: ['W', 'night', [['ghost', 100, 64, 0.9, 0, { c: '#9fb08a' }]]],
    f_emberdrake: ['D', 'dusk', [['dragon', 96, 62, 1, 0, { c: '#d9502a', fire: 1 }]]],
    f_whelp: ['D', 'rays', [['wings', 100, 60, 0.6, 0, { c: '#ff7a2a' }], ['dragon', 100, 64, 0.65, 0, { c: '#ff7a2a' }]]],
    f_crimson: ['D', 'rays', [['glow', 100, 60, 1.4], ['wyrm', 100, 62, 1.05, 0, { c: '#b8323a', w: '#7a2129' }]]],
    f_duelist: ['D', 'rings', [['wyrm', 100, 62, 0.9, 0, { c: '#d9502a', w: '#f2c14e' }], ['saber', 152, 64, 0.5, 30]]],
    f_elder: ['D', 'rays', [['glow', 100, 58, 1.8], ['wyrm', 100, 62, 1.25, 0, { c: '#8a1a22', w: '#f2c14e', e: '#fff' }], ['crown', 112, 22, 0.35]]],
    // ---------- rulers ----------
    r_minsabre: ['D', 'rays', [['shield', 100, 76, 0.9, 0, { emb: 'cross' }], ['sword', 140, 60, 0.7, 30], ['crown', 100, 34, 0.7]]],
    r_luthric: ['D', 'rays', [['glow', 100, 50, 1.4], ['crown', 100, 46, 1.05, 0, { c: '#f2c14e' }], ['heart', 100, 86, 0.45, 0, { c: '#b8323a' }]]],
    r_aldric: ['D', 'rays', [['dragon', 100, 66, 0.95, 0, { c: '#d9502a', fire: 1 }], ['crown', 92, 26, 0.5]]],
    r_aridella: ['A', 'rays', [['flame', 100, 70, 1, 0, { c: '#d36cff' }], ['crown', 100, 32, 0.7, 0, { c: '#f2c14e' }]]],
    r_ktessa: ['A', 'rays', [['chitter', 100, 70, 1, 0, { c: '#2f6a50', arm: '#f2c14e' }], ['crown', 100, 22, 0.45]]],
    r_corwin: ['A', 'rays', [['book', 100, 84, 0.7, 0, { glow: 1 }], ['eye', 100, 48, 0.9, 0, { i: '#5fe0d6' }], ['crown', 100, 22, 0.45]]],
    r_bramble: ['I', 'rays', [['mouse', 100, 70, 1, 0, { c: '#b8a898' }], ['crown', 100, 34, 0.55], ['sword', 146, 66, 0.55, 30]]],
    r_hob: ['I', 'rays', [['badger', 100, 66, 1.1], ['crown', 100, 30, 0.5]]],
    r_wren: ['I', 'rays', [['wings', 100, 64, 1, 0, { c: '#d0573a' }], ['owl', 100, 66, 0.6, 0, { c: '#c96a3a' }], ['horn', 146, 84, 0.45]]],
    r_ithilwen: ['L', 'rays', [['tree', 100, 82, 1.2, 0, { c: '#2f6a50' }], ['elf', 100, 58, 0.8, 0, { c: '#4fb38a', hair: '#e9e9f2', circlet: 1 }], ['crown', 100, 22, 0.35, 0, { c: '#d9e8ff' }]]],
    r_saelith: ['L', 'night', [['moon', 100, 34, 0.8], ['elf', 100, 70, 0.95, 0, { c: '#d9e8ff', hair: '#e9e9f2', circlet: 1, e: '#9be36a' }]]],
    r_thorn: ['L', 'dusk', [['boar', 100, 74, 0.95, 0, { c: '#2a221c' }], ['elf', 100, 34, 0.55, 0, { c: '#1a4440', hair: '#2a2012' }], ['spear', 150, 52, 0.6, 50]]],
    r_vaelthar: ['W', 'rays', [['hood', 100, 70, 1.05, 0, { c: '#141b16' }], ['skull', 100, 62, 0.4, 0, { e: '#a6ff5c' }], ['crown', 100, 26, 0.55, 0, { c: '#b8c0ad', c2: '#344235' }]]],
    r_gristle: ['W', 'rays', [['cauldron', 140, 80, 0.55], ['witch', 88, 62, 1, 0, { band: '#a6ff5c' }]]],
    r_skarrow: ['W', 'dusk', [['horns', 100, 46, 1.1, 0, { c: '#e8eedc' }], ['jaws', 100, 76, 0.9, 0, { c: '#4a2a32' }], ['eyes', 100, 56, 0.9, 0, { c: '#ff6a3a' }]]],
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
  // Pixel-art pictures, built by scripts/pixart into art/<id>.png. A card without one keeps the drawn SVG below.
  const PIX = new Set(window.PIXART || []), keep = {}, VER = {};
  (window.PIXART || []).forEach((id, i) => { VER[id] = (window.PIXV || [])[i]; });
  window.ART = function (id) {
    if (cache[id]) return cache[id];
    const d = CARDS[id] || {}, px = PIX.has(id) ? id : PIX.has(d.art) ? d.art : null;
    if (px) { const src = (window.ART_BASE || '') + 'art/' + px + '.png' + (VER[px] ? '?v=' + VER[px] : ''); (keep[px] = new Image()).src = src; return (cache[id] = `<img class="px" src="${src}" alt="" draggable="false">`); }
    const spec = A[id] || A[d.art] || [d.enemy ? 'EB' : PAL[d.fac] ? d.fac : 'D', KIND_BG[d.type] || 'hills', [['disc', 100, 62, 0.8]]];
    const [pk, bg, parts] = spec, p = PAL[pk], r = rng(hash(id));
    const body = parts.map(([k, x, y, s, rot, o]) => { const b = F[k](p, o || {}); return g(x, y, s, rot, o && o.flip ? `<g transform="scale(-1 1)">${b}</g>` : b); }).join('');
    // Each picture becomes one cached image, so cards on screen cost no more than a plain <img>.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120" viewBox="0 0 200 120">${sky(p)}${BG[bg](p, r)}${body}</svg>`;
    let src;
    try { src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); } catch (e) { src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
    return (cache[id] = `<img src="${src}" alt="" draggable="false" decoding="async">`);
  };
  window.ART_IDS = [...new Set([...PIX, ...Object.keys(A)])];
}
