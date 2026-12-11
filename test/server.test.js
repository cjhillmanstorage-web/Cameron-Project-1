import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { Store } from '../server/store.js';

async function withServer(opts, fn) {
  const app = createApp({ store: new Store(null), clientId: 'cid', clientSecret: 'sec', ...opts });
  const srv = await new Promise(r => { const s = app.listen(0, () => r(s)); });
  const base = `http://127.0.0.1:${srv.address().port}`;
  try { await fn(base); } finally { srv.close(); }
}
const post = (base, path, body, token) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });

test('game API requires auth and stores profiles per user (dev auth)', async () => {
  await withServer({ devAuth: true }, async base => {
    assert.equal((await post(base, '/api/call', { method: 'get' })).status, 401);
    let j = await (await post(base, '/api/call', { method: 'get' }, 'dev:alice')).json();
    assert.equal(j.profile, null);
    j = await (await post(base, '/api/call', { method: 'create', args: { faction: 'chrome' } }, 'dev:alice')).json();
    assert.equal(j.profile.faction, 'chrome');
    assert.equal(j.profile.name, 'alice');
    j = await (await post(base, '/api/call', { method: 'startRun', args: {} }, 'dev:alice')).json();
    assert.equal(j.profile.run.phase, 'map');
    j = await (await post(base, '/api/call', { method: 'node', args: { i: 0 } }, 'dev:alice')).json();
    assert.equal(j.profile.run.phase, 'battle');
    assert.equal(typeof j.profile.run.battle.foe.hand, 'number', 'enemy hand hidden');
    j = await (await post(base, '/api/call', { method: 'get' }, 'dev:bob')).json();
    assert.equal(j.profile, null, 'separate users');
    j = await (await post(base, '/api/call', { method: 'nope' }, 'dev:alice')).json();
    assert.ok(j.error);
    const lb = await (await fetch(base + '/api/leaderboard')).json();
    assert.equal(lb.rows.length, 1);
  });
});

test('dev tokens are refused unless DEV_AUTH is on; Discord tokens are verified', async () => {
  const fakeFetch = async (url, init) => {
    if (url.endsWith('/users/@me')) return init.headers.Authorization === 'Bearer good' ? new Response(JSON.stringify({ id: '42', username: 'carol' })) : new Response('{}', { status: 401 });
    if (url.endsWith('/oauth2/token')) return new Response(JSON.stringify({ access_token: 'good' }));
    throw new Error('unexpected ' + url);
  };
  await withServer({ fetchImpl: fakeFetch }, async base => {
    assert.equal((await post(base, '/api/call', { method: 'get' }, 'dev:x')).status, 401);
    assert.equal((await post(base, '/api/call', { method: 'get' }, 'bad')).status, 401);
    const t = await (await post(base, '/api/token', { code: 'abc' })).json();
    assert.equal(t.access_token, 'good');
    const j = await (await post(base, '/api/call', { method: 'create', args: { faction: 'jade' } }, t.access_token)).json();
    assert.equal(j.profile.id, '42');
    assert.equal(j.profile.name, 'carol');
  });
});
