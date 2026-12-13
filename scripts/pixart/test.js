'use strict';
{
  const { hum, beast, dragon, bird, golem, treant, ghost, bug, M } = PX;
  const T = PX.SPEC;
  T.test_knight = { bg: 'castle', ch: [hum({ x: 50, y: 55, s: 1.25, outfit: 'plate', head: 'plume', tabard: '#b8323a', emb: 'dragon', F: { k: 'sword' }, shield: { c: '#b8323a', emb: 'dragon' }, pose: 'guard', cape: '#8a2030' })], shadows: [[50, 55, 9]] };
  T.test_soldier = { bg: 'ramparts', ch: [hum({ x: 50, y: 55, s: 1.25, outfit: 'mail', c1: '#b8323a', c2: '#f2c14e', emb: 'dragon', head: 'helm', F: { k: 'spear' }, hair: '#5a3a22', pose: 'stand' })], shadows: [[50, 55, 8]] };
  T.test_mage = { bg: 'library', ch: [hum({ x: 46, y: 55, s: 1.25, outfit: 'robe', c1: '#3a4c92', c2: '#5fe0d6', head: 'wizard', hatc: '#283670', beard: '#e8e8f0', beardLong: 1, hair: '#e8e8f0', B: { k: 'staff', orb: '#5fe0d6' }, magic: { col: '#b8fff6' }, pose: 'cast' })], shadows: [[46, 55, 8]] };
  T.test_mouse = { bg: 'meadow', ch: [hum({ x: 50, y: 55, s: 1.25, race: 'mouse', outfit: 'tunic', c1: '#3a6a9a', c2: '#f2d04e', head: 'feathercap', F: { k: 'sword' }, shield: { c: '#d0573a', kind: 'round', rim: '#a8784a', s: .8 }, pose: 'guard', cape: '#d0573a' })], shadows: [[50, 55, 8]] };
  T.test_fox = { bg: 'hedge', ch: [hum({ x: 50, y: 55, s: 1.25, race: 'fox', outfit: 'leather', c1: '#5a7a3a', F: { k: 'dagger' }, B: { k: 'dagger' }, pose: 'strike' })], shadows: [[50, 55, 8]] };
  T.test_elf = { bg: 'glade', ch: [hum({ x: 48, y: 55, s: 1.25, race: 'elf', outfit: 'leather', c1: '#2f7a62', hair: '#e8e0c0', hairStyle: 'long', pose: 'draw', arrowGlow: '#7fd8ff' })], shadows: [[48, 55, 8]] };
  T.test_hare = { bg: 'village', v: { tod: 'dusk' }, ch: [hum({ x: 50, y: 55, s: 1.2, race: 'hare', outfit: 'tunic', c1: '#d0573a', c2: '#f2d04e', B: { k: 'lantern' }, F: { k: 'scroll', seal: '#b8323a' }, pose: 'walk' })], shadows: [[50, 55, 8]] };
  T.test_badger = { bg: 'hedge', ch: [hum({ x: 50, y: 55, s: 1.3, race: 'badger', outfit: 'mail', c1: '#4a6a3a', c2: '#c9a24a', F: { k: 'spear' }, shield: { c: '#5a7a3a', kind: 'tower', emb: 'acorn' }, pose: 'guard' })], shadows: [[50, 55, 9]] };
  T.test_bug = { bg: 'spires', ch: [hum({ x: 50, y: 55, s: 1.3, race: 'bug', outfit: 'carapace', c1: '#2f6a50', fur: '#2f6a50', F: { k: 'greatsword', glow: '#5fe0d6' }, pose: 'strike', cape: '#6a5ad6' })], shadows: [[50, 55, 8]] };
  T.test_drak = { bg: 'tower', ch: [hum({ x: 50, y: 55, s: 1.25, race: 'drak', outfit: 'tunic', c1: '#7a2a2a', c2: '#f2c14e', hair: '#2a1a1a', F: { k: 'flame', col: '#ff9a3a' }, pose: 'cast', wings: { c: '#8a2a2a', size: .7 }, tail: 'drak' })], shadows: [[50, 55, 8]] };
  T.test_skel = { bg: 'graveyard', ch: [hum({ x: 50, y: 55, s: 1.25, race: 'skeleton', outfit: 'none', F: { k: 'sword', metal: '#9a9aa0' }, shield: { c: '#4a3a3a', kind: 'round', rim: '#7a6a5a' }, pose: 'guard', glowEyes: '#a6ff5c' })], shadows: [[50, 55, 8]] };
  T.test_witch = { bg: 'coven', ch: [hum({ x: 42, y: 55, s: 1.2, race: 'hag', outfit: 'robe', c1: '#3a2a4a', c2: '#a6ff5c', head: 'witch', hatc: '#2a1a34', hair: '#c8c8b8', hairStyle: 'wild', F: { k: 'staff', skull: 1, eye: '#a6ff5c' }, pose: 'hunch' })], shadows: [[42, 55, 8]] };
  T.test_boar = { bg: 'glade', ch: [beast({ x: 50, y: 56, s: 1.3, kind: 'boar', c: '#2a221c', pose: 'run', eyeGlow: '#ff6a3a' })], shadows: [[50, 56, 12]] };
  T.test_stag = { bg: 'deepwood', ch: [beast({ x: 48, y: 56, s: 1.3, kind: 'stag', pose: 'stand' })], shadows: [[48, 56, 12]] };
  T.test_dragon = { bg: 'roost', ch: [dragon({ x: 54, y: 55, s: 1.2, pose: 'roar', fire: true })], shadows: [[50, 55, 14]] };
  T.test_hatch = { bg: 'roost', ch: [dragon({ x: 50, y: 55, s: .9, baby: 1, c: '#c86a3a' })], shadows: [[50, 55, 8]] };
  T.test_owl = { bg: 'starsky', ch: [bird({ x: 50, y: 52, s: 1.4, kind: 'owl' })], shadows: [[50, 52, 6]] };
  T.test_golem = { bg: 'library', ch: [golem({ x: 50, y: 56, s: 1.25, kind: 'book', c: '#6a4430' })], shadows: [[50, 56, 12]] };
  T.test_treant = { bg: 'deepwood', ch: [treant({ x: 50, y: 57, s: 1.1 })], shadows: [[50, 57, 10]] };
  T.test_ghost = { bg: 'crypt', ch: [ghost({ x: 50, y: 54, s: 1.2, race: 'human', outfit: 'robe', c1: '#9fe8ff', hood: '#9fe8ff', face: false, glowEyes: '#ffffff', pose: 'float' })] };
  T.test_goblin = { bg: 'badlands', ch: [hum({ x: 50, y: 55, s: 1.3, race: 'goblin', outfit: 'rags', c1: '#7a5a3a', F: { k: 'club' }, pose: 'strike', head: 'bandana', bandc: '#b33a2a', flip: 1 })], shadows: [[50, 55, 8]] };
  T.test_lancer = { bg: 'castle', v: { tod: 'dusk' }, ch: [beast({ x: 48, y: 56, s: 1.1, kind: 'horse', pose: 'run', c: '#e8e0d0', barding: '#b8323a', barding2: '#f2c14e', rider: { outfit: 'plate', head: 'plume', F: { k: 'lance', c: '#b8323a', pennant: '#f2c14e' }, shield: { c: '#b8323a', emb: 'dragon', s: .8 } } })], shadows: [[48, 56, 12]] };
  T.test_bugs = { bg: 'hive', ch: [bug({ x: 30, y: 56, s: 1.2 }), bug({ x: 62, y: 52, s: 1.6, jaws: 1, wings: 1 })], shadows: [[30, 56, 6], [62, 52, 8]] };
  T.test_ogre = { bg: 'swamp', ch: [hum({ x: 50, y: 56, s: 1.25, race: 'ogre', bulk: 1.6, outfit: 'vest', c1: '#5a4030', c3: '#4a3a2a', F: { k: 'club' }, pose: 'stand', hair: null })], shadows: [[50, 56, 10]] };
}
