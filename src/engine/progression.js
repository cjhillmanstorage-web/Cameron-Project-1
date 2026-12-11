// Permanent progression: profiles, collection, packs, deck rules, levels.
import { CARDS, COLLECTIBLE, RARITIES, PLAYABLE_FACTIONS, starterCollection, starterDeck } from '../data/cards.js';
import * as R from './rng.js';

export const DECK_MIN = 15;
export const DECK_MAX = 30;
export const MAX_TIER = 20;
export const PACK_COST = 150;
export const FACTION_PACK_COST = 200;
export const PACK_SIZE = 5;
export const DAILY_GOLD = 60;
export const BASE_MAX_HP = 75;
export const HP_PER_LEVEL = 2;
export const MAX_LEVEL = 25;

export function newProfile(id, name, faction) {
  if (!PLAYABLE_FACTIONS.includes(faction)) throw new Error('Unknown faction');
  return {
    id, name, faction, gold: 100, xp: 0, maxTier: 1,
    collection: starterCollection(faction),
    deck: starterDeck(faction),
    stats: { runs: 0, wins: 0, losses: 0, bosses: 0, cardsFound: 0 },
    lastDaily: null, run: null, createdAt: Date.now(),
  };
}

// ---------------------------------------------------------------- levels
export const xpForLevel = lvl => 50 * (lvl - 1) * (lvl - 1); // level 2 at 50, 3 at 200, 4 at 450...
export function levelOf(xp) {
  let l = 1;
  while (l < MAX_LEVEL && xp >= xpForLevel(l + 1)) l++;
  return l;
}
export const maxHpOf = profile => BASE_MAX_HP + HP_PER_LEVEL * (levelOf(profile.xp) - 1);

// ---------------------------------------------------------------- rarity odds
/** Rarity weights improve with the tier you're playing at (or your best tier for packs). */
export function rarityWeights(tier, floor = 'common') {
  const t = Math.max(1, tier) - 1;
  const w = {
    common: Math.max(35, 66 - 2 * t),
    uncommon: 27 + 0.6 * t,
    rare: 6.5 + 1.1 * t,
    legendary: 0.5 + 0.25 * t,
  };
  const order = ['common', 'uncommon', 'rare', 'legendary'];
  for (const r of order.slice(0, order.indexOf(floor))) w[r] = 0;
  return w;
}

export function rollCard(rngHolder, { tier = 1, faction = null, floor = 'common' } = {}) {
  const w = rarityWeights(tier, floor);
  const rarity = R.weighted(rngHolder, Object.entries(w));
  let pool = COLLECTIBLE.filter(c => c.rarity === rarity && (!faction || c.faction === faction));
  if (!pool.length) pool = COLLECTIBLE.filter(c => c.rarity === rarity);
  return R.pick(rngHolder, pool).id;
}

/**
 * Add a card to the collection. Copies beyond the rarity cap become gold.
 * Returns { id, isNew, gold }.
 */
export function grantCard(profile, id) {
  const def = CARDS[id];
  const have = profile.collection[id] || 0;
  const cap = RARITIES[def.rarity].maxCopies;
  if (have >= cap) {
    const gold = RARITIES[def.rarity].dupeGold;
    profile.gold += gold;
    return { id, isNew: false, gold };
  }
  profile.collection[id] = have + 1;
  if (have === 0) profile.stats.cardsFound++;
  return { id, isNew: have === 0, gold: 0 };
}

export function openPack(profile, faction = null) {
  const cost = faction ? FACTION_PACK_COST : PACK_COST;
  if (profile.gold < cost) return { ok: false, error: `You need ${cost} gold (you have ${profile.gold}).` };
  profile.gold -= cost;
  const holder = { rng: R.newSeed() };
  const results = [];
  for (let i = 0; i < PACK_SIZE; i++) {
    const floor = i === PACK_SIZE - 1 ? 'uncommon' : 'common';
    results.push(grantCard(profile, rollCard(holder, { tier: profile.maxTier, faction, floor })));
  }
  return { ok: true, cost, results };
}

// ---------------------------------------------------------------- deck rules
export function deckCounts(deck) {
  const counts = {};
  for (const id of deck) counts[id] = (counts[id] || 0) + 1;
  return counts;
}

