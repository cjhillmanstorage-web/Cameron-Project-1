// The fifteen rulers: each stands in a place of their own that carries the air of a fantasy world
// (old powers in the sky, spirits, impossible architecture), lit by the light of that place. Loaded after the faction files, so these replace their r_* scenes.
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
      fxBack: [{ t: 'glow', x: 50, y: 40, rx: 12, ry: 8, col: '#ff8a3a', a: .3 }],
      fxFront: [{ t: 'motes', n: 20, box: [0, 100, 0, 52], col: '#ffb050', r: .45 }],
    },
    ch: [hum({ x: 50, y: 57, s: 1.42, outfit: 'plate', metal: '#c8cedc', tabard: '#a8202a', emb: 'dragon', c2: M.gold, pauldrons: M.gold, head: 'none', hair: '#b8482a', hairStyle: 'long', hairWind: 1.2, fem: 1, skin: '#f0c8a8', mouth: '#b8404a', bulk: .9,
      pose: 'command', F: { k: 'sword', glow: '#fff0b0', metal: '#eef2fa' }, cape: '#a8202a', capeIn: M.gold, capeWind: 1.1,
      extra: (c, J) => at(c, J.wb[0] - .2, J.wb[1] + 1.6, .95, false, c => PX.shield(c, { c: '#a8202a', rim: M.gold, emb: 'dragon', kind: 'heater' })) })],
    vig: .4,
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
      lt: [22, 16, '#cfe8ff', .6, 40], sh: '#0a0a1a',
      fxBack: [rays(17, 18, '#cfe8ff', .2, 4, 1.05, .35, 60), rays(83, 18, '#cfe8ff', .2, 4, 2.09, .35, 60)],
      fxFront: [{ t: 'motes', n: 16, box: [20, 80, 6, 50], col: '#e8f4ff', r: .45 }, { t: 'glow', x: 30, y: 49, rx: 6, ry: 3, col: '#ffd27a', a: .35 }, { t: 'glow', x: 70, y: 49, rx: 6, ry: 3, col: '#ffd27a', a: .35 }],
    },
    ch: [ghost({ x: 50, y: 55, s: 1.4, outfit: 'robe', c1: '#a8c4f0', c2: M.gold, mantle: '#f2ece0', fur_collar: '#ffffff', head: 'crown', hair: '#f4f4f4', hairStyle: 'long', beard: '#f4f4f4', beardLong: 1,
      pose: 'cast', F: { k: 'none' }, magic: { col: '#fff0b0', r: 1.8, glow: 6 }, B: { k: 'scepter', gem: '#9fe8ff' }, cape: '#c8d8ff', capeWind: .6, tint: '#bfe0ff', ta: .15 })],
    shadows: [[50, 56, 9]],
    vig: .45,
  }));

  // Lord Aldric Pyrulia: the Drakmetamorph noble, wings breaking out, fire in both fists, before an erupting caldera.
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
      lt: [72, 52, '#ffb060', .6, 44], sh: '#0a0202',
      fxBack: [],
      fxFront: [{ t: 'motes', n: 24, box: [0, 100, 0, 56], col: '#ffb030', r: .5 }, { t: 'glow', x: 50, y: 50, rx: 24, ry: 6, col: '#ff7a2a', a: .4 }],
    },
    ch: [hum({ x: 50, y: 57, s: 1.38, race: 'drak', outfit: 'plate', metal: '#4a3e48', tabard: '#a8202a', emb: 'dragon', c2: M.gold, pauldrons: '#a8202a', head: 'circlet', gem: '#ff7a2a', hair: '#2a1010', hairStyle: 'wild', hairWind: 1, scales: '#ff7a2a', glowEyes: '#ffd27a',
      wings: { c: '#5a1014', size: 1.3 }, tail: 'drak', scale: '#b8282a', pose: 'summon', F: { k: 'none' }, magic: { col: '#ffb030', r: 2.2, glow: 8 }, magicB: { col: '#ffb030', r: 2.2, glow: 8 } }),
      FX.flames({ x: 35, y: 13, w: 3, n: 3, col: '#ff9a3a', s: 1 }), FX.flames({ x: 66, y: 13, w: 3, n: 3, col: '#ff9a3a', s: 1 })],
    vig: .35,
  }));

  // ---------------- Archaviosa ----------------
  // Duchess Aridella: on the highest balcony of the Spires, fire in one hand and the Barbitos' magic in the other.
  D('r_aridella', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#06041a', '#1a0c40', '#3a1a6a', '#6a3a9a'); PX.stars(c, 60, '#f0e8ff', 30);
        for (const [y, col] of [[10, '#5fe0d6'], [15, '#c86cff']]) { c.save(); c.globalAlpha = .35; let d = `M-10 ${y}`; for (let x = -10; x <= 110; x += 10) d += ` Q${x + 5} ${y + (x / 10 % 2 ? 4 : -4)} ${x + 10} ${y}`; SK(c, d, col, 2.2); c.restore(); }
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
      lt: [86, 40, '#ffc890', .55, 40], sh: '#08041a',
      fxBack: [],
      fxFront: [{ t: 'motes', n: 14, box: [10, 90, 4, 50], col: '#e0b0ff', r: .45 }, { t: 'glow', x: 86, y: 40, rx: 6, col: '#ff9a3a', a: .5 }],
    },
    ch: [hum({ x: 50, y: 57, s: 1.4, race: 'drak', outfit: 'dress', c1: '#8a1a24', c2: M.gold, mantle: '#3a4c92', fur_collar: '#f2ece0', head: 'crown', hair: '#e8a840', hairStyle: 'long', hairWind: 1.2, fem: 1, skin: '#f2c8a8', mouth: '#a8404a', tail: null,
      pose: 'summon', magic: { col: '#ff9a3a', r: 2.2, glow: 7 }, magicB: { col: '#d36cff', r: 2.2, glow: 7 }, cape: '#3a4c92', capeIn: M.gold, capeWind: 1 }),
      c => at(c, 30, 16, 1.4, false, c => PX.ITEM.openbook(c, { glow: '#e0b0ff', c: '#4a2a6a' }), -.2), c => at(c, 72, 12, 1.2, false, c => PX.ITEM.openbook(c, { glow: '#e0b0ff', c: '#2a3a6a' }), .25)],
    vig: .35,
  }));

  // Master Ktessa: a Chitterfolk sage raising her barrier over the training yard at dawn.
  D('r_ktessa', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#14304a', '#2f6a7a', '#d8b878', '#ffe8b0');
        PX.sun(c, 80, 40, 5, '#fff2c8');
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
      lt: [80, 40, '#fff0c8', .5, 40], sh: '#0a1a1a',
      fxBack: [rays(80, 40, '#fff0c8', .2, 9, Math.PI, 2.4, 70)],
      fxFront: [{ t: 'motes', n: 14, box: [10, 90, 4, 50], col: '#bffff6', r: .45 }],
    },
    ch: [hum({ x: 52, y: 57, s: 1.4, race: 'bug', fur: '#2f6a50', c1: '#2f6a50', outfit: 'robe', c2: M.gold, mantle: '#3a4c92', eyec: '#c6ff5e', pose: 'hero', F: { k: 'staff', orb: '#5fe0d6' }, magicB: { col: '#5fe0d6', r: 2, glow: 7 }, cape: '#3a4c92', capeIn: M.gold, capeWind: .9 }),
      FX.hexshield({ x: 37, y: 30, r: 3.2, col: '#5fe0d6', full: 1 })],
    vig: .3,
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
      fxBack: [rays(50, 4, '#cfe0ff', .22, 6, Math.PI / 2, .6, 60)],
      fxFront: [{ t: 'runes', x: 62, y: 16, r: 9, n: 7, col: '#c8ffb0' }, { t: 'motes', n: 12, box: [52, 74, 6, 30], col: '#c8ffb0', r: .45 }, { t: 'glow', x: 62, y: 26, rx: 4, ry: 3, col: '#b8ff9e', a: .45 }],
    },
    ch: [hum({ x: 48, y: 57, s: 1.42, outfit: 'robe', c1: '#2a2440', c2: M.gold, head: 'tricorn', hatc: '#1a1830', hair: '#7a7a7a', beard: '#7a7a7a', skin: '#e0b898', pose: 'read', F: { k: 'openbook', glow: '#b8ff9e', c: '#3a1a2a' }, B: { k: 'lantern', col: '#ffd27a' }, cape: '#1a1830', capeIn: '#5a1a2a', capeWind: .6 })],
    vig: .5,
  }));

  // ---------------- Idavale ----------------
  // Lady Bramble Thistledown: on the hilltop at sunset, sword up, and the folk of the Vale answering below.
  D('r_bramble', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#3a2a5a', '#c86a5a', '#ffb060', '#ffe0a0');
        PX.sun(c, 80, 37, 5.2, '#fff0c0');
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
      lt: [80, 37, '#fff0c0', .5, 40], sh: '#1a0c08',
      fxBack: [rays(80, 37, '#ffe8b0', .22, 10, Math.PI, 2.6, 80)],
      fxFront: [{ t: 'motes', n: 14, box: [10, 90, 10, 56], col: '#fff0a0', r: .45 }],
    },
    ch: [hum({ x: 52, y: 57, s: 1.42, race: 'mouse', outfit: 'plate', metal: '#d8d8e0', tabard: '#4a7a3a', emb: 'acorn', c2: '#c89a3a', pauldrons: '#c89a3a', head: 'circlet', pose: 'hero', F: { k: 'sword', glow: '#fff0b0', a: .45 }, cape: '#a8402a', capeIn: '#c89a3a', capeWind: 1,
      extra: (c, J) => at(c, J.wb[0] - .2, J.wb[1] + 1.4, .9, false, c => PX.shield(c, { c: '#4a7a3a', rim: '#c89a3a', emb: 'acorn', kind: 'round' })) })],
    vig: .3,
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
    vig: .45,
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
    vig: .25,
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
      lt: [18, 26, '#ffe0b0', .5, 40], sh: '#06100a',
      fxBack: [],
      fxFront: [{ t: 'motes', n: 22, box: [8, 92, 4, 56], col: '#c6ff9e', r: .5 }, { t: 'glow', x: 22, y: 21, rx: 3, col: '#c6ff9e', a: .6 }, { t: 'glow', x: 78, y: 23, rx: 3, col: '#c6ff9e', a: .6 }],
    },
    ch: [PX.vines({ x: 50, y: 58, n: 6, c: '#5ac06a' }),
      hum({ x: 50, y: 57, s: 1.4, race: 'elf', outfit: 'dress', c1: '#2a5a4a', c2: '#d8e0f0', mantle: '#3a6a4a', head: 'crown', crownc: '#e8eef8', gem: '#9fe8ff', hair: '#f0d890', hairStyle: 'long', hairWind: 1.1, fem: 1, mouth: '#b8606a',
        pose: 'summon', magic: { col: '#8fffb0', r: 2, glow: 7 }, magicB: { col: '#fff0b0', r: 2, glow: 7 }, cape: '#1a3a2a', capeIn: '#d8e0f0', capeWind: 1 }),
      FX.leaves({ x: 50, y: 22, w: 36, h: 16, n: 22, cols: ['#4fb38a', '#8fd06a', '#e0b040'] })],
    vig: .35,
  }));

  // Oracle Saelith: floating before a vast moon, eyes alight, every ending written in the stars around her.
  D('r_saelith', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#04031a', '#141048', '#2a1e6a', '#4a2a7a'); PX.stars(c, 120, '#f0ecff', 50);
        c.save(); c.globalAlpha = .4; E(c, 24, 14, 26, 6, '#6a3aa8', -.3); E(c, 76, 10, 22, 5, '#2a6a8a', .25); c.restore();
        PX.moon(c, 76, 18, 11, '#f4f0ff', '#b8a8ff');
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
      lt: [76, 18, '#f0ecff', .6, 40], sh: '#04031a',
      fxBack: [],
      fxFront: [{ t: 'motes', n: 16, box: [10, 90, 4, 54], col: '#e0d0ff', r: .45 }, { t: 'glow', x: 50, y: 53, rx: 18, ry: 3, col: '#c8b0ff', a: .4 }],
    },
    ch: [hum({ x: 50, y: 50, s: 1.35, race: 'elf', outfit: 'robe', fem: 1, c1: '#2a2a6a', c2: M.gold, hair: '#eceaf8', hairStyle: 'long', hairWind: 1, head: 'circlet', gem: '#c8b0ff', glowEyes: '#f0e8ff', pose: 'summon',
      magic: { col: '#e0d0ff', r: 2, glow: 7 }, magicB: { col: '#e0d0ff', r: 2, glow: 7 }, cape: '#3a3a8a', capeIn: M.gold, capeWind: .8, noShadow: true })],
    shadows: [[50, 54, 8]],
    vig: .3,
  }));

  // Thorn of the Wild Hunt: riding the great boar out of the moonlit wood, the spectral hounds alongside.
  D('r_thorn', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#040a10', '#0a1a24', '#1a3a3a', '#2a4a3a');
        PX.moon(c, 24, 13, 8, '#eaffe8', '#a8d8b0');
        for (const [x, w] of [[4, 5], [16, 3.4], [30, 2.6], [70, 2.6], [84, 3.4], [96, 5]]) R(c, x - w / 2, -4, w, 52, LG(c, x - w / 2, 0, x + w / 2, 0, '#060c0a', '#14201a'));
        PX.pines(c, 46, '#0e1a14', 24, 8, 16, '#14241a');
        PX.fog(c, 42, 4, '#a8d8b0', .25);
      },
      mid(c) {
        PX.ground(c, 47, '#1a2a1a', '#0a120a');
        for (const [x, y, s] of [[13, 54, .85], [88, 55, .8]]) spirit(beast({ kind: 'wolf', x, y, s, pose: 'leap', c: '#9fffd0' }), '#bfffe0', .5)(c);
        for (let i = 0; i < 14; i++) { const x = rr(0, 100), y = rr(50, 60); SK(c, `M${x} ${y} q1 -3 3 -4`, '#2a4a2a', .6); }
      },
      lt: [24, 13, '#e8ffe8', .55, 40], sh: '#020604',
      fxBack: [],
      fxFront: [{ t: 'motes', n: 14, box: [0, 100, 20, 56], col: '#c6ff5e', r: .45 }, { t: 'lines', pts: [[2, 30, 14], [4, 40, 16], [0, 48, 12]], col: '#c8ffe0', a: .5 }, { t: 'dust', x: 34, y: 56, n: 8, col: '#3a4a3a' }],
    },
    ch: [beast({ kind: 'boar', x: 50, y: 58, pose: 'run', s: 1.34, c: '#8a5a3a', eyeGlow: '#ff6a3a', eye: '#ff6a3a', mane: '#2a1a10', saddle: '#3a4a2a',
      rider: { race: 'elf', outfit: 'leather', c1: '#2a5a34', c2: '#c8a050', legs: '#3a2a1a', hair: '#1a1410', hairStyle: 'wild', hairWind: .55, head: 'antlers', antc: '#e8dcc0', skin: '#e8c8a8', F: { k: 'spear', glow: '#c6ff5e', a: .9 }, fur_collar: '#6a5a4a' } })],
    vig: .35,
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
      lt: [30, 38, '#c8ff9e', .7, 40], sh: '#020402',
      fxBack: [{ t: 'glow', x: 30, y: 38, rx: 5, col: '#a6ff5c', a: .6 }, { t: 'glow', x: 70, y: 38, rx: 5, col: '#a6ff5c', a: .6 }],
      fxFront: [{ t: 'motes', n: 20, box: [10, 90, 4, 56], col: '#a6ff5c', r: .5 }],
    },
    ch: [hum({ x: 50, y: 53, s: 1.36, race: 'skeleton', outfit: 'robe', c1: '#1a1a2a', c2: '#a6ff5c', mantle: '#2a1a2a', head: 'crown', glowEyes: '#c6ff7a', pose: 'summon',
      magic: { col: '#a6ff5c', r: 2, glow: 7 }, magicB: { col: '#a6ff5c', r: 2, glow: 7 }, cape: '#2a1a2a', capeIn: '#4a0a14', capeWind: 1, noShadow: true }),
      c => { R(c, 32, 46, 36, 12, LG(c, 32, 0, 68, 0, '#2a3026', '#5a6256', '#3a4036')); R(c, 31, 45, 38, 2, '#6a7266'); for (const x of [40, 50, 60]) R(c, x - .3, 47.4, .6, 9, '#2a3026'); SK(c, 'M36 46 L38 50 L36 53 M62 46 L60 51 L63 55', '#14180f', .5); P(c, 'M68 46 L80 41 L82 43 L70 48 Z', '#4a5046'); PX.emblem(c, 'skull', 50, 51.6, .9, '#a6ff5c'); }],
    vig: .45,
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
      fxBack: [{ t: 'fn', fn: c => { for (const [x, y, s] of [[30, 30, 1], [40, 20, 1.2], [26, 14, .9]]) { c.fillStyle = rgba('#a6ff5c', .25); c.beginPath(); c.ellipse(x, y, 4 * s, 5 * s, 0, 0, 7); c.fill(); c.fillStyle = rgba('#e0ffc0', .6); c.fillRect(x - 1.6 * s, y - 1 * s, .9 * s, .9 * s); c.fillRect(x + .8 * s, y - 1 * s, .9 * s, .9 * s); c.fillRect(x - .8 * s, y + 1.6 * s, 1.6 * s, .6 * s); } } }],
      fxFront: [{ t: 'motes', n: 16, box: [20, 50, 10, 46], col: '#c6ff5e', r: .5 }, { t: 'glow', x: 34, y: 42, rx: 10, ry: 4, col: '#a6ff5c', a: .55 }],
    },
    ch: [PX.cauldron({ x: 34, y: 57, s: 1.9, brew: '#a6ff5c' }),
      hum({ x: 64, y: 57, s: 1.42, flip: 1, race: 'hag', outfit: 'dress', c1: '#3a2a3a', c2: '#b65cff', head: 'witch', hatc: '#1a1424', hair: '#d8d8d0', hairStyle: 'wild', hairWind: .5, pose: 'summon',
        F: { k: 'scroll', seal: '#c0283a' }, magicB: { col: '#b65cff', r: 2, glow: 7 }, cape: '#1a1024', capeWind: .6 })],
    vig: .45,
  }));

  // Skarrow: the Beast of the Isles rearing on the rocks under a blood moon, the storm breaking behind.
  D('r_skarrow', () => ({
    bg: {
      far(c) {
        PX.sky(c, '#14020a', '#3a0812', '#6a121e', '#8a2a2a');
        PX.moon(c, 80, 13, 8, '#ff8a7a', '#c83a3a');
        for (const [y, a] of [[8, .7], [14, .5], [34, .6]]) { let d = `M-10 ${y}`; for (let x = -10; x <= 110; x += 8) d += ` Q${x + 4} ${y + (x / 8 % 2 ? 3 : -2)} ${x + 8} ${y}`; P(c, d + ` L110 ${y + 5} L-10 ${y + 5} Z`, rgba('#1a0408', a)); }
        line(c, [[14, -2], [18, 8], [15, 12], [20, 22]], '#ffe0e0', .7); line(c, [[18, 8], [22, 11]], '#ffe0e0', .4);
        R(c, -10, 38, 120, 12, LG(c, 0, 38, 0, 50, '#2a0a14', '#14040a')); for (let i = 0; i < 18; i++) R(c, rr(-5, 100), rr(39, 48), rr(2, 6), .4, rgba('#ff8a7a', .5));
        R(c, 18, 18, .8, 22, '#14040a'); R(c, 14, 24, 9, .6, '#14040a'); P(c, 'M8 40 L28 40 L24 36 L12 37 Z', '#14040a');
      },
      mid(c) {
        P(c, 'M-10 62 L-10 50 L10 46 L22 48 L34 44 L50 46 L66 43 L78 48 L92 46 L110 50 L110 62 Z', LG(c, 0, 43, 0, 60, '#3a2a30', '#120a0e'));
        for (const [x, y, s] of [[6, 46, 1.2], [94, 47, 1.1], [20, 48, .8]]) for (let i = 0; i < 7; i++) E(c, x + rr(-4, 4) * s, y - rr(0, 6) * s, rr(1, 2.4) * s, rr(.8, 1.6) * s, rgba('#f0e8f0', .85));
      },
      lt: [80, 13, '#ff9a8a', .6, 40], sh: '#0a0204',
      fxBack: [],
      fxFront: [{ t: 'motes', n: 12, box: [0, 100, 30, 56], col: '#ffd0d0', r: .4 }, { t: 'lines', pts: [[0, 10, 20], [60, 6, 18], [30, 16, 14]], col: '#ffc0c0', a: .3 }],
    },
    ch: [c => at(c, 41, 57, 1, false, c => beast({ kind: 'wolf', x: 11.4, y: 0, pose: 'rear', s: 1.9, c: '#6a6478', snarl: 1, eyeGlow: '#ff3a4a', eye: '#ff3a4a', mane: '#2a2434' })(c), -.5)],
    shadows: [[46, 57, 11]],
    vig: .4,
  }));

  // ---------------- the wider world around each ruler ----------------
  // Each ruler's place gets what makes it feel like a fantasy world rather than a lit stage:
  // old powers in the sky, spirits at the edges, impossible architecture far away.
  const wyrm = (c, x, y, s, col, flip) => at(c, x, y, s, flip, c => {
    P(c, 'M-8 0 C-4 -1.2 0 -1.2 3 -.2 C5 .4 7 -.2 9 -1.6 L10 -1 C8 1 6 2 3 2 C0 2.4 -4 2 -8 .4 Z', col);
    P(c, 'M9 -1.6 L12 -2.2 L10.6 -.4 Z M9.6 -2 L10 -3.4 L10.6 -1.8 Z', col);
    P(c, 'M-8 0 C-11 1.4 -13.4 .6 -16 -2.4 C-13.4 -.8 -11 0 -8 -.8 Z', col);
    P(c, 'M-2 -.4 L-7 -10 L-4.4 -8.4 L-2.6 -11.6 L-.6 -7.8 L1.4 -9.6 L2.2 -.6 Z', col);
    P(c, 'M0 1.4 L-4 6.4 L-.6 4.6 L1.6 6.8 L2.4 1.4 Z', col);
  });
  const isle = (c, x, y, w, rock, top, fall) => {
    P(c, `M${x - w} ${y} C${x - w * .6} ${y + w * .5} ${x - w * .25} ${y + w * 1.1} ${x + w * .05} ${y + w * 1.4} C${x + w * .3} ${y + w * .9} ${x + w * .7} ${y + w * .4} ${x + w} ${y} Z`, LG(c, 0, y, 0, y + w * 1.4, rock, sh(rock, -.55)));
    R(c, x - w, y - .7, w * 2, 1.1, top);
    if (fall) { R(c, x + w * .45, y + .3, .7, fall, LG(c, 0, y, 0, y + fall, rgba('#e8f4ff', .8), rgba('#e8f4ff', 0))); }
  };
  const spire = (c, x, y, w, h, col, win) => { R(c, x - w / 2, y - h, w, h, LG(c, x - w / 2, 0, x + w / 2, 0, sh(col, -.35), col)); P(c, `M${x - w / 2 - .5} ${y - h} L${x} ${y - h - w * 2.2} L${x + w / 2 + .5} ${y - h} Z`, sh(col, -.2)); if (win) for (let k = 0; k < h - 3; k += 3.4) R(c, x - .3, y - h + 1.6 + k, .6, 1.2, win); };
  const bookFly = (c, x, y, s, col, a = 0) => at(c, x, y, s, false, c => { P(c, 'M0 0 L-3 -1.6 L-3.4 .6 L0 1.6 Z', col); P(c, 'M0 0 L3 -1.6 L3.4 .6 L0 1.6 Z', sh(col, .25)); P(c, 'M0 0 L-2.6 -1.2 L-2.8 .2 L0 1 Z', '#e8dcc0'); }, a);
  const chain = (c, x, y0, y1, col) => { for (let y = y0; y < y1; y += 1.4) E(c, x + (((y - y0) / 1.4 | 0) % 2 ? .25 : -.25), y, .45, .65, col); };
  const coils = (c, x, y, s, col) => at(c, x, y, s, false, c => { for (const [dx, r] of [[-8, 2.6], [-2, 3.2], [4.4, 2.6]]) { P(c, `M${dx - r} 0 A${r} ${r} 0 0 1 ${dx + r} 0 L${dx + r - 1.1} 0 A${r - 1.1} ${r - 1.1} 0 0 0 ${dx - r + 1.1} 0 Z`, col); }
    P(c, 'M8 0 C8 -4 10 -7 12.6 -7.6 L14.4 -6.6 L12.4 -6 C11 -5 10 -3 10 0 Z', col); P(c, 'M12.6 -7.6 L13.4 -9.6 L13.8 -7.4 Z', col); });
  const ghostly = (fn, col, a) => c => group(c, fn, gc => { tint(gc, col, .7); gc.globalCompositeOperation = 'destination-in'; gc.fillStyle = rgba('#000000', a); gc.setTransform(1, 0, 0, 1, 0, 0); gc.fillRect(0, 0, 400, 400); });
  const more = (id, o) => { const base = S[id]; S[id] = () => { const sp = base(), bg = sp.bg, f0 = bg.far, m0 = bg.mid;
    if (o.far) bg.far = c => { f0(c); o.far(c); }
    if (o.mid) bg.mid = c => { m0(c); o.mid(c); }
    if (o.fxb) bg.fxBack = [...(bg.fxBack || []), ...o.fxb];
    if (o.fx) bg.fxFront = [...(bg.fxFront || []), ...o.fx];
    if (o.place) { // set the figure smaller and off-centre so the world around them shows
      const [dx, k] = o.place, fx = 50, fy = 57, fns = sp.ch;
      sp.ch = [c => { c.save(); c.translate(fx + dx, fy); c.scale(k, k); c.translate(-fx, -fy); for (const f of fns) f(c); c.restore(); }];
      sp.shadows = (sp.shadows || [[50, 57, 9]]).map(([x, y, r]) => [fx + dx + (x - fx) * k, fy + (y - fy) * k, r * k]);
    }
    Object.assign(sp, o.spec || {}); return sp; }; };

  // Minsabre: a great red wyrm of the royal house wheels through the smoke over the siege.
  more('r_minsabre', { place: [-13, .86], far(c) { wyrm(c, 70.6, 13.6, 1.5, '#ff9a4a', true); wyrm(c, 70, 13, 1.5, '#1e0608', true); wyrm(c, 26, 3, .5, rgba('#3a1014', .8)); for (const [x, y] of [[8, 4], [40, 2], [66, 6]]) SK(c, `M${x} ${y} q 6 -3 10 2`, rgba('#ffb050', .7), .5); },
    fx: [{ t: 'streak', x0: 62, y0: -2, x1: 70, y1: 8, col: '#ffd08a', a: .8, w: .8 }, { t: 'streak', x0: 4, y0: 2, x1: 12, y1: 10, col: '#ffd08a', a: .7, w: .7 }] });
  // Luthric: the court he remembers kneels to him still, faint as breath.
  more('r_luthric', { place: [0, .9], mid(c) {
      for (const [x, y] of [[12, 30], [88, 28], [30, 22], [70, 24]]) PX.candle(c, x, y, 2.2, '#e8f0ff', '#cfe8ff'); },
    fx: [{ t: 'sparkle', n: 10, box: [10, 90, 6, 44], col: '#e8f4ff', r: .9 }] });
  // Aldric: the bones of the dragon whose fire is in him arch over the caldera's rim.
  more('r_aldric', { place: [0, .9], far(c) { const b = '#5a3a30';
      for (let i = 0; i < 7; i++) { const x = 10 + i * 4.4, h = 14 - Math.abs(i - 3) * 1.6; SK(c, `M${x} 34 C${x - 2} ${34 - h * .6} ${x + 1} ${34 - h} ${x + 3} ${34 - h}`, b, .9); }
      SK(c, 'M6 34 C16 31 28 30 38 33', b, 1.2); P(c, 'M2 33 C0 29 4 26 8 27 L10 31 Z', b); E(c, 5, 29.4, .8, .6, '#140404');
      for (const [x, y] of [[78, 30], [86, 34], [92, 31]]) SK(c, `M${x} ${y} l2 -6 l1.4 4`, b, .8);
      for (const x of [30, 70]) R(c, x - .6, 26, 1.2, 22, LG(c, 0, 26, 0, 48, '#ffd08a', '#ff5a1a')); },
    spec: { cast: false } });
  // Aridella: islands of the old academy float above the Spires, spilling water into the night.
  more('r_aridella', { place: [14, .86], far(c) { isle(c, 22, 14, 9, '#6a5a9a', '#8ad0b0', 16); spire(c, 20, 14, 3, 8, '#8a7ab8', '#ffd27a'); spire(c, 26, 14, 2, 5, '#8a7ab8', '#ffd27a'); isle(c, 44, 6, 4.4, '#5a4a8a', '#8ad0b0', 9); spire(c, 44, 6, 1.8, 3.6, '#8a7ab8', '#ffd27a'); isle(c, 8, 30, 3, '#4a3a7a', '#6aa090');
      c.save(); c.strokeStyle = PX.reg('#e8c070'); c.lineWidth = .55; for (const [rx, ry, a] of [[7, 2.4, .3], [7, 2.4, -.5], [6.6, 6.6, 0]]) { c.beginPath(); c.ellipse(28, 34, rx, ry, a, 0, 7); c.stroke(); } c.restore(); E(c, 28, 34, 1.4, 1.4, '#ffd27a'); R(c, 27.6, 40.6, .8, 8, '#6a5a3a'); } });
  // Ktessa: shards of the Spires' first crystal drift over the yard, catching the dawn.
  more('r_ktessa', { place: [-12, .88], far(c) { for (const [x, y, s] of [[62, 10, 1.3], [74, 4, .8], [86, 16, 1], [52, 4, .6]]) at(c, x, y, s, false, c => { P(c, 'M0 -4 L1.6 0 L0 5 L-1.6 0 Z', LG(c, -1.6, 0, 1.6, 0, '#5fe0d6', '#e8fff8')); P(c, 'M0 -4 L1.6 0 L0 .6 Z', '#ffffff'); }); } });
  // Corwin: the vault's books have woken and circle the light; the worst of them strain at their chains.
  more('r_corwin', { place: [-14, .88], far(c) { for (const x of [30, 70]) chain(c, x, -2, 14, '#7a7a84'); },
    mid(c) { for (const [x, y, s, col, a] of [[56, 12, 1.6, '#a8323a', .3], [66, 6, 1.3, '#3a6aa8', -.2], [76, 16, 1.5, '#7a4aa8', .4], [86, 8, 1.2, '#a8882a', -.3], [70, 26, 1.1, '#3a8a4a', .1]]) bookFly(c, x, y, s, col, a); },
    fx: [{ t: 'streak', x0: 48, y0: 18, x1: 54, y1: 13, col: '#e8dcc0', a: .5 }, { t: 'streak', x0: 82, y0: 20, x1: 76, y1: 17, col: '#e8dcc0', a: .5 }] });
  // Bramble: the Vale's great oak is a town, its windows lit; thistledown rides the evening wind.
  more('r_bramble', { place: [-6, .88], far(c) { at(c, 92, 34, 1, false, c => { R(c, -3, -6, 6, 6, '#7a6a8a'); P(c, 'M-4 -6 L0 -10 L4 -6 Z', '#5a4a6a'); R(c, -.4, -4, .8, 1.2, '#ffd27a'); R(c, 4, -4, 2.4, 4, '#7a6a8a'); }); },
    mid(c) { for (const [x, y] of [[4, 30], [8, 40], [2, 46], [12, 20]]) { E(c, x, y, .9, 1.1, '#ffd27a'); R(c, x - 1.2, y + 1, 2.4, .5, '#3a2414'); } SK(c, 'M10 26 L18 26 L18 22', '#3a2414', .5); },
    fx: [{ t: 'sparkle', n: 14, box: [10, 96, 4, 46], col: '#fff4d8', r: .7 }, { t: 'glow', x: 4, y: 30, rx: 2, col: '#ffd27a', a: .6 }, { t: 'glow', x: 8, y: 40, rx: 2, col: '#ffd27a', a: .6 }, { t: 'glow', x: 12, y: 20, rx: 2, col: '#ffd27a', a: .6 }] });
  // Hob: round doors in the old hedge glow with home, and something huge sleeps under the far hill.
  more('r_hob', { place: [0, .9], far(c) { for (const [x, y] of [[18, 40], [82, 39]]) { E(c, x, y, 3.2, 3.6, '#3a2a14'); E(c, x, y, 2.6, 3, '#c89a3a'); R(c, x - .2, y - 3, .4, 6, '#3a2a14'); E(c, x + 1.4, y + .4, .3, .3, '#3a2a14'); }
      P(c, 'M60 30 C66 22 80 20 92 26 C96 28 100 30 104 30 Z', '#2c2c3e'); E(c, 66, 26.6, .7, .4, '#ffd27a'); },
    fx: [{ t: 'glow', x: 18, y: 40, rx: 4, col: '#ffd27a', a: .4 }, { t: 'glow', x: 82, y: 39, rx: 4, col: '#ffd27a', a: .4 }, { t: 'glow', x: 66, y: 26.6, rx: 1.6, col: '#ffd27a', a: .7 }] });
  // Wren: a castle on a crag and a long waterfall in the morning haze; kites of the Vale riders.
  more('r_wren', { place: [-4, .92], far(c) { R(c, 39, 22, 1.4, 20, LG(c, 0, 22, 0, 42, rgba('#f2f4ff', .9), rgba('#f2f4ff', .2))); at(c, 16, 28, 1, false, c => { P(c, 'M-6 0 L-4 -6 L4 -7 L6 0 Z', '#5a5a8a'); R(c, -3, -11, 2.4, 5, '#7a7aa8'); R(c, 1, -13, 2.4, 7, '#7a7aa8'); P(c, 'M.8 -13 L2.2 -16 L3.6 -13 Z', '#a8402a'); P(c, 'M-3.2 -11 L-1.8 -13.6 L-.4 -11 Z', '#a8402a'); });
      for (const [x, y] of [[62, 8], [70, 12]]) { P(c, `M${x} ${y - 2} L${x + 1.6} ${y} L${x} ${y + 2} L${x - 1.6} ${y} Z`, '#c89a3a'); SK(c, `M${x} ${y + 2} q 1 4 -1 8`, '#f2ece0', .3); } } });
  // Ithilwen: the spirit of the wood, a white stag, steps out on the night side of the arch.
  more('r_ithilwen', { place: [-10, .88], far(c) { ghostly(beast({ kind: 'stag', x: 78, y: 47, s: .9, flip: 1, pose: 'stand', c: '#d8f0ff', antc: '#ffffff' }), '#e8f8ff', .6)(c); },
    fx: [{ t: 'glow', x: 76, y: 38, rx: 6, ry: 8, col: '#bfefff', a: .25 }] });
  // Saelith: she floats over a sea of cloud; a sunken temple drifts there, and the stars draw a dragon.
  more('r_saelith', { place: [-16, .88], far(c) { isle(c, 22, 30, 6, '#2a2440', '#3a3a6a'); for (const x of [18, 21, 24, 27]) R(c, x - .4, 24, .8, 6, '#4a4470'); R(c, 17, 23.4, 11, 1, '#4a4470');
      const d = [[30, 6], [36, 4], [42, 7], [48, 5], [54, 9], [50, 13], [44, 12]]; for (let i = 0; i < d.length - 1; i++) line(c, [d[i], d[i + 1]], rgba('#c8c0ff', .55), .3); for (const [x, y] of d) star(c, x, y, .9, '#ffffff'); },
    mid(c) { for (let i = 0; i < 9; i++) E(c, i * 13 - 4, 47 + (i % 2) * 1.6, 9, 3, rgba(i % 2 ? '#3a3460' : '#4a4478', .9)); } });
  // Thorn: behind the riders, the horned shape of the Hunt's master stands taller than the trees.
  more('r_thorn', { place: [-8, .9], far(c) { const g = rgba('#203a30', .75); P(c, 'M68 48 C68 34 70 26 74 22 C76 20 80 20 82 22 C86 26 88 34 88 48 Z', g); E(c, 78, 18, 3.6, 4.4, g);
      SK(c, 'M75 16 C72 10 70 8 66 6 M74 12 L70 12 M81 16 C84 10 86 8 90 6 M82 12 L86 12', g, 1); E(c, 76.6, 18, .5, .4, '#c6ff5e'); E(c, 79.4, 18, .5, .4, '#c6ff5e'); },
    fx: [{ t: 'glow', x: 78, y: 18, rx: 3, ry: 1.4, col: '#c6ff5e', a: .4 }] });
  // Vaelthar: the souls he has kept rise from the open tombs around him and circle up to the cracked vault.
  more('r_vaelthar', { place: [0, .92], far(c) { SK(c, 'M44 -2 L48 4 L46 8 L50 12', '#2a3a2a', .7); R(c, 46, -2, 4, 16, LG(c, 0, -2, 0, 14, rgba('#cfe8d8', .25), rgba('#cfe8d8', 0))); },
    mid(c) { for (const [x, y, s] of [[22, 34, .9], [76, 30, .8], [30, 20, .7], [68, 16, .7]]) ghostly(c2 => { E(c2, x, y, 2 * s, 2.6 * s, '#c8ffd8'); P(c2, `M${x - 2 * s} ${y} C${x - 2 * s} ${y + 5 * s} ${x + 3 * s} ${y + 6 * s} ${x + 4 * s} ${y + 9 * s} C${x + 1 * s} ${y + 6 * s} ${x - 1 * s} ${y + 6 * s} ${x - 2 * s} ${y + 8 * s} Z`, '#c8ffd8'); E(c2, x - .7 * s, y - .2, .4 * s, .6 * s, '#0a120c'); E(c2, x + .7 * s, y - .2, .4 * s, .6 * s, '#0a120c'); }, '#bfffcf', .55)(c); },
    spec: { cast: false } });
  // Gristle: her raven watches from the shelf, and her bargains hang in jars above the fire.
  more('r_gristle', { mid(c) { at(c, 14, 31, 1.1, false, c => { E(c, 0, -2, 1.8, 2.2, '#141018'); E(c, .9, -4.4, 1.1, 1.1, '#141018'); P(c, 'M1.8 -4.6 L3.4 -4.2 L1.8 -3.8 Z', '#3a3440'); E(c, 1.2, -4.6, .3, .3, '#c0283a'); P(c, 'M-1.6 -1 L-3.6 1.4 L-1 0 Z', '#141018'); }); } });
  // Skarrow: a wreck on the reef and a sea-serpent's coils in the storm surf.
  more('r_skarrow', { place: [-8, .92], far(c) { coils(c, 66, 44, .9, '#2a0a14'); coils(c, 92, 46, .5, '#2a0a14'); } });
}
