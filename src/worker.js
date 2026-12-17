// The game server: serves the game's files and runs one shared "lobby" where every open page
// can see who else is online (presence) and pass messages to them (emit).
// It relays and nothing else: the game itself runs on the host player's page.
//
// Wire protocol (JSON text over one WebSocket at /ws?id=<peer id>&key=<secret>):
//   client -> server  {t:'pres', p:{...}}            merge into my presence (a null value removes the key)
//                     {t:'emit', topic, data}        send to everyone else
//                     {t:'ping'}                     keep the connection alive
//   server -> client  {t:'hello', me, peers:[...]}   my peer id and everyone here now
//                     {t:'join'|'upd', peer:{id, presence}}
//                     {t:'left', id}
//                     {t:'msg', from, topic, data}
//                     {t:'pong'}

const MAX_MSG = 64 * 1024;       // bytes in one message
const MAX_PRESENCE = 8 * 1024;   // bytes in one peer's presence
const MAX_PEERS = 400;           // connections at once
const RATE = 120;                // messages per peer per 10 seconds

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      const lobby = env.LOBBY.get(env.LOBBY.idFromName('lobby'));
      return lobby.fetch(request);
    }
    if (url.pathname.startsWith('/api/')) {
      const acc = env.ACCOUNTS.get(env.ACCOUNTS.idFromName('accounts'));
      return acc.fetch(request);
    }
    if (url.pathname === '/health') return new Response('ok');
    // Everything else is a game file; Cloudflare serves those before this code runs.
    return env.ASSETS.fetch(request);
  },
};

export class Lobby {
  constructor(state, env) {
    this.state = state;
    this.peers = new Map(); // id -> { ws, key, presence, n, since }
  }

  async fetch(request) {
    if (this.peers.size >= MAX_PEERS) return new Response('Server full', { status: 503 });
    const url = new URL(request.url);
    const want = url.searchParams.get('id') || '', key = url.searchParams.get('key') || '';
    // A page that reconnects keeps its peer id (so it keeps its seat) if it proves it is the same page.
    let id = /^[a-z0-9]{8,24}$/.test(want) && /^[a-z0-9]{16,48}$/.test(key) ? want : '';
    const old = id ? this.peers.get(id) : null;
    if (old && old.key !== key) id = '';
    if (!id) id = rid(12);

    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    server.accept();
    let presence = {};
    if (old && old.key === key) { presence = old.presence; this.drop(id, false); try { old.ws.close(4000, 'Replaced by a newer connection'); } catch (e) { /* gone */ } }
    const me = { ws: server, key, presence, n: 0, since: Date.now() };
    this.peers.set(id, me);

    send(server, { t: 'hello', me: id, peers: [...this.peers].map(([pid, p]) => ({ id: pid, presence: p.presence })) });
    this.broadcast({ t: old ? 'upd' : 'join', peer: { id, presence } }, id);

    server.addEventListener('message', ev => this.onMessage(id, me, ev.data));
    const gone = () => { if (this.peers.get(id) === me) this.drop(id, true); };
    server.addEventListener('close', gone);
    server.addEventListener('error', gone);
    return new Response(null, { status: 101, webSocket: client });
  }

  onMessage(id, me, raw) {
    if (this.peers.get(id) !== me) return;
    if (typeof raw !== 'string' || raw.length > MAX_MSG) return;
    const now = Date.now();
    if (now - me.since > 10000) { me.since = now; me.n = 0; }
    if (++me.n > RATE) return; // too fast: drop (the game recovers from lost messages)
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') { send(me.ws, { t: 'pong' }); return; }
    if (m.t === 'emit' && typeof m.topic === 'string' && m.topic.length <= 32) {
      this.broadcast({ t: 'msg', from: id, topic: m.topic, data: m.data }, id);
      return;
    }
    if (m.t === 'pres' && m.p && typeof m.p === 'object' && !Array.isArray(m.p)) {
      const next = { ...me.presence };
      for (const k of Object.keys(m.p)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        if (m.p[k] === null) delete next[k]; else next[k] = m.p[k];
      }
      if (JSON.stringify(next).length > MAX_PRESENCE) { send(me.ws, { t: 'error', code: 'presence_too_big' }); return; }
      me.presence = next;
      this.broadcast({ t: 'upd', peer: { id, presence: next } }, null);
    }
  }

