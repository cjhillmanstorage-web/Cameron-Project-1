// Online play for the demo. Throwaway prototype code.
// One page hosts a table and runs the game; the others follow it.
// Transport: the claude.ai "room" capability (everyone with the page open right now). Nothing is stored.
// Named rooms aren't offered to every page, so each table lives in the shared room: its messages carry the
// table's code, and its people are those whose presence says they are at that table.
//  - The host sends state changes on the topic "st": JSON patches, a full snapshot when a follower asks,
//    and a heartbeat with a hash so followers notice anything they missed.
//  - Followers send requests through their presence (a short list of numbered commands), so anyone
//    who can open the page can play, not only people allowed to send room events.
'use strict';
const NET = (() => {
  const BAD = new Set(['__proto__', 'constructor', 'prototype']);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = v => v !== null && typeof v === 'object';
  const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

  function deq(a, b) {
    if (a === b) return true;
    if (!isObj(a) || !isObj(b) || Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!deq(a[i], b[i])) return false; return true; }
    const ka = Object.keys(a); if (ka.length !== Object.keys(b).length) return false;
    for (const k of ka) if (!own(b, k) || !deq(a[k], b[k])) return false;
    return true;
  }

  // Patch operations: ['=', path, value] sets, ['-', path] deletes, ['+', path, items] appends,
  // ['~', path, k, items] drops k items from the front and then appends (a log at its cap, a deck being drawn).
  function diff(a, b, path = [], ops = []) {
    if (a === b) return ops;
    if (!isObj(a) || !isObj(b) || Array.isArray(a) !== Array.isArray(b)) { ops.push(['=', path, b]); return ops; }
    if (Array.isArray(a)) {
      if (a.length > 8) {
        for (let k = 0; k <= Math.min(64, a.length); k++) {
          const keep = a.length - k; if (keep > b.length) continue;
          let ok = true; for (let i = 0; i < keep; i++) if (!deq(a[k + i], b[i])) { ok = false; break; }
          if (!ok) continue;
          if (k || b.length > keep) ops.push(k ? ['~', path, k, b.slice(keep)] : ['+', path, b.slice(keep)]);
          return ops;
        }
      }
      if (a.length === b.length) { for (let i = 0; i < a.length; i++) diff(a[i], b[i], path.concat(i), ops); return ops; }
      ops.push(['=', path, b]); return ops;
    }
    for (const k of Object.keys(a)) if (!own(b, k)) ops.push(['-', path.concat(k)]);
    for (const k of Object.keys(b)) { if (!own(a, k)) ops.push(['=', path.concat(k), b[k]]); else diff(a[k], b[k], path.concat(k), ops); }
    return ops;
  }
  function patch(root, ops) {
    if (!Array.isArray(ops)) throw new Error('bad patch');
    for (const op of ops) {
      if (!Array.isArray(op) || !Array.isArray(op[1])) throw new Error('bad op');
      const t = op[0], path = op[1];
      for (const k of path) if ((typeof k !== 'string' && typeof k !== 'number') || BAD.has(String(k))) throw new Error('bad path');
      if (!path.length) { if (t !== '=') throw new Error('bad op'); root = op[2]; continue; }
      let o = root;
      for (let i = 0; i < path.length - 1; i++) { if (!isObj(o) || !own(o, path[i])) throw new Error('bad path'); o = o[path[i]]; }
      if (!isObj(o)) throw new Error('bad path');
      const k = path[path.length - 1];
      if (t === '=') o[k] = op[2];
      else if (t === '-') { if (Array.isArray(o)) throw new Error('bad op'); delete o[k]; }
      else if (t === '+' || t === '~') {
        const arr = own(o, k) ? o[k] : null, items = t === '+' ? op[2] : op[3];
        if (!Array.isArray(arr) || !Array.isArray(items)) throw new Error('bad op');
        if (t === '~') { if (typeof op[2] !== 'number' || op[2] < 0) throw new Error('bad op'); arr.splice(0, op[2]); }
        arr.push(...items);
      } else throw new Error('bad op');
    }
    return root;
  }

  // What other pages send is untrusted: plain JSON only, no markup characters, no prototype keys.
  const MARK = /[<>"&`]/g;
  function clean(v, d = 0) {
    if (d > 40) return null;
    if (typeof v === 'string') return v.replace(MARK, '');
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'boolean' || v === null) return v;
    if (Array.isArray(v)) return v.map(x => clean(x, d + 1));
    if (isObj(v)) { const o = {}; for (const k of Object.keys(v)) if (!BAD.has(k) && !/[<>"&`]/.test(k)) o[k] = clean(v[k], d + 1); return o; }
    return null;
  }
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (isObj(v)) return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    return v === undefined ? 'null' : JSON.stringify(v);
  }
  function hash(v) { const s = canon(v); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + '.' + s.length.toString(36); }

  // Room messages are at most 4 KiB of JSON. Long ones go out in pieces.
  const LIMIT = 3600;
  const cost = c => (c === 34 || c === 92 ? 2 : c < 0x20 ? 6 : c < 0x80 ? 1 : c < 0x800 ? 2 : 3);
  const size = s => { let n = 0; for (let i = 0; i < s.length; i++) n += cost(s.charCodeAt(i)); return n; };
  function pieces(s) {
    const out = []; let start = 0, n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i), b = cost(c);
      if (n + b > LIMIT && i > start && !(c >= 0xdc00 && c <= 0xdfff)) { out.push(s.slice(start, i)); start = i; n = 0; }
      n += b;
    }
    out.push(s.slice(start));
    return out;
  }
  const rid = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
  const quiet = () => {};

  // ---------- one table inside the shared room ----------
  // Gives the calls a named room would (emit, on, presence, onPeers, onConnection, leave), limited to one table.
  function scope(R, code) {
    const here = p => p.sameTab || !!(p.presence && p.presence.at === code);
    const offs = []; let dead = false;
    R.presence({ at: code }).catch(quiet);
    return {
      name: code,
      emit: (topic, data) => R.emit(topic, { ...data, tc: code }),
      on(topic, fn, err) { const off = R.on(topic, m => { if (!dead && isObj(m.data) && m.data.tc === code) fn(m); }, err); offs.push(off); return off; },
      presence: patch => R.presence(patch),
      peers: () => R.peers().filter(here),
      onPeers(fn, err) {
        let prev = new Map();
        const off = R.onPeers(ch => {
          if (dead) return;
          const now = new Map(ch.peers.filter(here).map(p => [p.peer, p])), joined = [], left = [], updated = [];
          for (const [k, p] of now) { if (!prev.has(k)) joined.push(p); else if (prev.get(k) !== p) updated.push(p); }
          for (const [k, p] of prev) if (!now.has(k)) left.push(p);
          prev = now;
          if (joined.length || left.length || updated.length) fn({ peers: [...now.values()], joined, left, updated });
        }, err);
        offs.push(off); return off;
      },
      onConnection(fn, err) { const off = R.onConnection(fn, err); offs.push(off); return off; },
      connected: () => R.connected(),
      leave() { dead = true; offs.forEach(f => f()); return R.presence({ at: null, role: null, ep: null, rq: null, need: null, want: null, tbl: null }); },
    };
  }

  // ---------- host ----------
  // T: a named room. h.view() gives the shared state; h.onReq(peer, cmd) runs a follower's command;
  // h.onPeers(peers, change) hears who is here.
  function host(T, h) {
    const ep = rid(8);
    let seq = 0, prev = null, prevHash = null, q = [], qT = 0, syncT = 0, cid = 0, snapT = 0, snapAt = 0, dead = false;
    const evs = [], need = {}, last = {};
    const pump = () => {
      if (qT || !q.length || dead) return;
      T.emit('st', q.shift()).catch(quiet);
      qT = setTimeout(() => { qT = 0; pump(); }, 30);
    };
    const send = m => {
      const s = JSON.stringify(m);
      if (size(s) <= LIMIT + 200) q.push(m);
      else { const id = ++cid, ps = pieces(s); ps.forEach((d, i) => q.push({ ep, c: [id, i, ps.length], d })); }
      if (q.length > 400) q.splice(0, q.length - 400);
      pump();
    };
    const flush = () => {
      clearTimeout(syncT); syncT = 0; if (dead) return;
      const cur = clone(h.view());
      if (!prev) { prev = cur; prevHash = null; return; }
      const ops = diff(prev, cur);
      if (ops.length || evs.length) { seq++; send({ ep, s: seq, o: ops, ev: evs.splice(0, 60) }); prevHash = null; }
      prev = cur;
    };
    const snapshot = () => {
      snapT = 0; if (dead) return; flush(); snapAt = Date.now();
      send({ ep, s: seq, full: prev });
    };
    const wantSnap = () => { if (snapT) return; snapT = setTimeout(snapshot, Math.max(0, 900 - (Date.now() - snapAt))); };
    const beat = setInterval(() => {
      if (dead || !prev || q.length > 20) return;
      flush(); if (!prevHash) prevHash = hash(clean(prev));
      send({ ep, s: seq, hb: prevHash });
    }, 2500);
    T.presence({ role: 'host', ep, name: h.name }).catch(quiet);
    const offPeers = T.onPeers(ch => {
      const ps = ch.peers.filter(p => p.kind === 'viewer' && !p.sameTab);
      for (const p of ps) {
        const pr = p.presence || {};
        if (pr.need != null && need[p.peer] !== pr.need) { need[p.peer] = pr.need; wantSnap(); }
        if (Array.isArray(pr.rq)) for (const r of pr.rq) {
          if (!Array.isArray(r) || r[1] !== ep || typeof r[0] !== 'number' || r[0] <= (last[p.peer] || 0)) continue;
          last[p.peer] = r[0];
          try { h.onReq(p, clean(r[2])); } catch (e) { console.warn('Request failed', e); }
        }
      }
      for (const p of ch.left) { delete need[p.peer]; delete last[p.peer]; }
      h.onPeers(ps, ch);
    }, e => h.onError && h.onError(e));
    flush();
    return {
      ep,
      dirty() { if (!syncT && !dead) syncT = setTimeout(flush, 80); },
      events(list) { if (list && list.length && !dead) { evs.push(...clean(list)); if (evs.length > 60) evs.splice(0, evs.length - 60); } },
      now: flush,
      close() { dead = true; clearInterval(beat); clearTimeout(syncT); clearTimeout(qT); clearTimeout(snapT); offPeers(); q = []; },
    };
  }

  // ---------- follower ----------
  // h.onState(state, events, full) gets each new state; h.onHost(peer or null) hears the host come and go.
  function follow(T, h) {
    let hostPeer = null, ep = null, seq = -1, state = null, needN = 0, needAt = 0, rqN = 0, rq = [], dead = false;
    const chunks = new Map();
    const want = () => {
      const now = Date.now(); if (now - needAt < 1500 || dead) return; needAt = now;
      T.presence({ need: ++needN }).catch(quiet);
    };
    function recv(m) {
      if (!isObj(m) || dead) return;
      if (Array.isArray(m.c)) {
        const [id, i, n] = m.c;
        if (![id, i, n].every(Number.isInteger) || n < 1 || n > 600 || i < 0 || i >= n || typeof m.d !== 'string') return;
        const key = m.ep + ':' + id;
        let g = chunks.get(key); if (!g) { g = { n, got: 0, parts: [] }; chunks.set(key, g); while (chunks.size > 6) chunks.delete(chunks.keys().next().value); }
        if (g.n !== n || g.parts[i] != null) return;
        g.parts[i] = m.d; g.got++;
        if (g.got < g.n) return;
        chunks.delete(key);
        let whole; try { whole = JSON.parse(g.parts.join('')); } catch (e) { want(); return; }
        recv(whole); return;
      }
      if (typeof m.ep !== 'string' || !Number.isInteger(m.s)) return;
      if (m.full) {
        if (!isObj(m.full)) return;
        if (ep !== m.ep) { rq = []; T.presence({ rq: [] }).catch(quiet); }
        state = clean(m.full); ep = m.ep; seq = m.s;
        h.onState(state, [], true); return;
      }
      if (m.ep !== ep) { want(); return; }
      if (m.o) {
        if (m.s <= seq) return;
        if (m.s !== seq + 1) { want(); return; }
        try { state = patch(state, clean(m.o)); } catch (e) { want(); return; }
        seq = m.s; h.onState(state, Array.isArray(m.ev) ? clean(m.ev) : [], false); return;
      }
      if (m.hb) { if (m.s > seq || (m.s === seq && m.hb !== hash(state))) want(); }
    }
    // want: the seat this follower asked for (from a seat's invite link), or -1 for any open seat.
    T.presence({ role: 'player', name: h.name, need: 0, rq: [], want: Number.isInteger(h.want) ? h.want : -1 }).catch(quiet);
    const offPeers = T.onPeers(ch => {
      const hp = ch.peers.find(p => p.kind === 'viewer' && !p.sameTab && p.presence && p.presence.role === 'host');
      const np = hp ? hp.peer : null;
      if (np !== hostPeer) { hostPeer = np; if (np) { needAt = 0; want(); } h.onHost(hp || null); }
      if (h.onPeers) h.onPeers(ch.peers, ch);
    }, e => h.onError && h.onError(e));
    const offSt = T.on('st', msg => { if (msg.peer === hostPeer) recv(msg.data); }, e => h.onError && h.onError(e));
    return {
      get ready() { return !!(state && ep && hostPeer); },
      get hostPeer() { return hostPeer; },
      req(cmd) {
        if (!ep || dead) return false;
        rq.push([++rqN, ep, cmd]); if (rq.length > 6) rq.shift();
        // Presence is small (4 KiB in all on claude.ai): keep only as many recent requests as fit.
        while (rq.length > 1 && size(JSON.stringify(rq)) > 2400) rq.shift();
        T.presence({ rq }).catch(quiet);
        return true;
      },
      name(n) { T.presence({ name: n }).catch(quiet); },
      close() { dead = true; offPeers(); offSt(); },
    };
  }

  return { diff, patch, clean, hash, clone, deq, pieces, size, rid, scope, host, follow };
})();
if (typeof module !== 'undefined') module.exports = NET;
