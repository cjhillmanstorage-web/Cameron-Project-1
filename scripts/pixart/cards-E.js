// Enemy encounters: the Scrappers (goblins), Hexers (cultists), Swarm (bugs), Warband (soldiers)
// and the Colossus (an iron golem and its spark drones).
'use strict';
{
  const { hum, beast, golem, bug, FX, M, pick, rr } = PX, S = PX.SPEC;
  const HEX = '#b65cff', BUG = '#86b33a', ACID = '#c6ff5e', WAR = '#5a6a8a', EMB = '#ff8a3a';
  const gob = o => hum({ race: 'goblin', outfit: pick(['rags', 'leather', 'vest']), c1: pick(['#6a4a2a', '#5a3a2a', '#7a5a3a', '#4a3a2a']), c2: '#a8a8a8', head: pick(['none', 'cap', 'bandana']), capc: '#5a5a5a', hatc: '#a8402a', ...o });
  const cult = o => hum({ outfit: 'robe', c1: pick(['#3a1a3a', '#2a1a2a', '#4a1a3a']), c2: HEX, hood: '#1a0a1a', face: false, glowEyes: HEX, ...o });
  const sold = o => hum({ outfit: 'mail', c1: WAR, tabard: WAR, emb: 'star', c2: '#c8c8c8', head: 'helm', nasal: 1, beard: pick(['#3a2a1a', '#5a3a22', null]), ...o });
  const drone = (x, y, s = 1) => c => PX.at(c, x, y, s, false, c => { PX.E(c, 0, 0, 3.2, 2.6, PX.LG(c, -3, 0, 3, 0, '#5a5a66', '#9a9aa8', '#6a6a76')); PX.E(c, .8, -.4, 1.4, 1.2, '#ffd34d'); PX.glowAt(c, .8, -.4, '#ffd34d', 3, .7); PX.SK(c, 'M-3 -1 L-6 -3 M3 -1 L6 -3', '#4a4a54', .6); PX.E(c, -6, -3.2, 2.2, .5, PX.rgba('#e8f0ff', .7)); PX.E(c, 6, -3.2, 2.2, .5, PX.rgba('#e8f0ff', .7)); });
  const D = (id, fn) => { S[id] = fn; };

  // ---------- Scrappers ----------
  D('e_grunt', () => ({ bg: 'badlands', ch: [gob({ pose: 'guard', F: { k: 'club' }, shield: { c: '#6a4a2a', rim: '#5a5a5a', kind: 'round', s: .9 } })] }));
  D('e_skulker', () => ({ bg: 'badlands', ch: [gob({ pose: 'hunch', hood: '#3a2a1a', F: { k: 'dagger' }, B: { k: 'dagger' } })] }));
  D('e_brute', () => ({ bg: 'badlands', ch: [hum({ s: 1.4, race: 'orc', outfit: 'leather', c1: '#5a3a2a', pose: 'strike', F: { k: 'axe', dbl: 1 }, bulk: 1.3, head: 'helm', metal: '#7a7a70' })] }));
  D('e_rusher', () => ({ bg: 'badlands', ch: [gob({ pose: 'run', F: { k: 'spear' }, head: 'bandana', hatc: '#c0403a' })], fx: [{ t: 'dust', x: 30, y: 56, n: 6 }] }));
  D('e_firebomb', () => ({ bg: 'badlands', ch: [gob({ x: 30, pose: 'strike', F: { k: 'bomb' } }), c => PX.at(c, 66, 22, 1.4, false, c => PX.ITEM.bomb(c, {}), .6), FX.burst({ x: 82, y: 44, r: 6, col: EMB })] }));
  D('e_whoop', () => ({ bg: 'badlands', ch: [gob({ x: 30, s: 1.1, pose: 'raise', F: { k: 'club' } }), gob({ x: 52, s: 1.2, pose: 'raise', F: { k: 'spear' } }), gob({ x: 74, s: 1.05, flip: 1, pose: 'raise', F: { k: 'axe' } })], fx: [{ t: 'lines', pts: [[44, 12, 4], [56, 10, 4], [50, 6, 3]], col: '#ffffff', a: .5 }] }));
  D('e_ringleader', () => ({ bg: 'badlands', ch: [gob({ s: 1.35, outfit: 'vest', c1: '#8a2a2a', head: 'tricorn', hatc: '#2a1a1a', pose: 'raise', F: { k: 'sword' }, B: { k: 'none' }, cape: '#5a1a1a' }), PX.barrels({ x: 80, y: 57, s: .9 })] }));
  D('e_scavenge', () => ({ bg: 'badlands', ch: [PX.chest({ x: 60, y: 57, s: 1.3, open: true }), gob({ x: 34, pose: 'kneel', F: { k: 'coin' } })] }));
  // ---------- Hexers ----------
  D('e_cultist', () => ({ bg: 'hexcrypt', ch: [cult({ pose: 'cast', F: { k: 'dagger' }, magic: { col: HEX } })] }));
  D('e_glyph', () => ({ bg: 'hexcrypt', ch: [FX.circle({ x: 50, y: 54, r: 24, col: HEX, sy: .3 }), FX.skulls({ x: 50, y: 40, w: 2, h: 2, n: 1, col: HEX })], fx: [{ t: 'runes', x: 50, y: 30, r: 16, n: 7, col: HEX }] }));
  D('e_stunbolt', () => ({ bg: 'hexcrypt', ch: [cult({ x: 30, pose: 'cast', F: { k: 'none' } }), FX.bolt({ x0: 42, y0: 28, x1: 82, y1: 30, col: '#e8c8ff' }), FX.burst({ x: 82, y: 30, r: 4, col: '#e8c8ff' })] }));
  D('e_stalker', () => ({ bg: 'hexcrypt', ch: [cult({ pose: 'hunch', c1: '#1a0a1a', F: { k: 'dagger', glow: HEX }, B: { k: 'dagger' } })] }));
  D('e_drain', () => ({ bg: 'hexcrypt', ch: [cult({ x: 30, pose: 'cast2', magic: { col: '#ff4a6a' }, magicB: { col: '#ff4a6a' } }), c => { for (let i = 0; i < 4; i++) PX.SK(c, `M90 ${22 + i * 5} C72 ${16 + i * 6} 56 ${32 + i * 2} 40 ${26}`, PX.rgba('#ff4a6a', .85), .5); }] }));
  D('e_ritual', () => ({ bg: 'hexcrypt', ch: [FX.circle({ x: 50, y: 54, r: 26, col: HEX, sy: .3 }), cult({ x: 22, s: .95, pose: 'cast' }), cult({ x: 78, s: .95, flip: 1, pose: 'cast' }), PX.altar({ x: 50, y: 56, s: 1.2, cloth: '#3a0a2a', emb: 'eye', c2: HEX })], fx: [{ t: 'glow', x: 50, y: 40, rx: 20, ry: 10, col: HEX, a: .35 }] }));
  // ---------- Swarm ----------
  D('mite', () => ({ bg: 'hive', ch: [bug({ s: 1.6, c: BUG, jaws: 1 })] }));
  D('e_brood', () => ({ bg: 'hive', ch: [bug({ s: 2.6, y: 56, c: '#7a5a3a', stripes: '#3a2a1a', jaws: 1, eyec: '#ff5a3a' }), PX.egg({ x: 22, y: 57, s: 1.2, c: '#d8d0a0' }), PX.egg({ x: 82, y: 57, s: 1, c: '#d8d0a0', crack: 1 })] }));
  D('e_mites', () => ({ bg: 'hive', ch: [bug({ x: 36, s: 1.3, c: BUG, jaws: 1 }), bug({ x: 64, s: 1.3, flip: 1, c: BUG, jaws: 1 })] }));
  D('e_leaper', () => ({ bg: 'hive', ch: [bug({ x: 50, y: 40, s: 1.8, c: '#5a8a3a', wings: 1, jaws: 1, fly: 1 })], fx: [{ t: 'lines', pts: [[22, 52, 10], [26, 46, 10]], col: '#ffffff', a: .4 }] }));
  D('e_gnasher', () => ({ bg: 'hive', ch: [bug({ s: 2.1, c: '#8a5a3a', jaws: 1, eyec: '#ff5a3a' })] }));
  D('e_spitter', () => ({ bg: 'hive', ch: [bug({ x: 40, s: 1.8, c: '#6a8a2a', jaws: 1, eyec: ACID }), FX.drops({ x: 72, y: 38, w: 8, h: 4, n: 6, col: ACID })], fx: [{ t: 'streak', x0: 54, y0: 44, x1: 80, y1: 36, col: ACID, a: .6 }] }));
  D('e_frenzy', () => ({ bg: 'hive', ch: [[24, 56, 1.1], [44, 58, 1.2], [64, 56, 1.1], [80, 58, 1], [34, 48, .9], [70, 48, .9]].map(([x, y, s], i) => bug({ x, y, s, c: BUG, jaws: 1, flip: i % 2, eyec: '#ff5a3a' })), fx: [{ t: 'glow', x: 50, y: 50, rx: 40, ry: 8, col: '#ff5a3a', a: .25 }] }));
  D('e_spawning', () => ({ bg: 'hive', ch: [PX.egg({ x: 36, y: 57, s: 1.6, c: '#d8d0a0', crack: 1 }), PX.egg({ x: 62, y: 57, s: 1.4, c: '#c8c090' }), bug({ x: 50, y: 50, s: .9, c: BUG })] }));
  // ---------- Warband ----------
  D('e_shieldguard', () => ({ bg: 'battlefield', ch: [sold({ pose: 'brace', F: { k: 'spear' }, shield: { c: WAR, rim: '#c8c8c8', emb: 'star', kind: 'tower' } })] }));
  D('e_veteran', () => ({ bg: 'battlefield', ch: [sold({ s: 1.3, beard: '#8a8a8a', pose: 'guard', F: { k: 'sword' }, shield: { c: WAR, rim: '#c8c8c8', emb: 'star', kind: 'round' }, cape: '#3a3a4a' })] }));
  D('e_archer', () => ({ bg: 'battlefield', ch: [sold({ outfit: 'leather', head: 'cap', capc: WAR, pose: 'draw' })] }));
  D('e_drums', () => ({ bg: 'battlefield', ch: [PX.drum({ x: 50, y: 57, s: 1.6, c: WAR }), sold({ x: 30, s: 1, outfit: 'tunic', head: 'cap', capc: WAR, pose: 'strike', F: { k: 'mace' } })], fx: [{ t: 'ring', x: 50, y: 40, r: 14, col: '#ffffff', a: .3, sy: .5 }] }));
  D('e_knight', () => ({ bg: 'battlefield', ch: [beast({ kind: 'horse', pose: 'run', c: '#5a4a3a', mane: '#2a1a1a', barding: WAR, emb: 'star', rider: { outfit: 'plate', metal: '#a8b0b8', head: 'great', tabard: WAR, F: { k: 'lance', c: WAR, c2: '#c8c8c8' } } })] }));
  D('e_shieldwall', () => ({ bg: 'battlefield', ch: [24, 42, 60, 78].map(x => sold({ x, s: 1.05, pose: 'brace', F: { k: 'spear' }, shield: { c: WAR, rim: '#c8c8c8', emb: 'star', kind: 'tower' } })) }));
  D('e_warlord', () => ({ bg: 'battlefield', ch: [sold({ s: 1.45, outfit: 'plate', metal: '#8a8a94', head: 'greatplume', plume: '#a8202a', pose: 'raise', F: { k: 'greatsword' }, cape: '#5a1a1a', pauldrons: '#c8c8c8' })] }));
  D('e_muster', () => ({ bg: 'battlefield', ch: [PX.banner({ x: 50, y: 40, k: 1, c: WAR, c2: '#c8c8c8', emb: 'star' }), sold({ x: 26, s: 1, pose: 'salute', F: { k: 'spear' } }), sold({ x: 74, s: 1, flip: 1, pose: 'salute', F: { k: 'spear' } })] }));
  // ---------- Colossus ----------
  D('e_golem', () => ({ bg: 'foundry', ch: [golem({ kind: 'iron', c: '#6a6e78', glow: EMB, s: 1.45, y: 58 })] }));
  D('drone', () => ({ bg: 'foundry', ch: [drone(50, 28, 2.2)] }));
  D('e_drones', () => ({ bg: 'foundry', ch: [drone(36, 24, 1.8), drone(64, 32, 1.8)], fx: [{ t: 'lines', pts: [[16, 24, 10], [44, 32, 10]], col: '#ffd34d', a: .3 }] }));
  D('e_hammer', () => ({ bg: 'foundry', ch: [c => PX.at(c, 44, 14, 2.2, false, c => PX.ITEM.hammer(c, { metal: '#7a7a84' }), 2.67), FX.burst({ x: 60, y: 50, r: 7, col: EMB })], fx: [{ t: 'lines', pts: [[30, 10, 10], [36, 6, 10]], col: '#ffffff', a: .4 }] }));
  D('e_quake', () => ({ bg: 'foundry', ch: [c => { for (const [x0, pts] of [[30, [[30, 56], [34, 52], [31, 48], [36, 44]]], [62, [[62, 56], [58, 52], [63, 49], [60, 44]]]]) PX.line(c, pts, '#1a0a08', 1); for (let i = 0; i < 8; i++) PX.rock(c, rr(16, 84), rr(40, 52), rr(1.4, 2.6), rr(1, 1.6), '#6a5a4a'); }, golem({ x: 50, kind: 'iron', c: '#6a6e78', glow: EMB, s: .9, y: 56 })], fx: [{ t: 'dust', x: 50, y: 56, n: 12 }] }));
  D('e_enforcer', () => ({ bg: 'foundry', ch: [golem({ kind: 'iron', c: '#5a5e68', glow: '#ff5a3a', s: 1.15, extra: c => PX.at(c, 12, -10, 1, false, c => PX.ITEM.hammer(c, { metal: '#8a8a94' }), .4) })] }));
  D('e_overload', () => ({ bg: 'foundry', ch: [golem({ kind: 'iron', c: '#6a6e78', glow: '#ffe07a', s: 1.1 }), FX.lightning({ x0: 46, y0: 20, x1: 20, y1: 10, col: '#ffe07a', n: 5 }), FX.lightning({ x0: 54, y0: 24, x1: 84, y1: 14, col: '#ffe07a', n: 5 })], fx: [{ t: 'glow', x: 50, y: 30, rx: 18, ry: 14, col: '#ffe07a', a: .35 }] }));
  D('e_rampage', () => ({ bg: 'foundry', ch: [golem({ kind: 'iron', c: '#6a6e78', glow: '#ff5a3a', s: 1.3, y: 58 })], fx: [{ t: 'glow', x: 50, y: 30, rx: 22, ry: 18, col: '#ff5a3a', a: .3 }, { t: 'dust', x: 50, y: 56, n: 10 }] }));
  D('e_stoke', () => ({ bg: 'foundry', ch: [PX.brazier({ x: 50, y: 57, s: 2.4, col: EMB }), gob({ x: 26, s: .9, pose: 'strike', F: { k: 'shovel' } })], fx: [{ t: 'motes', n: 14, box: [36, 64, 10, 40], col: '#ffb030', r: .6 }] }));
}