  drop(id, announce) {
    this.peers.delete(id);
    if (announce) this.broadcast({ t: 'left', id }, null);
  }

  broadcast(msg, except) {
    const s = JSON.stringify(msg);
    for (const [pid, p] of this.peers) {
      if (pid === except) continue;
      try { p.ws.send(s); } catch (e) { this.peers.delete(pid); }
    }
  }
}

function send(ws, msg) { try { ws.send(JSON.stringify(msg)); } catch (e) { /* closed */ } }
function rid(n) { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }

// ---------- accounts ----------
// HTTP JSON under /api/:
//   POST /api/signup {name, pass}   create an account, returns {token, name, data}
//   POST /api/login  {name, pass}   returns {token, name, data, dev}
//   GET  /api/me                    (Authorization: Bearer <token>) returns {name, data, dev}
//   PUT  /api/data   {data}         (Authorization) saves the player's data: unlocked cards and decks
//   POST /api/logout                (Authorization) ends this sign-in
// Developer tools (docs/dev-tools.md), allowed only to developer accounts or with the server's DEV_KEY secret
// (header X-Dev-Key):
//   GET  /api/dev/accounts          every account: name, dev, created, saved
//   GET  /api/dev/account?name=N    one account with its data
//   PUT  /api/dev/account {name, data}         replace an account's data (collection and decks)
//   POST /api/dev/create  {name, pass, dev, data}   make an account (a test account, or another developer)
//   POST /api/dev/role    {name, dev}          make an account a developer, or a player again
//   POST /api/dev/token   {name}               a sign-in token for an account, to test as that player
// No email: a name and a password. Passwords are stored only as salted PBKDF2 hashes.
const MAX_DATA = 96 * 1024;
const TOKEN_DAYS = 120;
const NAME_RE = /^[A-Za-z0-9_-]{3,20}$/;
// The developer account: every card and ruler unlocked (the game fills them in when it sees dev: true).
// The server creates it the first time accounts are used. Only a salted hash of its password is kept here;
// to change the password, put a new salt and hash here (PBKDF2-SHA256, 100000 rounds, 32 bytes, as below).
const DEV = { name: 'Tower-Dev', salt: 'f487217229e22c8179a40a999b09168b', hash: '81299c6007d3edb2c23b6fee54f388eb18e124fb33f9316de1b992ed28da2a8b' };

// DEV_KEY is a secret (npx wrangler secret put DEV_KEY; locally, in .dev.vars). Keys shorter than this are ignored.
const DEV_KEY_MIN = 24;

export class Accounts {
  constructor(state, env) { this.state = state; this.env = env || {}; this.fails = new Map(); this.keyFails = { n: 0, t: 0 }; this.seeded = false; }

  async seedDev() {
    const key = 'u:' + DEV.name.toLowerCase(), rec = await this.state.storage.get(key);
    if (!rec) await this.state.storage.put(key, { name: DEV.name, salt: DEV.salt, hash: DEV.hash, data: null, dev: true, created: Date.now() });
    else if (rec.dev && (rec.salt !== DEV.salt || rec.hash !== DEV.hash)) await this.state.storage.put(key, { ...rec, salt: DEV.salt, hash: DEV.hash });
    this.seeded = true;
  }

