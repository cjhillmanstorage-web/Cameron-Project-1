// The foes of the Full run (public/foes.js), Ascensions 1 to 6: vermin, slimes, thorns, fungi and bats; goblin
// trappers, wolf riders and the Goblin King; wolves and bandits; kobolds and their drake cult; gnolls, sellswords,
// crossbowmen and harpies. Built from the same rigs and backgrounds as the other enemies (cards-E.js).
'use strict';
{
  const { hum, beast, bug, bird, dragon, golem, FX, pick, rr } = PX, S = PX.SPEC;
  const D = (id, fn) => { S[id] = fn; };
  const ACID = '#b6ff4a', SLM = '#6ac24a', PLG = '#9acb4a', THORN = '#4a6a2a', SPORE = '#d8c070', BLOOD = '#c8202a', EMB = '#ff8a3a', KOB = '#b8602a', GOLD = '#e8b84a', MERC = '#7a3a2a', HARP = '#8a6a9a';
  // a slime: a glossy blob with eyes; o.c its colour
  const slime = o => { o = { x: 50, y: 57, s: 1, c: SLM, ...o }; const f = c => PX.at(c, o.x, o.y, o.s, o.flip, c => {
    PX.E(c, 0, -7, 13, 9, PX.RG(c, -3, -11, 16, PX.shade(o.c, .25), o.c, PX.shade(o.c, -.25)));
    PX.E(c, 0, -1.5, 14, 3, PX.shade(o.c, -.2)); PX.E(c, -5, -12, 3, 1.6, PX.rgba('#ffffff', .55));
    for (const x of [-4, 4]) { PX.E(c, x, -8, 2.2, 2.6, '#f8fff0'); PX.E(c, x + .4, -7.6, 1, 1.4, '#102010'); }
    if (o.bits) for (let i = 0; i < o.bits; i++) PX.E(c, rr(-8, 8), rr(-10, -3), rr(.6, 1.2), rr(.6, 1.2), PX.rgba('#e8e0c0', .7));
    if (o.mouth) PX.P(c, 'M-5 -3 Q0 1 5 -3 Q0 -1 -5 -3', '#1a3010'); }); f.sh = [o.x, o.y, 12 * o.s]; return f; };
  // a snapping flower: a stalk and a head full of teeth
  const snap = o => { o = { x: 50, y: 57, s: 1, c: '#c83a5a', ...o }; return c => PX.at(c, o.x, o.y, o.s, o.flip, c => {
    PX.SK(c, 'M0 0 C-4 -10 6 -16 2 -26', '#3a6a2a', 2.6); PX.E(c, -4, -10, 4, 1.6, '#4a8a3a', -.5); PX.E(c, 4, -15, 4, 1.6, '#4a8a3a', .5);
    PX.at(c, 2, -30, 1, false, c => { for (let i = 0; i < 7; i++) PX.E(c, Math.cos(i * .9) * 7, Math.sin(i * .9) * 7, 5, 3, PX.shade(o.c, i % 2 ? -.1 : .05), i * .9);
      PX.E(c, 0, 0, 6, 6, '#3a0a14'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; PX.P(c, `M${Math.cos(a) * 5} ${Math.sin(a) * 5} L${Math.cos(a + .2) * 2} ${Math.sin(a + .2) * 2} L${Math.cos(a + .4) * 5} ${Math.sin(a + .4) * 5}`, '#f8f0d8'); } }); }); };
  const gob = o => hum({ race: 'goblin', outfit: pick(['rags', 'leather']), c1: pick(['#6a4a2a', '#5a3a2a', '#7a5a3a']), c2: '#a8a8a8', head: pick(['none', 'cap']), capc: '#5a5a5a', ...o });
  const band = o => hum({ outfit: pick(['leather', 'vest', 'tunic']), c1: pick(['#5a3a2a', '#3a3a2a', '#4a2a2a']), c2: '#8a7a5a', head: pick(['bandana', 'hood', 'hat']), hatc: '#3a2a1a', hood: '#2a2a22', beard: pick(['#3a2a1a', '#5a3a22', null]), ...o });
  const kob = o => hum({ race: 'lizard', fur: pick(['#b8602a', '#a8502a', '#c8703a']), s: 1.05, outfit: pick(['rags', 'leather']), c1: '#5a3a2a', ...o });
  const gnoll = o => hum({ race: 'fox', fur: pick(['#a8885a', '#9a7a4a', '#b89a6a']), outfit: 'rags', c1: '#5a3a22', bulk: 1.1, ...o });
  const merc = o => hum({ outfit: 'mail', c1: MERC, tabard: MERC, emb: 'coin', c2: '#c8c8c8', head: pick(['helm', 'barbute']), beard: pick(['#3a2a1a', '#5a3a22', null]), metal: '#9a9a9a', ...o });
  const harpy = o => hum({ race: 'hag', skin: '#c8a8a0', outfit: 'rags', c1: HARP, wings: { c: '#6a4a5a', size: 1.1 }, hair: '#3a2a3a', ...o });
  const rat = o => beast({ kind: 'rat', s: 2, c: '#7a6a6a', ...o });

  // ---------- Ascension 1: rats, slimes, thorns, fungi, bats ----------
  D('e_rat', () => ({ bg: 'crypt', ch: [rat({ s: 2.6, snarl: 1, eyeGlow: '#ff5a3a' })] }));
  D('e_plaguerat', () => ({ bg: 'crypt', ch: [rat({ s: 1.5, c: '#6a7a5a', eyeGlow: PLG })], fx: [{ t: 'motes', n: 12, box: [30, 70, 30, 56], col: PLG, r: .6 }, { t: 'glow', x: 50, y: 48, rx: 18, ry: 8, col: PLG, a: .25 }] }));
  D('e_scurry', () => ({ bg: 'crypt', ch: [[26, 57, 1], [46, 55, 1.1], [68, 57, .95], [84, 56, .85]].map(([x, y, s], i) => rat({ x, y, s, pose: 'run', flip: i % 2 })), fx: [{ t: 'dust', x: 50, y: 57, n: 8 }] }));
  D('e_gnaw', () => ({ bg: 'crypt', ch: [PX.bonepile({ x: 50, y: 57, s: 1.4 }), rat({ x: 40, s: 1.3, snarl: 1 }), rat({ x: 66, s: 1.1, flip: 1 })] }));
  D('e_nest', () => ({ bg: 'crypt', ch: [PX.bonepile({ x: 40, y: 57, s: 1.2 }), PX.barrels({ x: 70, y: 57, s: .9 }), rat({ x: 52, y: 57, s: .9 }), rat({ x: 30, y: 57, s: .8, flip: 1 })], fx: [{ t: 'glow', x: 50, y: 50, rx: 24, ry: 6, col: '#ffb030', a: .2 }] }));
  D('e_ratking', () => ({ bg: 'crypt', ch: [PX.throne({ x: 50, y: 57, s: 1.1, c: '#3a2a2a' }), hum({ race: 'rat', s: 1.35, outfit: 'robe', c1: '#5a1a2a', c2: GOLD, head: 'crown', pose: 'raise', F: { k: 'scepter' }, cape: '#3a0a1a' }), rat({ x: 22, s: .8 }), rat({ x: 80, s: .8, flip: 1 })] }));
  D('e_tithe', () => ({ bg: 'crypt', ch: [PX.coins({ x: 50, y: 57, s: 1.4, n: 9 }), rat({ x: 30, s: 1, pose: 'run' }), rat({ x: 72, s: 1, flip: 1, pose: 'run' })], fx: [{ t: 'sparkle', n: 6, box: [40, 60, 40, 54], col: GOLD }] }));
  D('e_slime', () => ({ bg: 'swamp', ch: [slime({ s: 1.6 })] }));
  D('e_acidslime', () => ({ bg: 'swamp', ch: [slime({ s: 1.5, c: '#a8d82a', mouth: 1 }), FX.drops({ x: 50, y: 48, w: 14, h: 6, n: 8, col: ACID })], fx: [{ t: 'glow', x: 50, y: 48, rx: 18, ry: 10, col: ACID, a: .3 }] }));
  D('e_slimetrail', () => ({ bg: 'swamp', ch: [c => { PX.E(c, 50, 57, 40, 3.6, PX.rgba(SLM, .7)); for (let i = 0; i < 6; i++) PX.E(c, 20 + i * 12, 56 + rr(-1, 1), rr(3, 6), 1.4, PX.rgba('#c8ffa0', .5)); }, slime({ x: 80, s: .8 })] }));
  D('e_merge', () => ({ bg: 'swamp', ch: [slime({ x: 32, s: 1, flip: 1 }), slime({ x: 68, s: 1 }), slime({ x: 50, y: 50, s: .8, c: '#4aa23a' })], fx: [{ t: 'glow', x: 50, y: 46, rx: 14, ry: 8, col: '#c8ffa0', a: .3 }] }));
  D('e_bubble', () => ({ bg: 'swamp', ch: [c => { PX.E(c, 50, 56, 30, 5, PX.RG(c, 50, 56, 30, '#8ae05a', '#3a8a2a')); for (let i = 0; i < 9; i++) { const x = rr(26, 74), y = rr(30, 52), r = rr(1.5, 4); PX.E(c, x, y, r, r, PX.rgba('#c8ffa0', .45)); PX.E(c, x - r * .3, y - r * .3, r * .3, r * .3, PX.rgba('#ffffff', .7)); } }] }));
  D('e_engulf', () => ({ bg: 'swamp', ch: [hum({ x: 50, s: 1, outfit: 'mail', c1: '#5a5a6a', head: 'helm', pose: 'guard', F: { k: 'sword' } }), slime({ x: 50, s: 2.3, c: '#5ab83a' })], fx: [{ t: 'glow', x: 50, y: 40, rx: 24, ry: 16, col: SLM, a: .25 }] }));
  D('e_greatsplit', () => ({ bg: 'swamp', ch: [slime({ x: 50, y: 50, s: 1.7, c: '#4aa23a' }), slime({ x: 22, s: .8 }), slime({ x: 78, s: .8, flip: 1 }), slime({ x: 36, y: 58, s: .6 }), slime({ x: 66, y: 58, s: .6 })], fx: [{ t: 'lines', pts: [[34, 40, 6], [66, 40, 6]], col: '#c8ffa0', a: .5 }] }));
  D('e_bigslime', () => ({ bg: 'swamp', ch: [slime({ s: 2.6, y: 58, c: '#3e9a2e', bits: 6, mouth: 1 })], fx: [{ t: 'glow', x: 50, y: 40, rx: 30, ry: 16, col: SLM, a: .2 }] }));
  D('e_slimeling', () => ({ bg: 'swamp', ch: [slime({ s: 1, c: '#7ad25a' })] }));
  D('e_thornbush', () => ({ bg: 'deepwood', ch: [PX.thorns({ x: 50, y: 57, s: 2.4, c: THORN }), PX.thorns({ x: 26, y: 57, s: 1.3, c: THORN }), PX.thorns({ x: 76, y: 57, s: 1.2, c: THORN })] }));
  D('e_strangler', () => ({ bg: 'deepwood', ch: [PX.vines({ x: 50, y: 57, n: 9, c: '#3a7a2a' }), PX.roots({ x: 50, y: 58, s: 1 })], fx: [{ t: 'glow', x: 50, y: 36, rx: 10, ry: 10, col: '#c8ff7a', a: .2 }] }));
  D('e_snapjaw', () => ({ bg: 'deepwood', ch: [snap({ s: 1.2 })] }));
  D('e_lash', () => ({ bg: 'deepwood', ch: [PX.thorns({ x: 26, y: 57, s: 1, c: THORN }), c => PX.SK(c, 'M30 40 C46 20 62 46 86 26', '#3a6a2a', 2.4), FX.slash({ x: 70, y: 32, col: '#c8ff9a' })] }));
  D('e_seeds', () => ({ bg: 'deepwood', ch: [PX.vines({ x: 50, y: 57, n: 4, c: '#4a8a3a' }), c => { for (let i = 0; i < 7; i++) PX.E(c, rr(24, 76), rr(18, 46), 1.6, 2.4, '#8a6a2a', rr(-1, 1)); }], fx: [{ t: 'motes', n: 10, box: [24, 76, 14, 50], col: '#e8d890', r: .5 }] }));
  D('e_thornmother', () => ({ bg: 'deepwood', ch: [PX.roots({ x: 50, y: 58, s: 1.3 }), PX.treant ? PX.treant({ c: '#4a3a2a', leaf: '#2a4a1a', moss: '#6a8a2a', s: 1.2 }) : c => {}, PX.thorns({ x: 22, y: 57, s: .9, c: THORN }), PX.thorns({ x: 78, y: 57, s: .9, c: THORN }), snap({ x: 72, y: 50, s: .6, c: '#a82a4a' })] }));
  D('e_sapling', () => ({ bg: 'deepwood', ch: [PX.thorns({ x: 50, y: 57, s: .9, c: '#4a7a2a' }), PX.vines({ x: 50, y: 57, n: 3, c: '#5aa04a' })] }));
  D('e_entangle', () => ({ bg: 'deepwood', ch: [hum({ x: 50, outfit: 'tunic', c1: '#4a5a8a', pose: 'guard', F: { k: 'sword' } }), PX.vines({ x: 50, y: 58, n: 10, c: '#3a7a2a' }), PX.thorns({ x: 50, y: 58, s: .7, c: THORN })] }));
  D('e_puffball', () => ({ bg: 'swamp', ch: [PX.toadstool({ x: 50, y: 57, s: 1.6, eyes: '#ffe07a' })], fx: [{ t: 'motes', n: 14, box: [30, 70, 20, 52], col: SPORE, r: .6 }] }));
  D('e_shroom', () => ({ bg: 'swamp', ch: [PX.mushrooms({ x: 50, y: 57, n: 6, c: '#c0403a' }), PX.toadstool({ x: 50, y: 57, s: 1.1, eyes: '#ffe07a' })] }));
  D('e_sporetoad', () => ({ bg: 'swamp', ch: [beast({ kind: 'toad', s: 1.6, c: '#6a7a3a' }), PX.mushrooms({ x: 50, y: 42, n: 3, c: '#c0403a' })], fx: [{ t: 'motes', n: 10, box: [30, 70, 24, 50], col: SPORE, r: .6 }] }));
  D('e_spores', () => ({ bg: 'swamp', ch: [PX.mushrooms({ x: 50, y: 57, n: 8, c: '#a08a3a' }), FX.smoke({ x: 50, y: 46, w: 18, h: 4, n: 9, col: SPORE })], fx: [{ t: 'glow', x: 50, y: 36, rx: 26, ry: 14, col: SPORE, a: .3 }, { t: 'motes', n: 18, box: [20, 80, 14, 50], col: SPORE, r: .6 }] }));
  D('e_mycelium', () => ({ bg: 'swamp', ch: [c => { for (let i = 0; i < 9; i++) PX.SK(c, `M50 57 C${rr(30, 70)} ${rr(52, 60)} ${rr(10, 90)} ${rr(52, 60)} ${rr(10, 90)} ${rr(54, 60)}`, PX.rgba('#f0e8c0', .8), .5); }, PX.mushrooms({ x: 22, y: 57, n: 3, c: '#a08a3a' }), PX.mushrooms({ x: 78, y: 57, n: 3, c: '#a08a3a' })], fx: [{ t: 'glow', x: 50, y: 56, rx: 34, ry: 4, col: '#f0e8c0', a: .3 }] }));
  D('e_bat', () => ({ bg: 'crypt', ch: [bird({ kind: 'bat', pose: 'fly', y: 34, s: 1.6, c: '#4a3a4a' })] }));
  D('e_battoken', () => ({ bg: 'crypt', ch: [bird({ kind: 'bat', pose: 'fly', y: 34, s: 1.3, c: '#4a3a4a' })] }));
  D('e_vampbat', () => ({ bg: 'crypt', ch: [bird({ kind: 'bat', pose: 'fly', y: 32, s: 2, c: '#3a1a2a', eyeGlow: BLOOD })], fx: [{ t: 'glow', x: 50, y: 32, rx: 16, ry: 10, col: BLOOD, a: .25 }] }));
  D('e_screech', () => ({ bg: 'crypt', ch: [bird({ kind: 'bat', pose: 'fly', x: 36, y: 34, s: 1.4, c: '#4a3a4a' })], fx: [{ t: 'ring', x: 50, y: 34, r: 10, col: '#ffffff', a: .4, sy: 1 }, { t: 'ring', x: 50, y: 34, r: 18, col: '#ffffff', a: .25, sy: 1 }, { t: 'ring', x: 50, y: 34, r: 26, col: '#ffffff', a: .15, sy: 1 }] }));
  D('e_swoop', () => ({ bg: 'crypt', ch: [bird({ kind: 'bat', pose: 'fly', x: 66, y: 28, s: 1.4, c: '#4a3a4a' }), bird({ kind: 'bat', pose: 'fly', x: 40, y: 40, s: 1.2, c: '#4a3a4a', flip: 1 })], fx: [{ t: 'streak', x0: 20, y0: 20, x1: 60, y1: 44, col: '#ffffff', a: .4 }] }));
  D('e_roost', () => ({ bg: 'crypt', ch: [[24, 14], [40, 12], [58, 14], [74, 12], [32, 20], [66, 20]].map(([x, y], i) => bird({ kind: 'bat', x, y: y + 8, s: .9, c: '#3a2a3a', flip: i % 2 })) }));

  // ---------- Ascension 2: goblin trappers, wolf riders, the Goblin King ----------
  D('e_netter', () => ({ bg: 'badlands', ch: [gob({ pose: 'raise', F: { k: 'none' } }), PX.snare({ x: 66, y: 40, s: 1.3 })] }));
  D('e_trapper', () => ({ bg: 'badlands', ch: [gob({ x: 40, pose: 'kneel', F: { k: 'dagger' }, hood: '#3a2a1a' }), PX.snare({ x: 70, y: 56, s: 1.1 })] }));
  D('e_snare', () => ({ bg: 'badlands', ch: [PX.snare({ x: 50, y: 56, s: 1.6 })], fx: [{ t: 'glow', x: 50, y: 54, rx: 16, ry: 4, col: '#ffd27a', a: .2 }] }));
  D('e_traps', () => ({ bg: 'badlands', ch: [PX.snare({ x: 30, y: 56, s: 1 }), PX.snare({ x: 70, y: 56, s: 1 }), gob({ x: 50, s: .95, pose: 'kneel', F: { k: 'shovel' } })] }));
  D('e_tripwire', () => ({ bg: 'badlands', ch: [c => { PX.SK(c, 'M12 52 L88 50', '#d8c8a0', .5); PX.R(c, 11, 46, 2, 8, '#5a3a22'); PX.R(c, 87, 44, 2, 8, '#5a3a22'); for (const x of [30, 50, 70]) PX.E(c, x, 51, 1.2, 1.4, '#c8a83a'); }, gob({ x: 78, s: .9, pose: 'hunch', F: { k: 'dagger' } })] }));
  D('e_rabble', () => ({ bg: 'castle', ch: [gob({ x: 38, s: 1, pose: 'raise', F: { k: 'club' } }), gob({ x: 64, s: .95, flip: 1, pose: 'run', F: { k: 'spear' } })] }));
  D('e_kingsguard', () => ({ bg: 'castle', ch: [hum({ race: 'hob', s: 1.3, outfit: 'mail', c1: '#7a1a1a', tabard: '#7a1a1a', emb: 'crown', c2: GOLD, head: 'helm', metal: '#8a8a80', pose: 'brace', F: { k: 'halberd' }, shield: { c: '#7a1a1a', rim: GOLD, emb: 'crown', kind: 'tower' } })] }));
  D('e_tribute', () => ({ bg: 'castle', ch: [PX.chest({ x: 50, y: 57, s: 1.3, open: true }), PX.coins({ x: 30, y: 57, s: 1, n: 6 }), gob({ x: 72, s: .95, flip: 1, pose: 'kneel', F: { k: 'coin' } })], fx: [{ t: 'sparkle', n: 8, box: [40, 60, 36, 52], col: GOLD }] }));
  D('e_crownfury', () => ({ bg: 'castle', ch: [hum({ race: 'goblin', s: 1.5, outfit: 'robe', c1: '#6a1a1a', c2: GOLD, head: 'crown', pose: 'strike', F: { k: 'mace' }, cape: '#4a0a0a' })], fx: [{ t: 'glow', x: 50, y: 34, rx: 22, ry: 18, col: '#ff5a3a', a: .3 }, { t: 'rays', x: 50, y: 10, n: 8, ang: 1.5708, spread: 1.6, len: 50, col: GOLD, a: .25 }] }));
  D('e_rider', () => ({ bg: 'badlands', ch: [beast({ kind: 'wolf', pose: 'run', s: 1.25, c: '#6a6a6a', snarl: 1, saddle: '#5a3a22', rider: { race: 'goblin', outfit: 'leather', c1: '#5a3a2a', head: 'cap', F: { k: 'spear' } } })], fx: [{ t: 'dust', x: 40, y: 57, n: 6 }] }));
  D('e_riderchief', () => ({ bg: 'badlands', ch: [beast({ kind: 'wolf', pose: 'run', s: 1.35, c: '#4a4a52', snarl: 1, eyeGlow: '#ffb030', saddle: '#7a1a1a', rider: { race: 'goblin', outfit: 'mail', c1: '#7a1a1a', head: 'helm', metal: '#8a8a80', F: { k: 'axe' }, cape: '#5a0a0a' } })], fx: [{ t: 'dust', x: 40, y: 57, n: 8 }] }));
  D('e_charge', () => ({ bg: 'badlands', ch: [beast({ kind: 'wolf', x: 34, pose: 'run', s: 1, c: '#6a6a6a', rider: { race: 'goblin', outfit: 'leather', c1: '#5a3a2a', F: { k: 'spear' } } }), beast({ kind: 'wolf', x: 68, y: 52, pose: 'run', s: .9, c: '#5a5a5a', rider: { race: 'goblin', outfit: 'rags', c1: '#6a4a2a', F: { k: 'club' } } })], fx: [{ t: 'dust', x: 50, y: 57, n: 12 }, { t: 'lines', pts: [[14, 40, 10], [16, 48, 10]], col: '#ffffff', a: .35 }] }));
  // ---------- Ascension 3: wolves and bandits ----------
  const wolf = o => beast({ kind: 'wolf', s: 1.3, c: '#6a6a7a', ...o });
  D('e_wolf', () => ({ bg: 'deepwood', ch: [wolf({ pose: 'run', snarl: 1 })] }));
  D('e_direwolf', () => ({ bg: 'deepwood', ch: [wolf({ s: 1.65, c: '#3a3a44', snarl: 1, eyeGlow: '#ffb030' })] }));
  D('e_lurker', () => ({ bg: 'deepwood', ch: [PX.thorns({ x: 26, y: 57, s: 1, c: '#2a3a1a' }), wolf({ x: 56, s: 1.2, c: '#4a4a52', eyeGlow: '#c8ff7a' })], fx: [{ t: 'glow', x: 60, y: 46, rx: 8, ry: 4, col: '#c8ff7a', a: .25 }] }));
  D('e_howl', () => ({ bg: 'deepwood', v: { tod: 'night' }, ch: [wolf({ s: 1.4, pose: 'rear' })], fx: [{ t: 'ring', x: 44, y: 22, r: 10, col: '#ffffff', a: .3, sy: 1 }, { t: 'ring', x: 44, y: 22, r: 18, col: '#ffffff', a: .2, sy: 1 }] }));
  D('e_callpack', () => ({ bg: 'deepwood', ch: [wolf({ x: 28, s: .95, pose: 'run' }), wolf({ x: 52, s: 1.1, pose: 'run', c: '#5a5a66' }), wolf({ x: 76, s: .9, pose: 'run', c: '#7a7a86' })], fx: [{ t: 'dust', x: 50, y: 57, n: 10 }] }));
  D('e_alpha', () => ({ bg: 'deepwood', v: { tod: 'night' }, ch: [wolf({ s: 1.8, c: '#d8d8e0', snarl: 1, eyeGlow: '#7fd4ff' })], fx: [{ t: 'glow', x: 50, y: 40, rx: 24, ry: 14, col: '#bfe8ff', a: .2 }] }));
  D('e_pup', () => ({ bg: 'deepwood', ch: [wolf({ s: .9, c: '#8a8a96' })] }));
  D('e_cutpurse', () => ({ bg: 'village', ch: [band({ pose: 'hunch', F: { k: 'dagger' }, B: { k: 'coin' }, head: 'hood', hood: '#2a2a22' })] }));
  D('e_thug', () => ({ bg: 'village', ch: [band({ s: 1.4, bulk: 1.3, pose: 'guard', F: { k: 'club' }, head: 'bandana', hatc: '#8a2a2a' })] }));
  D('e_highwayman', () => ({ bg: 'village', ch: [band({ outfit: 'vest', c1: '#2a2a3a', head: 'tricorn', hatc: '#1a1a1a', pose: 'aim', F: { k: 'crossbow' }, cape: '#1a1a22' })] }));
  D('e_toll', () => ({ bg: 'village', ch: [PX.signpost({ x: 26, y: 56, s: 1.2 }), band({ x: 60, pose: 'guard', F: { k: 'axe' }, B: { k: 'coin' } })], fx: [{ t: 'sparkle', n: 4, box: [64, 74, 30, 40], col: GOLD }] }));
  D('e_ambushers', () => ({ bg: 'deepwood', ch: [PX.thorns({ x: 30, y: 57, s: 1.1, c: '#2a4a1a' }), PX.thorns({ x: 72, y: 57, s: 1.1, c: '#2a4a1a' }), band({ x: 30, y: 52, s: .9, pose: 'hunch', F: { k: 'dagger' } }), band({ x: 72, y: 52, s: .9, flip: 1, pose: 'draw' })] }));
  D('e_loot', () => ({ bg: 'village', ch: [PX.chest({ x: 50, y: 57, s: 1.2, open: true }), PX.coins({ x: 50, y: 57, s: 1.2, n: 8 }), band({ x: 26, s: .95, pose: 'kneel', F: { k: 'coin' } }), band({ x: 76, s: .95, flip: 1, pose: 'kneel', F: { k: 'coin' } })] }));
  D('e_bcaptain', () => ({ bg: 'village', ch: [band({ s: 1.45, outfit: 'leather', c1: '#3a1a1a', head: 'tricorn', hatc: '#1a1a1a', pose: 'raise', F: { k: 'rapier' }, cape: '#5a1a1a', beard: '#2a1a1a' }), PX.coins({ x: 78, y: 57, s: 1, n: 6 })] }));
  D('e_footpad', () => ({ bg: 'village', ch: [band({ s: 1.1, pose: 'run', F: { k: 'dagger' }, head: 'hood' })] }));

  // ---------- Ascension 4: kobolds and the drake cult; the coven's matron ----------
  D('e_digger', () => ({ bg: 'foundry', ch: [kob({ pose: 'strike', F: { k: 'pick' }, head: 'cap', capc: '#5a5a5a' }), c => { for (let i = 0; i < 6; i++) PX.rock(c, rr(62, 84), rr(52, 57), rr(1.2, 2.2), rr(1, 1.5), '#6a5a4a'); }] }));
  D('e_sapper', () => ({ bg: 'foundry', ch: [kob({ x: 40, pose: 'raise', F: { k: 'bomb' } }), PX.barrels({ x: 74, y: 57, s: .9 })], fx: [{ t: 'glow', x: 46, y: 22, rx: 4, ry: 4, col: EMB, a: .5 }] }));
  D('e_kspear', () => ({ bg: 'foundry', ch: [kob({ pose: 'brace', F: { k: 'spear' }, shield: { c: '#6a4a2a', rim: '#5a5a5a', kind: 'round', s: .8 } })] }));
  D('e_mine', () => ({ bg: 'foundry', ch: [c => { PX.E(c, 50, 56, 10, 3, '#3a2a1a'); PX.E(c, 50, 53, 6, 4, '#4a4a50'); PX.R(c, 49, 46, 2, 4, '#8a6a3a'); }], fx: [{ t: 'glow', x: 50, y: 46, rx: 3, ry: 3, col: EMB, a: .7 }, { t: 'sparkle', n: 4, box: [46, 54, 40, 48], col: '#ffd27a' }] }));
  D('e_powder', () => ({ bg: 'foundry', ch: [PX.barrels({ x: 50, y: 57, s: 1.3 }), FX.burst({ x: 50, y: 36, r: 12, col: EMB })], fx: [{ t: 'glow', x: 50, y: 36, rx: 22, ry: 16, col: EMB, a: .4 }, { t: 'dust', x: 50, y: 56, n: 10 }] }));
  D('e_dig', () => ({ bg: 'foundry', ch: [c => { PX.E(c, 50, 54, 18, 6, '#1a0e08'); for (let i = 0; i < 8; i++) PX.rock(c, rr(26, 74), rr(48, 56), rr(1.2, 2.4), rr(1, 1.6), '#6a5a4a'); }, kob({ x: 50, y: 52, s: .9, pose: 'strike', F: { k: 'shovel' } })], fx: [{ t: 'dust', x: 50, y: 54, n: 10 }] }));
  D('e_trapmaster', () => ({ bg: 'foundry', ch: [kob({ s: 1.35, outfit: 'leather', c1: '#3a2a1a', head: 'skullcap', pose: 'cast', F: { k: 'lantern' }, cape: '#2a1a0a' }), PX.snare({ x: 22, y: 56, s: .8 }), PX.barrels({ x: 80, y: 57, s: .8 })] }));
  D('e_kilnpriest', () => ({ bg: 'foundry', ch: [PX.brazier({ x: 72, y: 57, s: 1.6, col: EMB }), kob({ x: 40, outfit: 'robe', c1: '#7a2a1a', hood: '#5a1a0a', pose: 'cast', magic: { col: EMB } })] }));
  D('e_firebreather', () => ({ bg: 'foundry', ch: [kob({ x: 34, pose: 'blow', F: { k: 'torch' } }), FX.breath({ x0: 44, y0: 30, x1: 86, y1: 32, col: EMB })] }));
  D('e_egg', () => ({ bg: 'roost', ch: [PX.egg({ x: 50, y: 56, s: 1.8, c: '#c8502a' })], fx: [{ t: 'glow', x: 50, y: 44, rx: 12, ry: 12, col: EMB, a: .3 }] }));
  D('e_drakeling', () => ({ bg: 'roost', ch: [dragon({ s: 1.3, baby: 1, c: '#c8502a', belly: '#f2c890', wing: '#8a2a1a', puff: 1 }), PX.egg({ x: 28, y: 56, s: .9, crack: 1, c: '#c8502a' })] }));
  D('e_dragonfire', () => ({ bg: 'roost', ch: [FX.breath({ x0: 10, y0: 24, x1: 70, y1: 48, col: EMB }), FX.flames({ x: 70, y: 56, w: 24, n: 8, col: EMB })], fx: [{ t: 'glow', x: 60, y: 44, rx: 26, ry: 16, col: EMB, a: .4 }] }));
  D('e_scalerite', () => ({ bg: 'foundry', ch: [FX.circle({ x: 50, y: 54, r: 22, col: EMB, sy: .3 }), kob({ x: 32, s: .95, pose: 'cast', outfit: 'robe', c1: '#7a2a1a' }), kob({ x: 68, s: .95, flip: 1, pose: 'cast', outfit: 'robe', c1: '#7a2a1a' }), PX.egg({ x: 50, y: 52, s: 1, c: '#c8502a' })], fx: [{ t: 'runes', x: 50, y: 30, r: 14, n: 7, col: EMB }] }));
  D('e_tamer', () => ({ bg: 'roost', ch: [kob({ x: 34, s: 1.25, outfit: 'leather', c1: '#3a2a1a', head: 'helm', metal: '#6a6a60', pose: 'raise', F: { k: 'none' }, B: { k: 'none' } }), dragon({ x: 68, s: .9, c: '#a83a2a', belly: '#e8b070', wing: '#6a1a1a', pose: 'perch', flip: 1 })] }));
  D('e_tamedrake', () => ({ bg: 'roost', ch: [dragon({ s: 1.15, c: '#a83a2a', belly: '#e8b070', wing: '#6a1a1a', pose: 'roar', fire: true })] }));
  D('e_broodguard', () => ({ bg: 'roost', ch: [dragon({ s: 1, c: '#6a4a2a', belly: '#c8a070', wing: '#4a2a1a', pose: 'perch' }), PX.egg({ x: 24, y: 56, s: 1, c: '#c8502a' }), PX.egg({ x: 80, y: 56, s: .9, c: '#c8502a' })] }));
  D('e_wingbeat', () => ({ bg: 'roost', ch: [dragon({ y: 40, s: 1.1, c: '#8a2a1a', belly: '#e8b070', wing: '#5a1a0a', pose: 'fly' })], fx: [{ t: 'dust', x: 50, y: 57, n: 14 }, { t: 'lines', pts: [[20, 50, 12], [70, 52, 12]], col: '#ffffff', a: .35 }] }));

  // ---------- Ascension 5: gnolls ----------
  D('e_gnoll', () => ({ bg: 'badlands', ch: [gnoll({ pose: 'strike', F: { k: 'axe' }, snarl: 1 })] }));
  D('e_hyena', () => ({ bg: 'badlands', ch: [beast({ kind: 'hound', s: 1.3, c: '#a88a5a', snarl: 1, pose: 'run' })] }));
  D('e_gnollarcher', () => ({ bg: 'badlands', ch: [gnoll({ pose: 'draw' })] }));
  D('e_carrion', () => ({ bg: 'badlands', ch: [PX.bonepile({ x: 50, y: 57, s: 1.5 }), bird({ kind: 'crow', x: 30, y: 30, s: 1, pose: 'fly' }), gnoll({ x: 70, s: 1, flip: 1, pose: 'kneel', F: { k: 'none' } })] }));
  D('e_frenzyg', () => ({ bg: 'badlands', ch: [gnoll({ s: 1.4, pose: 'raise', F: { k: 'axe' }, B: { k: 'axe' }, snarl: 1, eyeGlow: BLOOD })], fx: [{ t: 'glow', x: 50, y: 34, rx: 20, ry: 16, col: BLOOD, a: .3 }] }));
  D('e_hunt', () => ({ bg: 'badlands', ch: [PX.horncall ? PX.horncall({ x: 30, y: 30, s: 1 }) : c => {}, gnoll({ x: 40, pose: 'blow', F: { k: 'horn' } }), beast({ kind: 'hound', x: 74, s: 1, c: '#a88a5a', pose: 'run' })] }));
  D('e_packlord', () => ({ bg: 'badlands', ch: [gnoll({ s: 1.55, fur: '#8a6a3a', outfit: 'leather', c1: '#3a1a0a', head: 'skullcap', pose: 'raise', F: { k: 'greatsword' }, cape: '#5a2a0a' }), PX.bonepile({ x: 80, y: 57, s: .9 })] }));
  // ---------- Ascension 6: sellswords, crossbows, harpies; the Iron Marshal ----------
  D('e_sellsword', () => ({ bg: 'battlefield', ch: [merc({ pose: 'guard', F: { k: 'sword' }, shield: { c: MERC, rim: '#c8c8c8', emb: 'coin', kind: 'round' } })] }));
  D('e_pikeman', () => ({ bg: 'battlefield', ch: [merc({ pose: 'brace', F: { k: 'halberd' } })] }));
  D('e_paymaster', () => ({ bg: 'battlefield', ch: [PX.chest({ x: 72, y: 57, s: 1, open: true }), hum({ x: 40, outfit: 'vest', c1: '#3a2a1a', c2: GOLD, head: 'hat', hatc: '#2a1a1a', pose: 'raise', F: { k: 'coin' }, beard: '#5a4a3a' })], fx: [{ t: 'sparkle', n: 6, box: [64, 80, 40, 52], col: GOLD }] }));
  D('e_holdline', () => ({ bg: 'battlefield', ch: [26, 50, 74].map(x => merc({ x, s: 1.05, pose: 'brace', F: { k: 'spear' }, shield: { c: MERC, rim: '#c8c8c8', emb: 'coin', kind: 'tower' } })) }));
  D('e_volley', () => ({ bg: 'battlefield', ch: [FX.arrows({ pts: [[30, 20], [46, 16], [62, 22], [78, 18], [38, 30], [58, 32]], a: .7 })] }));
  D('e_bloodmoney', () => ({ bg: 'battlefield', ch: [PX.coins({ x: 50, y: 57, s: 1.5, n: 10 }), FX.drops({ x: 50, y: 46, w: 12, h: 6, n: 6, col: BLOOD })], fx: [{ t: 'glow', x: 50, y: 50, rx: 16, ry: 8, col: BLOOD, a: .3 }] }));
  D('e_mcaptain', () => ({ bg: 'battlefield', ch: [merc({ s: 1.45, outfit: 'plate', metal: '#8a8a94', head: 'plume', plume: MERC, pose: 'raise', F: { k: 'greatsword' }, cape: '#4a1a1a', pauldrons: '#c8c8c8' })] }));
  D('e_marshalguard', () => ({ bg: 'battlefield', ch: [merc({ s: 1.35, outfit: 'plate', metal: '#6a6a74', head: 'great', pose: 'brace', F: { k: 'halberd' }, shield: { c: '#2a2a32', rim: '#a8a8b0', emb: 'star', kind: 'tower' } })] }));
  D('e_warhorn', () => ({ bg: 'battlefield', ch: [merc({ x: 44, s: 1.25, pose: 'blow', F: { k: 'horn' } }), PX.banner({ x: 76, y: 40, k: 1, c: MERC, c2: '#c8c8c8', emb: 'coin' })], fx: [{ t: 'ring', x: 60, y: 26, r: 10, col: '#ffffff', a: .3, sy: 1 }] }));
  D('e_lancers', () => ({ bg: 'battlefield', ch: [beast({ kind: 'horse', pose: 'run', c: '#5a4a3a', mane: '#2a1a1a', barding: MERC, emb: 'coin', rider: { outfit: 'plate', metal: '#9a9aa4', head: 'great', tabard: MERC, F: { k: 'lance', c: MERC, c2: '#c8c8c8' } } })], fx: [{ t: 'dust', x: 40, y: 57, n: 8 }] }));
  D('e_lancer', () => ({ bg: 'battlefield', ch: [beast({ kind: 'horse', pose: 'run', s: 1.05, c: '#6a5a4a', mane: '#2a1a1a', barding: MERC, rider: { outfit: 'mail', head: 'helm', F: { k: 'lance', c: MERC } } })] }));
  D('e_xbow', () => ({ bg: 'battlefield', ch: [merc({ outfit: 'leather', c1: MERC, head: 'cap', capc: '#5a5a5a', pose: 'aim', F: { k: 'crossbow' } })] }));
  D('e_pavise', () => ({ bg: 'battlefield', ch: [merc({ x: 46, pose: 'brace', F: { k: 'none' }, shield: { c: MERC, rim: '#c8c8c8', emb: 'coin', kind: 'tower', s: 1.4 } }), merc({ x: 70, s: .9, flip: 1, outfit: 'leather', pose: 'aim', F: { k: 'crossbow' } })] }));
  D('e_sergeant', () => ({ bg: 'battlefield', ch: [merc({ s: 1.3, head: 'helm', pose: 'raise', F: { k: 'mace' }, beard: '#8a6a4a' })] }));
  D('e_firearrows', () => ({ bg: 'battlefield', ch: [FX.arrows({ pts: [[30, 22], [48, 18], [66, 24], [40, 32]], a: .7 }), FX.flames({ x: 60, y: 56, w: 30, n: 6, col: EMB })], fx: [{ t: 'glow', x: 50, y: 30, rx: 26, ry: 12, col: EMB, a: .3 }] }));
  D('e_quarrels', () => ({ bg: 'battlefield', ch: [c => { for (let i = 0; i < 9; i++) PX.at(c, 36 + i * 3.4, 52, 1, false, c => { PX.R(c, -.3, -14, .6, 14, '#a8885a'); PX.P(c, 'M-1 -14 L0 -17 L1 -14', '#8a8a94'); }, rr(-.2, .2)); PX.R(c, 32, 50, 36, 7, '#5a3a22'); }] }));
  D('e_harpy', () => ({ bg: 'ramparts', ch: [harpy({ y: 46, pose: 'float', F: { k: 'claws' } })] }));
  D('e_shrieker', () => ({ bg: 'ramparts', ch: [harpy({ y: 46, pose: 'raise', F: { k: 'none' } })], fx: [{ t: 'ring', x: 52, y: 22, r: 10, col: '#ffffff', a: .4, sy: 1 }, { t: 'ring', x: 52, y: 22, r: 18, col: '#ffffff', a: .25, sy: 1 }] }));
  D('e_talon', () => ({ bg: 'ramparts', ch: [harpy({ y: 38, s: 1.4, pose: 'strike', F: { k: 'claws' } }), FX.slash({ x: 60, y: 46, col: '#ffffff' })] }));
  D('e_siren', () => ({ bg: 'isles', ch: [harpy({ y: 46, pose: 'cast', F: { k: 'none' }, magic: { col: '#ff9ad6' } })], fx: [{ t: 'glow', x: 50, y: 36, rx: 20, ry: 14, col: '#ff9ad6', a: .25 }] }));
  D('e_harpynest', () => ({ bg: 'ramparts', ch: [PX.bonepile({ x: 50, y: 57, s: 1.3 }), PX.egg({ x: 44, y: 54, s: 1, c: '#c8b8a8' }), PX.egg({ x: 56, y: 54, s: .9, c: '#c8b8a8' }), harpy({ x: 78, y: 40, s: .9, flip: 1, pose: 'float' })] }));
  D('e_matriarch', () => ({ bg: 'ramparts', ch: [harpy({ s: 1.55, y: 48, c1: '#5a2a5a', head: 'crown', pose: 'raise', F: { k: 'claws' }, wings: { c: '#4a2a4a', size: 1.35 } })], fx: [{ t: 'glow', x: 50, y: 30, rx: 22, ry: 16, col: '#ff9ad6', a: .2 }] }));

  // ---------- Hexmother Vael's own cards, and the rat tokens ----------
  const HEX = '#b65cff';
  const cult = o => hum({ outfit: 'robe', c1: pick(['#3a1a3a', '#2a1a2a']), c2: HEX, hood: '#1a0a1a', face: false, glowEyes: HEX, ...o });
  D('e_curse', () => ({ bg: 'hexcrypt', ch: [hum({ x: 62, outfit: 'tunic', c1: '#4a5a8a', pose: 'hunch', F: { k: 'sword' } }), cult({ x: 28, s: .95, pose: 'cast', magic: { col: HEX } }), FX.hands({ x: 62, y: 56, n: 4, sp: 5, col: HEX })], fx: [{ t: 'glow', x: 62, y: 44, rx: 12, ry: 12, col: HEX, a: .3 }] }));
  D('e_soulrend', () => ({ bg: 'hexcrypt', ch: [hum({ x: 50, s: 1.5, race: 'hag', outfit: 'robe', c1: '#2a0a2a', c2: HEX, head: 'witch', hatc: '#1a0a1a', pose: 'cast2', magic: { col: '#ff4a8a' }, magicB: { col: '#ff4a8a' } })], fx: [{ t: 'glow', x: 50, y: 30, rx: 26, ry: 18, col: '#ff4a8a', a: .35 }, { t: 'motes', n: 16, box: [20, 80, 10, 50], col: '#ff9ad6', r: .6 }] }));
  D('e_shade', () => ({ bg: 'hexcrypt', ch: [PX.ghost({ outfit: 'robe', c1: '#3a1a4a', pose: 'float', F: { k: 'claws' }, tint: HEX, ta: .45 })], fx: [{ t: 'motes', n: 10, box: [30, 70, 14, 54], col: HEX, r: .5 }] }));
  D('e_hexwitch', () => ({ bg: 'hexcrypt', ch: [PX.cauldron ? PX.cauldron({ x: 72, y: 57, s: 1.1, col: HEX }) : c => {}, hum({ x: 40, s: 1.35, race: 'hag', outfit: 'robe', c1: '#2a0a2a', c2: HEX, head: 'witch', hatc: '#1a0a1a', pose: 'cast', F: { k: 'staff' }, magic: { col: HEX } })], fx: [{ t: 'glow', x: 72, y: 46, rx: 10, ry: 8, col: HEX, a: .35 }] }));
  D('e_ratling', () => ({ bg: 'crypt', ch: [rat({ s: 1.1 })] }));
}
