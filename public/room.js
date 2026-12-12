// Connects this page to the game server's shared lobby over a WebSocket and offers the calls the game
// uses: emit, on, presence, peers, onPeers, connected, onConnection, leave.
// It reconnects by itself and keeps the same peer id, so a short drop doesn't cost anyone their seat.
(() => {
  const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const quiet = () => {};

  function connect({ firstWait = 8000 } = {}) {
    const myId = rid(12), key = rid(24);
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?id=${myId}&key=${key}`;
    let ws = null, me = null, open = false, closed = false, tries = 0, retry = 0, ping = 0;
    let peers = new Map();            // id -> peer object (a new object whenever it changes)
    const mine = {};                  // my presence, resent after a reconnect
    const peerH = new Set(), connH = new Set(), topicH = new Map();
    const mk = (id, presence) => ({ peer: id, by: null, isMe: id === me, sameTab: id === me, kind: 'viewer', guest: false, presence: presence || {} });
    const tell = ch => peerH.forEach(h => { try { h(ch); } catch (e) { console.error(e); } });
    const setOpen = v => { if (open === v) return; open = v; connH.forEach(h => { try { h(v); } catch (e) { console.error(e); } }); };

    return new Promise(resolve => {
      let settled = false;
      const done = v => { if (!settled) { settled = true; resolve(v); } };
      const give = setTimeout(() => { if (!me) { closed = true; if (ws) try { ws.close(); } catch (e) { /* ignore */ } done(null); } }, firstWait);

      function dial() {
        if (closed) return;
        try { ws = new WebSocket(url); } catch (e) { later(); return; }
        ws.onmessage = ev => {
          let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (m.t === 'hello') {
            me = m.me; tries = 0;
            const next = new Map(m.peers.map(p => [p.id, mk(p.id, p.presence)]));
            const joined = [], left = [], updated = [];
            for (const [k, p] of next) (peers.has(k) ? updated : joined).push(p);
            for (const [k, p] of peers) if (!next.has(k)) left.push(p);
            peers = next;
            if (Object.keys(mine).length) send({ t: 'pres', p: mine });
            clearInterval(ping); ping = setInterval(() => send({ t: 'ping' }), 25000);
            setOpen(true);
            clearTimeout(give); done(api);
            tell({ peers: [...peers.values()], joined, left, updated });
          } else if (m.t === 'join' || m.t === 'upd') {
            const p = mk(m.peer.id, m.peer.presence), had = peers.has(p.peer);
            peers.set(p.peer, p);
            tell({ peers: [...peers.values()], joined: had ? [] : [p], left: [], updated: had ? [p] : [] });
          } else if (m.t === 'left') {
            const p = peers.get(m.id); if (!p) return;
            peers.delete(m.id);
            tell({ peers: [...peers.values()], joined: [], left: [p], updated: [] });
          } else if (m.t === 'msg') {
            const hs = topicH.get(m.topic); if (!hs) return;
            const msg = { ...mk(m.from, (peers.get(m.from) || {}).presence), topic: m.topic, data: m.data };
            hs.forEach(h => { try { h(msg); } catch (e) { console.error(e); } });
          }
        };
        ws.onclose = () => { clearInterval(ping); setOpen(false); later(); };
        ws.onerror = () => { /* onclose follows */ };
      }
      function later() {
        if (closed) return;
        clearTimeout(retry);
        retry = setTimeout(dial, Math.min(10000, 500 * 2 ** tries++));
      }
      function send(m) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; }

      const api = {
        name: '',
        emit(topic, data) {
          const s = JSON.stringify({ t: 'emit', topic, data });
          if (s.length > 60000) return Promise.reject({ code: 'invalid_argument', message: 'message too big' });
          if (ws && ws.readyState === 1) ws.send(s); // while offline, messages drop; the game asks again for what it missed
          return Promise.resolve();
        },
        on(topic, fn) { if (!topicH.has(topic)) topicH.set(topic, new Set()); topicH.get(topic).add(fn); return () => topicH.get(topic).delete(fn); },
        presence(patch) {
          if (!patch || typeof patch !== 'object') return Promise.reject({ code: 'invalid_argument' });
          for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = JSON.parse(JSON.stringify(patch[k])); }
          send({ t: 'pres', p: patch });
          return Promise.resolve();
        },
        peers: () => [...peers.values()],
        onPeers(fn) { peerH.add(fn); setTimeout(() => { if (peerH.has(fn) && me) fn({ peers: [...peers.values()], joined: [...peers.values()], left: [], updated: [] }); }, 0); return () => peerH.delete(fn); },
        connected: () => open,
        onConnection(fn) { connH.add(fn); setTimeout(() => { if (connH.has(fn)) fn(open); }, 0); return () => connH.delete(fn); },
        join() { return Promise.reject({ code: 'not_permitted', message: 'one shared lobby only' }); },
        leave() { closed = true; clearTimeout(retry); clearInterval(ping); if (ws) try { ws.close(); } catch (e) { /* ignore */ } return Promise.resolve(); },
      };
      addEventListener('pagehide', () => { if (ws && ws.readyState === 1) try { ws.close(1000, 'page closed'); } catch (e) { /* ignore */ } });
      // A phone that wakes the page reconnects at once instead of waiting out the back-off.
      addEventListener('pageshow', () => { if (!closed && (!ws || ws.readyState > 1)) { tries = 0; clearTimeout(retry); dial(); } });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !closed && (!ws || ws.readyState > 1)) { tries = 0; clearTimeout(retry); dial(); } });
      dial();
    }).catch(quiet);
  }

  window.ROOM = { connect };
})();
