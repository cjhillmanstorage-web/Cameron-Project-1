// Developer tools from the command line (see docs/dev-tools.md).
//
// Accounts on a running server (local `npm run dev`, or the live game with --base). They need the server's DEV_KEY
// (from the DEV_KEY environment variable, or .dev.vars for a local server) or a developer account's token (DEV_TOKEN).
//   node scripts/dev.js keygen                      put a fresh DEV_KEY in .dev.vars for the local server
//   node scripts/dev.js accounts                    list every account
//   node scripts/dev.js show NAME                   one account and its collection
//   node scripts/dev.js make NAME [--dev] [--pass P]  make an account (prints the password)
//   node scripts/dev.js grant NAME | revoke NAME    make an account a developer, or a player again
//   node scripts/dev.js token NAME                  a sign-in token, to test as that player
//   node scripts/dev.js unlock NAME | reset NAME    give an account every card and ruler, or a fresh start
//   options: --base URL (default http://127.0.0.1:8787)
//
// The game itself, with no server (the same engine and cards the browser runs):
//   node scripts/dev.js card QUERY                  find cards by name or id and print them
//   node scripts/dev.js enc [ID]                    list encounters, or one encounter's foe deck
//   node scripts/dev.js test [FILES|DIRS] [--seeds N] [--only TEXT] [--json]   run scenarios that have "expect" (default: scripts/scenarios)
//   node scripts/dev.js battle [options]            AI teammates play one battle; prints the log and the board (--json: the summary only)
//     --enc ID  --rulers ID,ID  --seed N  --rounds N (stop after round N)  --life N
//     --hand ID,ID (added to P1's hand)  --board ID@LANE,ID@LANE (enemy units placed at the start)
//     --scenario FILE (any situation: docs/dev-tools.md)  --show (set it up and print it, don't play)
//     --state FILE (continue a game copied with the in-game "Copy state")  --save FILE  --quiet (no log)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const BOOL = ['dev', 'quiet', 'force', 'json', 'show'];
const args = process.argv.slice(2), cmd = args[0];
const pos = args.filter((a, i) => i > 0 && !a.startsWith('--') && !(args[i - 1].startsWith('--') && !BOOL.includes(args[i - 1].slice(2))));
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; }, flag = k => args.includes('--' + k);
const die = m => { console.error(m); process.exit(1); };

