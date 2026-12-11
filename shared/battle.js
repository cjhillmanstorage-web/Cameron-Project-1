// Lane battle engine.
//
// Five lanes; each side holds at most one unit per lane. A round: both sides
// gain a mana crystal and draw, then take turns playing one card at a time
// (the side with initiative goes first; initiative alternates each round).
// When both sides pass in a row, the CLASH resolves lane by lane: units strike
// the unit across, or the enemy hero if the lane is open. Unspent mana is
// banked as spell mana (max 3). Reduce the enemy hero to 0 to win.
//
// State is plain JSON. Every visible change emits an event carrying a view
// snapshot, which the client animates.
import { CARDS, COLLECTIBLE } from './cards.js';
import * as R from './rng.js';

export const LANES = 5;
export const HAND_MAX = 10;
export const MAX_MANA = 10;
export const MAX_SPELL_MANA = 3;
export const START_HAND = 4;
export const OTHER = { player: 'enemy', enemy: 'player' };

// ---------------------------------------------------------------- setup

function newSide(key, { deck, hp, name, power = null, unitBuff = null, portrait = null }, state) {
  return {
    key, name, portrait, power, unitBuff,
    hero: { isHero: true, side: key, hp, maxHp: hp },
    mana: 0, maxMana: 0, spellMana: 0, res: { charge: 0, ki: 0 },
    deck: R.shuffle(state, deck.map(id => ({ uid: state.nextUid++, id }))),
    hand: [], board: Array(LANES).fill(null), fatigue: 0,
    stats: { played: 0, chargeSpent: 0, buffs: 0, doomKills: 0, spells: 0 },
  };
}

export function createBattle({ player, enemy, seed = R.newSeed() }) {
  const state = { rng: seed, nextUid: 1, round: 0, phase: 'mulligan', result: null, initiative: 'player', active: 'player', passes: 0, events: [], sides: {} };
  state.sides.player = newSide('player', player, state);
  state.sides.enemy = newSide('enemy', enemy, state);
  for (let i = 0; i < START_HAND; i++) { drawCard(state, 'player', true); drawCard(state, 'enemy', true); }
  emit(state, 'start');
  return state;
}

export function mulligan(state, uids = []) {
  if (state.phase !== 'mulligan') return { ok: false, error: 'Not in the mulligan.' };
  const p = state.sides.player;
  const back = p.hand.filter(c => uids.includes(c.uid));
  p.hand = p.hand.filter(c => !uids.includes(c.uid));
  p.deck.push(...back);
  R.shuffle(state, p.deck);
  for (let i = 0; i < back.length; i++) drawCard(state, 'player', true);
  emit(state, 'mulligan', { replaced: back.length });
  startRound(state);
  return { ok: true };
}

// ---------------------------------------------------------------- events

function emit(state, type, data = {}) {
  if (!state.events) return;
  state.events.push({ type, ...data, v: viewOf(state) });
}

export function unitView(u) {
  return u && { uid: u.uid, id: u.id, atk: u.atk, hp: u.hp, maxHp: u.maxHp, kw: u.kw, st: u.st, leveled: !!u.leveled, side: u.side, lane: u.lane };
}
function sideView(s, mine) {
  return {
    name: s.name, portrait: s.portrait, hp: s.hero.hp, maxHp: s.hero.maxHp, mana: s.mana, maxMana: s.maxMana, spellMana: s.spellMana,
    res: { ...s.res }, deck: s.deck.length, hand: mine ? s.hand.map(c => ({ uid: c.uid, id: c.id })) : s.hand.length,
    board: s.board.map(unitView), stats: { ...s.stats }, power: s.power && { name: s.power.name, desc: s.power.desc },
  };
}
export function viewOf(state) {
  return {
    round: state.round, phase: state.phase, active: state.active, initiative: state.initiative, result: state.result, passes: state.passes,
    me: sideView(state.sides.player, true), foe: sideView(state.sides.enemy, false),
  };
}

// ---------------------------------------------------------------- helpers

const units = s => s.board.filter(Boolean);
const def = u => CARDS[u.id];
const has = (u, kw) => u.kw.includes(kw);