  async fetch(request) {
    if (!this.seeded) await this.seedDev();
    const url = new URL(request.url), path = url.pathname.replace(/^\/api\//, ''), m = request.method;
    try {
      if (m === 'POST' && path === 'signup') return await this.signup(await body(request));
      if (m === 'POST' && path === 'login') return await this.login(await body(request));
      if (path.startsWith('dev/')) return await this.dev(request, m, path.slice(4), url);
      const who = await this.auth(request);
      if (!who) return json({ error: 'Please sign in again.' }, 401);
      if (m === 'GET' && path === 'me') return json({ name: who.rec.name, data: who.rec.data || null, dev: !!who.rec.dev });
      if (m === 'PUT' && path === 'data') {
        const b = await body(request);
        if (!b || typeof b.data !== 'object' || Array.isArray(b.data)) return json({ error: 'Bad data.' }, 400);
        const raw = JSON.stringify(b.data); if (raw.length > MAX_DATA) return json({ error: 'Too much data.' }, 413);
        who.rec.data = b.data; who.rec.saved = Date.now();
        await this.state.storage.put('u:' + who.key, who.rec);
        return json({ ok: true });
      }
      if (m === 'POST' && path === 'logout') { await this.state.storage.delete('t:' + who.token); return json({ ok: true }); }
      return json({ error: 'Not found.' }, 404);
    } catch (e) { return json({ error: 'Something went wrong.' }, 500); }
  }

  // ---------- developer tools ----------
  // A developer account's token, or the DEV_KEY secret, opens these. Anyone else gets the same answer as a wrong path.
  async devAuth(request) {
    const key = request.headers.get('X-Dev-Key') || '', secret = typeof this.env.DEV_KEY === 'string' ? this.env.DEV_KEY : '';
    if (key) {
      const k = this.keyFails;
      if (k.n >= 8 && Date.now() - k.t < 5 * 60 * 1000) return null;
      if (secret.length >= DEV_KEY_MIN && safeEq(key, secret)) { k.n = 0; return { by: 'key' }; }
      k.n = (Date.now() - k.t < 5 * 60 * 1000 ? k.n : 0) + 1; k.t = Date.now();
      return null;
    }
    const who = await this.auth(request);
    return who && who.rec.dev ? { by: who.rec.name } : null;
  }

  async dev(request, m, path, url) {
    const ok = await this.devAuth(request);
    if (!ok) return json({ error: 'Not found.' }, 404);
    const b = m === 'GET' ? null : await body(request);
    const nameOf = v => (typeof v === 'string' ? v.trim() : '');
    const find = async name => { const key = name.toLowerCase(); const rec = NAME_RE.test(name) ? await this.state.storage.get('u:' + key) : null; return rec ? { key, rec } : null; };
    if (m === 'GET' && path === 'accounts') {
      const all = await this.state.storage.list({ prefix: 'u:' }), out = [];
      for (const rec of all.values()) out.push({ name: rec.name, dev: !!rec.dev, created: rec.created || 0, saved: rec.saved || 0 });
      return json({ accounts: out.sort((a, b2) => a.name.localeCompare(b2.name)) });
    }
    if (m === 'GET' && path === 'account') {
      const a = await find(nameOf(url.searchParams.get('name'))); if (!a) return json({ error: 'No such account.' }, 404);
      return json({ name: a.rec.name, dev: !!a.rec.dev, created: a.rec.created || 0, saved: a.rec.saved || 0, data: a.rec.data || null });
    }
    if (m === 'PUT' && path === 'account') {
      const a = await find(nameOf(b && b.name)); if (!a) return json({ error: 'No such account.' }, 404);
      if (!b || (b.data !== null && (typeof b.data !== 'object' || Array.isArray(b.data)))) return json({ error: 'Bad data.' }, 400);
      if (JSON.stringify(b.data).length > MAX_DATA) return json({ error: 'Too much data.' }, 413);
      a.rec.data = b.data; a.rec.saved = Date.now(); await this.state.storage.put('u:' + a.key, a.rec);
      return json({ ok: true });
    }
    if (m === 'POST' && path === 'create') {
      const r = await this.signup(b); if (r.status !== 200) return r;
      const j = await r.json();
      if (b.dev) { const a = await find(j.name); a.rec.dev = true; await this.state.storage.put('u:' + a.key, a.rec); }
      return json({ ...j, dev: !!b.dev });
    }
    if (m === 'POST' && path === 'role') {
      const a = await find(nameOf(b && b.name)); if (!a) return json({ error: 'No such account.' }, 404);
      if (a.key === DEV.name.toLowerCase() && !b.dev) return json({ error: `${DEV.name} is always a developer.` }, 400);
      a.rec.dev = !!b.dev; await this.state.storage.put('u:' + a.key, a.rec);
      return json({ name: a.rec.name, dev: a.rec.dev });
    }
    if (m === 'POST' && path === 'token') {
      const a = await find(nameOf(b && b.name)); if (!a) return json({ error: 'No such account.' }, 404);
      return json({ token: await this.issue(a.key), name: a.rec.name, data: a.rec.data || null, dev: !!a.rec.dev });
    }
    return json({ error: 'Not found.' }, 404);
  }

  async signup(b) {
    const name = b && typeof b.name === 'string' ? b.name.trim() : '', pass = b && typeof b.pass === 'string' ? b.pass : '';
    if (!NAME_RE.test(name)) return json({ error: 'Names are 3 to 20 letters, digits, - or _.' }, 400);
    if (pass.length < 6 || pass.length > 200) return json({ error: 'Passwords need at least 6 characters.' }, 400);
    const key = name.toLowerCase();
    if (await this.state.storage.get('u:' + key)) return json({ error: 'That name is taken.' }, 409);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const rec = { name, salt, hash: await pbkdf2(pass, salt), data: b.data && typeof b.data === 'object' && JSON.stringify(b.data).length <= MAX_DATA ? b.data : null, created: Date.now() };
    await this.state.storage.put('u:' + key, rec);
    return json({ token: await this.issue(key), name, data: rec.data });
  }

  async login(b) {
    const name = b && typeof b.name === 'string' ? b.name.trim() : '', pass = b && typeof b.pass === 'string' ? b.pass : '';
    const key = name.toLowerCase(), f = this.fails.get(key);
    if (f && f.n >= 8 && Date.now() - f.t < 5 * 60 * 1000) return json({ error: 'Too many tries. Wait a few minutes.' }, 429);
    const rec = NAME_RE.test(name) ? await this.state.storage.get('u:' + key) : null;
    if (!rec || !safeEq(await pbkdf2(pass, rec.salt), rec.hash)) {
      this.fails.set(key, { n: (f && Date.now() - f.t < 5 * 60 * 1000 ? f.n : 0) + 1, t: Date.now() });
      return json({ error: 'Wrong name or password.' }, 401);
    }
    this.fails.delete(key);
    return json({ token: await this.issue(key), name: rec.name, data: rec.data || null, dev: !!rec.dev });
  }

  async issue(key) {
    const token = hex(crypto.getRandomValues(new Uint8Array(24)));
    await this.state.storage.put('t:' + token, { u: key, exp: Date.now() + TOKEN_DAYS * 864e5 });
    return token;
  }

  async auth(request) {
    const h = request.headers.get('Authorization') || '', token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
    if (!/^[0-9a-f]{48}$/.test(token)) return null;
    const t = await this.state.storage.get('t:' + token);
    if (!t || t.exp < Date.now()) { if (t) await this.state.storage.delete('t:' + token); return null; }
    const rec = await this.state.storage.get('u:' + t.u);
    return rec ? { key: t.u, rec, token } : null;
  }
}

async function body(request) { try { const t = await request.text(); return t.length > MAX_DATA + 4096 ? null : JSON.parse(t); } catch (e) { return null; } }
function json(o, status = 200) { return new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }); }
function hex(a) { return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); }
function safeEq(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function pbkdf2(pass, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256);
  return hex(new Uint8Array(bits));
}
