// Riftwalkers card pool. Pure data: the battle engine interprets it and
// describe.js generates the rules text, so text and behaviour can't drift.
//
// Units: cost, atk, hp, kw (keywords), st (starting statuses), target + effects
// (Deploy), on: { lastWords, roundStart, roundEnd, strike, spell, allyDeath }.
// Spells: cost, target + effects.
// Champions: champ: { stat, n, lvl: { atk, hp, kw, on } } — level up when the
// side's stat counter reaches n (Runeterra-style).

export const FACTIONS = {
  neutral: { name: 'Wanderers',       short: 'Wanderer', color: '#a89f91', dark: '#3a352e', blurb: 'Drifters between worlds with plain, reliable tools.' },
  chrome:  { name: 'Neon Grid',       short: 'Neon',     color: '#19d3f5', dark: '#0b1d3a', blurb: 'Mechs, drones and netrunners. Bank Charge, then unload it all at once.' },
  avalon:  { name: 'Avalon',          short: 'Avalon',   color: '#f2c14e', dark: '#2f2a12', blurb: 'Knights, giants and the fae. Armor up, rally your allies, overwhelm.' },
  abyss:   { name: 'Abyssal Order',   short: 'Abyss',    color: '#a46bf2', dark: '#1b1030', blurb: 'Cultists, gumshoes and things from the deep. Mark foes with Doom, sacrifice for power.' },
  jade:    { name: 'Celestial Court', short: 'Jade',     color: '#3ecf7a', dark: '#0f2a1c', blurb: 'Ninjas, samurai and spirits. Strike first, strike deadly, and chain spells into Ki.' },
};
export const PLAYABLE_FACTIONS = ['chrome', 'avalon', 'abyss', 'jade'];

export const RARITIES = {
  common:    { name: 'Common',    maxCopies: 3, dupeGold: 3,  color: '#c9c2b4' },
  uncommon:  { name: 'Uncommon',  maxCopies: 3, dupeGold: 8,  color: '#46d37a' },
  rare:      { name: 'Rare',      maxCopies: 2, dupeGold: 20, color: '#3fa2ff' },
  legendary: { name: 'Legendary', maxCopies: 1, dupeGold: 60, color: '#ffae2b' },
  token:     { name: 'Token',     maxCopies: 0, dupeGold: 0,  color: '#888' },
};

// ---------------------------------------------------------------- helpers
const dmg = (n, to = 'target', o = {}) => ({ op: 'dmg', n, to, ...o });
const heal = (n, to = 'target') => ({ op: 'heal', n, to });
const buff = (atk, hp, to = 'target') => ({ op: 'buff', atk, hp, to });
const grant = (kw, to = 'target') => ({ op: 'grant', kw, to });
const status = (s, n, to = 'target') => ({ op: 'status', s, n, to });
const summon = (card, count = 1, where = 'random') => ({ op: 'summon', card, count, where });
const draw = n => ({ op: 'draw', n });
const create = (card, count = 1) => ({ op: 'create', card, count });
const createRandom = (filter, count = 1) => ({ op: 'createRandom', filter, count });
const mana = n => ({ op: 'mana', n });
const charge = n => ({ op: 'res', res: 'charge', n });
const ki = n => ({ op: 'res', res: 'ki', n });
const destroy = (to = 'target') => ({ op: 'destroy', to });
const bounce = (to = 'target') => ({ op: 'bounce', to });
const hero = (n, side = 'enemy') => ({ op: 'heroDmg', n, side });
const heroHeal = n => ({ op: 'heroHeal', n });
const spend = (res, n, then, otherwise) => ({ op: 'spend', res, n, then, else: otherwise });
const mult = (s, factor, to = 'target') => ({ op: 'mult', s, factor, to });
const clone = (to = 'target') => ({ op: 'clone', to });
const allOf = (res, k, base = 0) => ({ base, per: res, k, consume: true }); // spend all of a resource

const defs = [];
function unit(faction, id, name, rarity, cost, atk, hp, o = {}) { defs.push({ id, name, faction, rarity, type: 'unit', cost, atk, hp, kw: [], ...o }); }
function spell(faction, id, name, rarity, cost, target, effects, o = {}) { defs.push({ id, name, faction, rarity, type: 'spell', cost, target, effects, ...o }); }