function drawCard(state, key, silent = false) {
  const s = state.sides[key];
  if (!s.deck.length) {
    s.fatigue++;
    s.hero.hp -= s.fatigue;
    emit(state, 'fatigue', { side: key, n: s.fatigue });
    checkEnd(state);
    return;
  }
  const c = s.deck.pop();
  if (s.hand.length >= HAND_MAX) { emit(state, 'burn', { side: key, id: c.id }); return; }
  s.hand.push(c);
  if (!silent) emit(state, 'draw', { side: key, uid: key === 'player' ? c.uid : null });
}

function makeUnit(state, key, id, lane) {
  const d = CARDS[id];
  const s = state.sides[key];
  const u = { uid: state.nextUid++, id, side: key, lane, atk: d.atk, hp: d.hp, maxHp: d.hp, kw: [...(d.kw || [])], st: { ...(d.st || {}) }, leveled: false };
  if (u.kw.includes('shield')) { u.kw = u.kw.filter(k => k !== 'shield'); u.st.shield = 1; }
  if (s.unitBuff) { u.atk += s.unitBuff.atk; u.hp += s.unitBuff.hp; u.maxHp += s.unitBuff.hp; }
  s.board[lane] = u;
  return u;
}

function triggersOf(u) {
  const d = def(u);
  return u.leveled ? { ...(d.on || {}), ...(d.champ.lvl.on || {}) } : (d.on || {});
}

export function legalTargets(state, key, spec) {
  const mine = units(state.sides[key]);
  const theirs = units(state.sides[OTHER[key]]).filter(u => !has(u, 'stealth'));
  if (spec === 'enemyUnit') return theirs;
  if (spec === 'allyUnit') return mine;
  if (spec === 'unit') return [...mine, ...theirs];
  return [];
}

function findUnit(state, uid) {
  for (const k of ['player', 'enemy']) for (const u of state.sides[k].board) if (u && u.uid === uid) return u;
  return null;
}

// ---------------------------------------------------------------- damage & death

function heroOf(state, key) { return state.sides[key].hero; }

/** Returns HP actually removed (for overwhelm). */
function dealDamage(state, src, srcKey, target, n) {
  if (n <= 0 || !target || state.result) return { dealt: 0, excess: 0 };
  if (target.isHero) {
    target.hp -= n;
    emit(state, 'heroHit', { side: target.side, n, from: src?.uid ?? null });
    if (src && has(src, 'drain')) healHero(state, srcKey, n);
    checkEnd(state);
    return { dealt: n, excess: 0 };
  }
  if (target.hp <= 0) return { dealt: 0, excess: n };
  if (target.st.shield) {
    delete target.st.shield;
    emit(state, 'shield', { uid: target.uid });
    return { dealt: 0, excess: 0 };
  }
  const amount = Math.max(0, n - (target.st.armor || 0));
  const before = target.hp;
  target.hp -= amount;
  emit(state, 'hit', { uid: target.uid, n: amount, from: src?.uid ?? null });
  if (amount > 0 && src && has(src, 'deadly')) target.hp = Math.min(target.hp, 0);
  if (amount > 0 && src && has(src, 'drain')) healHero(state, srcKey, amount);
  return { dealt: amount, excess: Math.max(0, amount - before) };
}

function healHero(state, key, n) {
  const h = heroOf(state, key);
  const v = Math.min(n, h.maxHp - h.hp);
  if (v > 0) { h.hp += v; emit(state, 'heroHeal', { side: key, n: v }); }
}

function resolveDeaths(state) {
  for (let guard = 0; guard < 50; guard++) {
    let dead = null;
    for (const k of [state.initiative, OTHER[state.initiative]]) {
      for (const u of state.sides[k].board) if (u && (u.hp <= 0 || (u.st.doom && u.st.doom >= u.hp))) { dead = u; break; }
      if (dead) break;
    }
    if (!dead) return;
    const s = state.sides[dead.side];
    s.board[dead.lane] = null;
    const byDoom = dead.hp > 0;
    if (byDoom) state.sides[OTHER[dead.side]].stats.doomKills++;
    emit(state, 'death', { uid: dead.uid, doom: byDoom });
    const lw = triggersOf(dead).lastWords;
    if (lw) runEffects(state, lw, { side: dead.side, self: dead, card: def(dead) });
    for (const ally of units(s)) { const t = triggersOf(ally).allyDeath; if (t) runEffects(state, t, { side: dead.side, self: ally, card: def(ally) }); }
    checkLevels(state);
  }
}

