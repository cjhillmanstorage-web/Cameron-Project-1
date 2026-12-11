import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_LIST, COLLECTIBLE, PLAYABLE_FACTIONS, starterDeck } from '../src/data/cards.js';
import { ENEMIES, REGIONS } from '../src/data/enemies.js';
import { STATUSES } from '../src/data/statuses.js';
import { cardText } from '../src/engine/describe.js';
import { createCombat, playCard, endTurn, attackDamage } from '../src/engine/combat.js';
import { autoPlayCombat } from '../src/engine/ai.js';
import {
  newProfile, grantCard, validateDeck, addToDeck, removeFromDeck, autoBuildDeck, openPack, claimDaily, levelOf, PACK_COST,
} from '../src/engine/progression.js';
import { startExpedition, settleCombat, campChoice, abandon } from '../src/engine/expedition.js';

// Build a combat with a fixed hand for precise tests.
function setup({ hand = [], enemies = ['hill_troll'], deck = ['defend', 'defend', 'defend', 'defend', 'defend'], hp = 70 } = {}) {
  const s = createCombat({ deck, hp, maxHp: 70, enemies, seed: 1 });
  s.player.hand = hand.map(id => ({ uid: s.nextUid++, id }));
  s.player.energy = 3;
  s.log = [];
  return s;
}

test('card pool: every card has valid ops, statuses and generated text', () => {
  const OPS = new Set(['dmg', 'block', 'draw', 'energy', 'heal', 'lose_hp', 'apply', 'add_card', 'spend', 'if', 'multiply']);
  const walk = (c, effs) => effs?.forEach(e => {
    assert.ok(OPS.has(e.op), `${c.id}: bad op ${e.op}`);
    if (e.status) assert.ok(STATUSES[e.status], `${c.id}: bad status ${e.status}`);
    if (e.card) assert.ok(CARDS[e.card], `${c.id}: bad card ref ${e.card}`);
    walk(c, e.then); walk(c, e.else); walk(c, e.onKill);
  });
  const ids = new Set();
  for (const c of CARD_LIST) {
    assert.ok(!ids.has(c.id), `duplicate id ${c.id}`); ids.add(c.id);
    walk(c, c.effects);
    assert.ok(cardText(c).length > 0, `${c.id} has no text`);
    assert.ok(!/undefined|NaN/.test(cardText(c)), `${c.id} text: ${cardText(c)}`);
  }
  assert.ok(COLLECTIBLE.length >= 120, 'large card pool');
  for (const f of PLAYABLE_FACTIONS) assert.equal(COLLECTIBLE.filter(c => c.faction === f).length, 30);
});

test('enemies: every pattern/opener refers to a real move, regions refer to real enemies', () => {
  for (const [id, e] of Object.entries(ENEMIES)) {
    for (const k of e.pattern) assert.ok(e.moves[k], `${id}: ${k}`);
    if (e.opener) assert.ok(e.moves[e.opener], `${id}: opener`);
    for (const m of Object.values(e.moves)) {
      for (const k of Object.keys({ ...m.self, ...m.player, ...m.allies })) assert.ok(STATUSES[k], `${id}: ${k}`);
      if (m.addCard) assert.ok(CARDS[m.addCard.id]);
    }
  }
  for (const r of Object.values(REGIONS)) for (const kind of ['normal', 'elite', 'boss']) for (const enc of r[kind]) for (const id of enc) assert.ok(ENEMIES[id], id);
});

test('damage math: might, weak, exposed', () => {
  assert.equal(attackDamage(6, { statuses: { might: 2 } }, { statuses: {} }), 8);
  assert.equal(attackDamage(8, { statuses: { weak: 1 } }, { statuses: {} }), 6);
  assert.equal(attackDamage(10, { statuses: {} }, { statuses: { exposed: 1 } }), 15);
});

test('block absorbs damage; strike damages enemy', () => {
  const s = setup({ hand: ['strike'] });
  const e = s.enemies[0];
  e.block = 4;
  const hp = e.hp;
  playCard(s, 0, 0);
  assert.equal(e.block, 0);
  assert.equal(e.hp, hp - 2);
  assert.equal(s.player.energy, 2);
});