// ---------- the game, loaded as the browser loads it ----------
function load() {
  const ctx = { console, Math, JSON, Object, Array, Set, Map, Number, String, Boolean, Infinity, isNaN, parseInt, parseFloat, Error, Symbol };
  ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of ['cardkit.js', 'fac/D.js', 'fac/A.js', 'fac/I.js', 'fac/L.js', 'fac/W.js', 'foes.js', 'cards.js', 'campaign.js', 'engine.js', 'bot.js', 'devkit.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'public', f), 'utf8'), ctx, { filename: f });
  return ctx;
}

// ---------- accounts ----------
function devVars() { try { return Object.fromEntries(fs.readFileSync(path.join(ROOT, '.dev.vars'), 'utf8').split('\n').map(l => l.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/)).filter(Boolean).map(m => [m[1], m[2]])); } catch (e) { return {}; } }
async function api(method, p, body) {
  const base = (opt('base') || process.env.DT_BASE || 'http://127.0.0.1:8787').replace(/\/+$/, '');
  const key = process.env.DEV_KEY || devVars().DEV_KEY || '', token = process.env.DEV_TOKEN || '';
  if (!key && !token) die('No DEV_KEY or DEV_TOKEN. For a local server run: node scripts/dev.js keygen (then restart npm run dev).');
  const headers = { 'Content-Type': 'application/json', ...(key ? { 'X-Dev-Key': key } : { Authorization: 'Bearer ' + token }) };
  let r; try { r = await fetch(base + '/api/dev/' + p, { method, headers, body: body ? JSON.stringify(body) : undefined }); } catch (e) { die(`Could not reach ${base} (${e.message}). Is the server running (npm run dev)?`); }
  const j = await r.json().catch(() => null);
  if (!r.ok) die(`${r.status}: ${(j && j.error) || 'no answer'}${r.status === 404 && !(j && j.error !== 'Not found.') ? ' (is the key right, and was the server restarted after keygen?)' : ''}`);
  return j;
}
const when = t => (t ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') : '—');
function fullProfile(X) {
  const LIM = { U: 2, R: 1 }, coll = {};
  for (const d of X.PLAYER_CARDS) if (d.fac && !d.token && LIM[d.rar]) coll[d.id] = LIM[d.rar];
  return { v: 2, coll, rulers: X.RULERS.map(r => r.id), decks: [], credited: [] };
}
const ACCOUNT_CMDS = {
  async keygen() {
    const f = path.join(ROOT, '.dev.vars'), cur = devVars();
    if (cur.DEV_KEY && !flag('force')) return console.log('.dev.vars already has a DEV_KEY (use --force to replace it).');
    const rest = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l && !/^\s*DEV_KEY\s*=/.test(l)) : [];
    fs.writeFileSync(f, [...rest, `DEV_KEY="${crypto.randomBytes(24).toString('hex')}"`].join('\n') + '\n');
    console.log('Wrote a new DEV_KEY to .dev.vars (not committed). Restart npm run dev to use it.');
  },
  async accounts() {
    const { accounts } = await api('GET', 'accounts');
    console.log('Name'.padEnd(22) + 'Dev  Created           Last saved');
    for (const a of accounts) console.log(`${a.name.padEnd(22)}${(a.dev ? 'yes' : '').padEnd(5)}${when(a.created).padEnd(18)}${when(a.saved)}`);
    console.log(`\n${accounts.length} accounts, ${accounts.filter(a => a.dev).length} developers.`);
  },
  async show(name) {
    const a = await api('GET', 'account?name=' + encodeURIComponent(name || die('Which account?'))), d = a.data || {};
    console.log(`${a.name}${a.dev ? ' (developer)' : ''}: created ${when(a.created)}, saved ${when(a.saved)}`);
    console.log(`Rulers: ${(d.rulers || []).join(', ') || 'none yet'}`);
    console.log(`Uncommon and rare cards: ${Object.keys(d.coll || {}).length}. Decks: ${(d.decks || []).map(x => `${x.name} (${x.ruler}, ${x.cards.length})`).join('; ') || 'none'}`);
    if (flag('json')) console.log(JSON.stringify(a.data, null, 2));
  },
  async make(name) {
    const pass = opt('pass') || crypto.randomBytes(9).toString('base64url');
    const j = await api('POST', 'create', { name: name || die('Which name?'), pass, dev: flag('dev') });
    console.log(`Made ${j.name}${j.dev ? ' (developer)' : ''}. Password: ${pass}\nToken: ${j.token}`);
  },
  async grant(name) { const j = await api('POST', 'role', { name: name || die('Which account?'), dev: true }); console.log(`${j.name} is a developer.`); },
  async revoke(name) { const j = await api('POST', 'role', { name: name || die('Which account?'), dev: false }); console.log(`${j.name} is a player again.`); },
  async token(name) { const j = await api('POST', 'token', { name: name || die('Which account?') }); console.log(j.token); },
  async unlock(name) { await api('PUT', 'account', { name: name || die('Which account?'), data: fullProfile(load()) }); console.log(`${name} now owns every card and ruler (their decks were cleared).`); },
  async reset(name) { await api('PUT', 'account', { name: name || die('Which account?'), data: null }); console.log(`${name} starts fresh: 3 random rulers on their next sign-in.`); },
};