function checkLevels(state) {
  for (const k of ['player', 'enemy']) {
    const s = state.sides[k];
    for (const u of units(s)) {
      const d = def(u);
      if (!d.champ || u.leveled || s.stats[d.champ.stat] < d.champ.n) continue;
      const l = d.champ.lvl;
      u.leveled = true;
      u.atk += l.atk - d.atk;
      u.maxHp += l.hp - d.hp;
      u.hp += l.hp - d.hp;
      for (const kw of l.kw || []) if (!u.kw.includes(kw)) u.kw.push(kw);
      if (l.st?.armor) u.st.armor = Math.max(u.st.armor || 0, l.st.armor);
      emit(state, 'levelUp', { uid: u.uid });
    }
  }
}

function checkEnd(state) {
  if (state.result) return;
  const p = state.sides.player.hero.hp, e = state.sides.enemy.hero.hp;
  if (p <= 0 || e <= 0) {
    state.result = p <= 0 ? 'loss' : 'win';
    state.phase = 'over';
    emit(state, 'end', { result: state.result });
  }
}

// ---------------------------------------------------------------- effects

function value(state, n, key) {
  if (typeof n === 'number') return n;
  const s = state.sides[key];
  const have = s.res[n.per] || 0;
  if (n.consume) {
    s.res[n.per] = 0;
    if (n.per === 'charge') s.stats.chargeSpent += have;
  }
  return (n.base || 0) + have * n.k;
}

function targetsFor(state, to, ctx) {
  const me = state.sides[ctx.side], foe = state.sides[OTHER[ctx.side]];
  const alive = u => u && u.hp > 0;
  switch (to) {
    case 'target': return alive(ctx.target) && findUnit(state, ctx.target.uid) ? [ctx.target] : [];
    case 'self': return alive(ctx.self) && findUnit(state, ctx.self.uid) ? [ctx.self] : [];
    case 'adjacent': return ctx.self ? [me.board[ctx.self.lane - 1], me.board[ctx.self.lane + 1]].filter(alive) : [];
    case 'across': return ctx.self ? [foe.board[ctx.self.lane]].filter(alive) : [];
    case 'allAllies': return units(me).filter(alive);
    case 'allEnemies': return units(foe).filter(alive);
    case 'randomEnemy': { const l = units(foe).filter(u => alive(u) && !has(u, 'stealth')); return l.length ? [R.pick(state, l)] : []; }
    case 'randomAlly': { const l = units(me).filter(alive); return l.length ? [R.pick(state, l)] : []; }
    default: return [];
  }
}

function runEffects(state, effects, ctx) {
  for (const op of effects) {
    if (state.result) return;
    runOp(state, op, ctx);
  }
}

function emptyLanes(state, key) {
  return state.sides[key].board.map((u, i) => (u ? -1 : i)).filter(i => i >= 0);
}