// =====================================================================
// NEUTRAL — Wanderers
// =====================================================================
const N = 'neutral';
unit(N, 'rift_militia', 'Rift Militia', 'common', 1, 1, 2, { art: 'wanderer', starter: 2 });
unit(N, 'road_warden', 'Road Warden', 'common', 2, 2, 3, { art: 'shield', starter: 2 });
unit(N, 'sellsword', 'Wandering Sellsword', 'common', 3, 3, 3, { kw: ['swift'], art: 'sword', starter: 2 });
spell(N, 'healing_draught', 'Healing Draught', 'common', 1, 'none', [heroHeal(3), draw(1)], { art: 'potion', starter: 2 });
spell(N, 'rift_bolt', 'Rift Bolt', 'common', 2, 'enemyUnit', [dmg(3)], { art: 'rift' });
unit(N, 'caravan_guard', 'Caravan Guard', 'uncommon', 4, 3, 6, { st: { armor: 1 }, art: 'shield' });
unit(N, 'planar_scholar', 'Planar Scholar', 'uncommon', 3, 2, 3, { target: 'none', effects: [draw(1)], art: 'tome' });
spell(N, 'battle_standard', 'Battle Standard', 'uncommon', 3, 'none', [buff(1, 1, 'allAllies')], { art: 'banner' });
unit(N, 'lone_titan', 'Lone Titan', 'rare', 7, 8, 8, { kw: ['overwhelm'], art: 'giant' });
spell(N, 'riftstorm', 'Riftstorm', 'rare', 5, 'none', [dmg(3, 'allEnemies')], { art: 'rift' });
unit(N, 'wayfarer', 'The Wayfarer', 'legendary', 3, 3, 3, {
  art: 'wanderer', on: { roundEnd: [draw(1)] }, champ: { stat: 'played', n: 10, lvl: { atk: 5, hp: 5, kw: ['swift'], on: { roundStart: [createRandom({}, 1)] } } },
});
spell(N, 'convergence', 'Planar Convergence', 'legendary', 6, 'none', [summon('rift_echo', 5)], { art: 'rift' });
unit(N, 'rift_echo', 'Rift Echo', 'token', 1, 2, 2, { art: 'rift' });