// ---------- cards and encounters ----------
function cardLine(X, d) {
  const stats = d.type === 'unit' ? ` ${d.atk}/${d.def}` : '', cost = d.cost != null ? `${d.cost} mana` : d.tc ? `threat ${d.tc}` : '';
  const fac = d.fac ? X.FACTIONS[d.fac].name : d.enemy ? 'Enemy' : '';
  return `${d.id}  ${d.name}  [${[d.type, stats.trim(), cost, d.rar, fac, d.token ? 'token' : ''].filter(Boolean).join(' · ')}]${(d.kw || []).length ? '\n    ' + d.kw.join(', ') : ''}${d.text ? '\n    ' + d.text : ''}`;
}
function cardCmd(q) {
  const X = load(), s = (q || '').toLowerCase();
  const hits = Object.values(X.CARDS).filter(d => !s || d.id.toLowerCase() === s || d.id.toLowerCase().includes(s) || (d.name || '').toLowerCase().includes(s));
  for (const d of hits.slice(0, 40)) console.log(cardLine(X, d) + '\n');
  console.log(hits.length > 40 ? `…and ${hits.length - 40} more. Narrow the search.` : `${hits.length} found.`);
}
function encCmd(id) {
  const X = load();
  if (!id) { for (const e of X.ENCOUNTERS) console.log(`${e.id.padEnd(14)}${e.name.padEnd(30)}${e.boss ? 'boss ' : ''}life ${e.lifePer}/player, threat ${e.threat || 1}`); return; }
  const e = X.ENCOUNTERS.find(x => x.id === id) || die('No encounter ' + id + '. Try: node scripts/dev.js enc');
  console.log(`${e.name} (${e.id}): ${e.foe}, life ${e.lifePer} per player, threat ${e.threat || 1}${e.boss ? ', boss' : ''}${e.start ? ', starts with ' + e.start.join(', ') : ''}\n`);
  for (const [cid, n] of e.deck) console.log(`${n} × ${cardLine(X, X.CARDS[cid])}`);
}