export function validateDeck(profile, deck = profile.deck) {
  const errors = [];
  if (deck.length < DECK_MIN) errors.push(`Deck needs at least ${DECK_MIN} cards (has ${deck.length}).`);
  if (deck.length > DECK_MAX) errors.push(`Deck can have at most ${DECK_MAX} cards (has ${deck.length}).`);
  for (const [id, n] of Object.entries(deckCounts(deck))) {
    const def = CARDS[id];
    if (!def) { errors.push(`Unknown card ${id}.`); continue; }
    const owned = profile.collection[id] || 0;
    if (n > owned) errors.push(`You only own ${owned}× ${def.name} (deck has ${n}).`);
  }
  return errors;
}

export function addToDeck(profile, id, count = 1) {
  const def = CARDS[id];
  if (!def || ['token', 'curse'].includes(def.rarity)) return { ok: false, error: 'That card cannot go in a deck.' };
  const inDeck = profile.deck.filter(x => x === id).length;
  const owned = profile.collection[id] || 0;
  if (owned === 0) return { ok: false, error: `You don't own **${def.name}** yet. Find it on expeditions or in packs.` };
  const can = Math.min(count, owned - inDeck, DECK_MAX - profile.deck.length);
  if (can <= 0) {
    if (profile.deck.length >= DECK_MAX) return { ok: false, error: `Your deck is full (${DECK_MAX} cards).` };
    return { ok: false, error: `All ${owned} of your **${def.name}** are already in the deck.` };
  }
  for (let i = 0; i < can; i++) profile.deck.push(id);
  return { ok: true, added: can };
}

export function removeFromDeck(profile, id, count = 1) {
  let removed = 0;
  for (let i = profile.deck.length - 1; i >= 0 && removed < count; i--) {
    if (profile.deck[i] === id) { profile.deck.splice(i, 1); removed++; }
  }
  if (!removed) return { ok: false, error: 'That card is not in your deck.' };
  return { ok: true, removed };
}

// ---------------------------------------------------------------- daily
export function claimDaily(profile, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  if (profile.lastDaily === today) return { ok: false, error: 'You already claimed today\'s supply drop. Come back tomorrow!' };
  profile.lastDaily = today;
  profile.gold += DAILY_GOLD;
  const holder = { rng: R.newSeed() };
  const card = grantCard(profile, rollCard(holder, { tier: profile.maxTier }));
  return { ok: true, gold: DAILY_GOLD, card };
}

// ---------------------------------------------------------------- auto-build
const RARITY_SCORE = { basic: 0, common: 2, uncommon: 4, rare: 6, legendary: 9 };

/**
 * Build a reasonable 20-card deck from the collection, favouring one faction
 * (plus neutrals). A starting point for players; they can tweak it after.
 */
export function autoBuildDeck(profile, faction = profile.faction, size = 20) {
  const owned = [];
  for (const [id, n] of Object.entries(profile.collection)) {
    const def = CARDS[id];
    if (!def || ['token', 'curse'].includes(def.rarity)) continue;
    const onFaction = def.faction === faction || def.faction === 'neutral';
    const score = RARITY_SCORE[def.rarity] + (onFaction ? 3 : 0) + (def.faction === faction ? 1 : 0);
    for (let i = 0; i < Math.min(n, RARITIES[def.rarity].maxCopies); i++) owned.push({ id, def, score: score - i * 0.75 });
  }
  owned.sort((a, b) => b.score - a.score);
  const deck = [];
  const quota = { attack: Math.ceil(size * 0.45), power: 3 };
  const counts = { attack: 0, skill: 0, power: 0 };
  // first pass: guarantee attacks
  for (const c of owned) {
    if (deck.length >= quota.attack) break;
    if (c.def.type === 'attack') { deck.push(c); counts.attack++; }
  }
  for (const c of owned) {
    if (deck.length >= size) break;
    if (deck.includes(c)) continue;
    if (c.def.type === 'power' && counts.power >= quota.power) continue;
    deck.push(c); counts[c.def.type]++;
  }
  profile.deck = deck.map(c => c.id);
  return profile.deck;
}
