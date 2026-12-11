// Expeditions: a branching path of nodes ending in a boss. You have 3 Resolve;
// losing a battle costs one. Won battles offer a choice of 1 of 3 cards.
import { PLAYABLE_FACTIONS, CARDS } from './cards.js';
import { REGIONS, makeEnemy } from './world.js';
import { createBattle } from './battle.js';
import { grantCard, rollCard, levelOf, heroHpOf, validateDeck, MAX_TIER, DECK_MAX } from './progression.js';
import * as R from './rng.js';

export const STEPS = 7; // 6 choice columns + boss
export const MAX_RESOLVE = 3;

export const NODE_INFO = {
  battle: { name: 'Battle', desc: 'Fight a commander. Win gold, XP and a card of your choice.' },
  elite: { name: 'Elite', desc: 'A tougher foe with a hero power. Better card choices.' },
  treasure: { name: 'Treasure', desc: 'Gold and a free card choice.' },
  rest: { name: 'Campfire', desc: 'Recover 1 Resolve.' },
  shrine: { name: 'Shrine', desc: 'Choose a blessing.' },
  boss: { name: 'Boss', desc: 'Defeat the region\'s master to complete the expedition.' },
};

export function rewardsFor(kind, tier) {
  if (kind === 'boss') return { gold: 60 + 20 * tier, xp: 80 + 20 * tier };
  if (kind === 'elite') return { gold: 30 + 10 * tier, xp: 40 + 10 * tier };
  return { gold: 15 + 5 * tier, xp: 20 + 5 * tier };
}

function genMap(h, region, tier) {
  const map = [];
  for (let step = 0; step < STEPS - 1; step++) {
    const n = step === 0 ? 2 : R.int(h, 2, 3);
    const col = [];
    for (let i = 0; i < n; i++) {
      let type = step === 0 ? 'battle' : R.weighted(h, [['battle', 50], ['elite', step >= 2 ? 18 : 0], ['treasure', 12], ['rest', step >= 2 ? 10 : 0], ['shrine', 12]]);
      if (i === 0 && step < 5) type = 'battle';
      col.push({ type });
    }
    if (step === 3 && !col.some(c => c.type === 'elite')) col[col.length - 1] = { type: 'elite' };
    for (const node of col) if (node.type === 'battle' || node.type === 'elite') node.seed = R.int(h, 1, 2 ** 30);
    map.push(col);
  }
  map.push([{ type: 'boss', seed: R.int(h, 1, 2 ** 30) }]);
  for (const col of map) for (const node of col) if (node.seed) node.enemy = makeEnemy({ rng: node.seed }, region, tier, node.type);
  return map;
}

export function startRun(profile, { tier, region } = {}) {
  if (profile.run && !['complete', 'failed'].includes(profile.run.phase)) return { ok: false, error: 'You already have an expedition in progress.' };
  tier = tier || profile.maxTier;
  if (tier < 1 || tier > profile.maxTier) return { ok: false, error: `Tier ${tier} is locked. Beat the tier ${profile.maxTier} boss first.` };
  const errors = validateDeck(profile);
  if (errors.length) return { ok: false, error: errors.join(' ') };
  const h = { rng: R.newSeed() };
  if (!Object.hasOwn(REGIONS, region || '')) region = R.pick(h, PLAYABLE_FACTIONS);
  profile.run = {
    tier, region, step: 0, map: genMap(h, region, tier), phase: 'map', resolve: MAX_RESOLVE, heroBonus: 0,
    deck: [...profile.deck], rng: h.rng, earned: { gold: 0, xp: 0, cards: [] }, reward: null, shrine: null, battle: null, current: null, log: [],
  };
  profile.stats.runs++;
  return { ok: true };
}

function rewardChoices(run, floor) {
  const out = [];
  for (let i = 0; i < 3; i++) out.push(rollCard(run, { tier: run.tier, faction: R.next(run) < 0.7 ? REGIONS[run.region].faction : null, floor, exclude: out }));
  return out;
}

function beginBattle(profile, node) {
  const run = profile.run;
  run.current = { type: node.type, seed: node.seed };
  const e = node.enemy;
  run.battle = createBattle({
    player: { deck: run.deck, hp: heroHpOf(profile) + run.heroBonus, name: profile.name, portrait: `hero_${profile.faction}` },
    enemy: { ...e, deck: [...e.deck] },
    seed: R.int(run, 1, 2 ** 30),
  });
  run.phase = 'battle';
}