function runOp(state, op, ctx) {
  const me = state.sides[ctx.side];
  switch (op.op) {
    case 'dmg': {
      const n = value(state, op.n, ctx.side);
      for (let t = 0; t < (op.times || 1); t++) {
        for (const u of targetsFor(state, op.to, ctx)) dealDamage(state, ctx.self, ctx.side, u, n);
        if (op.times > 1) resolveDeaths(state);
      }
      break;
    }
    case 'heal': for (const u of targetsFor(state, op.to, ctx)) { u.hp = Math.min(u.maxHp, u.hp + op.n); emit(state, 'heal', { uid: u.uid, n: op.n }); } break;
    case 'buff': {
      const a = value(state, op.atk, ctx.side), h = value(state, op.hp, ctx.side);
      const ts = targetsFor(state, op.to, ctx);
      for (const u of ts) {
        u.atk = Math.max(0, u.atk + a); u.hp += h; u.maxHp += h;
        emit(state, 'buff', { uid: u.uid, atk: a, hp: h });
      }
      if (ts.some(u => u.side === ctx.side)) me.stats.buffs++;
      break;
    }
    case 'grant':
      for (const u of targetsFor(state, op.to, ctx)) {
        if (op.kw === 'shield') u.st.shield = 1; else if (!u.kw.includes(op.kw)) u.kw.push(op.kw);
        emit(state, 'grant', { uid: u.uid, kw: op.kw });
      }
      break;
    case 'status':
      for (const u of targetsFor(state, op.to, ctx)) {
        u.st[op.s] = op.s === 'stun' ? 1 : (u.st[op.s] || 0) + op.n;
        emit(state, 'status', { uid: u.uid, s: op.s, n: op.n });
      }
      break;
    case 'mult':
      for (const u of targetsFor(state, op.to, ctx)) if (u.st[op.s]) { u.st[op.s] *= op.factor; emit(state, 'status', { uid: u.uid, s: op.s, n: u.st[op.s] }); }
      break;
    case 'summon': {
      const lanes = emptyLanes(state, ctx.side);
      R.shuffle(state, lanes);
      for (const lane of lanes.slice(0, op.count)) { const u = makeUnit(state, ctx.side, op.card, lane); emit(state, 'summon', { uid: u.uid, side: ctx.side, lane }); }
      break;
    }
    case 'clone': {
      const src = targetsFor(state, op.to, ctx)[0];
      const lanes = emptyLanes(state, ctx.side);
      if (!src || !lanes.length) break;
      const lane = R.pick(state, lanes);
      const u = { ...structuredClone(src), uid: state.nextUid++, lane, side: ctx.side, leveled: src.leveled };
      me.board[lane] = u;
      emit(state, 'summon', { uid: u.uid, side: ctx.side, lane });
      break;
    }
    case 'draw': for (let i = 0; i < op.n; i++) drawCard(state, ctx.side); break;
    case 'create':
      for (let i = 0; i < op.count; i++) if (me.hand.length < HAND_MAX) { const c = { uid: state.nextUid++, id: op.card }; me.hand.push(c); emit(state, 'create', { side: ctx.side, uid: ctx.side === 'player' ? c.uid : null, id: ctx.side === 'player' ? c.id : null }); }
      break;
    case 'createRandom': {
      const pool = COLLECTIBLE.filter(c => (!op.filter.faction || c.faction === op.filter.faction) && (!op.filter.type || c.type === op.filter.type) && c.rarity !== 'legendary');
      for (let i = 0; i < op.count; i++) if (me.hand.length < HAND_MAX) { const c = { uid: state.nextUid++, id: R.pick(state, pool).id }; me.hand.push(c); emit(state, 'create', { side: ctx.side, uid: ctx.side === 'player' ? c.uid : null, id: ctx.side === 'player' ? c.id : null }); }
      break;
    }
    case 'mana': me.mana += op.n; emit(state, 'mana', { side: ctx.side, n: op.n }); break;
    case 'res': me.res[op.res] += op.n; emit(state, 'res', { side: ctx.side, res: op.res, n: op.n }); break;
    case 'destroy': for (const u of targetsFor(state, op.to, ctx)) { u.hp = 0; emit(state, 'destroy', { uid: u.uid }); } break;
    case 'bounce':
      for (const u of targetsFor(state, op.to, ctx)) {
        const owner = state.sides[u.side];
        owner.board[u.lane] = null;
        emit(state, 'bounce', { uid: u.uid });
        if (CARDS[u.id].rarity !== 'token' && owner.hand.length < HAND_MAX) owner.hand.push({ uid: state.nextUid++, id: u.id });
      }
      break;
    case 'heroDmg': {
      const n = value(state, op.n, ctx.side);
      dealDamage(state, null, ctx.side, heroOf(state, op.side === 'self' ? ctx.side : OTHER[ctx.side]), n);
      break;
    }
    case 'heroHeal': healHero(state, ctx.side, op.n); break;
    case 'spend':
      if (me.res[op.res] >= op.n) {
        me.res[op.res] -= op.n;
        if (op.res === 'charge') me.stats.chargeSpent += op.n;
        runEffects(state, op.then, ctx);
      } else if (op.else) runEffects(state, op.else, ctx);
      break;
    default: throw new Error(`Unknown op ${op.op}`);
  }
}

