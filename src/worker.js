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
