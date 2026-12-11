// Combat engine. All state is plain JSON so it can be persisted between Discord
// interactions. Functions mutate the state in place.
import { CARDS } from '../data/cards.js';
import { ENEMIES } from '../data/enemies.js';
import { STATUSES } from '../data/statuses.js';
import * as R from './rng.js';

export const HAND_LIMIT = 10;
export const BASE_DRAW = 5;
export const BASE_ENERGY = 3;
const LOG_LIMIT = 8;

// ---------------------------------------------------------------- setup

export function tierScaling(tier) {
  const t = Math.max(1, tier) - 1;
  return {
    hp: 0.85 + 0.25 * t,
    dmg: 0.9 + 0.11 * t,
    block: 0.9 + 0.11 * t,
    buff: Math.floor(t / 3), // extra stacks on self-buffs
  };
}

export function createEnemy(state, id, tier) {
  const def = ENEMIES[id];
  if (!def) throw new Error(`Unknown enemy ${id}`);
  const sc = tierScaling(tier);
  const hp = Math.round(R.int(state, def.hp[0], def.hp[1]) * sc.hp);
  const e = {
    uid: state.nextUid++, id, name: def.name, hp, maxHp: hp, block: 0, statuses: {}, alive: true,
    patternIdx: def.opener ? -1 : R.int(state, 0, def.pattern.length - 1) - 1, intent: null,
  };
  return e;
}

export function createCombat({ deck, hp, maxHp, enemies, tier = 1, seed = R.newSeed() }) {
  const state = {
    rng: seed, tier, turn: 0, nextUid: 1, result: null, log: [], playedThisTurn: 0,
    player: { hp, maxHp, block: 0, energy: 0, statuses: {}, draw: [], hand: [], discard: [], exhaust: [] },
    enemies: [],
  };
  state.player.draw = deck.map(id => ({ uid: state.nextUid++, id }));
  R.shuffle(state, state.player.draw);
  for (const id of enemies) state.enemies.push(createEnemy(state, id, tier));
  // dedupe display names (Wisp A, Wisp B ...)
  const counts = {};
  for (const e of state.enemies) counts[e.name] = (counts[e.name] || 0) + 1;
  const seen = {};
  for (const e of state.enemies) if (counts[e.name] > 1) e.name += ` ${String.fromCharCode(65 + (seen[e.name] = (seen[e.name] ?? -1) + 1))}`;
  for (const e of state.enemies) chooseIntent(state, e);
  startPlayerTurn(state);
  return state;
}

// ---------------------------------------------------------------- helpers

const st = (ent, k) => ent.statuses[k] || 0;
function addStatus(ent, k, n) {
  const v = st(ent, k) + n;
  if (v <= 0) delete ent.statuses[k]; else ent.statuses[k] = v;
}
function setStatus(ent, k, v) { if (v <= 0) delete ent.statuses[k]; else ent.statuses[k] = v; }
export const living = state => state.enemies.filter(e => e.alive);
function log(state, msg) {
  state.log.push(msg);
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
}

function checkDoom(state, ent) {
  if (ent.alive && ent !== state.player && st(ent, 'doom') >= ent.hp && ent.hp > 0) {
    ent.hp = 0;
    kill(state, ent, `🌑 **${ent.name}** is consumed by Doom!`);
  }
}
function kill(state, ent, msg) {
  if (ent === state.player) return;
  if (!ent.alive) return;
  ent.alive = false;
  ent.block = 0;
  log(state, msg || `💀 **${ent.name}** is defeated.`);
  if (living(state).length === 0 && !state.result) {
    state.result = 'win';
    log(state, '🏆 Victory!');
  }
}

function loseHp(state, ent, n, why) {
  if (n <= 0 || state.result) return 0;
  const lost = Math.min(ent.hp, n);
  ent.hp -= lost;
  if (ent === state.player) {
    if (ent.hp <= 0) { state.result = 'loss'; log(state, '☠️ You have fallen...'); }
  } else if (ent.hp <= 0) kill(state, ent);
  else checkDoom(state, ent);
  if (why) log(state, why);
  return lost;
}

