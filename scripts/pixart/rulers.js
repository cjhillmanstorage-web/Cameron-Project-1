// The fifteen rulers: each gets a background of their own, a dramatic pose, an aura in the shape of
// the figure and back-lit rim light. Loaded after the faction files, so these replace their r_* scenes.
'use strict';
{
  const { hum, beast, ghost, spirit, FX, M, P, SK, E, R, LG, RG, rgba, shade: sh, line, at, rr, rnd, pick, star, group, tint } = PX, S = PX.SPEC;
  const rays = (x, y, col, a, n = 9, ang = Math.PI / 2, spread = 1.4, len = 80) => ({ t: 'rays', x, y, col, a, n, ang, spread, len });
  // A hanging cloth banner with an emblem.
  const hang = (c, x, y, w, h, col, c2 = M.gold, emb = 'dragon') => { R(c, x - w / 2 - .6, y - .6, w + 1.2, .8, M.wood2); P(c, `M${x - w / 2} ${y} L${x + w / 2} ${y} L${x + w / 2} ${y + h} L${x} ${y + h - w * .35} L${x - w / 2} ${y + h} Z`, LG(c, x - w / 2, 0, x + w / 2, 0, sh(col, -.35), col, sh(col, .12))); R(c, x - w / 2, y + 1, w, .6, c2); PX.emblem(c, emb, x, y + h * .42, w * .12, c2); };
  // A figure drawn as a dark, tinted silhouette (ranks of soldiers, distant folk).
  const shade = (fn, col, a = .82) => c => group(c, fn, gc => tint(gc, col, a));
  const smoke = (c, x, y, s, col, a = .5) => { for (let i = 0; i < 10; i++) E(c, x + Math.sin(i * 1.3) * 3 * s, y - i * 4.2 * s, (3 + i * .7) * s, (2.2 + i * .45) * s, rgba(col, Math.max(0, a - i * .04))); };
  const D = (id, fn) => { S[id] = fn; };

  // ---------------- Drakengarde ----------------
  // Lord Minsabre: a woman in command of the Royal Guard, holding the palace gate in a siege.
  D('r_minsabre', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#2a0a1a', '#7a1a24', '#e0602a', '#ffb050');
        smoke(c, 12, 36, 1.1, '#2a0e10', .6); smoke(c, 90, 38, 1.2, '#2a0e10', .6);
        const g = '#8a7a72';
        R(c, 22, 6, 56, 42, LG(c, 22, 0, 78, 0, sh(g, -.5), sh(g, -.05), sh(g, -.25), sh(g, -.55)));
        for (let y = 10; y < 46; y += 3.4) { R(c, 22, y, 56, .3, rgba('#2a1414', .55)); for (let x = 22 + ((y / 3.4 | 0) % 2) * 3; x < 78; x += 6) R(c, x, y, .3, 3.4, rgba('#2a1414', .4)); }
        for (const x of [14, 86]) { R(c, x - 8, 2, 16, 46, LG(c, x - 8, 0, x + 8, 0, sh(g, -.6), sh(g, -.15), sh(g, -.6))); PX.crenel(c, x - 9, x + 9, 2, 2, sh(g, -.35), sh(g, -.05), 2.4, 1.6); PX.arch(c, x, 22, 3, 6, '#ffb050'); }
        PX.crenel(c, 22, 78, 6, 2, sh(g, -.35), sh(g, 0), 3, 2);
        PX.arch(c, 50, 48, 28, 36, '#1a0c0a');
        PX.arch(c, 50, 48, 24, 32, LG(c, 0, 16, 0, 48, '#2a0e08', '#c84a1a', '#ffb050'));
        for (let x = 39.4; x <= 61; x += 2.7) R(c, x - .45, 16, .9, 32, '#1e1210');
        for (let y = 20; y < 48; y += 4.2) R(c, 38, y, 24, .8, '#1e1210');
        hang(c, 30, 9, 6, 17, '#a8202a'); hang(c, 70, 9, 6, 17, '#a8202a');
      },
      mid(c) {
        PX.flagstones(c, 47, '#5a4440');
        for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
          const x = 50 + side * (22 + i * 9), y = 52 - i * 1.4;
          shade(hum({ x, y, s: 1 - i * .1, flip: side > 0, outfit: 'mail', c1: '#a8202a', head: 'helm', plume: '#a8202a', pose: 'stand', F: { k: 'spear' }, shield: { c: '#a8202a', rim: M.gold, emb: 'dragon', kind: 'kite' } }), '#2a0c0c', .72)(c);
        }
        for (const x of [36, 64]) { R(c, x - .6, 44, 1.2, 8, '#2a1a14'); P(c, `M${x - 2.4} 44 L${x + 2.4} 44 L${x + 1.6} 42.4 L${x - 1.6} 42.4 Z`, '#4a3a2a'); PX.flame(c, x, 41.6, 1.4, '#ff9a3a'); }
      },
      lt: [74, 8, '#ffd090', .6, 44], sh: '#1a0606',
      fxBack: [rays(50, 30, '#ffb050', .22, 11, -Math.PI / 2, 3.6, 70), { t: 'glow', x: 50, y: 34, rx: 16, ry: 14, col: '#ff8a3a', a: .45 }],
      fxFront: [{ t: 'motes', n: 20, box: [0, 100, 0, 52], col: '#ffb050', r: .45 }],
    },
    ch: [hum({ x: 50, y: 57, s: 1.42, outfit: 'plate', metal: '#c8cedc', tabard: '#a8202a', emb: 'dragon', c2: M.gold, pauldrons: M.gold, head: 'none', hair: '#b8482a', hairStyle: 'long', hairWind: 1.2, fem: 1, skin: '#f0c8a8', mouth: '#b8404a', bulk: .9,
      pose: 'command', F: { k: 'sword', glow: '#fff0b0', metal: '#eef2fa' }, cape: '#a8202a', capeIn: M.gold, capeWind: 1.1,
      extra: (c, J) => at(c, J.wb[0] - .2, J.wb[1] + 1.6, .95, false, c => PX.shield(c, { c: '#a8202a', rim: M.gold, emb: 'dragon', kind: 'heater' })) })],
    aura: { col: '#ffb347', r: 6, a: .85, rise: 2 }, rim: { col: '#ffe6b0', k: .55 }, vig: .4,
    fx: [{ t: 'glow', x: 69, y: 4, rx: 5, ry: 3, col: '#fff0b0', a: .6 }],
  }));

  // King Luthric II: the remembered king, a gentle ghost before his empty throne under the rose window.
  D('r_luthric', () => ({
    bg: {
      far(c) {
        R(c, -10, -10, 120, 80, LG(c, 0, 0, 0, 50, '#0c0c22', '#1a1a3a', '#2a2448'));
        for (const x of [8, 26, 74, 92]) { PX.pillar(c, x, 0, 50, 6, '#4a4a6a'); }
        for (const [x, w] of [[17, 12], [83, 12]]) { PX.arch(c, x, 44, w, 34, '#10102a'); PX.window_(c, x, 36, 6, 20, LG(c, 0, 16, 0, 36, '#3a5a9a', '#1a2a5a'), '#2a2a40'); }
        // rose window
        const cx = 50, cy = 17;
        E(c, cx, cy, 16, 16, '#14142a'); E(c, cx, cy, 14.6, 14.6, RG(c, cx, cy, 15, '#e8f0ff', '#7aa0e0', '#2a3a8a'));
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; line(c, [[cx + Math.cos(a) * 3, cy + Math.sin(a) * 3], [cx + Math.cos(a) * 14.6, cy + Math.sin(a) * 14.6]], '#1a1a30', .7); E(c, cx + Math.cos(a + .26) * 9.6, cy + Math.sin(a + .26) * 9.6, 1.6, 1.6, i % 3 === 0 ? '#e2b23e' : i % 3 === 1 ? '#c83a4a' : '#5a8ae0'); }
        c.save(); c.strokeStyle = PX.reg('#1a1a30'); c.lineWidth = .7; for (const r of [3, 7.6, 14.6]) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); } c.restore();
        E(c, cx, cy, 2.6, 2.6, '#fff6d0');
        for (const x of [36, 64]) hang(c, x, 4, 5, 18, '#3a4a9a', M.gold, 'crown');
      },
      mid(c) {
        PX.flagstones(c, 48, '#3a3650');
        P(c, 'M42 48 L58 48 L72 62 L28 62 Z', LG(c, 0, 48, 0, 60, '#8a1a2a', '#a8202a'));
        for (const [y, w] of [[48, 30], [46.4, 26], [44.8, 22]]) R(c, 50 - w / 2, y, w, 1.6, LG(c, 0, y, 0, y + 1.6, '#6a6480', '#3a3650'));
        at(c, 50, 45, 1.9, false, c => PX.O.throne(c, { c: '#3a4a9a' }));
        for (const [x, y] of [[30, 52], [33, 55], [70, 52], [67, 55], [24, 57], [76, 57]]) { PX.candle(c, x, y, 2.6); }
      },
      lt: [50, 14, '#cfe8ff', .6, 40], sh: '#0a0a1a',
      fxBack: [rays(50, 16, '#cfe8ff', .26, 9, Math.PI / 2, 1.1, 60), { t: 'glow', x: 50, y: 17, rx: 18, ry: 16, col: '#bfd8ff', a: .45 }],
      fxFront: [{ t: 'motes', n: 16, box: [20, 80, 6, 50], col: '#e8f4ff', r: .45 }, { t: 'glow', x: 30, y: 49, rx: 6, ry: 3, col: '#ffd27a', a: .35 }, { t: 'glow', x: 70, y: 49, rx: 6, ry: 3, col: '#ffd27a', a: .35 }],
    },
    ch: [ghost({ x: 50, y: 55, s: 1.4, outfit: 'robe', c1: '#a8c4f0', c2: M.gold, mantle: '#f2ece0', fur_collar: '#ffffff', head: 'crown', hair: '#f4f4f4', hairStyle: 'long', beard: '#f4f4f4', beardLong: 1,
      pose: 'cast', F: { k: 'none' }, magic: { col: '#fff0b0', r: 1.8, glow: 6 }, B: { k: 'scepter', gem: '#9fe8ff' }, cape: '#c8d8ff', capeWind: .6, tint: '#bfe0ff', ta: .15 })],
    shadows: [[50, 56, 9]],
    aura: { col: '#9fd0ff', r: 6, a: .7, a2: .5, rise: 3 }, rim: { col: '#ffffff', k: .5 }, vig: .45,
  }));

  // Prince Aldric Pyrulia: the ember heir, wings breaking out, fire in both fists, before an erupting caldera.
  D('r_aldric', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#140404', '#3a0a08', '#8a2414', '#ff7a2a');
        // the dragon he will become, a shadow in the smoke
        const d = '#2a0a08';
        P(c, 'M46 22 C46 14 54 14 54 22 C54 28 46 28 46 22 Z M47 14 L45 8 L49 13 Z M53 14 L55 8 L51 13 Z', rgba(d, .8));
        E(c, 48.4, 18, .7, .5, '#ff9a3a'); E(c, 51.6, 18, .7, .5, '#ff9a3a');
        // caldera
        P(c, 'M-4 48 L22 30 L36 24 L44 26 L50 22 L56 26 L64 24 L78 30 L104 48 Z', LG(c, 0, 22, 0, 48, '#3a1410', '#1a0808'));
        for (const [x0, x1] of [[40, 24], [60, 76], [48, 40]]) SK(c, `M${x0} 25 C${(x0 + x1) / 2 + 3} 32 ${x1} 38 ${x1 + (x1 - x0) * .4} 47`, '#ff7a2a', 1);
        E(c, 50, 22, 10, 3, RG(c, 50, 22, 10, '#ffe0a0', '#ff7a2a', rgba('#ff3a1a', 0)));
        for (let i = 0; i < 9; i++) E(c, 50 + rr(-5, 5), 20 - i * 2.2, rr(1, 2.4), rr(1, 2), rgba(pick(['#ffb030', '#ff7a2a', '#ffe08a']), .8));
      },
      mid(c) {
        PX.ground(c, 47, '#2a1010', '#0e0606', 1);
        for (const [x, y, l] of [[18, 52, 12], [70, 50, 14], [40, 57, 10], [84, 56, 8]]) SK(c, `M${x} ${y} l${l * .4} 1 l${l * .3} -1.4 l${l * .3} 1`, '#ff7a2a', .6);
        for (const x of [10, 90]) { PX.rock(c, x, 54, 14, 10, '#3a1a14'); }
      },
      lt: [50, 24, '#ffb060', .6, 44], sh: '#0a0202',
      fxBack: [rays(50, 22, '#ff9a3a', .22, 12, -Math.PI / 2, 3.4, 60)],
      fxFront: [{ t: 'motes', n: 24, box: [0, 100, 0, 56], col: '#ffb030', r: .5 }, { t: 'glow', x: 50, y: 50, rx: 24, ry: 6, col: '#ff7a2a', a: .4 }],
    },
    ch: [hum({ x: 50, y: 57, s: 1.38, race: 'drak', outfit: 'plate', metal: '#4a3e48', tabard: '#a8202a', emb: 'dragon', c2: M.gold, pauldrons: '#a8202a', head: 'circlet', gem: '#ff7a2a', hair: '#2a1010', hairStyle: 'wild', hairWind: 1, scales: '#ff7a2a', glowEyes: '#ffd27a',
      wings: { c: '#5a1014', size: 1.3 }, tail: 'drak', scale: '#b8282a', pose: 'summon', F: { k: 'none' }, magic: { col: '#ffb030', r: 2.2, glow: 8 }, magicB: { col: '#ffb030', r: 2.2, glow: 8 } }),
      FX.flames({ x: 35, y: 13, w: 3, n: 3, col: '#ff9a3a', s: 1 }), FX.flames({ x: 66, y: 13, w: 3, n: 3, col: '#ff9a3a', s: 1 })],
    aura: { col: '#ff7a2a', r: 6, a: .9, rise: 4 }, rim: { col: '#ffd27a', k: .6 }, vig: .35,
  }));

  // ---------------- Archaviosa ----------------
  // Duchess Aridella: on the highest balcony of the Spires, fire in one hand and the Barbitos' magic in the other.
  D('r_aridella', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#06041a', '#1a0c40', '#3a1a6a', '#6a3a9a'); PX.stars(c, 60, '#f0e8ff', 30);
        for (const [y, col] of [[10, '#5fe0d6'], [15, '#c86cff']]) { c.save(); c.globalAlpha = .35; let d = `M-10 ${y}`; for (let x = -10; x <= 110; x += 10) d += ` Q${x + 5} ${y + (x / 10 % 2 ? 4 : -4)} ${x + 10} ${y}`; SK(c, d, col, 2.2); c.restore(); }
        // the great sigil
        c.save(); c.strokeStyle = PX.reg(rgba('#d8a0ff', .8)); c.lineWidth = .6; for (const r of [24, 21, 14]) { c.beginPath(); c.arc(50, 28, r, 0, 7); c.stroke(); }
        c.beginPath(); for (let k = 0; k < 2; k++) for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI * 2 + k * Math.PI / 3 - Math.PI / 2, x = 50 + Math.cos(a) * 21, y = 28 + Math.sin(a) * 21; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore();
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; R(c, 50 + Math.cos(a) * 22.5 - .4, 28 + Math.sin(a) * 22.5 - .4, .8, .8, '#f0d0ff'); }
        // spires
        for (const [x, h, w] of [[6, 30, 5], [16, 22, 4], [84, 26, 5], [94, 34, 4.4], [28, 16, 3], [72, 18, 3]]) { R(c, x - w / 2, 50 - h, w, h, LG(c, x - w / 2, 0, x + w / 2, 0, '#1a1438', '#3a2a6a')); P(c, `M${x - w / 2 - .6} ${50 - h} L${x} ${50 - h - w * 2} L${x + w / 2 + .6} ${50 - h} Z`, '#2a1a50'); R(c, x - .4, 50 - h + 3, .8, 1.4, '#5fe0d6'); }
      },
      mid(c) {
        PX.flagstones(c, 48, '#4a3a6a');
        R(c, -10, 44, 120, 1.4, '#6a5a8a'); for (let x = 2; x < 100; x += 6) { if (x > 36 && x < 64) continue; R(c, x - .8, 45, 1.6, 4, LG(c, x - .8, 0, x + .8, 0, '#3a2a5a', '#7a6a9a')); }
        R(c, -10, 48, 120, 1, '#5a4a7a');
        at(c, 86, 57, 1.5, false, c => PX.O.brazier(c, { col: '#ff9a3a' }));
        for (const [x, y, a] of [[84, 39, .4], [88, 40, -.3]]) at(c, x, y, 1, false, c => PX.ITEM.book(c, { c: '#5a2a3a' }), a);
      },
      lt: [62, 18, '#f0c0ff', .55, 40], sh: '#08041a',
      fxBack: [{ t: 'glow', x: 50, y: 28, rx: 24, ry: 22, col: '#a04ad6', a: .4 }],
      fxFront: [{ t: 'runes', x: 50, y: 28, r: 24, n: 12, col: '#e0b0ff', sy: 1 }, { t: 'motes', n: 14, box: [10, 90, 4, 50], col: '#e0b0ff', r: .45 }, { t: 'glow', x: 86, y: 40, rx: 6, col: '#ff9a3a', a: .5 }],
    },
    ch: [hum({ x: 50, y: 57, s: 1.4, race: 'drak', outfit: 'dress', c1: '#8a1a24', c2: M.gold, mantle: '#3a4c92', fur_collar: '#f2ece0', head: 'crown', hair: '#e8a840', hairStyle: 'long', hairWind: 1.2, fem: 1, skin: '#f2c8a8', mouth: '#a8404a', tail: null,
      pose: 'summon', magic: { col: '#ff9a3a', r: 2.2, glow: 7 }, magicB: { col: '#d36cff', r: 2.2, glow: 7 }, cape: '#3a4c92', capeIn: M.gold, capeWind: 1 }),
      c => at(c, 30, 16, 1.4, false, c => PX.ITEM.openbook(c, { glow: '#e0b0ff', c: '#4a2a6a' }), -.2), c => at(c, 72, 12, 1.2, false, c => PX.ITEM.openbook(c, { glow: '#e0b0ff', c: '#2a3a6a' }), .25)],
    aura: { col: '#c86cff', r: 6, a: .85, rise: 2 }, rim: { col: '#ffd8b0', k: .55 }, vig: .35,
  }));

  // Master Ktessa: a Chitterfolk sage raising her barrier over the training yard at dawn.
  D('r_ktessa', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#14304a', '#2f6a7a', '#d8b878', '#ffe8b0');
        PX.sun(c, 50, 42, 5, '#fff2c8');
        for (const [x, h, w] of [[8, 30, 6], [20, 20, 4], [80, 24, 5], [92, 32, 6]]) { R(c, x - w / 2, 46 - h, w, h, LG(c, x - w / 2, 0, x + w / 2, 0, '#2a3a5a', '#4a6a8a')); P(c, `M${x - w / 2 - .6} ${46 - h} L${x} ${46 - h - w * 1.8} L${x + w / 2 + .6} ${46 - h} Z`, '#2a3a5a'); }
        // the barrier: a dome of hexagons over the yard
        c.save(); c.beginPath(); c.ellipse(50, 56, 58, 54, 0, Math.PI, 0); c.clip();
        const r = 4.2; for (let j = 0; j < 16; j++) for (let i = -1; i < 16; i++) { const x = i * r * 1.75 + (j % 2 ? r * .87 : 0), y = j * r * 1.5; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; k ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath();
          c.strokeStyle = PX.reg(rgba('#8ffff0', .4)); c.lineWidth = .4; c.stroke(); if ((i * 7 + j * 3) % 9 === 0) { c.fillStyle = PX.reg(rgba('#5fe0d6', .16)); c.fill(); } }
        c.restore();
        c.save(); c.strokeStyle = PX.reg('#bffff6'); c.lineWidth = .8; c.beginPath(); c.ellipse(50, 56, 58, 54, 0, Math.PI, 0); c.stroke(); c.restore();
      },
      mid(c) {
        PX.flagstones(c, 47, '#7a7a8a');
        for (const [x, f] of [[16, 0], [84, 1]]) shade(hum({ x, y: 56, s: .85, flip: f, race: 'bug', fur: '#2f6a50', c1: '#2f6a50', outfit: 'carapace', pose: 'kneel', F: { k: 'sword' }, shield: { c: '#3a4c92', rim: '#5fe0d6', emb: 'bug', kind: 'kite' } }), '#0e2428', .75)(c);
        for (const x of [30, 70]) hang(c, x, 30, 5, 14, '#3a4c92', '#5fe0d6', 'eye');
      },
      lt: [50, 40, '#fff0c8', .5, 40], sh: '#0a1a1a',
      fxBack: [rays(50, 42, '#fff0c8', .25, 12, -Math.PI / 2, 3.2, 60)],
      fxFront: [{ t: 'motes', n: 14, box: [10, 90, 4, 50], col: '#bffff6', r: .45 }],
    },
    ch: [hum({ x: 52, y: 57, s: 1.4, race: 'bug', fur: '#2f6a50', c1: '#2f6a50', outfit: 'robe', c2: M.gold, mantle: '#3a4c92', eyec: '#c6ff5e', pose: 'hero', F: { k: 'staff', orb: '#5fe0d6' }, magicB: { col: '#5fe0d6', r: 2, glow: 7 }, cape: '#3a4c92', capeIn: M.gold, capeWind: .9 }),
      FX.hexshield({ x: 37, y: 30, r: 3.2, col: '#5fe0d6', full: 1 })],
    aura: { col: '#5fe0d6', r: 6, a: .85, rise: 1 }, rim: { col: '#e8fff8', k: .55 }, vig: .3,
  }));

  // Magister Corwin Hale: in the vault of confiscated books, reading one that should never be read.
  D('r_corwin', () => ({
    bg: {
      far(c) {
        R(c, -10, -10, 120, 80, '#16121c'); PX.brick(c, -10, 50, '#1e1824');
        PX.window_(c, 50, 22, 10, 20, LG(c, 0, 2, 0, 22, '#cfe0ff', '#4a5a8a'), '#0c0a10'); for (let x = 46; x <= 54; x += 2) R(c, x - .25, 2, .5, 20, '#0c0a10');
        for (const x of [4, 72]) { PX.shelf(c, x, 6, 24, 40, '#3a2418', ['#5a1a2a', '#2a3a1a', '#3a2a4a', '#4a3a1a', '#1a2a3a']); for (let i = 0; i < 3; i++) SK(c, `M${x} ${12 + i * 12} L${x + 24} ${18 + i * 12}`, '#7a7a84', .6); E(c, x + 12, 18 + 12, 1.4, 1.6, '#8a8a94'); }
        for (const x of [34, 66]) for (let y = 0; y < 18; y += 1.6) E(c, x + (y % 3.2 ? .3 : -.3), y, .5, .7, '#5a5a64');
      },
      mid(c) {
        PX.flagstones(c, 48, '#2a2430');
        at(c, 18, 57, 1, false, c => PX.O.bookstack(c, { n: 5 })); at(c, 84, 57, 1, false, c => PX.O.bookstack(c, { n: 4 }));
        // the cage holding a forbidden book
        R(c, 74, 38, 12, 1, '#4a4a54'); for (let x = 74; x <= 86; x += 2) R(c, x - .3, 38, .6, 12, '#4a4a54');
        at(c, 80, 46, 1, false, c => PX.ITEM.book(c, { c: '#3a0a2a', glow: '#b65cff' }));
      },
      lt: [62, 30, '#c8ffb0', .75, 26], sh: '#06040a',
      fxBack: [rays(50, 4, '#cfe0ff', .22, 6, Math.PI / 2, .6, 60), { t: 'glow', x: 80, y: 44, rx: 6, col: '#b65cff', a: .5 }],
      fxFront: [{ t: 'runes', x: 62, y: 16, r: 9, n: 7, col: '#c8ffb0' }, { t: 'motes', n: 12, box: [52, 74, 6, 30], col: '#c8ffb0', r: .45 }, { t: 'glow', x: 62, y: 26, rx: 8, ry: 6, col: '#b8ff9e', a: .55 }],
    },
    ch: [hum({ x: 48, y: 57, s: 1.42, outfit: 'robe', c1: '#2a2440', c2: M.gold, head: 'tricorn', hatc: '#1a1830', hair: '#7a7a7a', beard: '#7a7a7a', skin: '#e0b898', pose: 'read', F: { k: 'openbook', glow: '#b8ff9e', c: '#3a1a2a' }, B: { k: 'lantern', col: '#ffd27a' }, cape: '#1a1830', capeIn: '#5a1a2a', capeWind: .6 })],
    aura: { col: '#8a5cff', r: 6, a: .8, rise: 1 }, rim: { col: '#c8ffb0', k: .5 }, vig: .5,
  }));

  // ---------------- Idavale ----------------
  // Lady Bramble Thistledown: on the hilltop at sunset, sword up, and the folk of the Vale answering below.
  D('r_bramble', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#3a2a5a', '#c86a5a', '#ffb060', '#ffe0a0');
        PX.sun(c, 50, 38, 5.6, '#fff0c0');
        PX.cloud(c, 8, 12, .9, '#f0a0a0', '#ffd0b0'); PX.cloud(c, 70, 8, 1, '#f0a0a0', '#ffd0b0');
        PX.hillsSmooth(c, 38, 4, '#6a6a9a');
        for (let i = 0; i < 6; i++) R(c, -10 + i * 22, 40 + (i % 2) * .6, 22, 2.4, pick(['#8a9a4a', '#a8a84a', '#7a9a5a', '#b8984a']));
        SK(c, 'M-10 44 C20 42 30 45 50 43 C70 41 80 44 110 42', '#ffe0a0', .8);
        for (const [x, y] of [[22, 41], [26, 40.6], [74, 41], [79, 40.4]]) { R(c, x - 1, y - 1.4, 2, 1.4, '#e8d0b0'); P(c, `M${x - 1.4} ${y - 1.4} L${x} ${y - 2.6} L${x + 1.4} ${y - 1.4} Z`, '#a8402a'); }
      },
      mid(c) {
        PX.hillsSmooth(c, 47, 3, '#3a5a2a'); PX.grass(c, 46, 60, ['#4a7a3a', '#6a9a4a', '#c8a050'], 90); PX.flowers(c, 48, 60, ['#ffe07a', '#ffffff', '#f2a0a0'], 24);
        // the old oak framing the left
        P(c, 'M2 60 L4 34 C4 28 2 24 -2 22 L8 24 C10 28 10 34 10 60 Z', LG(c, 0, 0, 10, 0, '#2a1a10', '#5a3a22'));
        for (const [x, y, r] of [[-4, 8, 10], [8, 4, 9], [18, 10, 7], [2, 18, 8], [-6, 22, 7]]) E(c, x, y, r, r * .8, LG(c, x - r, y - r, x + r, y + r, '#c8a050', '#5a7a2a', '#2a3a1a'));
        for (const [x, side, race] of [[20, 0, 'mouse'], [27, 0, 'hare'], [76, 1, 'mouse'], [84, 1, 'hedgehog'], [91, 1, 'mouse']]) shade(hum({ x, y: 59, s: .75, flip: side, race, outfit: 'tunic', c1: '#4a7a3a', pose: 'raise', F: { k: 'spear' } }), '#2a1a18', .6)(c);
      },
      lt: [50, 38, '#fff0c0', .5, 40], sh: '#1a0c08',
      fxBack: [rays(50, 38, '#ffe8b0', .28, 14, -Math.PI / 2, 3.6, 70)],
      fxFront: [{ t: 'motes', n: 14, box: [10, 90, 10, 56], col: '#fff0a0', r: .45 }],
    },
    ch: [hum({ x: 52, y: 57, s: 1.42, race: 'mouse', outfit: 'plate', metal: '#d8d8e0', tabard: '#4a7a3a', emb: 'acorn', c2: '#c89a3a', pauldrons: '#c89a3a', head: 'circlet', pose: 'hero', F: { k: 'sword', glow: '#fff0b0', a: .45 }, cape: '#a8402a', capeIn: '#c89a3a', capeWind: 1,
      extra: (c, J) => at(c, J.wb[0] - .2, J.wb[1] + 1.4, .9, false, c => PX.shield(c, { c: '#4a7a3a', rim: '#c89a3a', emb: 'acorn', kind: 'round' })) })],
    aura: { col: '#ffd27a', r: 6, a: .85, rise: 1 }, rim: { col: '#fff4c8', k: .6 }, vig: .3,
  }));

  // Old Hob Barrowmere: the badger warden barring the hedgerow gate at twilight, hammer raised.
  D('r_hob', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#141628', '#33345a', '#7a6a7a', '#d8a870'); PX.stars(c, 20, '#f0f0ff', 18); PX.moon(c, 82, 12, 3.4, '#fff4d8', '#d8c090');
        PX.hillsSmooth(c, 30, 4, '#2a2a3a');
        for (const [x, h] of [[12, 6], [16, 8], [21, 5.4]]) R(c, x - 1, 30 - h, 2, h, '#4a4a58');
        // the hedgerow wall with an arched gap
        let d = 'M-10 46 L-10 26'; for (let x = -10; x <= 110; x += 6) d += ` Q${x + 3} ${22 + (x / 6 % 2) * 2} ${x + 6} 26`; P(c, d + ' L110 46 Z', LG(c, 0, 22, 0, 46, '#2a4a2a', '#1a2a1a'));
        for (let i = 0; i < 70; i++) E(c, rr(-8, 108), rr(24, 44), rr(.8, 1.6), rr(.5, .9), rgba(pick(['#4a7a3a', '#3a5a2a', '#6a9a4a']), .9), rr(0, 3));
        PX.arch(c, 50, 46, 22, 26, '#0a1008'); PX.arch(c, 50, 46, 18, 22, LG(c, 0, 24, 0, 46, '#1a2a14', '#3a4a22'));
        for (let i = 0; i < 12; i++) { const a = Math.PI + i / 11 * Math.PI; E(c, 50 + Math.cos(a) * 11, 35 + Math.sin(a) * 11, 1.4, .8, '#5a8a3a', a); }
      },
      mid(c) {
        PX.ground(c, 46, '#3a4a2a', '#1a2414'); P(c, 'M44 46 L56 46 L66 62 L34 62 Z', LG(c, 0, 46, 0, 60, '#5a5a3a', '#3a3a24'));
        for (const x of [36, 64]) { R(c, x - .4, 34, .8, 12, '#3a2a1a'); PX.lantern(c, x, 36, '#ffd27a'); }
        PX.fog(c, 48, 3, '#c8d0b0', .3);
      },
      lt: [40, 10, '#e8e0c0', .5, 40], sh: '#0a0e08',
      fxBack: [{ t: 'glow', x: 36, y: 36, rx: 4, col: '#ffd27a', a: .6 }, { t: 'glow', x: 64, y: 36, rx: 4, col: '#ffd27a', a: .6 }],
      fxFront: [{ t: 'motes', n: 16, box: [0, 100, 20, 56], col: '#e8ff9e', r: .45 }],
    },
    ch: [hum({ x: 50, y: 57, s: 1.45, race: 'badger', outfit: 'plate', metal: '#9a9aa2', head: 'none', beard: '#e8e8f0', pose: 'guard', B: { k: 'hammer', metal: '#8a8a94' }, F: { k: 'none' },
      shield: { c: '#4a7a3a', rim: '#c89a3a', emb: 'paw', kind: 'tower', s: 1.15 }, cape: '#3a5a2a', capeIn: '#7a5a3a', capeWind: .7, fur_collar: '#8a7a6a' })],
    aura: { col: '#b8e070', r: 6, a: .8, rise: 1 }, rim: { col: '#f0ffd0', k: .55 }, vig: .45,
  }));

  // Wren Quickfeather: leaping down the road at sunrise, the Vale's banner streaming.
  D('r_wren', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#2a4a8a', '#6a9ad8', '#ffc890', '#fff0c8');
        PX.sun(c, 80, 30, 4.6, '#fff8e0');
        P(c, 'M-10 40 L8 22 L16 28 L28 14 L40 30 L52 20 L64 32 L76 18 L90 30 L110 22 L110 44 L-10 44 Z', LG(c, 0, 14, 0, 44, '#8a8ac0', '#4a5a8a'));
        for (const [x, y] of [[8, 22], [28, 14], [52, 20], [76, 18]]) P(c, `M${x - 3} ${y + 3} L${x} ${y} L${x + 3} ${y + 3} L${x + 1.4} ${y + 2.4} L${x} ${y + 3.4} L${x - 1.4} ${y + 2.4} Z`, '#f2f4ff');
        PX.cloud(c, 4, 8, .8); PX.cloud(c, 54, 6, .7);
        for (const [x, y] of [[30, 8], [34, 10], [38, 7]]) SK(c, `M${x - 1.4} ${y} L${x} ${y + .8} L${x + 1.4} ${y}`, '#3a3a5a', .4);
      },
      mid(c) {
        PX.hillsSmooth(c, 42, 4, '#5a8a3a'); PX.hillsSmooth(c, 48, 3, '#3a6a2a');
        P(c, 'M46 62 C46 56 58 52 56 48 C54 46 62 44 66 42 L67 42 C64 44 58 46 60 48 C62 52 54 56 60 62 Z', LG(c, 0, 42, 0, 60, '#c8b088', '#a88a5a'));
        PX.grass(c, 48, 60, ['#4a7a3a', '#6a9a4a', '#8aba5a'], 70);
        at(c, 86, 57, 1.1, false, c => PX.O.signpost(c, {}));
      },
      lt: [80, 30, '#fff0c8', .55, 44], sh: '#14200a',
      fxBack: [rays(80, 30, '#fff4d0', .25, 12, Math.PI, 3.4, 70)],
      fxFront: [{ t: 'lines', pts: [[4, 20, 18], [2, 30, 22], [6, 40, 16], [70, 14, 14]], col: '#ffffff', a: .55 }, { t: 'motes', n: 8, box: [10, 90, 10, 50], col: '#ffffff', r: .4 }],
    },
    ch: [hum({ x: 47, y: 54, s: 1.24, race: 'hare', outfit: 'vest', c1: '#3a5a8a', c2: '#c89a3a', head: 'feathercap', capc: '#3a5a8a', feather: '#f2ece0', pose: 'run', F: { k: 'banner', c: '#3a5a8a', c2: '#c89a3a', emb: 'acorn', a: .55 },
      cape: '#a8402a', capeIn: '#c89a3a', capeWind: .95, noShadow: true })],
    shadows: [[47, 57, 7]],
    aura: { col: '#bfefff', r: 5, a: .8 }, rim: { col: '#ffffff', k: .55 }, vig: .25,
  }));

  // ---------------- Lómen ----------------
  // Queen Ithilwen: under an arch of living trees, half dawn and half night, the wood growing at her word.
  D('r_ithilwen', () => ({
    bg: {
      far(c) {
        R(c, -10, -10, 60, 70, LG(c, 0, 0, 0, 46, '#3a4a7a', '#d88a6a', '#ffd8a0'));
        R(c, 50, -10, 60, 70, LG(c, 0, 0, 0, 46, '#04061a', '#10204a', '#2a3a6a'));
        R(c, 44, -10, 12, 70, LG(c, 44, 0, 56, 0, rgba('#d88a6a', 0), rgba('#8a6a8a', .6), rgba('#10204a', 0)));
        for (let i = 0; i < 40; i++) R(c, 52 + rnd() * 48, rnd() * 34, .45, .45, rgba('#e8f0ff', .5 + rnd() * .5));
        PX.sun(c, 18, 26, 3.6, '#fff0c0'); PX.moon(c, 82, 16, 3.4, '#f0f4ff', '#a9c8e8', true);
        PX.pines(c, 44, '#1a3a2a', 26, 5, 10, '#2a4a3a');
        // the arch of two great trees
        for (const s of [-1, 1]) { const x = 50 + s * 44; P(c, `M${x - 6 * s} 62 C${x - 5 * s} 40 ${x - 4 * s} 20 ${50 + s * 6} -4 L${50 + s * 12} -4 C${x + 2 * s} 18 ${x + 4 * s} 40 ${x + 6 * s} 62 Z`, LG(c, x - 6, 0, x + 6, 0, '#2a1e14', '#6a4a2a', '#3a2a1a'));
          for (const [dy, l] of [[14, 10], [28, 8]]) SK(c, `M${x + s} ${dy} C${x - 4 * s} ${dy - 3} ${x - 8 * s} ${dy - 2} ${x - l * s} ${dy - 6}`, '#4a3220', 1.2); }
        for (let i = 0; i < 26; i++) { const x = rr(-6, 106), y = rr(-4, 10) + Math.abs(x - 50) * .12; E(c, x, y, rr(3, 6), rr(2, 4), pick(['#2a6a4a', '#3a8a5a', '#4fb38a', '#c8a050'])); }
        for (const [x, y] of [[22, 20], [78, 22], [30, 30], [70, 32]]) { SK(c, `M${x} ${y - 6} L${x} ${y}`, '#3a5a3a', .3); E(c, x, y + .6, .8, 1.1, '#c6ff9e'); }
      },
      mid(c) {
        PX.ground(c, 47, '#2a4a3a', '#14241a'); PX.grass(c, 47, 60, ['#3a7a4a', '#5aa04a', '#2a5a3a'], 70);
        for (let i = 0; i < 9; i++) { const a = Math.PI * (.05 + i / 8 * .9); SK(c, `M50 56 Q${50 + Math.cos(a) * 12} ${56 + Math.sin(a) * 2} ${50 + Math.cos(a) * 30} ${55 + Math.sin(a) * 5}`, '#5a3a22', .8); }
        for (const [x, y] of [[20, 55], [26, 57], [74, 56], [80, 54], [14, 58], [88, 58]]) PX.mushroom(c, x, y, 1.1, '#5fe0d6', '#e8ffff');
      },
      lt: [50, 20, '#f0fff0', .5, 40], sh: '#06100a',
      fxBack: [{ t: 'glow', x: 50, y: 30, rx: 22, ry: 24, col: '#6aff9a', a: .3 }],
      fxFront: [{ t: 'motes', n: 22, box: [8, 92, 4, 56], col: '#c6ff9e', r: .5 }, { t: 'glow', x: 22, y: 21, rx: 3, col: '#c6ff9e', a: .6 }, { t: 'glow', x: 78, y: 23, rx: 3, col: '#c6ff9e', a: .6 }],
    },
    ch: [PX.vines({ x: 50, y: 58, n: 6, c: '#5ac06a' }),
      hum({ x: 50, y: 57, s: 1.4, race: 'elf', outfit: 'dress', c1: '#2a5a4a', c2: '#d8e0f0', mantle: '#3a6a4a', head: 'crown', crownc: '#e8eef8', gem: '#9fe8ff', hair: '#f0d890', hairStyle: 'long', hairWind: 1.1, fem: 1, mouth: '#b8606a',
        pose: 'summon', magic: { col: '#8fffb0', r: 2, glow: 7 }, magicB: { col: '#fff0b0', r: 2, glow: 7 }, cape: '#1a3a2a', capeIn: '#d8e0f0', capeWind: 1 }),
      FX.leaves({ x: 50, y: 22, w: 36, h: 16, n: 22, cols: ['#4fb38a', '#8fd06a', '#e0b040'] })],
    aura: { col: '#8affb8', r: 6, a: .85, rise: 2 }, rim: { col: '#ffffff', k: .5 }, vig: .35,
  }));

  // Oracle Saelith: floating before a vast moon, eyes alight, every ending written in the stars around her.
  D('r_saelith', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#04031a', '#141048', '#2a1e6a', '#4a2a7a'); PX.stars(c, 120, '#f0ecff', 50);
        c.save(); c.globalAlpha = .4; E(c, 24, 14, 26, 6, '#6a3aa8', -.3); E(c, 76, 10, 22, 5, '#2a6a8a', .25); c.restore();
        PX.moon(c, 50, 26, 15, '#f4f0ff', '#b8a8ff');
        const con = [[8, 8], [14, 4], [20, 9], [16, 15], [84, 6], [90, 12], [96, 8], [88, 18]];
        for (const [a, b] of [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [5, 7]]) line(c, [con[a], con[b]], rgba('#c8c0ff', .55), .3);
        for (const [x, y] of con) star(c, x, y, 1.1, '#ffffff');
        for (const [x, y, w] of [[12, 30, 6], [88, 34, 5], [24, 40, 4]]) P(c, `M${x - w} ${y} L${x - w * .6} ${y - 2} L${x + w * .7} ${y - 1.6} L${x + w} ${y + .4} L${x} ${y + 3} Z`, '#2a2440');
      },
      mid(c) {
        P(c, 'M-10 62 L-10 48 C10 46 30 47 50 47 C70 47 90 46 110 48 L110 62 Z', LG(c, 0, 46, 0, 60, '#3a3460', '#16122a'));
        E(c, 50, 53, 22, 4.4, LG(c, 0, 49, 0, 57, '#2a2a6a', '#14143a')); for (let i = 0; i < 14; i++) R(c, 30 + rnd() * 40, 50.4 + rnd() * 5, .5, .4, '#e8e0ff');
        c.save(); c.strokeStyle = PX.reg('#8a7ad8'); c.lineWidth = .5; c.beginPath(); c.ellipse(50, 53, 22, 4.4, 0, 0, 7); c.stroke(); c.restore();
      },
      lt: [50, 22, '#f0ecff', .6, 40], sh: '#04031a',
      fxBack: [{ t: 'glow', x: 50, y: 26, rx: 26, ry: 24, col: '#a890ff', a: .35 }],
      fxFront: [{ t: 'runes', x: 50, y: 30, r: 26, n: 12, col: '#e0d0ff', sy: .5 }, { t: 'motes', n: 16, box: [10, 90, 4, 54], col: '#e0d0ff', r: .45 }, { t: 'glow', x: 50, y: 53, rx: 18, ry: 3, col: '#c8b0ff', a: .4 }],
    },
    ch: [hum({ x: 50, y: 50, s: 1.35, race: 'elf', outfit: 'robe', fem: 1, c1: '#2a2a6a', c2: M.gold, hair: '#eceaf8', hairStyle: 'long', hairWind: 1, head: 'circlet', gem: '#c8b0ff', glowEyes: '#f0e8ff', pose: 'summon',
      magic: { col: '#e0d0ff', r: 2, glow: 7 }, magicB: { col: '#e0d0ff', r: 2, glow: 7 }, cape: '#3a3a8a', capeIn: M.gold, capeWind: .8, noShadow: true })],
    shadows: [[50, 54, 8]],
    aura: { col: '#c0a8ff', r: 7, a: .9, rise: 1 }, rim: { col: '#ffffff', k: .5 }, vig: .3,
  }));

  // Thorn of the Wild Hunt: riding the great boar out of the moonlit wood, the spectral hounds alongside.
  D('r_thorn', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#040a10', '#0a1a24', '#1a3a3a', '#2a4a3a');
        PX.moon(c, 50, 20, 13, '#eaffe8', '#a8d8b0');
        for (const [x, w] of [[4, 5], [16, 3.4], [30, 2.6], [70, 2.6], [84, 3.4], [96, 5]]) R(c, x - w / 2, -4, w, 52, LG(c, x - w / 2, 0, x + w / 2, 0, '#060c0a', '#14201a'));
        PX.pines(c, 46, '#0e1a14', 24, 8, 16, '#14241a');
        PX.fog(c, 42, 4, '#a8d8b0', .25);
      },
      mid(c) {
        PX.ground(c, 47, '#1a2a1a', '#0a120a');
        for (const [x, y, s] of [[13, 54, .85], [88, 55, .8]]) spirit(beast({ kind: 'wolf', x, y, s, pose: 'leap', c: '#9fffd0' }), '#bfffe0', .5)(c);
        for (let i = 0; i < 14; i++) { const x = rr(0, 100), y = rr(50, 60); SK(c, `M${x} ${y} q1 -3 3 -4`, '#2a4a2a', .6); }
      },
      lt: [50, 20, '#e8ffe8', .55, 40], sh: '#020604',
      fxBack: [{ t: 'glow', x: 50, y: 20, rx: 20, ry: 18, col: '#a8ffc0', a: .3 }],
      fxFront: [{ t: 'motes', n: 14, box: [0, 100, 20, 56], col: '#c6ff5e', r: .45 }, { t: 'lines', pts: [[2, 30, 14], [4, 40, 16], [0, 48, 12]], col: '#c8ffe0', a: .5 }, { t: 'dust', x: 34, y: 56, n: 8, col: '#3a4a3a' }],
    },
    ch: [beast({ kind: 'boar', x: 50, y: 58, pose: 'run', s: 1.34, c: '#8a5a3a', eyeGlow: '#ff6a3a', eye: '#ff6a3a', mane: '#2a1a10', saddle: '#3a4a2a',
      rider: { race: 'elf', outfit: 'leather', c1: '#2a5a34', c2: '#c8a050', legs: '#3a2a1a', hair: '#1a1410', hairStyle: 'wild', hairWind: .55, head: 'antlers', antc: '#e8dcc0', skin: '#e8c8a8', F: { k: 'spear', glow: '#c6ff5e', a: .9 }, fur_collar: '#6a5a4a' } })],
    aura: { col: '#b8ff6a', r: 6, a: .8, rise: 1 }, rim: { col: '#e8ffd8', k: .55 }, vig: .35,
  }));

  // ---------------- The West Reaches ----------------
  // Vaelthar the Unburied: rising from his sarcophagus a third time, in a crypt lit by grave-fire.
  D('r_vaelthar', () => ({
    bg: {
      far(c) {
        R(c, -10, -10, 120, 80, LG(c, 0, 0, 0, 50, '#040806', '#0a120c', '#141c14'));
        for (const [x, w, h] of [[16, 18, 40], [50, 22, 46], [84, 18, 40]]) { PX.arch(c, x, 48, w + 3, h + 3, '#1a221a'); PX.arch(c, x, 48, w, h, LG(c, 0, 48 - h, 0, 48, '#0a1a0a', '#1a3a14')); }
        for (const x of [0, 33, 67, 100]) PX.pillar(c, x, -2, 48, 5, '#3a4238');
        for (const x0 of [9, 83]) for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = x0 + i * 8, y = 9 + j * 11; PX.arch(c, x, y + 3, 6, 6.4, '#060a06'); if ((i + j) % 2 === 0) at(c, x, y + 2.8, .7, false, c => PX.O.skull(c, {})); else R(c, x - 2.4, y + 1.6, 4.8, 1.2, '#2a2a20'); }
      },
      mid(c) {
        PX.flagstones(c, 48, '#2a3026');
        for (const [x, f] of [[18, 0], [82, 1]]) { at(c, x, 54, 1.1, f, c => { R(c, -6, -5, 12, 5, LG(c, -6, 0, 6, 0, '#3a4036', '#6a7062')); P(c, 'M-6 -5 L5 -9 L7 -7.6 L-4 -3.6 Z', '#5a6056'); }); }
        for (const x of [30, 70]) { R(c, x - .6, 42, 1.2, 8, '#2a2a24'); P(c, `M${x - 2.4} 42 L${x + 2.4} 42 L${x + 1.6} 40.4 L${x - 1.6} 40.4 Z`, '#3a3a34'); PX.flame(c, x, 39.6, 1.6, '#a6ff5c'); }
        PX.fog(c, 52, 3, '#a6ff5c', .25);
      },
      lt: [50, 52, '#c8ff9e', .7, 40], sh: '#020402',
      fxBack: [rays(50, 56, '#a6ff5c', .22, 11, -Math.PI / 2, 2, 60), { t: 'glow', x: 30, y: 38, rx: 5, col: '#a6ff5c', a: .6 }, { t: 'glow', x: 70, y: 38, rx: 5, col: '#a6ff5c', a: .6 }],
      fxFront: [{ t: 'motes', n: 20, box: [10, 90, 4, 56], col: '#a6ff5c', r: .5 }],
    },
    ch: [hum({ x: 50, y: 53, s: 1.36, race: 'skeleton', outfit: 'robe', c1: '#1a1a2a', c2: '#a6ff5c', mantle: '#2a1a2a', head: 'crown', glowEyes: '#c6ff7a', pose: 'summon',
      magic: { col: '#a6ff5c', r: 2, glow: 7 }, magicB: { col: '#a6ff5c', r: 2, glow: 7 }, cape: '#2a1a2a', capeIn: '#4a0a14', capeWind: 1, noShadow: true }),
      c => { R(c, 32, 46, 36, 12, LG(c, 32, 0, 68, 0, '#2a3026', '#5a6256', '#3a4036')); R(c, 31, 45, 38, 2, '#6a7266'); for (const x of [40, 50, 60]) R(c, x - .3, 47.4, .6, 9, '#2a3026'); SK(c, 'M36 46 L38 50 L36 53 M62 46 L60 51 L63 55', '#14180f', .5); P(c, 'M68 46 L80 41 L82 43 L70 48 Z', '#4a5046'); PX.emblem(c, 'skull', 50, 51.6, .9, '#a6ff5c'); }],
    aura: { col: '#a6ff5c', r: 6, a: .9, rise: 4 }, rim: { col: '#e0ffc0', k: .55 }, vig: .45,
  }));

  // Mother Gristle: over her cauldron, a bargain in her hand, the smoke full of faces she has collected.
  D('r_gristle', () => ({
    bg: {
      far(c) {
        R(c, -10, -10, 120, 80, LG(c, 0, 0, 0, 50, '#1a1014', '#2a1a1a', '#3a2418'));
        for (let x = -8; x < 110; x += 7) R(c, x, -10, .4, 60, '#140c0c');
        R(c, -10, 3, 120, 2.4, '#3a2416');
        E(c, 80, 20, 9, 9, '#140c0c'); E(c, 80, 20, 8, 8, RG(c, 80, 20, 8, '#e8e0ff', '#8a7ab0', '#2a2040')); PX.moon(c, 80, 20, 4.4, '#f4eeff', '#b8a8e0'); line(c, [[72, 20], [88, 20]], '#140c0c', .8); line(c, [[80, 12], [80, 28]], '#140c0c', .8);
        for (const y of [19, 32]) { R(c, -2, y, 26, 1.4, '#4a2e1a'); for (let x = 1; x < 22; x += 5.2) { const col = pick(['#a6ff5c', '#b65cff', '#c0283a', '#5fe0d6', '#e0b040']), hh = rr(3.6, 5.2); R(c, x, y - hh, 3.6, hh, '#2a2430'); R(c, x + .4, y - hh + 1.4, 2.8, hh - 1.6, col); R(c, x + .7, y - hh - .8, 2.2, 1, '#8a6a4a'); R(c, x + .7, y - hh + 1.8, .6, hh - 2.6, rgba('#ffffff', .45)); } }
        for (const x of [30, 42, 58, 66, 92]) { SK(c, `M${x} 5 L${x} ${8 + (x % 3)}`, '#5a4a3a', .3); for (let i = 0; i < 4; i++) E(c, x + rr(-1, 1), 9 + (x % 3) + i * 1.4, 1.2, .7, pick(['#4a6a3a', '#6a7a3a', '#5a4a2a']), rr(-.5, .5)); }
        at(c, 50, 9, .9, false, c => PX.O.skull(c, { eye: '#b65cff' }));
      },
      mid(c) {
        R(c, -10, 48, 120, 14, LG(c, 0, 48, 0, 60, '#3a2418', '#1a0e0a')); for (let y = 50; y < 62; y += 2.6) R(c, -10, y, 120, .3, '#140a06');
        for (let i = 0; i < 6; i++) PX.flame(c, 30 + i * 2.4, 57, 1.4, '#ff9a3a');
      },
      lt: [36, 44, '#d0ffb0', .6, 34], sh: '#0a0406',
      fxBack: [{ t: 'glow', x: 34, y: 30, rx: 16, ry: 20, col: '#7a3ab0', a: .35 }, { t: 'fn', fn: c => { for (const [x, y, s] of [[30, 30, 1], [40, 20, 1.2], [26, 14, .9]]) { c.fillStyle = rgba('#a6ff5c', .25); c.beginPath(); c.ellipse(x, y, 4 * s, 5 * s, 0, 0, 7); c.fill(); c.fillStyle = rgba('#e0ffc0', .6); c.fillRect(x - 1.6 * s, y - 1 * s, .9 * s, .9 * s); c.fillRect(x + .8 * s, y - 1 * s, .9 * s, .9 * s); c.fillRect(x - .8 * s, y + 1.6 * s, 1.6 * s, .6 * s); } } }],
      fxFront: [{ t: 'motes', n: 16, box: [20, 50, 10, 46], col: '#c6ff5e', r: .5 }, { t: 'glow', x: 34, y: 42, rx: 10, ry: 4, col: '#a6ff5c', a: .55 }],
    },
    ch: [PX.cauldron({ x: 34, y: 57, s: 1.9, brew: '#a6ff5c' }),
      hum({ x: 64, y: 57, s: 1.42, flip: 1, race: 'hag', outfit: 'dress', c1: '#3a2a3a', c2: '#b65cff', head: 'witch', hatc: '#1a1424', hair: '#d8d8d0', hairStyle: 'wild', hairWind: .5, pose: 'summon',
        F: { k: 'scroll', seal: '#c0283a' }, magicB: { col: '#b65cff', r: 2, glow: 7 }, cape: '#1a1024', capeWind: .6 })],
    aura: { col: '#b65cff', r: 6, a: .85, rise: 3 }, rim: { col: '#e8c0ff', k: .5 }, vig: .45,
  }));

  // Skarrow: the Beast of the Isles rearing on the rocks under a blood moon, the storm breaking behind.
  D('r_skarrow', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#14020a', '#3a0812', '#6a121e', '#8a2a2a');
        PX.moon(c, 58, 20, 13, '#ff8a7a', '#c83a3a');
        for (const [y, a] of [[8, .7], [14, .5], [34, .6]]) { let d = `M-10 ${y}`; for (let x = -10; x <= 110; x += 8) d += ` Q${x + 4} ${y + (x / 8 % 2 ? 3 : -2)} ${x + 8} ${y}`; P(c, d + ` L110 ${y + 5} L-10 ${y + 5} Z`, rgba('#1a0408', a)); }
        line(c, [[14, -2], [18, 8], [15, 12], [20, 22]], '#ffe0e0', .7); line(c, [[18, 8], [22, 11]], '#ffe0e0', .4);
        R(c, -10, 38, 120, 12, LG(c, 0, 38, 0, 50, '#2a0a14', '#14040a')); for (let i = 0; i < 18; i++) R(c, rr(-5, 100), rr(39, 48), rr(2, 6), .4, rgba('#ff8a7a', .5));
        R(c, 86, 18, .8, 22, '#14040a'); R(c, 82, 24, 9, .6, '#14040a'); P(c, 'M76 40 L96 40 L92 36 L80 37 Z', '#14040a');
      },
      mid(c) {
        P(c, 'M-10 62 L-10 50 L10 46 L22 48 L34 44 L50 46 L66 43 L78 48 L92 46 L110 50 L110 62 Z', LG(c, 0, 43, 0, 60, '#3a2a30', '#120a0e'));
        for (const [x, y, s] of [[6, 46, 1.2], [94, 47, 1.1], [20, 48, .8]]) for (let i = 0; i < 7; i++) E(c, x + rr(-4, 4) * s, y - rr(0, 6) * s, rr(1, 2.4) * s, rr(.8, 1.6) * s, rgba('#f0e8f0', .85));
      },
      lt: [58, 20, '#ff9a8a', .6, 40], sh: '#0a0204',
      fxBack: [{ t: 'glow', x: 58, y: 20, rx: 24, ry: 20, col: '#ff3a4a', a: .3 }],
      fxFront: [{ t: 'motes', n: 12, box: [0, 100, 30, 56], col: '#ffd0d0', r: .4 }, { t: 'lines', pts: [[0, 10, 20], [60, 6, 18], [30, 16, 14]], col: '#ffc0c0', a: .3 }],
    },
    ch: [c => at(c, 41, 57, 1, false, c => beast({ kind: 'wolf', x: 11.4, y: 0, pose: 'rear', s: 1.9, c: '#6a6478', snarl: 1, eyeGlow: '#ff3a4a', eye: '#ff3a4a', mane: '#2a2434' })(c), -.5)],
    shadows: [[46, 57, 11]],
    aura: { col: '#ff3a4a', r: 6, a: .85, rise: 2 }, rim: { col: '#ffa0a0', k: .55 }, vig: .4,
  }));
}
