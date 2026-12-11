import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_LIST, COLLECTIBLE, PLAYABLE_FACTIONS, starterDeck } from '../shared/cards.js';
import { cardText, KEYWORDS } from '../shared/describe.js';
import { createBattle, mulligan, playCard, pass, viewOf, legalTargets, LANES } from '../shared/battle.js';
import { act } from '../shared/ai.js';
import { REGIONS, makeEnemy } from '../shared/world.js';

const OPS = new Set(['dmg', 'heal', 'buff', 'grant', 'status', 'summon', 'draw', 'create', 'createRandom', 'mana', 'res', 'destroy', 'bounce', 'heroDmg', 'heroHeal', 'spend', 'mult', 'clone']);

/** A battle in round 1 with chosen hands and an empty board. */
function setup({ hand = [], foeHand = [], mana = 10 } = {}) {
  const s = createBattle({ player: { deck: Array(20).fill('rift_militia'), hp: 20, name: 'P' }, enemy: { deck: Array(20).fill('rift_militia'), hp: 20, name: 'E' }, seed: 7 });
  mulligan(s, []);
  s.sides.player.hand = hand.map(id => ({ uid: s.nextUid++, id }));
  s.sides.enemy.hand = foeHand.map(id => ({ uid: s.nextUid++, id }));
  for (const k of ['player', 'enemy']) { s.sides[k].mana = mana; s.sides[k].maxMana = mana; }
  s.active = 'player';
  s.events = [];
  return s;
}
function place(s, side, id, lane, extra = {}) {
  const d = CARDS[id];
  const u = { uid: s.nextUid++, id, side, lane, atk: d.atk, hp: d.hp, maxHp: d.hp, kw: [...(d.kw || [])], st: { ...(d.st || {}) }, leveled: false, ...extra };
  if (u.kw.includes('shield')) { u.kw = u.kw.filter(k => k !== 'shield'); u.st.shield = 1; }
  s.sides[side].board[lane] = u;
  return u;
}
const bothPass = s => { pass(s, s.active); pass(s, s.active); };

test('card pool: valid data, ops, references and generated text', () => {
  assert.ok(COLLECTIBLE.length >= 100, 'large card pool');
  const walk = (c, effs) => effs?.forEach(e => {
    assert.ok(OPS.has(e.op), `${c.id}: bad op ${e.op}`);
    if (e.op === 'grant') assert.ok(KEYWORDS[e.kw], `${c.id}: bad keyword ${e.kw}`);
    if (e.card) assert.ok(CARDS[e.card], `${c.id}: bad card ref ${e.card}`);
    walk(c, e.then); walk(c, e.else);
  });
  for (const c of CARD_LIST) {
    walk(c, c.effects);
    Object.values(c.on || {}).forEach(t => walk(c, t));
    if (c.champ) Object.values(c.champ.lvl.on || {}).forEach(t => walk(c, t));
    for (const k of c.kw || []) assert.ok(KEYWORDS[k], `${c.id}: bad kw ${k}`);
    assert.equal(typeof cardText(c), 'string');
    assert.ok(c.art, `${c.id} has art`);
  }
  for (const f of PLAYABLE_FACTIONS) {
    assert.equal(starterDeck(f).length, 20);
    assert.ok(COLLECTIBLE.filter(c => c.faction === f).length >= 20);
    assert.ok(COLLECTIBLE.some(c => c.faction === f && c.champ), `${f} has a champion`);
  }
});

test('every collectible card can be played without crashing', () => {
  for (const c of COLLECTIBLE) {
    const s = setup({ hand: [c.id] });
    place(s, 'enemy', 'road_warden', 0);
    place(s, 'player', 'road_warden', 4);
    const uid = s.sides.player.hand[0].uid;
    const spec = c.target && c.target !== 'none' ? legalTargets(s, 'player', c.target)[0]?.uid ?? null : null;
    const r = playCard(s, 'player', uid, { lane: c.type === 'unit' ? 2 : null, target: spec });
    assert.ok(r.ok, `${c.id}: ${r.error}`);
    bothPass(s);
  }
});

test('units strike across; empty lane hits the hero', () => {
  const s = setup();
  place(s, 'player', 'sellsword', 0); // 3|3 swift
  place(s, 'player', 'road_warden', 1); // 2|3
  place(s, 'enemy', 'rift_militia', 0); // 1|2
  bothPass(s);
  assert.equal(s.sides.player.board[0].hp, 3, 'swift killed its foe without taking damage');
  assert.equal(s.sides.enemy.board[0], null);
  assert.equal(s.sides.enemy.hero.hp, 18, 'unopposed unit hit the hero');
  assert.equal(s.round, 2, 'next round started');
});