/** Final damage number for an attack hit. */
export function attackDamage(base, attacker, defender, extra = 0, mult = 1) {
  let d = base + st(attacker, 'might') + extra;
  if (st(attacker, 'weak') > 0) d *= 0.75;
  if (defender && st(defender, 'exposed') > 0) d *= 1.5;
  d *= mult;
  return Math.max(0, Math.floor(d));
}

/** Apply damage through block / ward / thorns. Returns HP lost. */
function dealDamage(state, source, target, amount, isAttack) {
  if (!target || state.result || (target !== state.player && !target.alive)) return 0;
  let dmg = amount;
  const absorbed = Math.min(target.block, dmg);
  target.block -= absorbed;
  dmg -= absorbed;
  if (dmg > 0 && st(target, 'ward') > 0) {
    addStatus(target, 'ward', -1);
    log(state, `✨ Ward absorbs the blow on **${target === state.player ? 'you' : target.name}**.`);
    dmg = 0;
  }
  const lost = loseHp(state, target, dmg);
  if (isAttack && source && st(target, 'thorns') > 0 && !state.result) {
    const thorns = st(target, 'thorns');
    if (source === state.player) dealDamage(state, null, source, thorns, false);
    else if (source.alive) dealDamage(state, null, source, thorns, false);
  }
  return lost;
}

function gainBlock(state, ent, n, fromCard) {
  let b = n;
  if (fromCard) {
    b += st(ent, 'guard');
    if (st(ent, 'frail') > 0) b = Math.floor(b * 0.75);
  }
  ent.block += Math.max(0, b);
}

function heal(ent, n) {
  ent.hp = Math.min(ent.maxHp, ent.hp + Math.max(0, n));
}

// ---------------------------------------------------------------- piles

function drawCards(state, n) {
  const p = state.player;
  for (let i = 0; i < n; i++) {
    if (p.draw.length === 0) {
      if (p.discard.length === 0) return;
      p.draw = R.shuffle(state, p.discard);
      p.discard = [];
    }
    const c = p.draw.pop();
    if (p.hand.length >= HAND_LIMIT) p.discard.push(c);
    else p.hand.push(c);
  }
}

function addCards(state, id, count, to) {
  const p = state.player;
  for (let i = 0; i < count; i++) {
    const c = { uid: state.nextUid++, id };
    if (to === 'hand' && p.hand.length < HAND_LIMIT) p.hand.push(c);
    else if (to === 'draw') p.draw.splice(R.int(state, 0, p.draw.length), 0, c);
    else p.discard.push(c);
  }
}

// ---------------------------------------------------------------- effects

function sourceValue(state, from, ctx) {
  if (from === 'self.block') return state.player.block;
  if (from === 'played') return state.playedThisTurn;
  if (from === 'hand') return state.player.hand.length;
  const [who, key] = from.split('.');
  const ent = who === 'self' ? state.player : resolveTarget(state, ctx);
  return ent ? st(ent, key) : 0;
}

function bonusValue(state, bonus, ctx) {
  if (!bonus) return 0;
  const v = sourceValue(state, bonus.from, ctx);
  const amount = Math.floor(v / (bonus.every || 1)) * bonus.per;
  if (bonus.consume) {
    const [who, key] = bonus.from.split('.');
    const ent = who === 'self' ? state.player : resolveTarget(state, ctx);
    if (ent) setStatus(ent, key, 0);
  }
  return amount;
}

function resolveTarget(state, ctx) {
  if (ctx.target && ctx.target.alive) return ctx.target;
  // target died mid-card: retarget to the first living enemy
  ctx.target = living(state)[0] || null;
  return ctx.target;
}