// ---------- one battle, played by the AI ----------
function board(X, G) {
  const { E } = X, D = id => X.CARDS[id];
  const unit = u => {
    if (!u) return '·'; const s = E.stats(G, u), c = G.c[u], st = c.st || {};
    const tags = [...s.kw, ...['shield', 'emp', 'weak', 'exp'].filter(k => st[k]).map(k => k + ' ' + st[k]), st.stun ? 'stunned' : '', E.locked(G, u) ? 'Locked' : '', c.hidden ? 'face down' : '', c.entered === G.round ? 'new' : ''].filter(Boolean);
    return `${D(c.id).name} ${s.atk}/${s.rem}${tags.length ? ' [' + tags.join(', ') + ']' : ''}`;
  };
  const out = [`Round ${G.round}, ${G.phase}. Party life ${G.life}/${G.lifeMax}, enemy life ${G.elife}/${G.emax}.${G.monarch != null ? ` Monarch: P${G.monarch + 1}.` : ''}`];
  for (let l = 0; l < G.N; l++) {
    if (!G.ally[l] && !G.enemy[l] && !G.aen[l] && !G.een[l]) continue;
    out.push(`  lane ${String(l + 1).padStart(2)} (${G.lanes[l].owners.map(p => 'P' + (p + 1)).join('+')}): ${unit(G.ally[l]).padEnd(44)} vs ${unit(G.enemy[l])}${G.aen[l] ? '  (friendly space: ' + D(G.c[G.aen[l]].id).name + ')' : ''}${G.een[l] ? '  (enemy space: ' + D(G.c[G.een[l]].id).name + ')' : ''}`);
  }
  const its = G.intents.filter(I => !I.done).map((I, i) => `${I.hidden ? '(hidden) ' : ''}${D(G.c[I.uid].id).name} for P${I.for + 1}${I.lane != null ? ' at ' + (I.side || 'e') + (I.lane + 1) : ''}${I.locked ? ' (Locked)' : ''}`);
  if (its.length) out.push('  Intents: ' + its.join('; '));
  for (const P of G.players) out.push(`  ${P.name} (${P.ruler}): mana ${P.mana}/${P.max}, hand ${P.hand.map(u => D(G.c[u].id).name).join(', ') || 'empty'}; deck ${P.deck.length}, grave ${P.grave.length}${P.insight ? ', insight ' + P.insight : ''}${P.edicts.length ? ', edicts ' + P.edicts.map(u => D(G.c[u].id).name).join(', ') : ''}`);
  return out.join('\n');
}
// A scenario file: JSON (or a .js file whose last expression is the object).
function readScenario(f) { const t = fs.readFileSync(f, 'utf8'); return f.endsWith('.js') ? vm.runInNewContext('(' + t.trim().replace(/;$/, '') + ')') : JSON.parse(t); }
// One scenario for battle: from a list, the one whose name contains --only, else the first.
function oneScenario(f) { const x = readScenario(f); if (!Array.isArray(x)) return x; return (opt('only') && x.find(sc => (sc.name || '').includes(opt('only')))) || x[0]; }
function battleCmd() {
  const X = load(), { E, DEVKIT: K } = X, bot = X.BOT.make(X);
  let G;
  try {
    if (opt('state')) {
      const raw = JSON.parse(fs.readFileSync(opt('state'), 'utf8')); G = raw.G || raw;
      if (!G || !G.players || !G.c) die('That file holds no game state.');
      if (opt('scenario')) K.apply(G, oneScenario(opt('scenario')));
    } else {
      const sc = opt('scenario') ? oneScenario(opt('scenario')) : {};
      if (opt('enc')) sc.enc = opt('enc');
      if (opt('rulers')) sc.rulers = opt('rulers').split(',');
      if (opt('seed')) sc.seed = +opt('seed');
      if (opt('life')) sc.life = +opt('life');
      const hand = (opt('hand') || '').split(',').filter(Boolean);
      if (hand.length) { sc.players = sc.players || []; sc.players[0] = { ...(sc.players[0] || {}), hand: [...((sc.players[0] || {}).hand || []), ...hand] }; }
      const foes = (opt('board') || '').split(',').filter(Boolean).map(x => { const [id, lane] = x.split('@'); return { id, lane: +lane || null }; });
      if (foes.length) sc.enemy = [...(sc.enemy || []), ...foes];
      G = K.battleFrom(sc);
    }
  } catch (e) { die('Scenario: ' + e.message); }
  if (flag('json')) { // machine output: the summary only (devkit K.summary)
    if (!flag('show') && opt('rounds') !== '0') K.auto(G, opt('rounds') ? +opt('rounds') + 1 : 'end');
    const out = K.summary(G); if (flag('quiet')) delete out.log;
    console.log(JSON.stringify(out)); if (opt('save')) fs.writeFileSync(opt('save'), JSON.stringify(G)); process.exitCode = out.errs.length ? 2 : 0; return;
  }
  if (flag('show') || opt('rounds') === '0') { console.log(board(X, G)); return; }
  G.auto = true;
  if (G.phase === 'mull') for (const P of G.players) E.mulligan(G, P.i, []);
  const stop = +(opt('rounds') || 30), quiet = flag('quiet');
  let shown = G.log.length, round = G.round, cut = false;
  const flushLog = () => { if (!quiet) for (const L of G.log.slice(shown)) console.log(`  [${L.r}] ${L.m}`); shown = G.log.length; };
  for (let n = 0; n < 20000; n++) {
    if (G.log.length < shown) shown = 0; // the log was trimmed
    if (G.phase === 'won' || G.phase === 'lost') break;
    if (G.round !== round) { flushLog(); console.log('\n' + board(X, G)); round = G.round; if (G.round > stop) { cut = true; break; } }
    if (G.queue.length) { E.resolveNext(G); continue; }
    if (G.phase === 'main') { for (const pi of G.seats) bot.main(G, pi, {}); G.players.forEach(p => (p.passed = true)); E.endMain(G); continue; }
    E.advance(G);
  }
  flushLog();
  if (!cut) console.log('\n' + board(X, G));
  console.log(`\n${G.phase === 'won' ? 'The players won' : G.phase === 'lost' ? 'The players lost' : 'Stopped'} in round ${G.round}.`);
  if ((G.errs || []).length) { console.log('\nEngine errors:'); for (const m of G.errs) console.log('  ' + m); }
  if (opt('save')) { fs.writeFileSync(opt('save'), JSON.stringify(G)); console.log('Saved the game state to ' + opt('save')); }
  process.exitCode = (G.errs || []).length ? 2 : 0;
}