test('doom kills when it reaches current HP', () => {
  const s = setup({ hand: ['hex', 'sanity_break'] });
  const e = s.enemies[0];
  e.hp = 15;
  playCard(s, 0, 0); // 8 doom
  assert.ok(e.alive);
  playCard(s, 0, 0); // double -> 16 >= 15
  assert.equal(e.alive, false);
  assert.equal(s.result, 'win');
});

test('spend: iaido uses Ki when available', () => {
  const s = setup({ hand: ['iaido', 'iaido'] });
  const e = s.enemies[0];
  const hp = e.hp;
  playCard(s, 0, 0);
  assert.equal(e.hp, hp - 5);
  s.player.statuses.ki = 3;
  playCard(s, 0, 0);
  assert.equal(e.hp, hp - 20);
  assert.equal(s.player.statuses.ki, undefined);
});

test('spend-all bonus: capacitor burst consumes charge', () => {
  const s = setup({ hand: ['capacitor_burst'] });
  s.player.statuses.charge = 3;
  const hp = s.enemies[0].hp;
  playCard(s, 0, 0);
  assert.equal(s.enemies[0].hp, hp - 13);
  assert.equal(s.player.statuses.charge, undefined);
});

test('X cost spends all energy', () => {
  const s = setup({ hand: ['chain_lightning'], enemies: ['wisp', 'wisp'] });
  s.enemies.forEach(e => { e.hp = 100; e.maxHp = 100; });
  playCard(s, 0, 0);
  assert.equal(s.player.energy, 0);
  for (const e of s.enemies) assert.equal(e.hp, 85);
});

test('stealth doubles and valor adds to the next attack only', () => {
  const s = setup({ hand: ['tengu_ambush', 'strike', 'strike'] });
  const e = s.enemies[0];
  e.hp = e.maxHp = 200;
  playCard(s, 0, 0);
  assert.equal(e.hp, 200 - 14);
  s.player.statuses.valor = 4;
  playCard(s, 0, 0);
  assert.equal(e.hp, 200 - 14 - 10);
  playCard(s, 0, 0);
  assert.equal(e.hp, 200 - 14 - 10 - 6);
});

test('echo plays the next attack twice', () => {
  const s = setup({ hand: ['shadow_clone', 'strike'] });
  const e = s.enemies[0];
  e.hp = e.maxHp = 200;
  playCard(s, 0, 0);
  const idx = s.player.hand.findIndex(c => c.id === 'strike');
  playCard(s, idx, 0);
  assert.equal(e.hp, 188);
});

test('thorns and ward', () => {
  const s = setup({ hand: ['strike'], enemies: ['hill_troll'] });
  s.enemies[0].statuses.thorns = 3;
  playCard(s, 0, 0);
  assert.equal(s.player.hp, 67);
  s.player.statuses.ward = 1;
  s.enemies[0].intent = 'club';
  endTurn(s);
  assert.equal(s.player.hp, 67, 'ward absorbed the club');
});

test('enemy turn: intents cycle and venom ticks', () => {
  const s = setup({ enemies: ['gutter_drone'] });
  const e = s.enemies[0];
  e.statuses.venom = 3;
  const hp = e.hp;
  const firstIntent = e.intent;
  endTurn(s);
  assert.equal(e.hp, hp - 3 + 0);
  assert.equal(e.statuses.venom, 2);
  assert.notEqual(e.intent, firstIntent);
});

test('boss opener is not repeated immediately', () => {
  const s = setup({ enemies: ['orochi'] });
  assert.equal(s.enemies[0].intent, 'venom');
  s.player.hp = 999; s.player.maxHp = 999;
  endTurn(s);
  assert.equal(s.enemies[0].intent, 'heads');
});

test('powers: generator, plating, whispers', () => {
  const s = setup({ hand: ['reactor_core', 'ablative_armor', 'forbidden_tome'] });
  s.player.energy = 5;
  playCard(s, 0, 0); playCard(s, 0, 0); playCard(s, 0, 0);
  s.player.hp = 999; s.player.maxHp = 999;
  endTurn(s);
  assert.equal(s.player.statuses.charge, 1);
  assert.ok(s.enemies[0].statuses.doom >= 2);
});