// ---------------------------------------------------------------- playing cards

export function affordable(state, key, card) {
  const s = state.sides[key], d = CARDS[card.id];
  return d.type === 'spell' ? s.mana + s.spellMana >= d.cost : s.mana >= d.cost;
}

/** Can this card be played at all right now (some lane / target exists)? */
export function playable(state, key, card) {
  if (state.phase !== 'action' || state.active !== key || !affordable(state, key, card)) return false;
  const d = CARDS[card.id];
  if (d.type === 'unit') return emptyLanes(state, key).length > 0;
  if (d.target && d.target !== 'none') return legalTargets(state, key, d.target).length > 0;
  return true;
}

export function playCard(state, key, uid, { lane = null, target = null } = {}) {
  if (state.phase !== 'action') return { ok: false, error: 'You can\'t play cards right now.' };
  if (state.active !== key) return { ok: false, error: 'It\'s not your turn.' };
  const s = state.sides[key];
  const idx = s.hand.findIndex(c => c.uid === uid);
  if (idx < 0) return { ok: false, error: 'That card isn\'t in your hand.' };
  const card = s.hand[idx], d = CARDS[card.id];
  if (!affordable(state, key, card)) return { ok: false, error: 'Not enough mana.' };
  const needs = d.target && d.target !== 'none';
  const legal = needs ? legalTargets(state, key, d.target) : [];
  let t = null;
  if (needs) {
    t = legal.find(u => u.uid === target) || null;
    if (d.type === 'spell' && !t) return { ok: false, error: legal.length ? 'Choose a target.' : 'There is no legal target.' };
    if (d.type === 'unit' && legal.length && !t) return { ok: false, error: 'Choose a target for the Deploy effect.' };
  }
  if (d.type === 'unit') {
    if (lane === null || lane < 0 || lane >= LANES || s.board[lane]) return { ok: false, error: 'Choose an empty lane.' };
  }

  // pay
  if (d.type === 'spell') { const fromBank = Math.min(s.spellMana, d.cost); s.spellMana -= fromBank; s.mana -= d.cost - fromBank; }
  else s.mana -= d.cost;
  s.hand.splice(idx, 1);
  s.stats.played++;
  state.passes = 0;

  if (d.type === 'unit') {
    const u = makeUnit(state, key, card.id, lane);
    emit(state, 'play', { side: key, id: card.id, uid: u.uid, lane });
    if (d.effects) runEffects(state, d.effects, { side: key, self: u, target: t, card: d });
  } else {
    emit(state, 'cast', { side: key, id: card.id, target: t?.uid ?? null });
    s.stats.spells++;
    runEffects(state, d.effects, { side: key, self: null, target: t, card: d });
    for (const u of units(s)) { const tr = triggersOf(u).spell; if (tr) runEffects(state, tr, { side: key, self: u, card: def(u) }); }
  }
  resolveDeaths(state);
  checkLevels(state);
  checkEnd(state);
  if (!state.result) state.active = OTHER[key];
  return { ok: true };
}

export function pass(state, key) {
  if (state.phase !== 'action') return { ok: false, error: 'You can\'t pass right now.' };
  if (state.active !== key) return { ok: false, error: 'It\'s not your turn.' };
  state.passes++;
  emit(state, 'pass', { side: key });
  if (state.passes >= 2) { clash(state); if (!state.result) { endRound(state); } }
  else state.active = OTHER[key];
  return { ok: true };
}

// ---------------------------------------------------------------- rounds & clash

