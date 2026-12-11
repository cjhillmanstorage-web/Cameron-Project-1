// Drives the real Discord handlers with fake interactions, and checks every
// payload against Discord's limits.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../src/store.js';
import { handleCommand, handleComponent, handleAutocomplete } from '../src/bot/handlers.js';
import { commands } from '../src/bot/commands.js';
import { chooseAction } from '../src/engine/ai.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-'));
const store = new Store(path.join(tmp, 'db.json'));
const alice = { id: '1001', username: 'alice', globalName: 'Alice', displayAvatarURL: () => 'https://example.invalid/a.png' };
const bob = { id: '1002', username: 'bob', globalName: 'Bob', displayAvatarURL: () => 'https://example.invalid/b.png' };

function checkPayload(p) {
  if (typeof p === 'string') return;
  const embeds = (p.embeds || []).map(e => (e.toJSON ? e.toJSON() : e));
  assert.ok(embeds.length <= 10);
  let total = 0;
  for (const e of embeds) {
    assert.ok(!e.title || e.title.length <= 256, `title too long: ${e.title}`);
    assert.ok(!e.description || e.description.length <= 4096, 'description too long');
    assert.ok(!e.fields || e.fields.length <= 25);
    for (const f of e.fields || []) {
      assert.ok(f.name.length <= 256 && f.name.length > 0, 'field name');
      assert.ok(f.value.length <= 1024 && f.value.length > 0, `field value (${f.name}) ${f.value.length}`);
    }
    total += (e.title || '').length + (e.description || '').length + (e.footer?.text || '').length
      + (e.fields || []).reduce((s, f) => s + f.name.length + f.value.length, 0);
  }
  assert.ok(total <= 6000, `embed total ${total}`);
  const rows = (p.components || []).map(r => (r.toJSON ? r.toJSON() : r));
  assert.ok(rows.length <= 5, 'max 5 rows');
  const ids = new Set();
  for (const r of rows) {
    assert.ok(r.components.length >= 1 && r.components.length <= 5);
    for (const c of r.components) {
      if (c.custom_id) { assert.ok(c.custom_id.length <= 100); assert.ok(!ids.has(c.custom_id), `dup id ${c.custom_id}`); ids.add(c.custom_id); }
      if (c.label) assert.ok(c.label.length <= 80);
      if (c.options) assert.ok(c.options.length <= 25);
    }
  }
}

function fakeCommand(user, commandName, opts = {}, sub = null) {
  const out = [];
  const i = {
    user, commandName, out,
    options: {
      getString: k => opts[k] ?? null, getInteger: k => opts[k] ?? null, getBoolean: k => opts[k] ?? null,
      getUser: k => opts[k] ?? null, getSubcommand: () => sub, getFocused: () => opts.focused ?? '',
    },
    reply: async p => { checkPayload(p); out.push(p); i.replied = true; },
    respond: async choices => { assert.ok(choices.length <= 25); for (const c of choices) assert.ok(c.name.length <= 100); out.push(choices); },
    followUp: async p => { checkPayload(p); out.push(p); },
  };
  return i;
}
function fakeComponent(user, customId, values) {
  const out = [];
  const i = {
    user, customId, values, out, kind: null,
    update: async p => { checkPayload(p); out.push(p); i.kind = 'update'; },
    reply: async p => { checkPayload(p); out.push(p); i.kind = 'reply'; },
    followUp: async p => { checkPayload(p); out.push(p); },
  };
  return i;
}
const last = i => i.out[i.out.length - 1];
const text = p => JSON.stringify((p.embeds || []).map(e => (e.toJSON ? e.toJSON() : e))) + (p.content || '');

test('commands definition is valid JSON for the API', () => {
  assert.ok(commands.length >= 9);
  for (const c of commands) assert.ok(c.name && c.description.length <= 100);
});

