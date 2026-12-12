// Checks a running copy of the game: the page loads, and the game server relays presence and messages.
// Usage: node scripts/check.js https://cameron-project-1.<you>.workers.dev
const base = (process.argv[2] || 'http://127.0.0.1:8787').replace(/\/+$/, '');
const fail = m => { console.error('\n  ✗ ' + m + '\n'); process.exit(1); };
const step = m => console.log('  ✓ ' + m);
const wait = (ms, what) => new Promise((_, no) => setTimeout(() => no(new Error('timed out waiting for ' + what)), ms));

(async () => {
  console.log(`\nChecking ${base}`);
  let res; try { res = await fetch(base + '/'); } catch (e) { fail(`Couldn't load the page (${e.message}). If you just deployed, wait a minute and run this again.`); }
  const html = await res.text();
  if (!res.ok || !html.includes('room.js')) fail(`The page answered ${res.status} without the game in it.`);
  step('the page loads');
  if (typeof WebSocket !== 'function') fail('This Node.js has no WebSocket; install Node.js 22 or newer.');
  const ws = base.replace(/^http/, 'ws') + '/ws';
  const rnd = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
  const dial = () => new Promise((ok, no) => {
    const s = new WebSocket(`${ws}?id=${rnd(12)}&key=${rnd(24)}`), q = [];
    s.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'hello') { s.me = m.me; ok(s); } q.push(m); s.q = q; };
    s.onerror = () => no(new Error('could not open a WebSocket to ' + ws));
  });
  const until = (s, test, what) => Promise.race([wait(8000, what), new Promise(ok => { const t = setInterval(() => { const m = (s.q || []).find(test); if (m) { clearInterval(t); ok(m); } }, 50); })]);
  try {
    const a = await Promise.race([dial(), wait(8000, 'the game server')]);
    const b = await Promise.race([dial(), wait(8000, 'the game server')]);
    step('the game server accepts connections');
    a.send(JSON.stringify({ t: 'pres', p: { check: 1 } }));
    await until(b, m => m.t === 'upd' && m.peer.id === a.me && m.peer.presence.check === 1, 'presence');
    step('presence reaches other players');
    a.send(JSON.stringify({ t: 'emit', topic: 'check', data: { hi: 1 } }));
    await until(b, m => m.t === 'msg' && m.from === a.me && m.data.hi === 1, 'a message');
    step('messages reach other players');
    a.close(); b.close();
  } catch (e) { fail(e.message + '. Run "npx wrangler tail" in another window to see the server\'s errors, then try again.'); }
  console.log(`\nAll good. Share this address with your players:\n\n  ${base}/\n`);
  process.exit(0);
})();
