// Repainted scenes for the cards whose first pictures were weakest: a trap or a prop alone on an
// empty background. Each now tells its moment with a clear subject, a light and a frame.
// Loaded after the faction files, so these replace their scenes.
'use strict';
{
  const { hum, beast, dragon, FX, M, P, SK, E, R, LG, RG, rgba, shade: sh, line, at, rr, rnd, pick, group, tint } = PX, S = PX.SPEC;
  const D = (id, fn) => { S[id] = fn; };
  const gob = o => hum({ race: 'goblin', outfit: 'rags', c1: pick(['#5a3a2a', '#4a3a2a', '#5a4a2a']), F: { k: 'club' }, ...o });
  const NEC = '#a6ff5c', HEX = '#b65cff', BLOOD = '#c0283a', SAP = '#8fffb0', MOON = '#a9c8e8', ARC = '#9fe8ff';

  // ---------- Lómen: the wood that fights back ----------
  // Spike Trench: a raider shoved forward stumbles over the lip of a stake-lined trench.
  D('l_trench', () => ({ bg: 'deepwood', v: { tod: 'day' }, focus: [50, 30],
    back: [c => { P(c, 'M8 52 C30 49 70 49 92 52 L92 60 L8 60 Z', LG(c, 0, 49, 0, 60, '#140c08', '#060403')); }],
    ch: [gob({ x: 58, y: 49, s: 1.2, pose: 'run', flip: 1 }),
      c => { for (let x = 12; x <= 88; x += 5.4) { const h = rr(7, 11), lean = (x - 50) * .04; line(c, [[x, 60], [x + lean, 60 - h]], M.wood, 1.6); P(c, `M${x + lean - .8} ${60 - h + .8} L${x + lean} ${60 - h - 2} L${x + lean + .8} ${60 - h + .8} Z`, '#d8c0a0'); } }],
    fx: [{ t: 'dust', x: 58, y: 50, n: 8, col: '#5a4a3a' }, { t: 'lines', pts: [[78, 34, 10], [80, 40, 12], [76, 46, 8]], col: '#e8f0d0', a: .5 }] }));
  // Rootbind: roots burst from the earth and lock a raider where he stands.
  D('l_rootbind', () => ({ bg: 'deepwood',
    ch: [gob({ x: 50, s: 1.35, pose: 'strike' }),
      c => { for (let i = 0; i < 7; i++) { const x0 = 50 + rr(-12, 12), side = x0 < 50 ? 1 : -1; SK(c, `M${x0} 60 C${x0 + side * 4} 54 ${50 - side * 6} 50 ${50 + side * rr(1, 4)} ${rr(38, 48)}`, i % 2 ? '#6a4a2a' : '#8a6a3a', rr(1.2, 2)); }
        for (let i = 0; i < 5; i++) E(c, 50 + rr(-6, 6), rr(40, 54), .9, .5, '#5ac06a', rr(0, 3)); }],
    fx: [{ t: 'glow', x: 50, y: 56, rx: 16, ry: 4, col: SAP, a: .3 }, { t: 'motes', n: 10, box: [36, 64, 36, 58], col: SAP, r: .45 }] }));
  // Thorn Pit: the ground gives way into a pit of black thorns; a raider teeters on its edge.
  D('l_thornpit', () => ({ bg: 'deepwood', v: { tod: 'day' },
    back: [c => { E(c, 46, 55, 28, 5, '#0a0604'); E(c, 46, 54, 26, 3.6, '#140c08'); }],
    ch: [PX.thorns({ x: 46, y: 58, s: 2.1, c: '#2a3a1e' }), PX.thorns({ x: 30, y: 58, s: 1.3, c: '#3a4a2a' }), gob({ x: 76, y: 52, s: 1.2, pose: 'hunch', flip: 1 })],
    fx: [{ t: 'dust', x: 70, y: 52, n: 6, col: '#5a4a3a' }] }));
  // Tanglewood: two raiders caught in a wall of living vine, the wood closing overhead.
  D('l_tanglewood', () => ({ bg: 'deepwood',
    ch: [gob({ x: 36, s: 1.15, pose: 'guard' }), gob({ x: 64, s: 1.2, pose: 'strike', flip: 1 }),
      c => { for (let i = 0; i < 12; i++) { const x0 = rr(10, 90), y1 = rr(26, 44); SK(c, `M${x0} 60 C${x0 + rr(-10, 10)} ${rr(46, 54)} ${x0 + rr(-14, 14)} ${rr(34, 44)} ${x0 + rr(-8, 8)} ${y1}`, pick(['#2f6a3a', '#3a7a3a', '#4f9a4a']), rr(.8, 1.4));
        for (let k = 0; k < 3; k++) E(c, x0 + rr(-6, 6), rr(y1, 56), 1, .55, '#5ac06a', rr(0, 3)); } }],
    fx: [{ t: 'motes', n: 8, box: [20, 80, 20, 50], col: SAP, r: .4 }] }));
  // Bramble Snare: a noose of bramble snaps tight around a raider's ankle.
  D('l_snare', () => ({ bg: 'hedge',
    ch: [c => { SK(c, 'M80 4 C76 20 72 32 66 48', '#5a3a1a', .9); line(c, [[86, -2], [80, 4]], '#3a2a14', 2); },
      gob({ x: 52, s: 1.3, pose: 'hunch', flip: 1 }),
      c => { SK(c, 'M66 48 C64 50 61 52 58 53', '#c8a870', .7); c.save(); c.strokeStyle = PX.reg('#c8a870'); c.lineWidth = 1.2; c.beginPath(); c.ellipse(56, 55, 4.4, 2, -.3, 0, 7); c.stroke(); c.restore(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.3; P(c, `M${56 + Math.cos(a) * 4.4} ${55 + Math.sin(a) * 2} l${Math.cos(a) * 1.8} ${-1} l-.5 1 Z`, '#6a4a22'); } }],
    fx: [{ t: 'lines', pts: [[60, 46, 8], [62, 50, 6]], col: '#ffffff', a: .5 }] }));
  // Lantern Moth Swarm: pale moths rest unseen on an old trunk, and a few lift off with lit wings.
  D('l_moths', () => ({ bg: 'glade', v: { mx: 82 },
    ch: [c => { P(c, 'M22 60 C24 44 22 26 18 -4 L36 -4 C34 22 36 44 40 60 Z', LG(c, 18, 0, 40, 0, '#1a140e', '#4a3a26', '#2a2016')); for (let y = 2; y < 58; y += 4) SK(c, `M${22 + rr(0, 4)} ${y} q4 2 ${rr(6, 10)} 0`, '#1a140e', .4); },
      c => { const moth = (x, y, s, lit) => at(c, x, y, s, rnd() > .5, c => { const w1 = lit ? '#f2e6c0' : '#6a5a40', w2 = lit ? '#c8a870' : '#4a3a28'; for (const k of [-1, 1]) { P(c, `M0 -.4 L${k * 5.6} -4 L${k * 4.4} .6 Z`, w1); P(c, `M0 .2 L${k * 3.6} 1 L${k * 2} 3.2 Z`, w2); E(c, k * 3.4, -1.6, .8, .8, lit ? '#ffd27a' : '#2a2016'); } R(c, -.3, -1.6, .6, 3, '#2a2016'); if (lit) PX.glowAt(c, 0, -.4, '#ffe8a0', 4, .55); });
        for (const [x, y] of [[26, 14], [32, 22], [24, 32], [30, 40], [27, 50]]) moth(x, y, .9, false);
        for (const [x, y, s] of [[52, 18, 1.6], [64, 30, 1.3], [74, 12, 1.1], [56, 42, 1.2], [82, 26, .9], [44, 30, 1]]) moth(x, y, s, true); }],
    fx: [{ t: 'motes', n: 10, box: [40, 90, 10, 50], col: '#ffe8a0', r: .4 }] }));
  // Glimpse of Sylmorin: a seer kneels at a moonlit pool and sees the enemy's next move in it.
  D('l_glimpse', () => ({ bg: 'glade', v: { mx: 70 },
    back: [c => { E(c, 60, 54, 20, 4.2, LG(c, 0, 50, 0, 58, '#2a4a7a', '#0e1a3a')); c.save(); c.strokeStyle = PX.reg('#a9c8e8'); c.lineWidth = .5; c.beginPath(); c.ellipse(60, 54, 20, 4.2, 0, 0, 7); c.stroke(); c.restore();
      at(c, 60, 54, 1, false, c => { E(c, 0, 0, 6, 2.2, '#e8f4ff'); E(c, 0, 0, 2.4, 2, '#4a6ab8'); E(c, 0, 0, 1.1, 1.6, '#0a0e1a'); }); }],
    ch: [hum({ x: 30, s: 1.25, race: 'elf', outfit: 'robe', c1: '#3a3a7a', c2: '#d8e0f0', hood: '#2a2a5a', hair: '#e8e8f0', hairStyle: 'long', pose: 'kneel', F: { k: 'none' }, magic: { col: MOON, r: 1.4, glow: 5 } })],
    fx: [{ t: 'glow', x: 60, y: 54, rx: 10, ry: 2.6, col: MOON, a: .5 }, { t: 'sparkle', n: 8, box: [44, 76, 46, 56], col: '#e8f4ff', r: .7 }] }));
  // Fen Wisp: a will-o'-the-wisp holds a raider spellbound in the reeds.
  D('l_wisp', () => ({ bg: 'fen',
    ch: [gob({ x: 70, s: 1.2, pose: 'stand', flip: 1, F: { k: 'none' } }),
      c => { at(c, 42, 30, 1.3, false, c => { P(c, 'M0 -3 C3 -3 4 0 3 2 C2 4 4 7 1 10 C2 6 -1 5 -2 3 C-4 1 -3 -3 0 -3 Z', '#c6ff9e'); E(c, 0, 0, 2.2, 2.2, '#f2ffe0'); E(c, -.8, -.2, .4, .5, '#2a4a2a'); E(c, .8, -.2, .4, .5, '#2a4a2a'); PX.glowAt(c, 0, 0, '#c6ff9e', 7, .75); }); }],
    fx: [{ t: 'streak', x0: 48, y0: 31, x1: 64, y1: 22, col: '#c6ff9e', a: .5, w: .4 }, { t: 'motes', n: 8, box: [30, 60, 20, 44], col: '#c6ff9e', r: .4 }, { t: 'glow', x: 42, y: 52, rx: 10, ry: 2, col: '#c6ff9e', a: .3 }] }));

  // ---------- The West Reaches ----------
  // Mire Leech: a leech the size of a man rears out of the black water, mouth open.
  D('w_leech', () => ({ bg: 'swamp',
    ch: [c => { const body = '#5a2a3a', belly = '#8a4a5a';
      P(c, 'M30 60 C30 50 36 44 44 40 C52 36 56 28 54 20 C53 14 60 10 66 14 C72 18 70 26 66 30 C62 36 56 42 54 50 C53 54 54 58 56 60 Z', LG(c, 30, 0, 70, 0, sh(body, -.4), body, belly));
      for (let i = 0; i < 9; i++) { const t = i / 8, x = 34 + t * 32, y = 56 - t * 40; SK(c, `M${x - 4} ${y + 2} q4 -2 8 0`, sh(body, -.5), .5); }
      E(c, 64, 15, 4.6, 3.6, '#2a0a14'); E(c, 64, 15, 3.4, 2.4, BLOOD); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.3; P(c, `M${64 + Math.cos(a) * 3.4} ${15 + Math.sin(a) * 2.4} l${-Math.cos(a) * 1.2} ${-Math.sin(a) * .9} l.4 .3 Z`, '#e8dcc0'); }
      R(c, 10, 56, 80, 4, rgba('#1a2a14', .8)); for (let i = 0; i < 8; i++) R(c, 22 + i * 6, 56 + (i % 2), rr(2, 4), .4, '#4a6a3a'); }],
    fx: [{ t: 'dust', x: 40, y: 58, n: 8, col: '#3a4a2a' }, { t: 'motes', n: 6, box: [20, 80, 10, 50], col: NEC, r: .4 }] }));
  // Curse of Rot: the rot takes a raider from the inside; toadstools sprout from his shoulders.
  D('w_rotcurse', () => ({ bg: 'swamp',
    ch: [gob({ x: 50, s: 1.35, pose: 'hunch', c1: '#3a3a2a', skin: '#7a8a5a', F: { k: 'none' } }),
      c => { for (const [x, y, s] of [[44, 34, .5], [55, 32, .6], [50, 28, .4], [41, 44, .4]]) PX.mushroom(c, x, y, s * 2, '#94a37f', '#e8f0d0'); }, PX.mushrooms({ x: 50, y: 58, n: 7, c: '#7a8a4a' })],
    fx: [{ t: 'motes', n: 18, box: [30, 70, 20, 56], col: '#c8d8a0', r: .5 }, { t: 'glow', x: 50, y: 36, rx: 14, ry: 12, col: '#94a37f', a: .25 }] }));
  // Bone Pit: hands of the long dead claw up out of a pit of bones toward the living.
  D('w_bonepit', () => ({ bg: 'graveyard',
    back: [c => { E(c, 50, 54, 32, 6, '#0a0806'); E(c, 50, 53, 30, 4.6, '#1a1410'); }],
    ch: [PX.bonepile({ x: 36, y: 56, s: 1.6 }), PX.bonepile({ x: 62, y: 57, s: 1.8 }), FX.hands({ x: 50, y: 56, n: 6, sp: 7, col: '#d8ccb0' }),
      c => at(c, 50, 50, 1.6, false, c => PX.O.skull(c, { eye: NEC }))],
    fx: [{ t: 'glow', x: 50, y: 52, rx: 26, ry: 5, col: NEC, a: .3 }, { t: 'motes', n: 12, box: [20, 80, 30, 56], col: NEC, r: .4 }] }));
  // Hex Lantern: a lantern of cursed glass, faces pressing at the panes, hung over a waiting thrall.
  D('w_lantern', () => ({ bg: 'graveyard',
    ch: [c => { R(c, 36, 8, 1.6, 50, '#1e1a22'); R(c, 36, 8, 20, 1.4, '#1e1a22'); SK(c, 'M37 18 L46 9', '#1e1a22', .9); SK(c, 'M54 9 L54 14', '#3a3440', .5);
      at(c, 54, 26, 1, false, c => { R(c, -5, -11, 10, 1.6, '#2a2430'); P(c, 'M-4.4 -9.4 L4.4 -9.4 L5 4 L-5 4 Z', LG(c, -5, 0, 5, 0, '#5a2a8a', '#d8a0ff', '#5a2a8a')); for (const x of [-4.6, 0, 4.6]) R(c, x - .4, -9.4, .8, 13.4, '#2a2430'); R(c, -5.4, 4, 10.8, 1.6, '#2a2430');
        E(c, -2.2, -3, 1.2, 1.6, rgba('#2a0a3a', .7)); E(c, 2.2, -1, 1.2, 1.6, rgba('#2a0a3a', .7)); PX.glowAt(c, 0, -3, HEX, 9, .7); }); },
      hum({ x: 72, s: 1.2, race: 'zombie', outfit: 'rags', c1: '#3a3a4a', pose: 'stand', flip: 1, glowEyes: HEX, F: { k: 'none' } })],
    fx: [{ t: 'motes', n: 10, box: [40, 70, 10, 40], col: '#e0b0ff', r: .4 }] }));
  // Toadstool Familiar: a fat toad with a toadstool growing from its back, by its witch's cauldron.
  D('w_toadstool', () => ({ bg: 'coven',
    ch: [PX.cauldron({ x: 76, y: 57, s: 1.1, brew: NEC }), beast({ kind: 'toad', x: 44, y: 57, s: 1.7, c: '#6a7a3a' }),
      c => at(c, 42, 44, 1.4, false, c => PX.O.toadstool(c, { c: HEX }))],
    fx: [{ t: 'motes', n: 8, box: [30, 60, 30, 50], col: '#e0b0ff', r: .4 }] }));
  // Bone Spear: the necromancer pays in her own blood and throws a spear of bone across the field.
  D('w_spear', () => ({ bg: 'graveyard',
    ch: [hum({ x: 22, s: 1.25, outfit: 'robe', c1: '#2a1a2a', c2: NEC, hood: '#14141c', face: false, glowEyes: NEC, pose: 'cast', F: { k: 'none' }, magic: { col: BLOOD, r: 1.2, glow: 4 } }),
      c => at(c, 58, 30, 1, false, c => { P(c, 'M-16 1 L10 -1 L16 0 L10 1 L-16 2 Z', LG(c, -16, 0, 16, 0, '#a89a80', '#f2ead2', '#ffffff')); for (let x = -14; x < 8; x += 3) E(c, x, 1, .8, 1.2, '#e8dcc0'); }, -.12),
      gob({ x: 84, s: 1.15, pose: 'hunch', flip: 1 })],
    fx: [{ t: 'streak', x0: 28, y0: 36, x1: 44, y1: 32, col: NEC, a: .6, w: 1.2 }, { t: 'glow', x: 30, y: 30, rx: 3, col: BLOOD, a: .6 }] }));
  // Curse of the Drowned: black water rises over the field and the drowned drag the living under.
  D('w_drownedcurse', () => ({ bg: 'isles',
    back: [c => { P(c, 'M-10 60 L-10 40 C10 30 24 26 40 34 C52 40 60 30 74 28 C88 26 100 34 110 38 L110 60 Z', LG(c, 0, 26, 0, 60, '#2a4a5a', '#0a1a24')); for (let i = 0; i < 16; i++) { const x = rr(0, 100); SK(c, `M${x} ${rr(32, 44)} q3 -2 6 0`, '#cfe8f0', .5); } }],
    ch: [gob({ x: 30, y: 54, s: 1.05, pose: 'hunch' }), gob({ x: 68, y: 52, s: 1.1, pose: 'strike', flip: 1 }), FX.hands({ x: 48, y: 58, n: 5, sp: 8, col: '#6a8a8a' })],
    fx: [{ t: 'glow', x: 50, y: 50, rx: 30, ry: 6, col: '#5fe0d6', a: .25 }, { t: 'motes', n: 10, box: [10, 90, 20, 56], col: '#bfefff', r: .4 }] }));

  // ---------- Drakengarde ----------
  // Crystal Battlements: the merlons of the wall have grown into crystal, and a guard holds behind them.
  D('d_battlements', () => ({ bg: 'ramparts', v: { tod: 'night' },
    ch: [hum({ x: 50, y: 50, s: 1.2, outfit: 'plate', metal: '#c8cedc', tabard: '#a8202a', emb: 'dragon', c2: M.gold, head: 'helm', plume: '#a8202a', pose: 'guard', F: { k: 'spear' }, shield: { c: '#a8202a', rim: M.gold, emb: 'dragon', kind: 'kite' } }),
      c => { R(c, -2, 50, 104, 10, LG(c, 0, 50, 0, 60, '#5a6070', '#2a2e3a')); for (const x of [8, 30, 70, 92]) PX.crystal({ x, y: 51, s: 1, c: '#9fe8ff' })(c); }],
    fx: [{ t: 'glow', x: 30, y: 44, rx: 6, ry: 8, col: '#9fe8ff', a: .35 }, { t: 'glow', x: 70, y: 44, rx: 6, ry: 8, col: '#9fe8ff', a: .35 }, { t: 'sparkle', n: 8, box: [0, 100, 30, 50], col: '#e8ffff', r: .8 }] }));
  // Castle Gatehouse: the gate seen from the road, guards on the wall and torches lit.
  D('d_gate', () => ({ bg: 'castle', v: { tod: 'dusk' },
    ch: [PX.gatehouse({ x: 50, y: 58, s: 1.45 }),
      ...[[34, 1], [66, 0]].map(([x, f]) => hum({ x, y: 20.4, s: .55, flip: f, outfit: 'mail', c1: '#a8202a', head: 'helm', pose: 'stand', F: { k: 'spear' }, noShadow: true })),
      c => { for (const x of [28, 72]) { R(c, x - .4, 30, .8, 6, '#2a1a14'); PX.flame(c, x, 29.4, 1.3, '#ff9a3a'); } }],
    fx: [{ t: 'glow', x: 28, y: 28, rx: 4, col: '#ffb050', a: .55 }, { t: 'glow', x: 72, y: 28, rx: 4, col: '#ffb050', a: .55 }] }));
  // Dragon's Roost: at the end of the wall a red dragon broods over its eggs on a crag of black rock.
  D('d_roost', () => ({ bg: 'roost',
    back: [c => { P(c, 'M20 60 L28 46 L40 42 L60 41 L74 45 L84 60 Z', LG(c, 0, 41, 0, 60, '#3a2420', '#140a08')); E(c, 52, 46, 14, 3, '#2a1a10'); }],
    ch: [dragon({ x: 50, y: 47, s: 1.05, pose: 'roar', c: '#a8202a', belly: '#e0a050', wing: '#6a1218', horn: '#e8dcc0' }),
      PX.egg({ x: 36, y: 47, s: 1.1, c: '#e0a040' }), PX.egg({ x: 66, y: 47, s: 1.2, c: '#c8402a', crack: 1 })],
    fx: [{ t: 'motes', n: 14, box: [10, 90, 10, 50], col: '#ffb030', r: .45 }] }));

  // ---------- Archaviosa ----------
  // Scorched Sigil: a sigil burnt into the floor flares every time a spell is cast, under a raider's feet.
  D('a_sigil', () => ({ bg: 'arcane',
    ch: [FX.circle({ x: 50, y: 55, r: 20, col: '#ff7a2a', sy: .3 }), gob({ x: 50, y: 54, s: 1.25, pose: 'hunch' }), FX.flames({ x: 50, y: 56, w: 34, n: 8, col: '#ff7a2a', s: .8 })],
    fx: [{ t: 'glow', x: 50, y: 54, rx: 22, ry: 5, col: '#ff7a2a', a: .45 }, { t: 'motes', n: 10, box: [30, 70, 20, 54], col: '#ffb030', r: .45 }] }));
  // Barrier Lattice: a spellguard stands inside a lattice of shields that grows with each spell.
  D('a_lattice', () => ({ bg: 'spires',
    ch: [hum({ x: 50, s: 1.3, race: 'bug', fur: '#2f6a50', c1: '#2f6a50', outfit: 'carapace', pose: 'guard', F: { k: 'sword' }, shield: { c: '#3a4c92', rim: '#5fe0d6', emb: 'eye', kind: 'kite' } }),
      FX.hexshield({ x: 36, y: 32, r: 3.4, col: '#5fe0d6', full: 1 }), FX.hexshield({ x: 64, y: 36, r: 3, col: '#5fe0d6' }), FX.hexshield({ x: 50, y: 14, r: 2.6, col: '#9fe8ff' })],
    fx: [{ t: 'sparkle', n: 10, box: [20, 80, 6, 50], col: '#e8ffff', r: .8 }] }));
  // Arcane Torrent: from a balcony of the Spires a mage rains bolts on the raiders below.
  D('a_torrent', () => ({ bg: 'spires',
    back: [c => { R(c, -2, 40, 30, 22, LG(c, -2, 0, 28, 0, '#1a1438', '#3a2a6a')); R(c, -2, 38, 32, 2.6, '#5a4a8a'); for (let x = 1; x < 28; x += 4) R(c, x, 32, 1.4, 6, '#4a3a7a'); R(c, -2, 31.4, 32, 1.4, '#5a4a8a'); }],
    ch: [hum({ x: 14, y: 38, s: .85, outfit: 'robe', c1: '#3a4c92', c2: M.gold, head: 'wizard', hatc: '#2a3a7a', beard: '#e8e8f0', pose: 'cast', F: { k: 'staff', orb: ARC }, magic: { col: ARC, r: 1.6, glow: 5 }, noShadow: true }),
      ...[[52, 56], [68, 54], [84, 57]].map(([x, y], i) => gob({ x, y, s: .95, pose: i === 1 ? 'hunch' : 'guard', flip: 1 })),
      ...[[52, 44], [68, 42], [84, 45]].map(([x, y]) => FX.bolt({ x0: 22, y0: 18, x1: x, y1: y, col: ARC, n: 5 }))],
    fx: [{ t: 'glow', x: 52, y: 46, rx: 4, col: ARC, a: .6 }, { t: 'glow', x: 68, y: 44, rx: 4, col: ARC, a: .6 }, { t: 'glow', x: 84, y: 47, rx: 4, col: ARC, a: .6 }] }));

  // ---------- Idavale ----------
  // Watchtower of the Vale: a timber tower on the hill at the Vale's edge; the lookout has seen something.
  D('i_watchtower', () => ({ bg: 'meadow', v: { tod: 'dusk' },
    ch: [c => { at(c, 34, 58, 1, false, c => { for (const x of [-6, 6]) line(c, [[x, 0], [x * .6, -30]], M.wood, 1.4); for (let y = -4; y > -28; y -= 6) { line(c, [[-6 + (-y) * .013 * 6, y], [6 - (-y) * .013 * 6, y - 4]], M.wood2, .6); line(c, [[6 - (-y) * .013 * 6, y], [-6 + (-y) * .013 * 6, y - 4]], M.wood2, .6); }
        R(c, -6, -34, 12, 4, LG(c, -6, 0, 6, 0, sh(M.wood, -.3), M.wood)); P(c, 'M-8 -34 L0 -41 L8 -34 Z', '#4a7a3a'); R(c, -.3, -47, .6, 7, M.wood2); P(c, 'M.3 -47 L6 -45.6 L.3 -44 Z', '#3a5a8a'); }); },
      hum({ x: 34, y: 24, s: .62, race: 'mouse', outfit: 'tunic', c1: '#3a5a8a', pose: 'aim', F: { k: 'spyglass' }, noShadow: true }),
      hum({ x: 70, s: 1.05, race: 'hare', outfit: 'mail', c1: '#4a7a3a', pose: 'raise', flip: 1, F: { k: 'spear' } })],
    fx: [{ t: 'motes', n: 6, box: [40, 90, 10, 40], col: '#fff0c0', r: .4 }] }));
  // Hedgerow: a mouse spearman braced behind a hedge as thick as a wall.
  D('i_hedgerow', () => ({ bg: 'meadow',
    ch: [hum({ x: 50, y: 50, s: 1.2, race: 'mouse', outfit: 'mail', c1: '#4a7a3a', head: 'helm', pose: 'guard', F: { k: 'spear' }, shield: { c: '#4a7a3a', rim: '#c89a3a', emb: 'acorn', kind: 'round' } }),
      c => { P(c, 'M-4 62 L-4 46 C4 40 14 44 22 41 C32 38 40 43 50 41 C62 39 72 43 82 40 C92 38 100 42 104 44 L104 62 Z', LG(c, 0, 38, 0, 60, '#4a8a3a', '#1a3a14'));
        for (let i = 0; i < 70; i++) E(c, rr(-2, 102), rr(41, 58), rr(1, 2), rr(.6, 1.1), pick(['#5aa04a', '#3a7a2a', '#7ac05a', '#2a5a1e']), rr(0, 3)); for (let i = 0; i < 8; i++) E(c, rr(4, 96), rr(42, 52), .5, .5, '#e8e0f0'); }],
    fx: [{ t: 'motes', n: 6, box: [10, 90, 20, 50], col: '#ffffff', r: .4 }] }));
  // Claim the Crown: a young hare lifts the Vale's crown from its cushion in the light of the hall window.
  D('i_claim', () => ({ bg: 'inn',
    ch: [c => { R(c, 18, 46, 20, 1.6, M.wood); for (const x of [20, 36]) R(c, x - .6, 47, 1.2, 10, M.wood2); at(c, 28, 46, 1.15, false, c => PX.O.crown(c, {})); }, hum({ x: 56, s: 1.25, flip: 1, race: 'hare', outfit: 'tunic', c1: '#3a5a8a', c2: '#c89a3a', pose: 'raise', F: { k: 'none' }, cape: '#a8402a', capeWind: .3 })],
    fx: [{ t: 'rays', x: 10, y: 0, a: .2, col: '#fff0c0', n: 5, ang: 1.1, spread: .5, len: 60 }, { t: 'sparkle', n: 6, box: [20, 36, 28, 44], col: '#fff4c8', r: .9 }] }));
  // Crown of the Vale: a circlet of gold oak leaves rests on a mossy stump; the Vale's folk bow to it.
  D('i_crown', () => ({ bg: 'glade', v: { tod: 'day' },
    back: [c => { P(c, 'M40 58 L42 46 L58 46 L60 58 Z', LG(c, 40, 0, 60, 0, '#4a3a22', '#7a5a32', '#4a3a22')); E(c, 50, 46, 8, 2, '#8a6a3a'); E(c, 50, 46, 6, 1.4, '#a8884a'); for (let i = 0; i < 10; i++) E(c, rr(42, 58), rr(48, 56), 1.2, .6, '#4a7a2a'); }],
    ch: [c => at(c, 50, 45, 1.1, false, c => { c.save(); c.strokeStyle = PX.reg(M.gold); c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, -2, 6, 2, 0, 0, 7); c.stroke(); c.restore(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.3; E(c, Math.cos(a) * 6, -2 + Math.sin(a) * 2 - 1.4, 1.2, 2, i % 2 ? '#e0b040' : '#c89a3a', a); } }),
      ...[[22, 'mouse', 0], [32, 'hare', 0], [70, 'hedgehog', 1], [80, 'mouse', 1]].map(([x, race, f]) => hum({ x, s: .85, race, flip: f, outfit: 'tunic', c1: pick(['#4a7a3a', '#3a5a8a', '#a8402a']), pose: 'kneel', F: { k: 'none' } }))],
    fx: [{ t: 'rays', x: 54, y: -4, a: .22, col: '#fff0c0', n: 4, ang: 1.65, spread: .3, len: 54 }, { t: 'sparkle', n: 6, box: [40, 60, 34, 48], col: '#fff4c8', r: .9 }] }));
}
