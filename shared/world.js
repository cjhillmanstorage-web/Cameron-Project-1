// Regions, enemy commanders, bosses and how enemy decks scale with tier.
import { COLLECTIBLE, CARDS } from './cards.js';
import * as R from './rng.js';

export const REGIONS = {
  chrome: {
    name: 'Neon Undercity', faction: 'chrome',
    foes: ['Gang Boss Vex', 'Corp Enforcer', 'Rogue AI Shard', 'Street Racer Kai'],
    elite: { name: 'Enforcer Mk.II', power: { name: 'Armor Plating', every: 2, desc: 'Every 2nd round start: give a random ally +0|+2.', roundStart: [{ op: 'buff', atk: 0, hp: 2, to: 'randomAlly' }] } },
    boss: { name: 'Overmind ARGUS', hp: 34, power: { name: 'Drone Swarm', every: 2, desc: 'Every 2nd round start: summon a 1|1 Ranged Drone and gain 1 Charge.', roundStart: [{ op: 'summon', card: 'drone', count: 1 }, { op: 'res', res: 'charge', n: 1 }] }, signature: ['titan_frame', 'orbital_strike', 'colossus_ark'] },
  },
  avalon: {
    name: 'Misty Avalon', faction: 'avalon',
    foes: ['Bandit Captain', 'The Red Knight', 'Hill Troll Chief', 'Thorn Witch'],
    elite: { name: 'The Black Knight', power: { name: 'None Shall Pass', every: 2, desc: 'Every 2nd round start: give a random ally Shield.', roundStart: [{ op: 'grant', kw: 'shield', to: 'randomAlly' }] } },
    boss: { name: 'Morgan le Fay', hp: 34, power: { name: 'Witch\'s Hex', every: 2, desc: 'Every 2nd round start: stun a random enemy unit.', roundStart: [{ op: 'status', s: 'stun', n: 1, to: 'randomEnemy' }] }, signature: ['stone_giant', 'queen_mab', 'giant_king'] },
  },
  abyss: {
    name: 'Innsmouth Docks', faction: 'abyss',
    foes: ['Cult Hierophant', 'Mob Boss Malone', 'Deep One Elder', 'The Pale Stranger'],
    elite: { name: 'Shoggoth', power: { name: 'Protoplasm', every: 2, desc: 'Every 2nd round end: heal all allies 2.', roundEnd: [{ op: 'heal', n: 2, to: 'allAllies' }] } },
    boss: { name: 'Father Dagon', hp: 36, power: { name: 'Call of the Deep', every: 2, desc: 'Every 2nd round end: give all enemy units 1 Doom.', roundEnd: [{ op: 'status', s: 'doom', n: 1, to: 'allEnemies' }] }, signature: ['shoggoth_spawn', 'father_tides', 'great_dreamer'] },
  },
  jade: {
    name: 'Jade Peaks', faction: 'jade',
    foes: ['Ronin Warlord', 'Kappa Elder', 'Shadow Clan Master', 'Jiangshi Priest'],
    elite: { name: 'Nine-Tailed Fox', power: { name: 'Foxfire', every: 2, desc: 'Every 2nd round start: deal 1 to a random enemy unit.', roundStart: [{ op: 'dmg', n: 1, to: 'randomEnemy' }] } },
    boss: { name: 'Orochi, the Eight-Headed', hp: 36, power: { name: 'Eight Heads', every: 2, desc: 'Every 2nd round start: deal 1 to two random enemy units and gain 1 Ki.', roundStart: [{ op: 'dmg', n: 1, to: 'randomEnemy', times: 2 }, { op: 'res', res: 'ki', n: 1 }] }, signature: ['oni_brute', 'storm_dragon', 'orochi_wrath'] },
  },
};

/** Which rarities an enemy deck may contain at a tier, with weights. */
function enemyRarityWeights(tier, kind) {
  const bump = tier >= 2 && kind !== 'battle' ? 1 : 0;
  const t = tier + bump;
  return { common: 10, uncommon: t >= 2 ? 3 + t : 0, rare: t >= 4 ? t - 2 : 0, legendary: t >= 7 ? (t - 6) * 0.6 : 0 };
}

export function enemyDeck(holder, faction, tier, kind, size = 22) {
  const w = enemyRarityWeights(tier, kind);
  const pool = COLLECTIBLE.filter(c => (c.faction === faction || (c.faction === 'neutral' && c.rarity !== 'legendary')) && w[c.rarity] > 0);
  const weighted = pool.map(c => [c.id, w[c.rarity] * (c.faction === faction ? 2 : 0.6)]);
  const deck = [];
  const counts = {};
  while (deck.length < size) {
    const id = R.weighted(holder, weighted);
    if ((counts[id] || 0) >= (CARDS[id].rarity === 'legendary' ? 1 : 2)) continue;
    counts[id] = (counts[id] || 0) + 1;
    deck.push(id);
  }
  // keep the curve playable: guarantee early units
  const cheap = pool.filter(c => c.type === 'unit' && c.cost <= 2).map(c => c.id);
  for (let i = 0; i < 4; i++) deck[i] = R.pick(holder, cheap);
  return deck;
}

/** Build the enemy side for a battle node. */
export function makeEnemy(holder, region, tier, kind) {
  const reg = REGIONS[region];
  const deck = enemyDeck(holder, reg.faction, tier, kind);
  const buffSteps = Math.floor((tier - 1) / 3);
  const unitBuff = buffSteps ? { atk: Math.floor((buffSteps + 1) / 2), hp: Math.ceil(buffSteps / 2) + (buffSteps > 1 ? 0 : 0) } : null;
  if (kind === 'boss') {
    for (const id of reg.boss.signature.slice(0, tier >= 3 ? 3 : 1)) deck.push(id);
    return { name: reg.boss.name, hp: 18 + 3 * (tier - 1), deck, power: reg.boss.power, unitBuff, portrait: `boss_${region}` };
  }
  if (kind === 'elite') return { name: reg.elite.name, hp: 18 + 2 * (tier - 1), deck, power: reg.elite.power, unitBuff, portrait: `elite_${region}` };
  return { name: R.pick(holder, reg.foes), hp: 13 + 2 * (tier - 1), deck, power: null, unitBuff, portrait: `foe_${region}` };
}
