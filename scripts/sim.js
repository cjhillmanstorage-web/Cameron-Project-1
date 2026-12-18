// Headless playtesting: a greedy bot plays the real engine and cards, and reports how factions, rulers and cards perform.
// Usage: node scripts/sim.js [options]
//   --games N        games per ruler (default 20)
//   --mode run|battle   full runs (default) or single battles against every encounter
//   --players N      players at the table, 2 to 4 (default 2)
//   --ruler ID       only this ruler (repeatable, comma-separated)
//   --deck random    give each player a random legal deck from the whole faction pool, not the starter deck
//   --cards          print per-card statistics
//   --seed N         base seed
//   --enc IDS        battle mode: only these encounters (comma-separated)
//   --asc N          run mode: play Ascension N as the campaign plans it (random standards, an elite, the boss).
//                    Without it, runs use the old fixed mix (scrappers, hexers, swarm, warband, colossus).
//   FLAT=1           play on the old straight board (the game itself always uses the ring table)
//   --power          battle mode: print each encounter's power rating and compare it with the campaign table
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

function load() {
  const ctx = { console, Math, JSON, Object, Array, Set, Map, Number, String, Boolean, Infinity, isNaN, parseInt, parseFloat, Error, Symbol };
  ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of ['cardkit.js', 'fac/D.js', 'fac/A.js', 'fac/I.js', 'fac/L.js', 'fac/W.js', 'foes.js', 'cards.js', 'campaign.js', 'engine.js', 'bot.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8'), ctx, { filename: f });
  // SIM_SET='{"wolves":{"lifePer":14},"wolves_b":{"base":"wolves","threat":2}}' changes encounters (or adds variants) for tuning
  if (process.env.SIM_SET) for (const [k, v] of Object.entries(JSON.parse(process.env.SIM_SET))) {
    if (v.base) { const b = ctx.ENCOUNTERS.find(e => e.id === v.base); ctx.ENCOUNTERS.push({ ...b, ...v, id: k, name: k }); } else Object.assign(ctx.ENCOUNTERS.find(e => e.id === k), v);
  }
  return ctx;
}

// ---------- the bot (public/bot.js) ----------
function makeBot(X) {
  const { E } = X, { main } = X.BOT.make(X);
  function battle(cfg, stats) {
    const G = E.newBattle({ ...cfg, ring: !process.env.FLAT }); G.sim = true; G.auto = true;
    for (const P of G.players) E.mulligan(G, P.i, []);
    for (let n = 0; n < 20000; n++) {
      if (G.phase === 'won' || G.phase === 'lost') break;
      if (G.round > 30) { G.phase = 'lost'; break; }
      if (G.queue.length) { E.resolveNext(G); continue; }
      if (G.phase === 'main') { for (const pi of G.seats) main(G, pi, stats); G.players.forEach(p => (p.passed = true)); E.endMain(G); continue; }
      E.advance(G);
    }
    return G;
  }
  return { battle };
}

