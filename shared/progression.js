// Permanent progression: profile, collection, packs, deck rules, levels, daily.
import { CARDS, COLLECTIBLE, RARITIES, PLAYABLE_FACTIONS, starterCollection, starterDeck } from './cards.js';
import * as R from './rng.js';

export const DECK_MIN = 20;
export const DECK_MAX = 30;
export const MAX_TIER = 20;
export const PACK_COST = 150;
export const FACTION_PACK_COST = 200;
export const PACK_SIZE = 5;
export const DAILY_GOLD = 60;
export const MAX_LEVEL = 30;
export const RARITY_ORDER = ['common', 'uncommon', 'rare', 'legendary'];

export function newProfile(id, name, faction) {
  if (!PLAYABLE_FACTIONS.includes(faction)) throw new Error('Unknown faction');
  return {
    v: 2, id, name, faction, gold: 150, xp: 0, maxTier: 1,
    collection: starterCollection(faction), deck: starterDeck(faction),
    stats: { runs: 0, wins: 0, bosses: 0, battles: 0, battlesWon: 0, cardsFound: Object.keys(starterCollection(faction)).length },
    lastDaily: null, run: null, createdAt: Date.now(),
  };
}

export const xpForLevel = lvl => 60 * (lvl - 1) * (lvl - 1);
export function levelOf(xp) { let l = 1; while (l < MAX_LEVEL && xp >= xpForLevel(l + 1)) l++; return l; }
export const heroHpOf = profile => 20 + Math.floor((levelOf(profile.xp) - 1) / 3);

export function rarityWeights(tier, floor = 'common') {
  const t = Math.max(1, tier) - 1;
  const w = { common: Math.max(35, 66 - 2 * t), uncommon: 27 + 0.6 * t, rare: 6.5 + 1.1 * t, legendary: 0.6 + 0.25 * t };
  for (const r of RARITY_ORDER.slice(0, RARITY_ORDER.indexOf(floor))) w[r] = 0;
  return w;
}

export function rollCard(holder, { tier = 1, faction = null, floor = 'common', exclude = [] } = {}) {
  const rarity = R.weighted(holder, Object.entries(rarityWeights(tier, floor)));
  let pool = COLLECTIBLE.filter(c => c.rarity === rarity && (!faction || c.faction === faction) && !exclude.includes(c.id));
  if (!pool.length) pool = COLLECTIBLE.filter(c => c.rarity === rarity && !exclude.includes(c.id));
  return R.pick(holder, pool).id;
}

export function grantCard(profile, id) {
  const def = CARDS[id];
  if (!Object.hasOwn(CARDS, id)) throw new Error(`Unknown card ${id}`);
  const have = profile.collection[id] || 0;
  if (have >= RARITIES[def.rarity].maxCopies) {
    const gold = RARITIES[def.rarity].dupeGold;
    profile.gold += gold;
    return { id, isNew: false, gold };
  }
  profile.collection[id] = have + 1;
  if (!have) profile.stats.cardsFound++;
  return { id, isNew: !have, gold: 0 };
}

export function openPack(profile, faction = null, seed = R.newSeed()) {
  const cost = faction ? FACTION_PACK_COST : PACK_COST;
  if (profile.gold < cost) return { ok: false, error: `You need ${cost} gold.` };
  profile.gold -= cost;
  const h = { rng: seed };
  const cards = [];
  for (let i = 0; i < PACK_SIZE; i++) cards.push(grantCard(profile, rollCard(h, { tier: profile.maxTier, faction, floor: i === PACK_SIZE - 1 ? 'uncommon' : 'common' })));
  return { ok: true, cost, cards };
}

export function deckCounts(deck) { const c = Object.create(null); for (const id of deck) c[id] = (c[id] || 0) + 1; return c; }

export function validateDeck(profile, deck = profile.deck) {
  const errors = [];
  if (deck.length < DECK_MIN) errors.push(`A deck needs at least ${DECK_MIN} cards (this has ${deck.length}).`);
  if (deck.length > DECK_MAX) errors.push(`A deck can have at most ${DECK_MAX} cards.`);
  for (const [id, n] of Object.entries(deckCounts(deck))) {
    const d = CARDS[id];
    if (!Object.hasOwn(CARDS, id) || d.rarity === 'token') { errors.push('Unknown card.'); continue; }
    if (n > (profile.collection[id] || 0)) errors.push(`You own only ${profile.collection[id] || 0}× ${d.name}.`);
    if (n > RARITIES[d.rarity].maxCopies) errors.push(`At most ${RARITIES[d.rarity].maxCopies}× ${d.name}.`);
  }
  return errors;
}

const RSCORE = { common: 2, uncommon: 4, rare: 6, legendary: 9 };
export function autoBuildDeck(profile, faction = profile.faction, size = 24) {
  const owned = [];
  for (const [id, n] of Object.entries(profile.collection)) {
    const d = CARDS[id];
    if (!d || d.rarity === 'token') continue;
    const on = d.faction === faction || d.faction === 'neutral';
    if (!on) continue;
    for (let i = 0; i < Math.min(n, RARITIES[d.rarity].maxCopies); i++) owned.push({ id, d, s: RSCORE[d.rarity] + (d.faction === faction ? 1 : 0) - i * 0.8 + (d.cost <= 3 ? 0.6 : 0) });
  }
  owned.sort((a, b) => b.s - a.s);
  const deck = [];
  const spells = () => deck.filter(c => c.d.type === 'spell').length;
  const cheap = () => deck.filter(c => c.d.type === 'unit' && c.d.cost <= 2).length;
  for (const c of owned) { if (cheap() >= 6) break; if (c.d.type === 'unit' && c.d.cost <= 2) deck.push(c); }
  for (const c of owned) {
    if (deck.length >= size) break;
    if (deck.includes(c)) continue;
    if (c.d.type === 'spell' && spells() >= Math.round(size * 0.35)) continue;
    deck.push(c);
  }
  for (const c of owned) { if (deck.length >= DECK_MIN) break; if (!deck.includes(c)) deck.push(c); }
  profile.deck = deck.map(c => c.id);
  return profile.deck;
}

export function claimDaily(profile, now = new Date()) {
  const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  if (profile.lastDaily === today) return { ok: false, error: 'Already claimed today. Come back tomorrow!' };
  profile.lastDaily = today;
  profile.gold += DAILY_GOLD;
  const card = grantCard(profile, rollCard({ rng: R.newSeed() }, { tier: profile.maxTier }));
  return { ok: true, gold: DAILY_GOLD, card };
}