// =====================================================================
// NEON GRID — mechs & cyberpunk. Charge: bank it, then spend it all.
// =====================================================================
const C = 'chrome';
unit(C, 'street_drone', 'Street Drone', 'common', 1, 1, 1, { kw: ['ranged'], art: 'drone', starter: 2 });
unit(C, 'chrome_enforcer', 'Chrome Enforcer', 'common', 2, 2, 3, { target: 'none', effects: [charge(1)], art: 'mech', starter: 2 });
unit(C, 'riot_shieldbot', 'Riot Shieldbot', 'common', 3, 2, 4, { kw: ['shield'], art: 'mech', starter: 2 });
spell(C, 'arc_bolt', 'Arc Bolt', 'common', 1, 'enemyUnit', [dmg(allOf('charge', 1, 2))], { art: 'bolt', starter: 2 });
unit(C, 'netrunner', 'Netrunner', 'common', 2, 1, 3, { on: { roundStart: [charge(1)] }, art: 'hacker', starter: 2 });
spell(C, 'assembly_line', 'Assembly Line', 'common', 2, 'none', [summon('drone', 2)], { art: 'drone', starter: 2 });
unit(C, 'hover_tank', 'Hover Tank', 'common', 4, 4, 4, { st: { armor: 1 }, art: 'tank' });
spell(C, 'jury_rig', 'Jury Rig', 'common', 1, 'allyUnit', [grant('shield'), charge(1)], { art: 'chip' });
spell(C, 'capacitor', 'Capacitor', 'common', 1, 'none', [charge(3)], { art: 'chip' });
unit(C, 'chrome_brawler', 'Chrome Brawler', 'common', 3, 3, 2, { kw: ['swift'], target: 'none', effects: [charge(1)], art: 'mech' });
spell(C, 'plasma_cannon', 'Plasma Cannon', 'uncommon', 3, 'enemyUnit', [dmg(allOf('charge', 2, 3))], { art: 'bolt' });
unit(C, 'mech_walker', 'Mech Walker', 'uncommon', 5, 4, 5, { target: 'none', effects: [buff(allOf('charge', 1), 0, 'self')], art: 'mech' });
unit(C, 'drone_carrier', 'Drone Carrier', 'uncommon', 4, 2, 4, { on: { roundEnd: [summon('drone', 1)] }, art: 'tank' });
spell(C, 'emp_grenade', 'EMP Grenade', 'uncommon', 2, 'enemyUnit', [status('stun', 1), dmg(1)], { art: 'bolt' });
unit(C, 'firewall_ai', 'Firewall AI', 'uncommon', 3, 1, 5, { target: 'none', effects: [grant('shield', 'adjacent')], art: 'chip' });
spell(C, 'data_heist', 'Data Heist', 'uncommon', 3, 'none', [draw(2), charge(2)], { art: 'hacker' });
unit(C, 'sniper_turret', 'Sniper Turret', 'uncommon', 3, 2, 2, { kw: ['ranged'], on: { roundStart: [dmg(1, 'randomEnemy')] }, art: 'drone' });
unit(C, 'titan_frame', 'Titan Frame', 'rare', 6, 6, 6, { kw: ['shield', 'overwhelm'], art: 'mech' });
spell(C, 'orbital_strike', 'Orbital Strike', 'rare', 6, 'none', [dmg(4, 'allEnemies')], { art: 'bolt' });
unit(C, 'neural_overlord', 'Neural Overlord', 'rare', 4, 3, 4, { on: { spell: [charge(1)] }, art: 'hacker' });
unit(C, 'reactor_core', 'Reactor Core', 'rare', 2, 0, 4, { on: { roundStart: [charge(2)] }, art: 'chip' });
unit(C, 'unit_zero', 'Unit ZERO', 'legendary', 3, 2, 4, {
  art: 'mech', champ: { stat: 'chargeSpent', n: 8, lvl: { atk: 5, hp: 6, kw: ['overwhelm'], on: { roundStart: [charge(2)] } } },
});
spell(C, 'omega_cannon', 'Omega Cannon', 'legendary', 7, 'none', [hero(allOf('charge', 2, 5))], { art: 'bolt' });
unit(C, 'colossus_ark', 'Colossus Ark', 'legendary', 8, 8, 10, { kw: ['shield'], target: 'none', effects: [summon('drone', 4)], art: 'tank' });
unit(C, 'drone', 'Drone', 'token', 1, 1, 1, { kw: ['ranged'], art: 'drone' });