test('new player flow: help, start, profile, deck, collection, card, pack, daily', async () => {
  let i = fakeCommand(alice, 'profile');
  await handleCommand(i, store);
  assert.match(last(i).content, /start/);

  for (const topic of ['start', 'combat', 'factions', 'keywords', 'progression']) {
    i = fakeCommand(alice, 'help', { topic });
    await handleCommand(i, store);
  }

  i = fakeCommand(alice, 'start', { faction: 'chrome' });
  await handleCommand(i, store);
  assert.match(text(last(i)), /Welcome/);
  i = fakeCommand(alice, 'start', { faction: 'jade' });
  await handleCommand(i, store);
  assert.match(last(i).content, /already/);

  await handleCommand(fakeCommand(alice, 'profile'), store);
  await handleCommand(fakeCommand(alice, 'deck', {}, 'view'), store);
  await handleCommand(fakeCommand(alice, 'collection', {}), store);
  await handleCommand(fakeCommand(alice, 'collection', { missing: true, faction: 'abyss', page: 2 }), store);
  i = fakeCommand(alice, 'card', { name: 'Cthulhu Stirs' });
  await handleCommand(i, store);
  assert.match(text(last(i)), /Cthulhu Stirs/);

  i = fakeCommand(alice, 'card', { focused: 'kat' });
  i.commandName = 'card';
  await handleAutocomplete(i, store);
  assert.ok(last(i).some(c => c.value === 'katana_slash'));

  store.getUser(alice.id).gold = 1000;
  i = fakeCommand(alice, 'pack', {});
  await handleCommand(i, store);
  assert.match(text(last(i)), /opens a/);
  i = fakeCommand(alice, 'pack', { faction: 'avalon' });
  await handleCommand(i, store);
  i = fakeCommand(alice, 'daily');
  await handleCommand(i, store);
  assert.match(last(i).content, /Daily/);

  i = fakeCommand(alice, 'deck', { faction: 'chrome' }, 'auto');
  await handleCommand(i, store);
  assert.match(last(i).content, /Auto-built/);
  await handleCommand(fakeCommand(alice, 'leaderboard'), store);
});

test('full expedition through buttons', async () => {
  let i = fakeCommand(alice, 'expedition', { tier: 1, region: 'avalon' }, 'start');
  await handleCommand(i, store);
  const profile = store.getUser(alice.id);
  assert.equal(profile.run.phase, 'combat');

  // deck edits are locked mid-run
  i = fakeCommand(alice, 'deck', { card: 'strike' }, 'remove');
  await handleCommand(i, store);
  assert.match(last(i).content, /during an expedition/);

  // other users can't press alice's buttons
  i = fakeComponent(bob, `g:${alice.id}:end`);
  await handleComponent(i, store);
  assert.match(last(i).content, /isn't your expedition/);

  // stale button is rejected safely
  i = fakeComponent(alice, `g:${alice.id}:play:0:999999`);
  await handleComponent(i, store);
  assert.match(last(i).content, /moved/);

  let steps = 0;
  while (profile.run.phase !== 'complete' && profile.run.phase !== 'defeat' && steps++ < 2000) {
    const run = profile.run;
    if (run.phase === 'camp') {
      i = fakeComponent(alice, `g:${alice.id}:camp:${steps % 2 ? 'rest' : 'scavenge'}`);
    } else {
      const s = run.combat;
      const alive = s.enemies.map((e, idx) => (e.alive ? idx : -1)).filter(x => x >= 0);
      if (alive.length > 1 && steps % 7 === 0) {
        i = fakeComponent(alice, `g:${alice.id}:target`, [String(alive[alive.length - 1])]);
        await handleComponent(i, store);
        assert.equal(i.kind, 'update');
      }
      const a = chooseAction(s);
      if (a && (s.enemies[a.t]?.alive ? a.t : 0) === (run.targetIdx ?? a.t)) i = fakeComponent(alice, `g:${alice.id}:play:${a.i}:${s.player.hand[a.i].uid}`);
      else if (a) { run.targetIdx = a.t; i = fakeComponent(alice, `g:${alice.id}:play:${a.i}:${s.player.hand[a.i].uid}`); }
      else i = fakeComponent(alice, `g:${alice.id}:end`);
      if (steps % 11 === 0) await handleComponent(fakeComponent(alice, `g:${alice.id}:piles`), store);
    }
    await handleComponent(i, store);
    assert.equal(i.kind, 'update', `step ${steps}: ${JSON.stringify(last(i)?.content)}`);
  }
  assert.ok(['complete', 'defeat'].includes(profile.run.phase), 'expedition finished');
  assert.match(text(last(i)), /conquered|Defeated/);

  // "new expedition" button starts another run
  i = fakeComponent(alice, `g:${alice.id}:again`);
  await handleComponent(i, store);
  assert.equal(profile.run.phase, 'combat');
  i = fakeCommand(alice, 'expedition', {}, 'resume');
  await handleCommand(i, store);
  i = fakeCommand(alice, 'expedition', {}, 'abandon');
  await handleCommand(i, store);
  assert.equal(profile.run.phase, 'defeat');
});

test('store persists to disk', () => {
  store.close();
  const again = new Store(store.file);
  assert.equal(again.getUser(alice.id).name, 'Alice');
});