test('combat state survives a JSON round trip', () => {
  const s = createCombat({ deck: starterDeck('jade'), hp: 70, maxHp: 70, enemies: ['ronin'], seed: 42 });
  const copy = JSON.parse(JSON.stringify(s));
  autoPlayCombat(s);
  autoPlayCombat(copy);
  assert.deepEqual(copy, s, 'deterministic from serialized state');
});

test('autopilot can win an easy fight with every starter deck', () => {
  for (const f of PLAYABLE_FACTIONS) {
    let wins = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = createCombat({ deck: starterDeck(f), hp: 75, maxHp: 75, enemies: ['gutter_drone'], seed });
      if (autoPlayCombat(s) === 'win') wins++;
    }
    assert.ok(wins >= 9, `${f} won ${wins}/10`);
  }
});

test('collection: copy caps convert to gold', () => {
  const p = newProfile('u', 'U', 'chrome');
  const before = p.gold;
  assert.equal(grantCard(p, 'excalibur').isNew, true);
  const dupe = grantCard(p, 'excalibur');
  assert.equal(dupe.isNew, false);
  assert.equal(p.collection.excalibur, 1);
  assert.ok(p.gold > before);
});

test('deck rules', () => {
  const p = newProfile('u', 'U', 'avalon');
  assert.deepEqual(validateDeck(p), []);
  assert.equal(addToDeck(p, 'excalibur').ok, false, 'not owned');
  grantCard(p, 'excalibur');
  assert.equal(addToDeck(p, 'excalibur', 3).added, 1);
  assert.equal(removeFromDeck(p, 'strike', 5).removed, 5);
  assert.ok(validateDeck(p).length > 0, 'too small now');
  assert.equal(addToDeck(p, 'spark').ok, false, 'tokens not allowed');
});

test('auto-build produces a legal deck', () => {
  const p = newProfile('u', 'U', 'abyss');
  p.gold = PACK_COST * 10;
  for (let i = 0; i < 10; i++) assert.ok(openPack(p).ok);
  autoBuildDeck(p);
  assert.deepEqual(validateDeck(p), []);
  assert.equal(p.deck.length, 20);
});

test('daily can be claimed once per day', () => {
  const p = newProfile('u', 'U', 'jade');
  const d = new Date('2026-12-11T10:00:00Z');
  assert.ok(claimDaily(p, d).ok);
  assert.equal(claimDaily(p, d).ok, false);
  assert.ok(claimDaily(p, new Date('2026-12-12T10:00:00Z')).ok);
});

test('levels', () => {
  assert.equal(levelOf(0), 1);
  assert.equal(levelOf(50), 2);
  assert.equal(levelOf(199), 2);
  assert.equal(levelOf(200), 3);
});

test('expedition: win a battle, camp, abandon', () => {
  const p = newProfile('u', 'U', 'chrome');
  assert.equal(startExpedition(p, { tier: 2 }).ok, false, 'tier locked');
  assert.ok(startExpedition(p, { tier: 1, region: 'chrome' }).ok);
  assert.equal(startExpedition(p).ok, false, 'one at a time');
  const run = p.run;
  for (const e of run.combat.enemies) { e.hp = 1; }
  const s = run.combat;
  s.player.hand = [{ uid: 999, id: 'smart_rounds' }]; s.player.energy = 1;
  s.enemies.forEach(e => { e.hp = 0; e.alive = false; });
  s.result = 'win';
  const gold = p.gold;
  const r = settleCombat(p);
  assert.equal(r.type, 'victory');
  assert.ok(p.gold > gold);
  assert.equal(run.phase, 'camp');
  assert.ok(campChoice(p, 'rest').ok);
  assert.equal(run.stage, 1);
  assert.equal(run.phase, 'combat');
  assert.ok(abandon(p).ok);
  assert.equal(run.phase, 'defeat');
});

test('beating the boss at your highest tier unlocks the next', () => {
  const p = newProfile('u', 'U', 'jade');
  startExpedition(p, { tier: 1 });
  const run = p.run;
  run.stage = 4;
  run.combat.result = 'win';
  const r = settleCombat(p);
  assert.equal(r.type, 'complete');
  assert.equal(p.maxTier, 2);
  assert.equal(r.rewards.drops.length, 3);
});