// =====================================================================
// AVALON — knights, giants and fae. Armor, rallying buffs, overwhelm.
// =====================================================================
const A = 'avalon';
unit(A, 'squire', 'Eager Squire', 'common', 1, 1, 2, { target: 'none', effects: [buff(1, 0, 'adjacent')], art: 'helm', starter: 2 });
unit(A, 'man_at_arms', 'Man-at-Arms', 'common', 2, 2, 2, { st: { armor: 1 }, art: 'helm', starter: 2 });
unit(A, 'knight_errant', 'Knight Errant', 'common', 3, 3, 3, { target: 'none', effects: [buff(0, 2, 'adjacent')], art: 'sword', starter: 2 });
spell(A, 'knights_vow', "Knight's Vow", 'common', 1, 'allyUnit', [buff(1, 2)], { art: 'banner', starter: 2 });
unit(A, 'fae_sprite', 'Fae Sprite', 'common', 2, 1, 1, { target: 'enemyUnit', effects: [status('stun', 1)], art: 'fairy', starter: 2 });
unit(A, 'hill_giant', 'Hill Giant', 'common', 5, 6, 6, { art: 'giant', starter: 2 });
unit(A, 'longbowman', 'Longbowman', 'common', 2, 1, 3, { kw: ['ranged'], art: 'bow' });
spell(A, 'holy_aegis', 'Holy Aegis', 'common', 2, 'allyUnit', [grant('shield'), buff(0, 2)], { art: 'shield' });
unit(A, 'table_guard', 'Round Table Guard', 'common', 4, 3, 5, { st: { armor: 1 }, art: 'helm' });
spell(A, 'lance_charge', 'Lance Charge', 'common', 2, 'allyUnit', [buff(3, 0), grant('overwhelm')], { art: 'sword' });
unit(A, 'green_knight', 'The Green Knight', 'uncommon', 4, 3, 5, { kw: ['regen'], art: 'helm' });
unit(A, 'banner_lord', 'Banner Lord', 'uncommon', 4, 3, 4, { on: { roundStart: [buff(1, 1, 'adjacent')] }, art: 'banner' });
unit(A, 'stone_giant', 'Stone Giant', 'uncommon', 6, 5, 8, { st: { armor: 2 }, art: 'giant' });
spell(A, 'fae_trick', 'Fae Trick', 'uncommon', 2, 'enemyUnit', [bounce()], { art: 'fairy' });
unit(A, 'will_o_wisp', "Will-o'-Wisp", 'uncommon', 1, 1, 1, { kw: ['stealth'], on: { lastWords: [status('stun', 1, 'randomEnemy')] }, art: 'fairy' });
spell(A, 'merlins_ward', "Merlin's Ward", 'uncommon', 4, 'none', [grant('shield', 'allAllies')], { art: 'tome' });
spell(A, 'boulder_toss', 'Boulder Toss', 'uncommon', 3, 'enemyUnit', [dmg(4)], { art: 'giant' });
unit(A, 'giant_king', 'King of Giants', 'rare', 8, 9, 9, { kw: ['overwhelm'], target: 'none', effects: [dmg(2, 'allEnemies')], art: 'giant' });
unit(A, 'lady_lake', 'Lady of the Lake', 'rare', 3, 2, 4, { target: 'none', effects: [create('caliburn')], art: 'fairy' });
unit(A, 'queen_mab', 'Queen Mab', 'rare', 5, 4, 4, { kw: ['stealth'], on: { roundEnd: [status('stun', 1, 'randomEnemy')] }, art: 'fairy' });
spell(A, 'citadel', 'Shining Citadel', 'rare', 5, 'none', [summon('squire', 3), buff(0, 1, 'allAllies')], { art: 'castle' });
unit(A, 'arthur', 'King Arthur', 'legendary', 4, 4, 4, {
  art: 'helm', champ: { stat: 'buffs', n: 6, lvl: { atk: 6, hp: 6, kw: ['overwhelm'], st: { armor: 2 }, on: { roundStart: [buff(1, 1, 'allAllies')] } } },
});
spell(A, 'excalibur', 'Excalibur', 'legendary', 4, 'allyUnit', [buff(5, 3), grant('overwhelm')], { art: 'sword' });
spell(A, 'holy_grail', 'The Holy Grail', 'legendary', 6, 'none', [heroHeal(10), buff(2, 2, 'allAllies')], { art: 'grail' });
spell(A, 'caliburn', 'Caliburn', 'token', 1, 'allyUnit', [buff(3, 0), grant('overwhelm')], { art: 'sword' });