function targetsFor(state, to, ctx) {
  if (to === 'self') return [state.player];
  if (to === 'all') return living(state);
  if (to === 'random') { const l = living(state); return l.length ? [R.pick(state, l)] : []; }
  const t = resolveTarget(state, ctx);
  return t ? [t] : [];
}

function runEffects(state, effects, ctx) {
  for (const op of effects) {
    if (state.result) return;
    runOp(state, op, ctx);
  }
}

function runOp(state, op, ctx) {
  const p = state.player;
  switch (op.op) {
    case 'dmg': {
      const base = op.n + bonusValue(state, op.bonus, ctx);
      const hits = op.hits === 'X' ? ctx.x : (op.hits || 1);
      let killed = false;
      for (let h = 0; h < hits && !state.result; h++) {
        const targets = targetsFor(state, op.to, ctx);
        for (const t of targets) {
          const amt = attackDamage(base, p, t, ctx.isAttack ? st(p, 'valor') : 0, ctx.isAttack && st(p, 'stealth') > 0 ? 2 : 1);
          dealDamage(state, p, t, amt, ctx.isAttack);
          if (!t.alive) killed = true;
        }
      }
      if (killed && op.onKill && !state.result) runEffects(state, op.onKill, ctx);
      break;
    }
    case 'block': gainBlock(state, p, op.n + bonusValue(state, op.bonus, ctx), true); break;
    case 'draw': drawCards(state, op.n); break;
    case 'energy': p.energy += op.n; break;
    case 'heal': heal(p, op.n + bonusValue(state, op.bonus, ctx)); break;
    case 'lose_hp': loseHp(state, p, op.n); break;
    case 'apply': {
      for (const t of targetsFor(state, op.to, ctx)) {
        addStatus(t, op.status, op.n);
        if (op.status === 'doom') checkDoom(state, t);
      }
      break;
    }
    case 'add_card': addCards(state, op.card, op.count || 1, op.to || 'hand'); break;
    case 'spend': {
      if (st(p, op.status) >= op.n) { addStatus(p, op.status, -op.n); runEffects(state, op.then, ctx); }
      else if (op.else) runEffects(state, op.else, ctx);
      break;
    }
    case 'if': {
      if (sourceValue(state, op.cond.from, ctx) >= op.cond.gte) runEffects(state, op.then, ctx);
      break;
    }
    case 'multiply': {
      for (const t of targetsFor(state, op.to, ctx)) {
        setStatus(t, op.status, st(t, op.status) * op.factor);
        if (op.status === 'doom') checkDoom(state, t);
      }
      break;
    }
    default: throw new Error(`Unknown op ${op.op}`);
  }
}

// ---------------------------------------------------------------- card play

export function cardNeedsTarget(def) {
  let needs = false;
  const walk = effs => effs?.forEach(e => {
    if ((e.op === 'dmg' || e.op === 'apply' || e.op === 'multiply') && e.to === 'target') needs = true;
    if (e.bonus?.from?.startsWith('target.') || e.cond?.from?.startsWith('target.')) needs = true;
    walk(e.then); walk(e.else); walk(e.onKill);
  });
  walk(def.effects);
  return needs;
}

export function playableCost(state, def) {
  if (def.unplayable || def.cost === null || def.cost === undefined) return null;
  return def.cost === 'X' ? state.player.energy : def.cost;
}

export function canPlay(state, handIdx) {
  const c = state.player.hand[handIdx];
  if (!c || state.result) return false;
  const def = CARDS[c.id];
  const cost = playableCost(state, def);
  return cost !== null && cost <= state.player.energy;
}

