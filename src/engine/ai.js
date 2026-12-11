// A greedy one-step-lookahead autopilot. Used for balance simulation and tests.
import { CARDS } from '../data/cards.js';
import { playCard, endTurn, living, canPlay, cardNeedsTarget, scaledMove, attackDamage } from './combat.js';

function incoming(state) {
  let total = 0;
  for (const e of living(state)) {
    const m = scaledMove(state, e);
    if (m.dmg) total += attackDamage(m.dmg, e, state.player) * m.hits;
  }
  return total;
}

function score(state) {
  if (state.result === 'win') return 1e6 + state.player.hp * 10;
  if (state.result === 'loss') return -1e6;
  const p = state.player, s = p.statuses;
  let v = 0;
  for (const e of state.enemies) {
    if (!e.alive) { v += 60; continue; }
    const doom = e.statuses.doom || 0, venom = e.statuses.venom || 0;
    v -= Math.max(0, e.hp - doom * 0.7 - venom * 1.5) + e.block * 0.3;
    v -= (e.statuses.might || 0) * 2;
    v += (e.statuses.weak || 0) * 2 + (e.statuses.exposed || 0) * 2.5;
  }
  v += Math.min(p.block, incoming(state)) * 1.2 + p.hp * 1.5;
  v += (s.might || 0) * 4 + (s.charge || 0) * 2 + (s.ki || 0) * 2 + (s.valor || 0) * 0.8 + (s.stealth || 0) * 4;
  v += (s.plating || 0) * 3 + (s.generator || 0) * 6 + (s.growth || 0) * 8 + (s.whispers || 0) * 5 + (s.meditation || 0) * 5;
  v += (s.chivalry || 0) * 3 + (s.afterimage || 0) * 5 + (s.flurry || 0) * 4 + (s.insight || 0) * 8 + (s.overclock || 0) * 12;
  v += (s.thorns || 0) * 2 + (s.guard || 0) * 4 + (s.ward || 0) * 6 + (s.bulwark ? 15 : 0) + (s.hive || 0) * 6 + (s.echo || 0) * 5;
  v -= (s.madness || 0) * 0.7 + (s.weak || 0) * 1.5 + (s.exposed || 0) * 2 + (s.frail || 0) + (s.venom || 0) * 1.5;
  v += p.hand.length * 0.5 + p.energy * 0.3;
  return v;
}

export function chooseAction(state) {
  const base = score(state);
  let best = null;
  const seen = new Set();
  for (let i = 0; i < state.player.hand.length; i++) {
    if (!canPlay(state, i)) continue;
    const id = state.player.hand[i].id;
    if (seen.has(id)) continue; // identical cards evaluate identically
    seen.add(id);
    const def = CARDS[id];
    const targets = cardNeedsTarget(def) ? state.enemies.map((e, idx) => (e.alive ? idx : -1)).filter(x => x >= 0) : [0];
    for (const t of targets) {
      const clone = structuredClone(state);
      playCard(clone, i, t);
      const v = score(clone);
      if (!best || v > best.v) best = { i, t, v };
    }
  }
  return best && best.v > base - 0.5 ? best : null;
}

export function autoPlayTurn(state) {
  for (let guard = 0; guard < 40 && !state.result; guard++) {
    const a = chooseAction(state);
    if (!a) break;
    playCard(state, a.i, a.t);
  }
  if (!state.result) endTurn(state);
}

export function autoPlayCombat(state, maxTurns = 60) {
  while (!state.result && state.turn < maxTurns) autoPlayTurn(state);
  return state.result || 'timeout';
}
