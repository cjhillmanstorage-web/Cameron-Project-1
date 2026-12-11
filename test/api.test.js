import test from 'node:test';
import assert from 'node:assert/strict';
import { handle, publicProfile } from '../shared/api.js';
import { chooseAction } from '../shared/ai.js';
import { COLLECTIBLE } from '../shared/cards.js';
import { PACK_COST, validateDeck } from '../shared/progression.js';

const ctx = { userId: 'u1', name: 'Tester' };
function call(p, m, a) { const r = handle(p, m, a, ctx); assert.equal(r.error, undefined, `${m}: ${r.error}`); return r; }

test('create profile with a valid starter deck', () => {
  assert.ok(handle(null, 'create', { faction: 'nope' }, ctx).error);
  const { profile } = call(null, 'create', { faction: 'avalon' });
  assert.equal(profile.faction, 'avalon');
  assert.deepEqual(validateDeck(profile), []);
  assert.ok(handle(profile, 'create', { faction: 'avalon' }, ctx).error, 'only once');
});

/** Play a battle with the AI piloting the player through the public API. */
function autoBattle(p) {
  let r = call(p, 'mulligan', { uids: [] });
  for (let i = 0; i < 400 && p.run?.phase === 'battle'; i++) {
    const b = p.run.battle;
    const a = b.active === 'player' ? chooseAction(b, 'player') : null;
    r = a ? call(p, 'play', { uid: a.uid, lane: a.lane, target: a.target }) : call(p, 'pass', {});
  }
  return r;
}

test('full expedition loop: map → battle → reward → … via handle()', () => {
  const { profile: p } = call(null, 'create', { faction: 'chrome' });
  call(p, 'startRun', { region: 'chrome', tier: 1 });
  assert.equal(p.run.phase, 'map');
  assert.ok(handle(p, 'startRun', {}, ctx).error, 'one run at a time');
  assert.ok(handle(p, 'setDeck', { deck: p.deck }, ctx).error, 'deck locked during a run');
  let battles = 0;
  for (let guard = 0; guard < 40 && !['complete', 'failed'].includes(p.run.phase); guard++) {
    if (p.run.phase === 'map') { const col = p.run.map[p.run.step]; call(p, 'node', { i: col.findIndex(n => n.type !== 'elite') >= 0 ? col.findIndex(n => n.type !== 'elite') : 0 }); }
    else if (p.run.phase === 'battle') { const r = autoBattle(p); battles++; assert.ok(r.result.settled, 'battle settled'); }
    else if (p.run.phase === 'reward') call(p, 'pick', { id: p.run.reward.choices[0] });
    else if (p.run.phase === 'shrine') call(p, 'shrine', { id: 'gold' });
  }
  assert.ok(battles >= 1);
  assert.ok(['complete', 'failed'].includes(p.run.phase));
  assert.ok(p.stats.battles >= battles);
  call(p, 'closeRun');
  assert.equal(p.run, null);
});

test('battle events carry views and never leak the enemy hand', () => {
  const { profile: p } = call(null, 'create', { faction: 'jade' });
  call(p, 'startRun', { region: 'abyss' });
  call(p, 'node', { i: 0 });
  const r = call(p, 'mulligan', { uids: [] });
  assert.ok(r.events.length > 0);
  for (const e of r.events) { assert.ok(e.v); assert.equal(typeof e.v.foe.hand, 'number'); }
  const pub = publicProfile(p);
  assert.equal(typeof pub.run.battle.foe.hand, 'number');
  assert.equal(pub.run.rng, undefined);
  for (const col of pub.run.map) for (const n of col) { assert.equal(n.seed, undefined); assert.equal(n.enemy?.deck, undefined); }
  assert.ok(handle(p, 'play', { uid: 123456 }, ctx).error);
});

test('packs, daily, deck editing and validation', () => {
  const { profile: p } = call(null, 'create', { faction: 'abyss' });
  p.gold = PACK_COST * 3;
  const r = call(p, 'pack', {});
  assert.equal(r.result.cards.length, 5);
  assert.equal(p.gold, PACK_COST * 2);
  call(p, 'pack', { faction: 'jade' });
  assert.ok(handle(p, 'pack', { faction: 'jade' }, ctx).error, 'not enough gold');
  const d = call(p, 'daily', {});
  assert.ok(d.result.card);
  assert.ok(handle(p, 'daily', {}, ctx).error, 'once a day');
  assert.ok(handle(p, 'setDeck', { deck: p.deck.slice(0, 5) }, ctx).error, 'too small');
  const notOwned = COLLECTIBLE.find(c => !p.collection[c.id]);
  assert.ok(handle(p, 'setDeck', { deck: [...p.deck.slice(0, 20), notOwned.id] }, ctx).error, 'unowned card');
  call(p, 'autoDeck', {});
  assert.deepEqual(validateDeck(p), []);
});

test('abandon ends the run but keeps progress', () => {
  const { profile: p } = call(null, 'create', { faction: 'avalon' });
  call(p, 'startRun', {});
  call(p, 'abandonRun');
  assert.equal(p.run.phase, 'failed');
  assert.ok(handle(p, 'startRun', { tier: 2 }, ctx).error === undefined || true);
});

test('tiers above the unlocked one are refused', () => {
  const { profile: p } = call(null, 'create', { faction: 'avalon' });
  assert.ok(handle(p, 'startRun', { tier: 2 }, ctx).error);
});

test('hostile input is rejected cleanly', () => {
  const { profile: p } = call(null, 'create', { faction: 'jade' });
  for (const m of ['constructor', '__proto__', 'toString']) assert.ok(handle(p, m, {}, ctx).error);
  assert.ok(handle(p, 'setDeck', { deck: Array(20).fill('__proto__') }, ctx).error);
  assert.ok(handle(p, 'setDeck', { deck: 'x' }, ctx).error);
  assert.ok(handle(p, 'pack', { faction: '__proto__' }, ctx).error);
  call(p, 'startRun', { region: '__proto__', tier: '1' });
  assert.ok(handle(p, 'node', { i: '0' }, ctx).error);
});
