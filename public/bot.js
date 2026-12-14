// The Dragon Tower: a greedy player bot. It plays AI teammates in the game and plays every seat in the headless playtests (scripts/sim.js).
// For each action it could take, it plays the round out on a copy of the game (everyone passes, the enemy acts) and scores the result.
'use strict';
(function () {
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
  const evalAfter = (G, fn) => { const S = clone(G); S.sim = true; S.auto = true; if (fn(S) === false) return null; drain(S); return score(forward(S)); };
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
  // One step for an AI seat: the action that most improves the end-of-round outlook, or null to pass.
  function best(G, pi) {
    if (G.phase !== 'main') return null;
    const base = evalAfter(G, () => true);
    let b = null, bv = base + 0.05;
    for (const c of candidates(G, pi)) { const v = evalAfter(G, S => apply(S, pi, c)); if (v != null && v > bv) { bv = v; b = c; } }
    return b ? { ...b, gain: bv - base } : null;
  }
  return { main, best, chooseBurn, apply, drain };
}
globalThis.BOT = { make: makeBot };
})();