// ---------- runs ----------
function worker(job) {
  const X = load(), bot = makeBot(X), { CARDS, RULERS, ENCOUNTERS, PLAYER_CARDS, STARTERS } = X;
  let seed = job.seed;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const LIM = { C: 3, U: 2, R: 1 };
  const deckFor = r => {
    if (job.deck !== 'random') return STARTERS ? (STARTERS[r.id] || STARTERS[r.fac]).slice() : PLAYER_CARDS.filter(d => d.fac === r.fac && d.rar === 'C').flatMap(d => [d.id, d.id, d.id]);
    const pool = []; for (const d of PLAYER_CARDS) if (d.fac === r.fac && LIM[d.rar]) for (let k = 0; k < LIM[d.rar]; k++) pool.push(d.id);
    return shuffle(pool).slice(0, (r.deckRule && r.deckRule.size) || 30);
  };
  const out = { games: 0, runWins: 0, enc: {}, rounds: 0, lifeLeft: 0, cards: {}, deckWins: {}, errs: {} };
  for (let g = 0; g < job.games; g++) {
    const rulers = job.table.map(id => RULERS.find(r => r.id === id));
    const players = rulers.map((r, i) => ({ name: 'P' + (i + 1), faction: r.fac, ruler: r.id, deck: deckFor(r) }));
    const n = players.length;
    let plan, stage = null;
    // A planned Ascension: the first event is a rest, as in the fixed mix; the second (after the elite) is skipped.
    if (job.mode === 'run' && job.asc) { let ev = 0; const P = X.CAMPAIGN.plan(job.asc, rnd, () => ev++); plan = P.filter(x => x.k !== 'event' || x.ev === 0).map(x => (x.k === 'event' ? 'rest' : x.enc)); stage = ['Battle 1', 'Battle 2', 'Battle 3', 'Elite', 'Boss']; }
    else if (job.mode === 'run') { const b = shuffle(['scrappers', 'hexers', 'swarm']); plan = [b[0], b[1], 'rest', b[2], 'warband', 'colossus']; }
    else plan = [job.enc];
    let si = 0;
    let life = 30 * n; const max = 30 * n; let won = true;
    for (const st of plan) {
      if (st === 'rest') { life = Math.min(max, life + 6 * n); continue; }
      const G = bot.battle({ players, enc: st, life, lifeMax: max, seed: Math.floor(rnd() * 2 ** 31) }, out.cards);
      const key = stage ? stage[si++] : st, e = out.enc[key] || (out.enc[key] = { n: 0, w: 0, rounds: 0, lifeLost: 0 });
      for (const m of G.errs || []) { const k = m.replace(/c\d+/g, 'c#'); out.errs[k] = (out.errs[k] || 0) + 1; }
      e.n++; e.rounds += G.round; e.lifeLost += life - Math.max(0, G.life);
      if (G.phase !== 'won') { won = false; break; }
      e.w++; life = G.life;
    }
    out.games++; if (won) { out.runWins++; out.lifeLeft += life; }
    for (const p of players) for (const id of new Set(p.deck)) { const s = out.deckWins[id] || (out.deckWins[id] = { n: 0, w: 0 }); s.n++; if (won) s.w++; }
  }
  return out;
}

if (!isMainThread) { parentPort.postMessage(worker(workerData)); return; }

