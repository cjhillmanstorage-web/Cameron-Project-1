// One dispatcher for every game action. The server runs it against the stored
// profile (authoritative); offline/preview mode runs it in the browser.
import { CARDS, PLAYABLE_FACTIONS } from './cards.js';
import { mulligan, playCard, pass, concede, viewOf } from './battle.js';
import { act } from './ai.js';
import * as P from './progression.js';
import * as Run from './run.js';

function runAI(battle) {
  for (let i = 0; i < 60 && !battle.result && battle.phase === 'action' && battle.active === 'enemy'; i++) act(battle, 'enemy');
}

function battleOf(profile) {
  const b = profile.run?.phase === 'battle' ? profile.run.battle : null;
  if (!b) throw new ApiError('You are not in a battle.');
  return b;
}

class ApiError extends Error {}
const int = v => (Number.isInteger(v) ? v : null);
const ok = r => { if (!r.ok) throw new ApiError(r.error); return r; };

const METHODS = {
  get: () => ({}),
  create: (p, a, ctx) => {
    if (p) throw new ApiError('Profile already exists.');
    if (!PLAYABLE_FACTIONS.includes(a.faction)) throw new ApiError('Choose a faction.');
    return { profile: P.newProfile(ctx.userId, ctx.name || 'Riftwalker', a.faction) };
  },
  startRun: (p, a) => ok(Run.startRun(p, { tier: int(a.tier), region: typeof a.region === 'string' ? a.region : null })),
  node: (p, a) => ok(Run.chooseNode(p, int(a.i) ?? -1)),
  shrine: (p, a) => ok(Run.chooseShrine(p, a.id)),
  pick: (p, a) => ok(Run.pickReward(p, typeof a.id === 'string' ? a.id : null)),
  abandonRun: p => ok(Run.abandonRun(p)),
  closeRun: p => { if (p.run && ['complete', 'failed'].includes(p.run.phase)) p.run = null; return {}; },
  mulligan: (p, a) => { const b = battleOf(p); ok(mulligan(b, Array.isArray(a.uids) ? a.uids.filter(Number.isInteger) : [])); runAI(b); return {}; },
  play: (p, a) => { const b = battleOf(p); ok(playCard(b, 'player', int(a.uid), { lane: int(a.lane), target: int(a.target) })); runAI(b); return {}; },
  pass: p => { const b = battleOf(p); ok(pass(b, 'player')); runAI(b); return {}; },
  concede: p => { ok(concede(battleOf(p))); return {}; },
  pack: (p, a) => { if (a.faction && !PLAYABLE_FACTIONS.includes(a.faction)) throw new ApiError('Unknown faction.'); return ok(P.openPack(p, a.faction || null)); },
  setDeck: (p, a) => {
    if (p.run && !['complete', 'failed'].includes(p.run.phase)) throw new ApiError('You can\'t edit your deck during an expedition.');
    if (!Array.isArray(a.deck) || a.deck.some(id => typeof id !== 'string')) throw new ApiError('Bad deck.');
    const errors = P.validateDeck(p, a.deck);
    if (errors.length) throw new ApiError(errors.join(' '));
    p.deck = [...a.deck];
    return {};
  },
  autoDeck: (p, a) => {
    if (p.run && !['complete', 'failed'].includes(p.run.phase)) throw new ApiError('You can\'t edit your deck during an expedition.');
    P.autoBuildDeck(p, PLAYABLE_FACTIONS.includes(a.faction) ? a.faction : p.faction);
    return {};
  },
  daily: (p, a, ctx) => ok(P.claimDaily(p, ctx.now || new Date())),
  rename: (p, a) => { if (a.name) p.name = String(a.name).slice(0, 32); return {}; },
};

/**
 * handle(profile|null, method, args, ctx) → { profile, result, events, error }
 * `profile` is mutated in place (or created). Events are battle animation steps.
 */
export function handle(profile, method, args = {}, ctx = {}) {
  const fn = Object.hasOwn(METHODS, method) ? METHODS[method] : null;
  if (!fn) return { profile, error: 'Unknown action.' };
  if (!profile && method !== 'create' && method !== 'get') return { profile, error: 'No profile yet.' };
  const battle = profile?.run?.battle;
  if (battle) battle.events = [];
  try {
    const result = fn(profile, args, ctx) || {};
    if (result.profile) profile = result.profile;
    const events = battle?.events || [];
    if (battle) battle.events = [];
    let settled = null;
    if (profile?.run?.battle?.result) settled = Run.settleBattle(profile);
    const { ok: _ok, profile: _p, ...rest } = result;
    return { profile, result: { ...rest, settled }, events };
  } catch (e) {
    if (battle) battle.events = [];
    if (e instanceof ApiError) return { profile, error: e.message };
    throw e;
  }
}

/** What the client may see: no enemy hands, decks or RNG state. */
export function publicProfile(profile) {
  if (!profile) return null;
  const p = structuredClone(profile);
  if (p.run) {
    if (profile.run.battle) p.run.battle = viewOf(profile.run.battle);
    delete p.run.rng;
    for (const col of p.run.map) for (const n of col) {
      delete n.seed;
      if (n.enemy) n.enemy = { name: n.enemy.name, hp: n.enemy.hp, power: n.enemy.power && { name: n.enemy.power.name, desc: n.enemy.power.desc }, portrait: n.enemy.portrait };
    }
  }
  p.level = P.levelOf(p.xp);
  p.nextLevelXp = P.xpForLevel(p.level + 1);
  p.levelXp = P.xpForLevel(p.level);
  p.heroHp = P.heroHpOf(profile);
  return p;
}

export { CARDS };