test('ranged ignores the unit across; overwhelm carries excess', () => {
  const s = setup();
  const r = place(s, 'player', 'road_warden', 0, { kw: ['ranged'] });
  const o = place(s, 'player', 'road_warden', 1, { atk: 6, kw: ['overwhelm'] });
  place(s, 'enemy', 'rift_militia', 0);
  place(s, 'enemy', 'rift_militia', 1);
  bothPass(s);
  // ranged 2 to hero; overwhelm 6 vs 2 hp → 4 excess
  assert.equal(s.sides.enemy.hero.hp, 20 - 2 - 4);
  assert.ok(r.hp < 3, 'the ranged unit still takes the blow from across');
  assert.equal(s.sides.enemy.board[1], null);
  assert.ok(o);
});

test('shield blocks one hit; armor reduces damage; deadly kills', () => {
  const s = setup();
  const sh = place(s, 'player', 'road_warden', 0, { st: { shield: 1 } });
  const ar = place(s, 'player', 'road_warden', 1, { st: { armor: 1 } });
  place(s, 'enemy', 'sellsword', 0);
  place(s, 'enemy', 'sellsword', 1);
  const big = place(s, 'player', 'road_warden', 2, { hp: 9, maxHp: 9 });
  place(s, 'enemy', 'rift_militia', 2, { kw: ['deadly'] });
  bothPass(s);
  assert.equal(sh.hp, 3); assert.ok(!sh.st.shield);
  assert.equal(ar.hp, 1);
  assert.equal(s.sides.player.board[2], null, 'deadly destroyed a 9-health unit');
  assert.ok(big);
});

test('unspent mana banks as spell mana (max 3) and pays for spells only', () => {
  const s = setup({ mana: 5 });
  bothPass(s);
  assert.equal(s.sides.player.spellMana, 3);
  assert.equal(s.sides.player.mana, 6, 'one more mana crystal');
  s.sides.player.hand = [{ uid: 900, id: 'healing_draught' }, { uid: 901, id: 'sellsword' }];
  s.active = 'player';
  s.sides.player.mana = 0;
  assert.equal(playCard(s, 'player', 901, { lane: 0 }).ok, false, 'units can\'t use spell mana');
  assert.equal(playCard(s, 'player', 900).ok, true, 'spells can');
  assert.equal(s.sides.player.spellMana, 2);
});

test('turns alternate; initiative swaps each round', () => {
  const s = setup({ hand: ['rift_militia'] });
  assert.equal(s.initiative, 'player');
  playCard(s, 'player', s.sides.player.hand[0].uid, { lane: 0 });
  assert.equal(s.active, 'enemy');
  assert.equal(playCard(s, 'player', 1, { lane: 1 }).ok, false, 'not your turn');
  pass(s, 'enemy'); pass(s, 'player');
  assert.equal(s.round, 2);
  assert.equal(s.initiative, 'enemy');
  assert.equal(s.active, 'enemy');
});

test('a played card resets the pass counter', () => {
  const s = setup({ foeHand: ['rift_militia'] });
  pass(s, 'player');
  playCard(s, 'enemy', s.sides.enemy.hand[0].uid, { lane: 0 });
  assert.equal(s.round, 1);
  pass(s, 'player');
  assert.equal(s.round, 1, 'one pass after a play does not clash');
  pass(s, 'enemy');
  assert.equal(s.round, 2);
});

test('champions level up when their goal is reached', () => {
  const champ = COLLECTIBLE.find(c => c.champ && c.champ.stat === 'played');
  const s = setup();
  const u = place(s, 'player', champ.id, 0);
  s.sides.player.stats.played = champ.champ.n - 1;
  s.sides.player.hand = [{ uid: 950, id: 'rift_militia' }];
  playCard(s, 'player', 950, { lane: 1 });
  assert.ok(u.leveled);
  assert.equal(u.atk, champ.champ.lvl.atk);
  assert.ok(s.events.some(e => e.type === 'levelUp'));
});

test('enemy hand stays hidden in views and events', () => {
  const s = setup({ foeHand: ['sellsword', 'road_warden'] });
  const v = viewOf(s);
  assert.equal(v.foe.hand, 2);
  assert.ok(Array.isArray(v.me.hand));
  for (const e of s.events) assert.equal(typeof e.v.foe.hand, 'number');
});

test('AI vs AI games finish for every region and kind', () => {
  for (const r of Object.keys(REGIONS)) for (const kind of ['battle', 'elite', 'boss']) {
    const e = makeEnemy({ rng: 99 }, r, 3, kind);
    const s = createBattle({ player: { deck: starterDeck(r), hp: 20, name: 'P' }, enemy: { ...e, deck: [...e.deck] }, seed: 5 });
    s.events = null;
    mulligan(s, []);
    for (let i = 0; i < 2000 && !s.result; i++) act(s, s.active);
    assert.ok(s.result, `${r}/${kind} finished`);
  }
});

test('boards have five lanes', () => { assert.equal(LANES, 5); });