export function chooseNode(profile, i) {
  const run = profile.run;
  if (!run || run.phase !== 'map') return { ok: false, error: 'Not on the map.' };
  const node = run.map[run.step][i];
  if (!node) return { ok: false, error: 'No such node.' };
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') { beginBattle(profile, node); return { ok: true }; }
  if (node.type === 'rest') {
    run.resolve = Math.min(MAX_RESOLVE, run.resolve + 1);
    run.log.push('You rest by the fire and recover 1 Resolve.');
    run.step++;
    return { ok: true, message: 'You rest by the fire and recover 1 Resolve.' };
  }
  if (node.type === 'treasure') {
    const gold = 20 + 8 * run.tier;
    profile.gold += gold;
    run.earned.gold += gold;
    run.reward = { kind: 'treasure', gold, xp: 0, choices: rewardChoices(run, 'common') };
    run.phase = 'reward';
    return { ok: true };
  }
  if (node.type === 'shrine') {
    run.shrine = [
      { id: 'vigor', name: 'Blessing of Vigor', desc: 'Your hero has +4 health for the rest of this expedition.' },
      { id: 'gold', name: 'Offering Bowl', desc: `Take ${40 + 10 * run.tier} gold.` },
      { id: 'insight', name: 'Rift Insight', desc: 'Choose 1 of 3 Rare-or-better cards.' },
    ];
    run.phase = 'shrine';
    return { ok: true };
  }
  return { ok: false, error: 'Unknown node.' };
}

export function chooseShrine(profile, id) {
  const run = profile.run;
  if (!run || run.phase !== 'shrine') return { ok: false, error: 'No shrine here.' };
  run.shrine = null;
  if (id === 'vigor') { run.heroBonus += 4; run.step++; run.phase = 'map'; return { ok: true, message: 'Your hero feels stronger: +4 health.' }; }
  if (id === 'gold') { const g = 40 + 10 * run.tier; profile.gold += g; run.earned.gold += g; run.step++; run.phase = 'map'; return { ok: true, message: `You take ${g} gold.` }; }
  run.reward = { kind: 'shrine', gold: 0, xp: 0, choices: rewardChoices(run, 'rare') };
  run.phase = 'reward';
  return { ok: true };
}

/** After a battle action: if the battle ended, settle it. */
export function settleBattle(profile) {
  const run = profile.run;
  if (!run || run.phase !== 'battle' || !run.battle?.result) return null;
  const kind = run.current.type;
  profile.stats.battles++;
  if (run.battle.result === 'loss') {
    run.resolve--;
    run.lastBattle = { result: 'loss', kind };
    run.battle = null;
    if (run.resolve <= 0) { run.phase = 'failed'; return { result: 'loss', failed: true }; }
    run.phase = 'map';
    return { result: 'loss', failed: false };
  }
  profile.stats.battlesWon++;
  const r = rewardsFor(kind, run.tier);
  const before = levelOf(profile.xp);
  profile.gold += r.gold; profile.xp += r.xp;
  run.earned.gold += r.gold; run.earned.xp += r.xp;
  const floor = kind === 'boss' ? 'rare' : kind === 'elite' ? 'uncommon' : 'common';
  run.reward = { kind, gold: r.gold, xp: r.xp, choices: rewardChoices(run, floor), levelUp: levelOf(profile.xp) > before ? levelOf(profile.xp) : null };
  if (kind === 'boss') {
    profile.stats.bosses++;
    profile.stats.wins++;
    if (run.tier === profile.maxTier && profile.maxTier < MAX_TIER) run.reward.unlocked = ++profile.maxTier;
    run.reward.bonus = [grantCard(profile, rollCard(run, { tier: run.tier, faction: REGIONS[run.region].faction, floor: 'uncommon' })), grantCard(profile, rollCard(run, { tier: run.tier }))];
    run.earned.cards.push(...run.reward.bonus.map(b => b.id));
  }
  run.lastBattle = { result: 'win', kind };
  run.battle = null;
  run.phase = 'reward';
  return { result: 'win' };
}

export function pickReward(profile, id) {
  const run = profile.run;
  if (!run || run.phase !== 'reward') return { ok: false, error: 'No reward to pick.' };
  let got = null;
  if (id) {
    if (!run.reward.choices.includes(id)) return { ok: false, error: 'Not one of the choices.' };
    got = grantCard(profile, id);
    run.earned.cards.push(id);
    if (run.deck.length < DECK_MAX && got.gold === 0) run.deck.push(id);
  }
  const wasBoss = run.reward.kind === 'boss';
  run.reward = null;
  if (wasBoss) run.phase = 'complete';
  else { run.step++; run.phase = 'map'; }
  return { ok: true, got };
}

export function abandonRun(profile) {
  const run = profile.run;
  if (!run || ['complete', 'failed'].includes(run.phase)) return { ok: false, error: 'No expedition in progress.' };
  run.phase = 'failed';
  run.abandoned = true;
  run.battle = null;
  return { ok: true };
}