// ---------- tests: scenarios that check themselves ----------
// Each file holds a scenario or a list of them. A scenario's "expect" is checked after its ops and its "play"
// ('round', a round number, 'end'). "seeds": N runs it N times (seeds 1..N) and reports how often it passed;
// "pass": ">= 0.8" sets the share needed (default all). --seeds N overrides; --only TEXT runs names containing TEXT.
function testFiles(paths) {
  const out = [];
  for (const p of paths.length ? paths : [path.join(ROOT, 'scripts', 'scenarios')]) {
    if (fs.statSync(p).isDirectory()) out.push(...testFiles(fs.readdirSync(p).filter(f => /\.(json|js)$/.test(f)).sort().map(f => path.join(p, f))));
    else out.push(p);
  }
  return out;
}
function testCmd() {
  const X = load(), K = X.DEVKIT, results = [], json = flag('json');
  for (const f of testFiles(pos)) {
    let list; try { list = readScenario(f); } catch (e) { results.push({ name: path.basename(f), ok: false, error: 'unreadable: ' + e.message }); continue; }
    list = Array.isArray(list) ? list : [list];
    list.forEach((sc, k) => {
      if (!sc.expect) return; // a scenario with nothing to check is a set-up, not a test
      const name = `${path.basename(f)}${list.length > 1 ? '#' + (k + 1) : ''}${sc.name ? ' ' + sc.name : ''}`;
      if (opt('only') && !name.includes(opt('only'))) return;
      const n = +(opt('seeds') || sc.seeds || 1), runs = [];
      for (let i = 0; i < n; i++) {
        try { const r = K.run(n > 1 ? { ...sc, seed: (sc.seed || 0) + i + 1 } : sc); runs.push({ ok: r.ok, failed: r.checks.filter(c => !c.ok) }); }
        catch (e) { runs.push({ ok: false, error: e.message }); }
      }
      const passed = runs.filter(r => r.ok).length, need = sc.pass ? +String(sc.pass).replace(/[^\d.]/g, '') : 1;
      const first = runs.find(r => !r.ok);
      results.push({ name, ok: passed / n >= need, passed, runs: n, ...(first ? { firstFail: first.error || first.failed } : {}) });
    });
  }
  if (json) console.log(JSON.stringify(results));
  else for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.runs > 1 ? ` (${r.passed}/${r.runs})` : ''}`);
    if (!r.ok) console.log('     ' + (r.error || (typeof r.firstFail === 'string' ? r.firstFail : (r.firstFail || []).map(c => `${c.path}: wanted ${JSON.stringify(c.want)}, got ${JSON.stringify(c.got).slice(0, 200)}`).join('\n     '))));
  }
  if (!json) console.log(`\n${results.filter(r => r.ok).length}/${results.length} passed.`);
  process.exitCode = results.every(r => r.ok) ? 0 : 1;
}

(async () => {
  if (cmd === 'test') return testCmd();
  if (ACCOUNT_CMDS[cmd]) return ACCOUNT_CMDS[cmd](pos[0]);
  if (cmd === 'card') return cardCmd(pos[0]);
  if (cmd === 'enc') return encCmd(pos[0]);
  if (cmd === 'battle') return battleCmd();
  console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
})();