// =====================================================================
// ABYSSAL ORDER — Cthulhu, the occult, 1920s noir. Doom, sacrifice, Last Words.
// =====================================================================
const O = 'abyss';
unit(O, 'cultist', 'Cultist', 'common', 1, 1, 1, { on: { lastWords: [status('doom', 2, 'randomEnemy')] }, art: 'cultist', starter: 2 });
unit(O, 'deep_one', 'Deep One', 'common', 2, 2, 3, { art: 'tentacle', starter: 2 });
unit(O, 'gumshoe', 'Gumshoe', 'common', 2, 2, 2, { target: 'enemyUnit', effects: [status('doom', 2)], art: 'detective', starter: 2 });
spell(O, 'hex', 'Hex', 'common', 1, 'enemyUnit', [status('doom', 3)], { art: 'eye', starter: 2 });
unit(O, 'tommy_gunner', 'Tommy Gunner', 'common', 3, 1, 3, { kw: ['doublestrike'], art: 'detective', starter: 2 });
spell(O, 'forbidden_rite', 'Forbidden Rite', 'common', 1, 'allyUnit', [destroy(), draw(2)], { art: 'tome', starter: 2 });
unit(O, 'byakhee', 'Byakhee', 'common', 3, 2, 2, { kw: ['ranged'], art: 'eye' });
unit(O, 'mob_enforcer', 'Mob Enforcer', 'common', 4, 4, 4, { on: { lastWords: [hero(2)] }, art: 'detective' });
spell(O, 'dark_whisper', 'Dark Whisper', 'common', 2, 'none', [status('doom', 2, 'allEnemies')], { art: 'eye' });
spell(O, 'dark_pact', 'Dark Pact', 'common', 0, 'none', [hero(2, 'self'), mana(2)], { art: 'cultist' });
unit(O, 'shoggoth_spawn', 'Shoggoth Spawn', 'uncommon', 5, 5, 5, { kw: ['regen'], art: 'tentacle' });
unit(O, 'cult_priest', 'Cult Priest', 'uncommon', 3, 2, 4, { on: { roundEnd: [status('doom', 1, 'allEnemies')] }, art: 'cultist' });
spell(O, 'eldritch_gaze', 'Eldritch Gaze', 'uncommon', 3, 'enemyUnit', [status('stun', 1), status('doom', 4)], { art: 'eye' });
unit(O, 'hardboiled', 'Hard-Boiled Detective', 'uncommon', 4, 3, 4, { target: 'enemyUnit', effects: [dmg(2)], art: 'detective' });
spell(O, 'blood_offering', 'Blood Offering', 'uncommon', 0, 'allyUnit', [destroy(), mana(3)], { art: 'cultist' });
unit(O, 'night_gaunt', 'Night-Gaunt', 'uncommon', 2, 2, 1, { kw: ['stealth'], target: 'none', effects: [status('doom', 2, 'randomEnemy')], art: 'eye' });
spell(O, 'innsmouth_tide', 'Innsmouth Tide', 'uncommon', 4, 'none', [summon('deep_spawn', 2)], { art: 'tentacle' });
unit(O, 'father_tides', 'Father of Tides', 'rare', 7, 7, 7, { on: { lastWords: [summon('deep_spawn', 3)] }, art: 'tentacle' });
spell(O, 'yellow_sign', 'The Yellow Sign', 'rare', 3, 'none', [mult('doom', 2, 'allEnemies')], { art: 'eye' });
unit(O, 'body_snatcher', 'Body Snatcher', 'rare', 4, 2, 4, { on: { allyDeath: [buff(2, 2, 'self')] }, art: 'cultist' });
unit(O, 'noir_kingpin', 'Noir Kingpin', 'rare', 5, 4, 5, { kw: ['drain'], target: 'enemyUnit', effects: [status('doom', 4)], art: 'detective' });
unit(O, 'great_dreamer', 'The Great Dreamer', 'legendary', 6, 6, 6, {
  art: 'tentacle', on: { roundEnd: [status('doom', 1, 'allEnemies')] },
  champ: { stat: 'doomKills', n: 3, lvl: { atk: 10, hp: 10, kw: ['overwhelm'], on: { roundStart: [status('doom', 2, 'allEnemies')] } } },
});
spell(O, 'forbidden_tome', 'The Forbidden Tome', 'legendary', 5, 'none', [draw(3), status('doom', 3, 'allEnemies'), hero(3, 'self')], { art: 'tome' });
unit(O, 'crawling_chaos', 'The Crawling Chaos', 'legendary', 4, 4, 4, { kw: ['stealth'], target: 'none', effects: [createRandom({ faction: 'abyss', type: 'spell' }, 2)], art: 'cultist' });
unit(O, 'deep_spawn', 'Deep Spawn', 'token', 2, 2, 2, { art: 'tentacle' });