export function playCard(state, handIdx, targetIdx = 0) {
  if (state.result) return { ok: false, error: 'The battle is over.' };
  const p = state.player;
  const card = p.hand[handIdx];
  if (!card) return { ok: false, error: 'That card is no longer in your hand.' };
  const def = CARDS[card.id];
  const cost = playableCost(state, def);
  if (cost === null) return { ok: false, error: `${def.name} can't be played.` };
  if (cost > p.energy) return { ok: false, error: `Not enough energy for ${def.name}.` };

  let target = state.enemies[targetIdx];
  if (!target || !target.alive) target = living(state)[0];

  p.energy -= cost;
  p.hand.splice(handIdx, 1);
  const isAttack = def.type === 'attack';
  const ctx = { target, x: cost, isAttack };
  log(state, `▶️ You play **${def.name}**${cardNeedsTarget(def) && target ? ` on ${target.name}` : ''}.`);

  let times = 1;
  if (isAttack && st(p, 'echo') > 0) { times = 2; addStatus(p, 'echo', -1); }
  for (let i = 0; i < times && !state.result; i++) runEffects(state, def.effects, ctx);
  if (isAttack) { setStatus(p, 'valor', 0); setStatus(p, 'stealth', 0); }

  if (def.type === 'power') { /* powers leave play */ }
  else if (def.exhaust) p.exhaust.push(card);
  else p.discard.push(card);

  state.playedThisTurn++;
  if (!state.result) {
    if (st(p, 'afterimage')) gainBlock(state, p, st(p, 'afterimage'), false);
    if (isAttack && st(p, 'flurry')) {
      const l = living(state);
      if (l.length) dealDamage(state, p, R.pick(state, l), st(p, 'flurry'), false);
    }
  }
  return { ok: true };
}

// ---------------------------------------------------------------- turns

function startPlayerTurn(state) {
  const p = state.player;
  state.turn++;
  state.playedThisTurn = 0;
  if (!st(p, 'bulwark')) p.block = 0;
  if (st(p, 'venom')) { loseHp(state, p, st(p, 'venom'), `🐍 Venom deals ${st(p, 'venom')} to you.`); addStatus(p, 'venom', -1); }
  if (state.result) return;
  if (st(p, 'regen')) { heal(p, st(p, 'regen')); addStatus(p, 'regen', -1); }
  if (st(p, 'growth')) addStatus(p, 'might', st(p, 'growth'));
  if (st(p, 'generator')) addStatus(p, 'charge', st(p, 'generator'));
  if (st(p, 'meditation')) addStatus(p, 'ki', st(p, 'meditation'));
  if (st(p, 'chivalry')) addStatus(p, 'valor', st(p, 'chivalry'));
  p.energy = BASE_ENERGY + st(p, 'overclock');
  drawCards(state, BASE_DRAW + st(p, 'insight'));
  if (st(p, 'hive')) addCards(state, 'spark', st(p, 'hive'), 'hand');
}

function endPlayerTurn(state) {
  const p = state.player;
  // discard hand; ethereal cards exhaust
  for (const c of p.hand) (CARDS[c.id].ethereal ? p.exhaust : p.discard).push(c);
  p.hand = [];
  if (st(p, 'madness')) {
    const loss = Math.floor(st(p, 'madness') / 2);
    if (loss) loseHp(state, p, loss, `🌀 Madness gnaws at you for ${loss}.`);
    addStatus(p, 'madness', -1);
  }
  if (state.result) return;
  if (st(p, 'plating')) gainBlock(state, p, st(p, 'plating'), false);
  if (st(p, 'whispers')) {
    for (const e of living(state)) { addStatus(e, 'doom', st(p, 'whispers')); checkDoom(state, e); }
  }
  for (const k of ['weak', 'exposed', 'frail']) if (st(p, k)) addStatus(p, k, -1);
}

function chooseIntent(state, e) {
  const def = ENEMIES[e.id];
  if (def.opener && !e.openerDone) {
    e.openerDone = true;
    e.intent = def.opener;
    e.patternIdx = def.pattern.indexOf(def.opener); // continue after the opener (or from the start)
    return;
  }
  e.patternIdx = (e.patternIdx + 1) % def.pattern.length;
  e.intent = def.pattern[e.patternIdx];
}