function startRound(state) {
  state.round++;
  state.phase = 'action';
  state.passes = 0;
  for (const k of ['player', 'enemy']) {
    const s = state.sides[k];
    s.maxMana = Math.min(MAX_MANA, s.maxMana + 1);
    s.mana = s.maxMana;
  }
  emit(state, 'round', { round: state.round, initiative: state.initiative });
  for (const k of [state.initiative, OTHER[state.initiative]]) drawCard(state, k);
  for (const k of [state.initiative, OTHER[state.initiative]]) {
    const s = state.sides[k];
    if (s.power?.roundStart && state.round % (s.power.every || 1) === 0) runEffects(state, s.power.roundStart, { side: k, self: null, card: { type: 'power' } });
    for (const u of units(s)) { const t = triggersOf(u).roundStart; if (t) runEffects(state, t, { side: k, self: u, card: def(u) }); }
    resolveDeaths(state);
    checkLevels(state);
  }
  checkEnd(state);
  state.active = state.initiative;
}

function striker(u, phase) {
  if (!u || u.hp <= 0 || u.st.stun || u.atk <= 0) return false;
  const fast = has(u, 'swift') || has(u, 'doublestrike');
  return phase === 0 ? fast : (!has(u, 'swift') || has(u, 'doublestrike'));
}

export function clash(state) {
  state.phase = 'clash';
  emit(state, 'clash');
  for (let lane = 0; lane < LANES && !state.result; lane++) {
    const P = state.sides.player.board[lane], E = state.sides.enemy.board[lane];
    if (!P && !E) continue;
    emit(state, 'lane', { lane });
    for (let phase = 0; phase < 2 && !state.result; phase++) {
      const strikes = [];
      for (const [u, foe] of [[P, E], [E, P]]) {
        if (!striker(u, phase) || !state.sides[u.side].board[lane] || state.sides[u.side].board[lane].uid !== u.uid) continue;
        const across = foe && foe.hp > 0 && state.sides[foe.side].board[lane]?.uid === foe.uid ? foe : null;
        strikes.push({ u, target: has(u, 'ranged') || !across ? heroOf(state, OTHER[u.side]) : across, atk: u.atk });
      }
      for (const s of strikes) {
        emit(state, 'strike', { uid: s.u.uid, target: s.target.isHero ? null : s.target.uid, hero: s.target.isHero ? s.target.side : null });
        const r = dealDamage(state, s.u, s.u.side, s.target, s.atk);
        if (r.excess > 0 && has(s.u, 'overwhelm')) dealDamage(state, s.u, s.u.side, heroOf(state, OTHER[s.u.side]), r.excess);
        const tr = triggersOf(s.u).strike;
        if (tr && !state.result) runEffects(state, tr, { side: s.u.side, self: s.u, card: def(s.u) });
      }
      resolveDeaths(state);
    }
  }
  for (const k of ['player', 'enemy']) for (const u of units(state.sides[k])) delete u.st.stun;
  checkEnd(state);
}

function endRound(state) {
  for (const k of [state.initiative, OTHER[state.initiative]]) {
    const s = state.sides[k];
    if (s.power?.roundEnd && state.round % (s.power.every || 1) === 0) runEffects(state, s.power.roundEnd, { side: k, self: null, card: { type: 'power' } });
    for (const u of units(s)) { const t = triggersOf(u).roundEnd; if (t && u.hp > 0) runEffects(state, t, { side: k, self: u, card: def(u) }); }
    resolveDeaths(state);
    checkLevels(state);
  }
  if (state.result) return;
  for (const k of ['player', 'enemy']) {
    const s = state.sides[k];
    for (const u of units(s)) if (has(u, 'regen') && u.hp < u.maxHp) { u.hp = u.maxHp; emit(state, 'heal', { uid: u.uid, n: 0 }); }
    s.spellMana = Math.min(MAX_SPELL_MANA, s.spellMana + s.mana);
    s.mana = 0;
  }
  state.initiative = OTHER[state.initiative];
  emit(state, 'roundEnd');
  startRound(state);
}

export function concede(state) {
  if (state.result) return { ok: false, error: 'The battle is over.' };
  state.sides.player.hero.hp = 0;
  checkEnd(state);
  return { ok: true };
}
