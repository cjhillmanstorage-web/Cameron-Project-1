// Expeditions: a run of five battles in one region at a chosen tier.
// HP carries between battles; between battles you make a camp choice.
import { REGIONS } from '../data/enemies.js';
import { PLAYABLE_FACTIONS } from '../data/cards.js';
import { createCombat } from './combat.js';
import { grantCard, rollCard, levelOf, maxHpOf, validateDeck, MAX_TIER } from './progression.js';
import * as R from './rng.js';

export const STAGES = ['normal', 'normal', 'elite', 'normal', 'boss'];
export const REST_HEAL = 0.3;
export const NORMAL_DROP_CHANCE = 0.35;
export const SCAVENGE_CARD_CHANCE = 0.4;

export function rewardsFor(kind, tier) {
  if (kind === 'boss') return { gold: 50 + 15 * tier, xp: 60 + 20 * tier };
  if (kind === 'elite') return { gold: 25 + 8 * tier, xp: 25 + 10 * tier };
  return { gold: 10 + 4 * tier, xp: 10 + 5 * tier };
}

export function startExpedition(profile, { tier, region } = {}) {
  if (profile.run && !isFinished(profile.run)) return { ok: false, error: 'You already have an expedition in progress. Use `/expedition resume` or `/expedition abandon`.' };
  tier = tier || profile.maxTier;
  if (tier < 1 || tier > Math.min(profile.maxTier, MAX_TIER)) return { ok: false, error: `You can play tiers 1–${profile.maxTier}. Beat the tier ${profile.maxTier} boss to unlock the next one.` };
  const errors = validateDeck(profile);
  if (errors.length) return { ok: false, error: `Your deck isn't legal:\n• ${errors.join('\n• ')}` };

  const holder = { rng: R.newSeed() };
  region = region && REGIONS[region] ? region : R.pick(holder, PLAYABLE_FACTIONS);
  const reg = REGIONS[region];
  const encounters = STAGES.map(kind => ({ kind, enemies: R.pick(holder, reg[kind]) }));
  const maxHp = maxHpOf(profile);
  const run = {
    tier, region, stage: 0, encounters, deck: [...profile.deck],
    hp: maxHp, maxHp, phase: 'combat', combat: null, rng: holder.rng,
    earned: { gold: 0, xp: 0, cards: [], dupeGold: 0 }, lastRewards: null, startedAt: Date.now(),
  };
  profile.run = run;
  profile.stats.runs++;
  beginCombat(run);
  return { ok: true, run };
}

export const isFinished = run => run.phase === 'complete' || run.phase === 'defeat';

function beginCombat(run) {
  const enc = run.encounters[run.stage];
  run.combat = createCombat({ deck: run.deck, hp: run.hp, maxHp: run.maxHp, enemies: enc.enemies, tier: run.tier, seed: R.int(run, 1, 2 ** 30) });
  run.phase = 'combat';
}

/** Call after any combat action. Settles wins/losses into the profile. */
export function settleCombat(profile) {
  const run = profile.run;
  if (!run || run.phase !== 'combat' || !run.combat.result) return null;
  const c = run.combat;
  run.hp = Math.max(0, c.player.hp);
  if (c.result === 'loss') {
    run.phase = 'defeat';
    profile.stats.losses++;
    return { type: 'defeat' };
  }
  const enc = run.encounters[run.stage];
  const r = rewardsFor(enc.kind, run.tier);
  const levelBefore = levelOf(profile.xp);
  profile.gold += r.gold;
  profile.xp += r.xp;
  run.earned.gold += r.gold;
  run.earned.xp += r.xp;

  const drops = [];
  const roll = (floor) => {
    const faction = R.next(run) < 0.8 ? run.region : null;
    const res = grantCard(profile, rollCard(run, { tier: run.tier, faction, floor }));
    drops.push(res);
    run.earned.cards.push(res.id);
    run.earned.dupeGold += res.gold;
  };
  if (enc.kind === 'normal') { if (R.next(run) < NORMAL_DROP_CHANCE) roll('common'); }
  else if (enc.kind === 'elite') roll('uncommon');
  else { roll('uncommon'); roll('uncommon'); roll(run.tier >= 3 ? 'rare' : 'uncommon'); }

  let unlocked = null;
  if (enc.kind === 'boss') {
    profile.stats.bosses++;
    profile.stats.wins++;
    if (run.tier === profile.maxTier && profile.maxTier < MAX_TIER) unlocked = ++profile.maxTier;
    run.phase = 'complete';
  } else {
    run.phase = 'camp';
  }
  const levelAfter = levelOf(profile.xp);
  run.lastRewards = { ...r, drops, unlocked, levelUp: levelAfter > levelBefore ? levelAfter : null, kind: enc.kind };
  return { type: run.phase === 'complete' ? 'complete' : 'victory', rewards: run.lastRewards };
}

/** Camp choice between battles: 'rest' heals, 'scavenge' gives gold and a shot at a card. */
export function campChoice(profile, choice) {
  const run = profile.run;
  if (!run || run.phase !== 'camp') return { ok: false, error: 'You are not at camp.' };
  let summary;
  if (choice === 'rest') {
    const heal = Math.round(run.maxHp * REST_HEAL);
    const before = run.hp;
    run.hp = Math.min(run.maxHp, run.hp + heal);
    summary = `🔥 You rest by the fire and recover **${run.hp - before} HP**.`;
  } else if (choice === 'scavenge') {
    const gold = 8 + 4 * run.tier;
    profile.gold += gold;
    run.earned.gold += gold;
    summary = `🔎 You scavenge the area and find **${gold} gold**.`;
    if (R.next(run) < SCAVENGE_CARD_CHANCE) {
      const res = grantCard(profile, rollCard(run, { tier: run.tier, faction: run.region }));
      run.earned.cards.push(res.id);
      run.earned.dupeGold += res.gold;
      summary += ` You also uncover a card! ${res.isNew ? '✨' : ''}`;
      run.lastScavenge = res;
    } else run.lastScavenge = null;
  } else return { ok: false, error: 'Unknown choice.' };
  run.stage++;
  beginCombat(run);
  run.campSummary = summary;
  return { ok: true, summary };
}

export function abandon(profile) {
  const run = profile.run;
  if (!run || isFinished(run)) return { ok: false, error: 'You have no expedition in progress.' };
  run.phase = 'defeat';
  run.abandoned = true;
  profile.stats.losses++;
  return { ok: true };
}