const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; }, flag = k => args.includes('--' + k);
const games = +(opt('games') || 20), mode = opt('mode') || 'run', np = Math.max(2, +(opt('players') || 2)), deck = opt('deck') || 'starter', seed0 = +(opt('seed') || 7);
const X = load();
if (flag('check')) {
  const C = X.CAMPAIGN, probs = C.check();
  console.log('Asc  Floors    Ready  Standard (avg power)                                            Elites (avg)            Boss');
  for (const a of C.summary()) console.log(`${String(a.n).padEnd(5)}${(a.floors[0] + '-' + a.floors[4]).padEnd(10)}${(a.ready ? 'yes' : 'no').padEnd(7)}${(a.standard.join(' ') + ' (' + a.sAvg.toFixed(1) + ')').slice(0, 63).padEnd(64)}${(a.elites.join(' ') + ' (' + a.eAvg.toFixed(1) + ')').padEnd(24)}${a.boss} (${a.bPow})`);
  console.log(probs.length ? '\nProblems:\n' + probs.join('\n') : '\nThe table is consistent: every Ascension has 6+ standard encounters, 2 elites and 1 boss, and power rises.');
  process.exit(probs.length ? 1 : 0);
}
// --table: the encounter table as markdown (every row, then the averages by Ascension), for the design notes.
if (flag('table')) {
  const C = X.CAMPAIGN, R = C.roster, out = [];
  const where = r => (r.kind === 'standard' ? `floors ${r.floors[0]}–${r.floors[1]}` : `Ascension ${r.asc}`);
  out.push('| id | name | kind | floors / Ascension | power | built |', '|---|---|---|---|---:|---|');
  for (const k of ['standard', 'elite', 'boss']) for (const r of R.filter(x => x.kind === k).sort((a, b) => (a.floors ? a.floors[0] - b.floors[0] : a.asc - b.asc)))
    out.push(`| ${r.id} | ${r.name} | ${r.kind} | ${where(r)} | ${r.power} | ${r.built ? '**built**' : 'planned'} |`);
  out.push('', '| Ascension | floors | playable | standard pool (avg power) | elites (avg) | boss (power) |', '|---|---|---|---|---|---|');
  for (const a of C.summary()) out.push(`| ${a.n} | ${a.floors[0]}–${a.floors[4]} | ${a.ready ? '**yes**' : 'no'} | ${a.standard.join(', ')} (${a.sAvg.toFixed(1)}) | ${a.elites.join(', ')} (${a.eAvg.toFixed(1)}) | ${a.boss} (${a.bPow}) |`);
  console.log(out.join('\n')); process.exit(0);
}
let rulers = X.RULERS.map(r => r.id);
if (opt('ruler')) rulers = opt('ruler').split(',');
const jobs = [];
const asc = +(opt('asc') || 0) || null;
if (asc && !X.CAMPAIGN.ready(asc)) { console.error(`Ascension ${asc} isn't built yet.`); process.exit(1); }
const encs = mode === 'battle' ? (opt('enc') ? opt('enc').split(',') : X.ENCOUNTERS.map(e => e.id)) : [null];
for (const r of rulers) for (const enc of encs) {
  const table = [r]; for (let i = 1; i < np; i++) table.push(rulers[(rulers.indexOf(r) + i) % rulers.length]);
  const chunks = 4, per = Math.ceil(games / chunks);
  for (let c = 0; c < chunks; c++) jobs.push({ key: r + (enc ? ' vs ' + enc : ''), ruler: r, table, enc, mode, deck, asc, games: Math.min(per, games - c * per), seed: seed0 * 1000 + jobs.length * 7919 + 1 });
}
const cpu = require('os').cpus().length;
const results = {}, ERRS = {};
let next = 0, running = 0; const t0 = Date.now();
const merge = (a, b) => { a.games += b.games; a.runWins += b.runWins; a.lifeLeft += b.lifeLeft;
  for (const k in b.enc) { const x = a.enc[k] || (a.enc[k] = { n: 0, w: 0, rounds: 0, lifeLost: 0 }); for (const f in b.enc[k]) x[f] += b.enc[k][f]; }
  for (const k in b.cards) { const x = a.cards[k] || (a.cards[k] = { plays: 0, gain: 0 }); x.plays += b.cards[k].plays; x.gain += b.cards[k].gain; }
  for (const k in b.errs || {}) ERRS[k] = (ERRS[k] || 0) + b.errs[k];
  for (const k in b.deckWins) { const x = a.deckWins[k] || (a.deckWins[k] = { n: 0, w: 0 }); x.n += b.deckWins[k].n; x.w += b.deckWins[k].w; } };