// =====================================================================
// CELESTIAL COURT — East Asian myth, ninjas, samurai. Swift, Deadly, Ki from spells.
// =====================================================================
const J = 'jade';
unit(J, 'ninja_initiate', 'Ninja Initiate', 'common', 1, 2, 1, { kw: ['swift'], art: 'ninja', starter: 2 });
unit(J, 'ronin', 'Ronin', 'common', 2, 3, 2, { art: 'katana', starter: 2 });
spell(J, 'kunai_volley', 'Kunai Volley', 'common', 1, 'none', [dmg(1, 'randomEnemy', { times: 2 }), ki(1)], { art: 'katana', starter: 2 });
unit(J, 'venom_adept', 'Venom Adept', 'common', 3, 2, 2, { kw: ['deadly'], art: 'ninja', starter: 2 });
unit(J, 'temple_monk', 'Temple Monk', 'common', 2, 1, 3, { on: { spell: [buff(1, 1, 'self')] }, art: 'monk', starter: 2 });
spell(J, 'shadow_step', 'Shadow Step', 'common', 1, 'allyUnit', [buff(1, 0), grant('swift'), ki(1)], { art: 'ninja', starter: 2 });
unit(J, 'kitsune', 'Kitsune', 'common', 3, 2, 3, { target: 'none', effects: [create('foxfire')], art: 'fox' });
unit(J, 'samurai', 'Samurai', 'common', 4, 4, 3, { kw: ['swift'], art: 'katana' });
spell(J, 'meditate', 'Meditate', 'common', 0, 'none', [ki(2)], { art: 'lotus' });
unit(J, 'kappa', 'Kappa', 'common', 3, 2, 5, { art: 'kappa' });
spell(J, 'dragon_dance', 'Dragon Dance', 'uncommon', 3, 'none', [dmg(allOf('ki', 1, 1), 'allEnemies')], { art: 'dragon' });
unit(J, 'oni_brute', 'Oni Brute', 'uncommon', 5, 6, 5, { kw: ['overwhelm'], art: 'oni' });
spell(J, 'mirror_clone', 'Mirror Clone', 'uncommon', 3, 'allyUnit', [clone()], { art: 'ninja' });
unit(J, 'crane_master', 'Crane Master', 'uncommon', 4, 3, 4, { kw: ['swift'], on: { spell: [ki(1)] }, art: 'monk' });
unit(J, 'shadow_assassin', 'Shadow Assassin', 'uncommon', 3, 3, 1, { kw: ['stealth', 'deadly'], art: 'ninja' });
spell(J, 'serpent_strike', 'Serpent Strike', 'uncommon', 2, 'enemyUnit', [spend('ki', 3, [destroy()], [dmg(2)])], { art: 'dragon' });
unit(J, 'jiangshi', 'Jiangshi', 'uncommon', 3, 3, 3, { on: { lastWords: [summon('restless_spirit', 1)] }, art: 'oni' });
unit(J, 'storm_dragon', 'Storm Dragon', 'rare', 7, 6, 6, { kw: ['swift', 'overwhelm'], target: 'none', effects: [dmg(2, 'allEnemies')], art: 'dragon' });
spell(J, 'thousand_blades', 'Thousand Blades', 'rare', 4, 'none', [dmg(1, 'randomEnemy', { times: 6 })], { art: 'katana' });
unit(J, 'sensei', 'Old Sensei', 'rare', 3, 2, 4, { on: { spell: [buff(1, 1, 'randomAlly')] }, art: 'monk' });
spell(J, 'emperors_edict', "Emperor's Edict", 'rare', 5, 'none', [grant('swift', 'allAllies'), buff(1, 1, 'allAllies')], { art: 'torii' });
unit(J, 'monkey_king', 'The Monkey King', 'legendary', 3, 3, 3, {
  kw: ['swift'], art: 'monkey', champ: { stat: 'spells', n: 6, lvl: { atk: 6, hp: 5, kw: ['swift', 'doublestrike'], on: { roundStart: [createRandom({ faction: 'jade', type: 'spell' }, 1)] } } },
});
spell(J, 'orochi_wrath', 'Wrath of Orochi', 'legendary', 6, 'none', [dmg(2, 'randomEnemy', { times: 8 })], { art: 'dragon' });
unit(J, 'amaterasu', 'Amaterasu', 'legendary', 6, 5, 6, { target: 'none', effects: [grant('shield', 'allAllies'), ki(3)], on: { roundStart: [heroHeal(2)] }, art: 'sun' });
spell(J, 'foxfire', 'Foxfire', 'token', 0, 'enemyUnit', [dmg(1)], { art: 'fox' });
unit(J, 'restless_spirit', 'Restless Spirit', 'token', 1, 1, 1, { kw: ['swift'], art: 'oni' });

export const CARDS = Object.fromEntries(defs.map(c => [c.id, c]));
export const CARD_LIST = defs;
export const COLLECTIBLE = defs.filter(c => c.rarity !== 'token');

export function starterCollection(faction) {
  const col = {};
  for (const c of defs) if (c.starter && (c.faction === faction || c.faction === 'neutral')) col[c.id] = c.starter;
  return col;
}
export function starterDeck(faction) {
  const deck = [];
  for (const [id, n] of Object.entries(starterCollection(faction))) for (let i = 0; i < n; i++) deck.push(id);
  return deck;
}
