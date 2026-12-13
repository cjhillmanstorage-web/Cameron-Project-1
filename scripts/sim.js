// Headless playtesting: a greedy bot plays the real engine and cards, and reports how factions, rulers and cards perform.
// Usage: node scripts/sim.js [options]
//   --games N        games per ruler (default 20)
//   --mode run|battle   full runs (default) or single battles against every encounter
//   --players N      players at the table (default 1)
//   --ruler ID       only this ruler (repeatable, comma-separated)
//   --deck random    give each player a random legal deck from the whole faction pool, not the starter deck
//   --cards          print per-card statistics
//   --seed N         base seed
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

function load() {
  const ctx = { console, Math, JSON, Object, Array, Set, Map, Number, String, Boolean, Infinity, isNaN, parseInt, parseFloat, Error, Symbol };
  ctx.globalThis = ctx; vm.createContext(ctx);
  for (const f of ['cardkit.js', 'fac/D.js', 'fac/A.js', 'fac/I.js', 'fac/L.js', 'fac/W.js', 'cards.js', 'engine.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8'), ctx, { filename: f });
  return ctx;
}

// ---------- the bot ----------
function makeBot(X) {
  const { E, CARDS } = X;
  const D = id => CARDS[id];
  const clone = G => JSON.parse(JSON.stringify(G));
  const drain = S => { for (let n = 0; n < 600 && S.queue.length; n++) E.resolveNext(S); };
  // Everyone passes; run the enemy phase and end-of-round triggers, stopping before the next round starts.
  function forward(S) {
    S.sim = true;
    for (let n = 0; n < 4000; n++) {
      if (S.phase === 'won' || S.phase === 'lost') return S;
      if (S.queue.length) { E.resolveNext(S); continue; }
      if (S.phase === 'main') { S.players.forEach(p => (p.passed = true)); E.endMain(S); continue; }
      if (S.phase === 'end') return S;
      E.advance(S);
    }
    return S;
  }
  const unitVal = (S, u) => { const s = E.stats(S, u); let v = s.atk * 1.1 + Math.max(0, s.rem) * 0.7; for (const k of s.kw) v += { Guard: 0.8, Retaliate: 0.6, Overrun: 0.5, Sneak: 0.5, Swift: 0.4, Charge: 0.1, Lurk: 0.4, Nimble: 0.3, Grow: 0.7, Undying: 0.8, Underdog: 0.3, Wither: -0.8 }[k] || 0; const d = D(S.c[u].id); if (d.endRound || d.aura || d.startRound || d.onDie) v += 1; return v; };
  function score(S) {
    if (S.phase === 'lost') return -1e6 + S.elife;
    if (S.phase === 'won') return 1e6 + S.life * 10;
    let v = S.life * 3.2 - S.elife * 3;
    for (const u of S.ally) if (u) v += unitVal(S, u);
    for (const u of S.enemy) if (u) v -= unitVal(S, u) * 1.15;
    for (const e of S.aen) if (e) v += 1.4;
    for (const e of S.een) if (e && S.c[e].owner != null && typeof S.c[e].owner === 'number') v += 1.4;
    for (const P of S.players) v += P.hand.length * 0.6 + (P.insight || 0) * 0.2 + (S.monarch === P.i ? 1.5 : 0) + P.adv.length * 1.2 + P.edicts.length * 2 + (P.counters ? Object.values(P.counters).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0) * 0.15 : 0);
    return v;
  }
  const evalAfter = (G, fn) => { const S = clone(G); S.sim = true; if (fn(S) === false) return null; drain(S); return score(forward(S)); };
  function candidates(G, pi) {
    const P = G.players[pi], out = [];
    for (const uid of E.playable(G, pi)) {
      if (!E.canPlay(G, pi, uid)) continue;
      for (const t of E.playTargets(G, pi, uid)) if (E.cost(G, pi, uid, t) <= P.mana) out.push({ k: 'play', uid, t });
    }
    for (const u of G.ally) {
      if (!u || E.ctl(G, u) !== pi) continue;
      const o = E.mobOptions(G, u);
      for (const t of o.atk) out.push({ k: 'atk', uid: u, t });
      for (const l of o.mv) out.push({ k: 'mv', uid: u, l });
      if (E.canActivate(G, pi, u)) for (const t of E.abilTargets(G, pi, u)) out.push({ k: 'abil', uid: u, t });
    }
    return out;
  }
  const apply = (S, pi, c) => c.k === 'play' ? E.play(S, pi, c.uid, c.t) : c.k === 'atk' ? E.mobilise(S, pi, c.uid, { act: 'atk', tgt: c.t }) : c.k === 'mv' ? E.mobilise(S, pi, c.uid, { act: 'move', lane: c.l }) : E.activate(S, pi, c.uid, c.t);
  function chooseBurn(G, pi) {
    const P = G.players[pi];
    if (P.burnedRound) return null;
    const hand = P.hand.filter(u => E.burnable(G, pi, u)); if (!hand.length) return null;
    const bi = hand.find(u => D(G.c[u].id).burnInstead && P.max >= 4); if (bi) return bi;
    if (P.max >= 8) return null;
    const val = u => { const d = D(G.c[u].id); let v = -(d.cost || 0) + (d.burn ? 3 : 0); if ((d.cost || 0) <= P.max + 1) v -= 2; return v; };
    return hand.sort((a, b) => val(b) - val(a))[0];
  }
  // One player's Main Phase: burn, then keep taking the action that most improves the end-of-round outlook.
  function main(G, pi, stats) {
    const b = chooseBurn(G, pi); if (b) { E.burn(G, pi, b); drain(G); }
    for (let step = 0; step < 30; step++) {
      if (G.phase !== 'main') return;
      const base = evalAfter(G, () => true);
      let best = null, bv = base + 0.05;
      for (const c of candidates(G, pi)) { const v = evalAfter(G, S => apply(S, pi, c)); if (v != null && v > bv) { bv = v; best = c; } }
      if (!best) return;
      const id = G.c[best.uid].id;
      if (!apply(G, pi, best)) return;
      drain(G);
      if (stats && best.k === 'play') { const s = stats[id] || (stats[id] = { plays: 0, gain: 0 }); s.plays++; s.gain += Math.min(60, bv - base); }
      if (stats && best.k === 'abil') { const s = stats[id + ' (ability)'] || (stats[id + ' (ability)'] = { plays: 0, gain: 0 }); s.plays++; s.gain += Math.min(60, bv - base); }
    }
  }
  function battle(cfg, stats) {
    const G = E.newBattle({ ...cfg, ring: !!process.env.RING }); G.sim = true; G.auto = true;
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
    let plan;
    if (job.mode === 'run') { const b = shuffle(['scrappers', 'hexers', 'swarm']); plan = [b[0], b[1], 'rest', b[2], 'warband', 'colossus']; }
    else plan = [job.enc];
    let life = 30 * n; const max = 30 * n; let won = true;
    for (const st of plan) {
      if (st === 'rest') { life = Math.min(max, life + 6 * n); continue; }
      const G = bot.battle({ players, enc: st, life, lifeMax: max, seed: Math.floor(rnd() * 2 ** 31) }, out.cards);
      const e = out.enc[st] || (out.enc[st] = { n: 0, w: 0, rounds: 0, lifeLost: 0 });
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
const games = +(opt('games') || 20), mode = opt('mode') || 'run', np = +(opt('players') || 1), deck = opt('deck') || 'starter', seed0 = +(opt('seed') || 7);
const X = load();
let rulers = X.RULERS.map(r => r.id);
if (opt('ruler')) rulers = opt('ruler').split(',');
const jobs = [];
const encs = mode === 'battle' ? X.ENCOUNTERS.map(e => e.id) : [null];
for (const r of rulers) for (const enc of encs) {
  const table = [r]; for (let i = 1; i < np; i++) table.push(rulers[(rulers.indexOf(r) + i) % rulers.length]);
  const chunks = 4, per = Math.ceil(games / chunks);
  for (let c = 0; c < chunks; c++) jobs.push({ key: r + (enc ? ' vs ' + enc : ''), ruler: r, table, enc, mode, deck, games: Math.min(per, games - c * per), seed: seed0 * 1000 + jobs.length * 7919 + 1 });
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
  console.log(`\n${mode === 'run' ? 'Full runs' : 'Single battles'}, ${np} player${np > 1 ? 's' : ''}, ${deck} decks, ${games} games each (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
  const encOrder = ['scrappers', 'hexers', 'swarm', 'warband', 'colossus'];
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
launch();