function launch() {
  while (running < cpu && next < jobs.length) {
    const job = jobs[next++]; if (job.games <= 0) continue; running++;
    const w = new Worker(__filename, { workerData: job });
    w.on('message', r => { const k = job.key; if (!results[k]) results[k] = { ruler: job.ruler, games: 0, runWins: 0, lifeLeft: 0, enc: {}, cards: {}, deckWins: {} }; merge(results[k], r); });
    w.on('error', e => { console.error(job.key, e); });
    w.on('exit', () => { running--; if (next < jobs.length) launch(); else if (!running) report(); });
  }
}
function report() {
  const pct = (w, n) => (n ? Math.round((100 * w) / n) + '%' : '—');
  console.log(`\n${mode === 'run' ? (asc ? `Ascension ${asc} (floors ${X.CAMPAIGN.floorsOf(asc)[0]}-${X.CAMPAIGN.floorsOf(asc)[4]}) full runs` : 'Full runs') : 'Single battles'}, ${np} player${np > 1 ? 's' : ''}, ${deck} decks, ${games} games each (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
  const encOrder = mode === 'battle' ? encs : asc ? ['Battle 1', 'Battle 2', 'Battle 3', 'Elite', 'Boss'] : ['scrappers', 'hexers', 'swarm', 'warband', 'colossus'];
  if (flag('power')) return power();
  console.log('Ruler'.padEnd(34) + (mode === 'run' ? 'Run win  ' : '') + encOrder.map(e => e.slice(0, 9).padEnd(11)).join('') + 'Avg rounds');
  const allCards = {};
  for (const k of Object.keys(results)) {
    const r = results[k], R = X.RULERS.find(x => x.id === r.ruler);
    let rounds = 0, nb = 0;
    const cols = encOrder.map(e => { const s = r.enc[e]; if (!s) return '—'.padEnd(11); rounds += s.rounds; nb += s.n; return `${pct(s.w, s.n)} ${Math.round(s.lifeLost / s.n)}`.padEnd(11); }).join('');
    console.log(`${(R.name + ' (' + X.FACTIONS[R.fac].name + ')' + (mode === 'battle' ? ' ' + k.split(' vs ')[1] : '')).slice(0, 33).padEnd(34)}${mode === 'run' ? pct(r.runWins, r.games).padEnd(9) : ''}${cols}${(rounds / nb).toFixed(1)}`);
    for (const id in r.cards) { const x = allCards[id] || (allCards[id] = { plays: 0, gain: 0, n: 0, w: 0 }); x.plays += r.cards[id].plays; x.gain += r.cards[id].gain; }
    for (const id in r.deckWins) { const x = allCards[id] || (allCards[id] = { plays: 0, gain: 0, n: 0, w: 0 }); x.n += r.deckWins[id].n; x.w += r.deckWins[id].w; }
  }
  console.log('\n(each encounter column: win rate, then average life lost)');
  const ek = Object.keys(ERRS); if (ek.length) { console.log('\nEngine errors:'); for (const k of ek.sort((a, b) => ERRS[b] - ERRS[a]).slice(0, 25)) console.log(String(ERRS[k]).padStart(5), k); }
  if (flag('cards')) {
    console.log('\nCard'.padEnd(36) + 'Fac  Cost  Plays  Gain/play  Gain/mana  Win% in deck');
    const rows = Object.keys(allCards).map(id => { const base = id.replace(' (ability)', ''); const d = X.CARDS[base]; const c = allCards[id]; return { id, d, c, gp: c.plays ? c.gain / c.plays : 0 }; }).filter(r => r.d);
    rows.sort((a, b) => (a.d.fac || '').localeCompare(b.d.fac || '') || b.gp - a.gp);
    for (const { id, d, c, gp } of rows) console.log(`${(d.name + (id.endsWith('(ability)') ? ' (ability)' : '')).slice(0, 34).padEnd(35)}${(d.fac || '').padEnd(5)}${String(d.cost == null ? '' : d.cost).padEnd(6)}${String(c.plays).padEnd(7)}${gp.toFixed(1).padEnd(11)}${(d.cost ? gp / d.cost : gp).toFixed(1).padEnd(11)}${pct(c.w, c.n)}`);
  }
}
// Power rating: the share of the party's life a battle costs from full life, as a percentage (a lost battle costs all of it).
function power() {
  const tot = {};
  for (const k of Object.keys(results)) for (const e in results[k].enc) { const s = results[k].enc[e], t = tot[e] || (tot[e] = { n: 0, w: 0, lost: 0, rounds: 0 }); t.n += s.n; t.w += s.w; t.lost += s.lifeLost; t.rounds += s.rounds; }
  const T = X.CAMPAIGN ? X.CAMPAIGN.roster : [];
  console.log(`\nPower ratings: ${np} players, ${deck} decks, ${games} games per ruler (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
  console.log('Encounter'.padEnd(34) + 'Battles  Win%   Life lost/player  Rounds  Power  Table');
  const out = {};
  for (const e of encs) { const t = tot[e]; if (!t) continue; const pw = Math.round(100 * t.lost / (t.n * 30 * np)); out[e] = pw;
    const row = T.find(r => r.id === e), name = (X.ENCOUNTERS.find(x => x.id === e) || {}).name || e;
    console.log(`${name.slice(0, 33).padEnd(34)}${String(t.n).padEnd(9)}${(Math.round(100 * t.w / t.n) + '%').padEnd(7)}${(t.lost / t.n / np).toFixed(1).padEnd(18)}${(t.rounds / t.n).toFixed(1).padEnd(8)}${String(pw).padEnd(7)}${row ? row.power : '—'}`); }
  console.log('\nJSON ' + JSON.stringify(out));
  const ek = Object.keys(ERRS); if (ek.length) { console.log('\nEngine errors:'); for (const k of ek.sort((a, b) => ERRS[b] - ERRS[a]).slice(0, 25)) console.log(String(ERRS[k]).padStart(5), k); }
}
launch();