export function scaledMove(state, e) {
  const move = ENEMIES[e.id].moves[e.intent];
  const sc = tierScaling(state.tier);
  return {
    ...move,
    dmg: move.dmg ? Math.round(move.dmg * sc.dmg) : 0,
    hits: move.hits || 1,
    block: move.block ? Math.round(move.block * sc.block) : 0,
    heal: move.heal ? Math.round(move.heal * sc.hp) : 0,
    self: move.self && Object.fromEntries(Object.entries(move.self).map(([k, v]) => [k, v + sc.buff])),
    allies: move.allies && Object.fromEntries(Object.entries(move.allies).map(([k, v]) => [k, v + sc.buff])),
  };
}

function enemyAct(state, e) {
  const p = state.player;
  if (!st(e, 'bulwark')) e.block = 0;
  if (st(e, 'venom')) { loseHp(state, e, st(e, 'venom'), `🐍 Venom deals ${st(e, 'venom')} to ${e.name}.`); addStatus(e, 'venom', -1); }
  if (!e.alive || state.result) return;
  if (st(e, 'regen')) { heal(e, st(e, 'regen')); addStatus(e, 'regen', -1); }
  if (st(e, 'growth')) addStatus(e, 'might', st(e, 'growth'));

  const m = scaledMove(state, e);
  const parts = [];
  if (m.block) { gainBlock(state, e, m.block, false); parts.push(`gains ${m.block} Block`); }
  if (m.dmg) {
    let total = 0;
    for (let h = 0; h < m.hits && !state.result && e.alive; h++) {
      total += dealDamage(state, e, p, attackDamage(m.dmg, e, p), true);
    }
    parts.push(`hits you for ${total}${m.hits > 1 ? ` (${m.hits} hits)` : ''}`);
  }
  if (m.heal) { heal(e, m.heal); parts.push(`heals ${m.heal}`); }
  if (m.self) for (const [k, v] of Object.entries(m.self)) addStatus(e, k, v);
  if (m.allies) for (const a of living(state)) for (const [k, v] of Object.entries(m.allies)) addStatus(a, k, v);
  if (m.player) for (const [k, v] of Object.entries(m.player)) addStatus(p, k, v);
  if (m.addCard) addCards(state, m.addCard.id, m.addCard.count, m.addCard.to);
  if (m.self || m.allies) parts.push('grows stronger');
  if (m.player) parts.push(`afflicts you with ${Object.entries(m.player).map(([k, v]) => `${v} ${STATUSES[k].name}`).join(', ')}`);
  if (m.addCard) parts.push(`shuffles ${m.addCard.count}× ${CARDS[m.addCard.id].name} into your deck`);
  log(state, `${e.name} uses **${m.name}**${parts.length ? ': ' + parts.join(', ') : ''}.`);

  if (!e.alive || state.result) return;
  if (st(e, 'plating')) gainBlock(state, e, st(e, 'plating'), false);
  for (const k of ['weak', 'exposed', 'frail']) if (st(e, k)) addStatus(e, k, -1);
}

export function endTurn(state) {
  if (state.result) return { ok: false, error: 'The battle is over.' };
  state.log = [];
  endPlayerTurn(state);
  for (const e of state.enemies) {
    if (state.result) break;
    if (!e.alive) continue;
    enemyAct(state, e);
    if (e.alive) chooseIntent(state, e);
  }
  if (!state.result) startPlayerTurn(state);
  return { ok: true };
}

/** What an enemy is about to do, with current modifiers applied. */
export function describeIntent(state, e) {
  const m = scaledMove(state, e);
  const bits = [];
  if (m.dmg) {
    const d = attackDamage(m.dmg, e, state.player);
    bits.push(`⚔️ ${d}${m.hits > 1 ? `×${m.hits}` : ''}`);
  }
  if (m.block) bits.push(`🛡️ ${m.block}`);
  if (m.self || m.allies || m.heal) bits.push('✨ buff');
  if (m.player || m.addCard) bits.push('☠️ debuff');
  return `${m.name} (${bits.join(' ') || '…'})`;
}
