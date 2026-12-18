// The Dragon Tower: developer kit (docs/dev-tools.md). Operations that set a battle up in any state, for testing.
// The in-game Dev tools, the DEV console and scripts/dev.js all use these, so a situation built one way can be built the others.
// Numbers are as the screen shows them: players P1..P4 are 1..4, lanes are 1..N. Every operation works on a battle state G.
'use strict';
(function () {
  const K = globalThis.DEVKIT = {};
  const E = () => globalThis.E, D = id => globalThis.CARDS[id];
  const fail = m => { throw new Error(m); };
  const card = id => D(id) || fail(`No card "${id}". Look it up with: node scripts/dev.js card NAME`);
  const pIdx = (G, p) => { const pi = (p == null ? 1 : p) - 1; if (!G.players[pi]) fail(`No player P${p}: this table has ${G.players.length}.`); return pi; };
  // A lane: its number (1..N), or "P1:3" for P1's 3rd lane from their left (seats are shuffled, so tests use these).
  const rel = (G, v) => { const m = /^P(\d):(\d+)$/.exec(String(v)); if (!m) return null; const ls = E().lanesOf(G, pIdx(G, +m[1])); const l = ls[+m[2] - 1]; if (l == null) fail(`P${m[1]} has ${ls.length} lanes, not ${m[2]}.`); return l + 1; };
  K.lane = (G, v) => rel(G, v) || +v;
  // "P1:e3" (the enemy space on P1's 3rd lane) as an absolute ref, "e14".
  const absRef = (G, r) => { const m = /^(P\d):([ae])(\d+)$/.exec(String(r)); return m ? m[2] + rel(G, m[1] + ':' + m[3]) : r; };
  K.ref = absRef;
  const lIdx = (G, l) => { if (rel(G, l)) l = rel(G, l); const x = l - 1; if (!(x >= 0 && x < G.N)) fail(`No lane ${l}: lanes are 1 to ${G.N}.`); return x; };
  const note = (G, m) => E().log(G, 'Dev tools: ' + m);
  // A unit by uid, by "a3"/"e3" (side and lane), or by card id (the first on the board).
  K.find = (G, ref) => {
    if (G.c[ref]) return ref; ref = absRef(G, ref);
    const m = /^([ae])(\d+)$/.exec(String(ref)); if (m) return (m[1] === 'a' ? G.ally : G.enemy)[lIdx(G, +m[2])] || fail(`No unit at ${ref}.`);
    return [...G.ally, ...G.enemy].find(u => u && G.c[u].id === ref) || fail(`No unit "${ref}" on the board.`);
  };
  // Keep only what an operation queued if it asked for triggers.
  const quiet = (G, o, fn) => { const n = G.pend.length; const r = fn(); if (!o.triggers) G.pend.splice(n); else E().flush(G); return r; };

  // ---------- cards in players' zones ----------
  // where: hand, top (of the deck), bottom, shuffle (into the deck), grave, sig (Ruler Zone), curse (shuffled in as a Curse), edict.
  K.add = (G, p, id, where = 'hand', o = {}) => {
    const pi = pIdx(G, p), P = G.players[pi], d = card(id), Ex = E();
    if (where === 'curse') { Ex.addCurse(G, pi, id); return null; }
    const u = Ex.mk(G, id, pi), c = G.c[u];
    if (o.token) c.token = true;
    if (where === 'hand') { c.zone = 'hand'; P.hand.push(u); }
    else if (where === 'top' || where === 'bottom' || where === 'shuffle') { c.zone = 'deck'; if (where === 'top') P.deck.unshift(u); else if (where === 'bottom') P.deck.push(u); else P.deck.splice(Math.floor(Ex.rand(G) * (P.deck.length + 1)), 0, u); }
    else if (where === 'grave') { c.zone = 'grave'; P.grave.push(u); }
    else if (where === 'sig') { c.zone = 'rz'; P.rz.unshift(u); }
    else if (where === 'edict') { if (!d.edict) note(G, `${d.name} isn't an Edict, but it is proclaimed anyway.`); quiet(G, o, () => Ex.addEdict(G, pi, u)); }
    else fail(`Unknown place "${where}". Use hand, top, bottom, shuffle, grave, sig, curse or edict.`);
    note(G, `${d.name} goes to P${pi + 1}'s ${where}.`);
    return u;
  };
  // Empty a player's hand, deck or Graveyard. to: grave or gone (removed from the battle).
  K.empty = (G, p, zone = 'hand', to = 'gone') => {
    const pi = pIdx(G, p), P = G.players[pi], key = { hand: 'hand', deck: 'deck', grave: 'grave', sig: 'rz', edicts: 'edicts' }[zone] || fail('Empty hand, deck, grave, sig or edicts.');
    const out = P[key].splice(0);
    for (const u of out) { if (to === 'grave' && zone !== 'grave' && !G.c[u].token) { G.c[u].zone = 'grave'; P.grave.push(u); } else G.c[u].zone = 'gone'; }
    note(G, `P${pi + 1}'s ${zone} is emptied (${out.length}).`);
    return out.length;
  };
  // Set a player's numbers: mana, max, insight, overload. Missing keys stay as they are.
  K.player = (G, p, o = {}) => {
    const P = G.players[pIdx(G, p)];
    for (const k of ['mana', 'max', 'insight', 'overload']) if (o[k] != null) P[k] = Math.max(0, o[k] | 0);
    if (o.insight != null) P.insight = Math.min(10, P.insight);
    if (o.passed != null) P.passed = !!o.passed;
    return P;
  };
  K.crown = (G, p) => { const pi = pIdx(G, p); quiet(G, {}, () => E().crown(G, pi)); return pi; };

  // ---------- units and spaces ----------
  // A unit onto the board. side: 'a' (friendly) or 'e' (enemy). o: { p (owner or player it faces), dmg, atk, def, kw: [],
  // status: { shield: 2, emp: 1, weak: 1, exp: 1, stun: true }, lock, hidden (face down), fresh (entered this round, so it can't
  // act yet), token, triggers (run its on-play), until: 'round' for the atk/def/kw changes }.
  K.unit = (G, side, id, lane, o = {}) => {
    const Ex = E(), d = card(id); if (d.type !== 'unit') fail(`${d.name} isn't a unit.`);
    const arr = side === 'a' ? G.ally : side === 'e' ? G.enemy : fail('side is a (friendly) or e (enemy).');
    let l = lane == null ? null : lIdx(G, lane);
    const pi = o.p != null ? pIdx(G, o.p) : l != null ? G.lanes[l].owners[0] : 0;
    if (l == null) l = Ex.lanesOf(G, pi).find(x => !arr[x]);
    if (l == null) fail(`No empty ${side === 'a' ? 'friendly' : 'enemy'} space in P${pi + 1}'s lanes.`);
    if (arr[l]) { if (!o.replace) fail(`Lane ${l + 1} already has ${Ex.cname(G, arr[l])} (pass replace: true).`); K.remove(G, arr[l]); }
    const owner = side === 'a' ? pi : Ex.foeFor(G, pi), u = Ex.mk(G, id, owner);
    if (side === 'e') G.c[u].for = pi;
    if (o.token || d.token) G.c[u].token = true;
    quiet(G, o, () => Ex.enter(G, u, side, l, { hidden: !!o.hidden, played: !!o.triggers }));
    G.c[u].entered = o.fresh ? G.round : G.round - 1;
    K.set(G, u, o);
    note(G, `${d.name} is put into lane ${l + 1} (${side === 'a' ? 'friendly' : 'enemy'}).`);
    return u;
  };
  // Change a unit on the board (see K.unit for o).
  K.set = (G, ref, o = {}) => {
    const Ex = E(), u = K.find(G, ref), c = G.c[u];
    if (o.dmg != null) c.dmg = Math.max(0, o.dmg | 0);
    if (o.atk || o.def || (o.kw && o.kw.length)) Ex.mod(G, u, { atk: o.atk | 0, def: o.def | 0, kw: o.kw || [], label: 'Dev tools', until: o.until === 'round' ? 'round' : undefined }, 'Dev tools');
    for (const [k, n] of Object.entries(o.status || {})) { if (!['shield', 'emp', 'weak', 'exp', 'stun'].includes(k)) fail(`Statuses: shield, emp, weak, exp, stun (not ${k}).`); if (n) Ex.status(G, u, k, n === true ? 1 : n); }
    if (o.lock) Ex.lock(G, u);
    if (o.rooted) c.rooted = true;
    if (o.ready) { c.entered = Math.min(c.entered, G.round - 1); c.mob = 0; c.atks = 0; c.actUsed = false; }
    if (o.hidden != null && c.side === 'a') c.hidden = !!o.hidden;
    if (o.inspired) c.insp = (c.insp || 0) + (o.inspired | 0 || 1);
    return u;
  };
  // Move a unit to another space on its side with no triggers (an effect's move, not a Mobilise).
  K.move = (G, ref, lane) => {
    const u = K.find(G, ref), c = G.c[u], arr = c.side === 'a' ? G.ally : G.enemy, l = lIdx(G, lane);
    if (arr[l] && arr[l] !== u) fail(`Lane ${lane} is taken.`);
    arr[c.lane] = null; arr[l] = u; c.lane = l; return u;
  };
  // Destroy (with Last Words, Undying and the rest) or remove (silently, as if it was never there).
  K.kill = (G, ref) => { const u = K.find(G, ref); E().destroy(G, u, 'by the dev tools'); E().flush(G); E().check(G); return u; };
  K.remove = (G, ref) => { const u = K.find(G, ref), c = G.c[u]; (c.side === 'a' ? G.ally : G.enemy)[c.lane] = null; c.zone = 'gone'; return u; };
  K.hurt = (G, ref, n) => { const u = K.find(G, ref); E().dmgUnit(G, u, n, null, false); E().flush(G); E().check(G); return u; };
  K.clear = (G, side = 'e', how = 'remove') => { let n = 0; for (const u of (side === 'a' ? G.ally : G.enemy).slice()) if (u) { (how === 'kill' ? K.kill : K.remove)(G, u); n++; } return n; };
  // An enchant or trap onto a space. side: 'a' (a friendly space: a foe's trap, or your enchant) or 'e' (an enemy space: your trap).
  K.space = (G, side, id, lane, o = {}) => {
    const Ex = E(), d = card(id), l = lIdx(G, lane), pi = o.p != null ? pIdx(G, o.p) : G.lanes[l].owners[0];
    const owner = d.enemy ? Ex.foeFor(G, pi) : pi, u = Ex.mk(G, id, owner);
    if (d.enemy) G.c[u].for = pi;
    Ex.attach(G, u, side, l); if (o.hidden) G.c[u].hidden = true;
    note(G, `${d.name} is put on ${side === 'a' ? 'friendly' : 'enemy'} space ${l + 1}.`);
    return u;
  };

  // ---------- the foes ----------
  const foeOf = (G, p) => E().foeFor(G, pIdx(G, p));
  // Threat of the foe facing player p (for a boss, its Threat against that player).
  K.threat = (G, p, n) => { const fk = foeOf(G, p), f = G.foes[fk]; if (f.boss) f.tp[pIdx(G, p)] = n; else f.threat = n; return n; };
  // Cards on top of the foe's deck (the first id is drawn first), so the next reveal shows them.
  K.foeTop = (G, p, ids) => { const fk = foeOf(G, p), f = G.foes[fk]; const us = [].concat(ids).map(id => { card(id); const u = E().mk(G, id, fk); G.c[u].zone = 'fdeck'; return u; }); f.deck.unshift(...us); return us; };
  // An enemy card revealed as an intent for player p right now, placed and aimed by the same rules as a normal reveal.
  // o: { hidden, lane (force its space), speed ('fast' or 'slow') }.
  K.intent = (G, p, id, o = {}) => {
    const Ex = E(), pi = pIdx(G, p), fk = Ex.foeFor(G, pi), d = card(id);
    const u = Ex.mk(G, id, fk), taken = new Set(G.intents.filter(I => !I.done && I.side === 'e' && I.lane != null).map(I => I.lane)), takenEn = new Set(G.intents.filter(I => !I.done && I.side === 'a' && I.lane != null).map(I => I.lane));
    const I = Ex.makeIntent(G, u, fk, pi, taken, takenEn);
    if (o.lane != null) { I.lane = lIdx(G, o.lane); I.side = I.side || (d.type === 'unit' ? 'e' : 'a'); I.why = 'Placed by the dev tools'; }
    if (o.speed) I.speed = o.speed;
    if (o.hidden) I.hidden = true;
    G.c[u].zone = 'intent'; G.intents.push(I);
    note(G, `${G.foes[fk].name} reveals ${d.name} for P${pi + 1}.`);
    return I;
  };
  // Remove the intents not yet resolved (all, or player p's). Their cards go to the bottom of the foe's deck.
  K.clearIntents = (G, p) => {
    const pi = p == null ? null : pIdx(G, p); let n = 0;
    G.intents = G.intents.filter(I => { if (I.done || (pi != null && I.for !== pi)) return true; G.c[I.uid].zone = 'fdeck'; G.foes[I.foe].deck.push(I.uid); n++; return false; });
    G.queue = G.queue.filter(it => it.type !== 'intent'); return n;
  };
  K.revealAll = G => { for (const I of G.intents) I.hidden = false; };

  // ---------- the battle ----------
  // life, lifeMax, elife, emax, round, seed. Setting life past its maximum raises the maximum.
  K.battle = (G, o = {}) => {
    if (o.lifeMax != null) G.lifeMax = o.lifeMax; if (o.life != null) { G.life = o.life; G.lifeMax = Math.max(G.lifeMax, o.life); }
    if (o.emax != null) G.emax = o.emax; if (o.elife != null) { G.elife = o.elife; G.emax = Math.max(G.emax, o.elife); }
    if (o.round != null) G.round = Math.max(1, o.round | 0);
    if (o.seed != null) G.seed = o.seed >>> 0 || 1;
    E().check(G); return G;
  };
  // Run the game forward (everyone passes, the enemy acts) until a stop: main (the next Main Phase), enemy, end, or round N.
  K.skip = (G, to = 'main') => {
    const Ex = E(), r0 = G.round, ph0 = G.phase;
    const done = () => (typeof to === 'number' ? G.round >= to && G.phase === 'main' : to === 'main' ? G.phase === 'main' && (G.round > r0 || ph0 !== 'main') : G.phase === to && !G.queue.length);
    for (let n = 0; n < 20000 && !done(); n++) {
      if (G.phase === 'won' || G.phase === 'lost') break;
      if (G.phase === 'mull') { for (const P of G.players) Ex.mulligan(G, P.i, []); continue; }
      if (G.queue.length) { Ex.resolveNext(G); continue; }
      if (G.phase === 'main') { G.players.forEach(p => (p.passed = true)); Ex.endMain(G); continue; }
      Ex.advance(G);
    }
    return G.phase;
  };

  // ---------- acting as a player ----------
  // A card a player holds: a uid, or a card id looked for in their hand, Ruler Zone, Adventures, then Graveyard (Flashback).
  const held = (G, pi, ref) => {
    if (G.c[ref]) return ref; const P = G.players[pi];
    return [...P.hand, ...P.rz, ...P.adv, ...P.grave].find(u => G.c[u].id === ref) || fail(`P${pi + 1} holds no "${ref}". Add it first: add(G, ${pi + 1}, '${ref}').`);
  };
  // Targets are written as the screen shows them: a3 / e3 (the friendly or enemy unit or space in lane 3), l3 (lane 3),
  // i2 (the 2nd intent), life (the players), none. Two targets: a3+a4. A Shift with a destination: e3>4. Nothing: the first legal one.
  const tname = (G, t) => {
    if (!t) return '?';
    let s = t.k === 'unit' ? (G.c[t.uid].side === 'a' ? 'a' : 'e') + (G.c[t.uid].lane + 1) : t.k === 'space' || t.k === 'espace' ? t.side + (t.lane + 1) : t.k === 'lane' ? 'l' + (t.lane + 1) : t.k === 'intent' ? 'i' + (t.idx + 1) : t.k === 'player' ? 'life' : t.k;
    if (t.uid2) s += '+' + (G.c[t.uid2].side === 'a' ? 'a' : 'e') + (G.c[t.uid2].lane + 1);
    if (t.to != null) s += '>' + (t.to + 1);
    return (t.adv ? 'adv:' : '') + s;
  };
  K.tname = tname;
  const pickT = (G, list, spec, what) => {
    if (!list.length) fail(`${what} has no legal target right now.`);
    if (spec == null || spec === '') return list[0];
    spec = String(spec).split('+').map(x => x.replace(/^(P\d:[ae]\d+)/, y => absRef(G, y)).replace(/^P(\d):l(\d+)$/, (y, p, n) => 'l' + rel(G, `P${p}:${n}`))).join('+');
    const t = list.find(x => tname(G, x) === spec) || list.find(x => tname(G, x).replace(/^adv:/, '') === spec);
    return t || fail(`${what} can't target ${spec}. Legal: ${list.map(x => tname(G, x)).join(', ')}`);
  };
  K.targets = (G, p, ref) => { const pi = pIdx(G, p), u = held(G, pi, ref); return E().playTargets(G, pi, u).map(t => tname(G, t)); };
  // Play a card (o.free: give the mana it costs first). The Queue is left as the game leaves it: call resolve to finish it.
  K.play = (G, p, ref, spec, o = {}) => {
    const Ex = E(), pi = pIdx(G, p), u = held(G, pi, ref), name = Ex.cname(G, u);
    if (G.phase !== 'main') fail(`Cards are played in the Main Phase (now: ${G.phase}). skip(G, 'main') first.`);
    const t = pickT(G, Ex.playTargets(G, pi, u), spec, name);
    if (o.free) G.players[pi].mana += Ex.cost(G, pi, u, t);
    if (Ex.play(G, pi, u, t) === false) fail(`${name} can't be played (mana ${G.players[pi].mana}, it costs ${Ex.cost(G, pi, u, t)}).`);
    return t;
  };
  K.abil = (G, p, ref, spec) => {
    const Ex = E(), pi = pIdx(G, p), u = K.find(G, ref), t = pickT(G, Ex.abilTargets(G, pi, u), spec, Ex.cname(G, u) + "'s Order");
    if (Ex.activate(G, pi, u, t) === false) fail(`${Ex.cname(G, u)}'s Order can't be used now.`); return t;
  };
  // Mobilise a friendly unit: act 'atk' with a target (e3, l3) or 'move' with a lane number.
  K.mob = (G, p, ref, act, spec) => {
    const Ex = E(), pi = pIdx(G, p), u = K.find(G, ref), o = Ex.mobOptions(G, u), name = Ex.cname(G, u);
    const ch = act === 'move' ? { act: 'move', lane: lIdx(G, spec) } : { act: 'atk', tgt: pickT(G, o.atk, spec, name + "'s attack") };
    if (Ex.mobilise(G, pi, u, ch) === false) fail(`${name} can't ${act === 'move' ? 'move to lane ' + spec : 'attack'} now. Moves: ${o.mv.map(l => l + 1).join(', ') || 'none'}.`); return ch;
  };
  K.burn = (G, p, ref) => { const pi = pIdx(G, p), u = held(G, pi, ref); if (E().burn(G, pi, u) === false) fail(`${E().cname(G, u)} can't be burned now.`); return u; };
  K.pass = (G, p) => { if (p == null) G.players.forEach(P => (P.passed = true)); else G.players[pIdx(G, p)].passed = true; };
  // Resolve everything waiting in the Queue.
  K.resolve = G => { const Ex = E(); let n = 0; while (G.queue.length && n < 2000 && G.phase !== 'won' && G.phase !== 'lost') { Ex.resolveNext(G); n++; } return n; };

  // ---------- reading a battle: summary, checks, play-out ----------
  // The state as plain data, keyed the way tests name things: a3/e3 (units), P1.. (players), sa3/se3 (spaces).
  K.summary = G => {
    const Ex = E(), out = { round: G.round, phase: G.phase, life: G.life, lifeMax: G.lifeMax, elife: G.elife, emax: G.emax, monarch: G.monarch == null ? null : 'P' + (G.monarch + 1), queue: G.queue.length };
    const unit = u => { const c = G.c[u], s = Ex.stats(G, u), st = {}; for (const k of ['shield', 'emp', 'weak', 'exp']) if (c.st && c.st[k]) st[k] = c.st[k]; if (c.st && c.st.stun) st.stun = true;
      return { id: c.id, name: D(c.id).name, atk: s.atk, def: s.def, rem: s.rem, dmg: c.dmg || 0, kw: s.kw, st, hidden: !!c.hidden, locked: Ex.locked(G, u), fresh: c.entered === G.round, owner: Ex.isP(c.owner) ? 'P' + (c.owner + 1) : c.owner, for: c.for != null ? 'P' + (c.for + 1) : undefined }; };
    for (let l = 0; l < G.N; l++) {
      if (G.ally[l]) out['a' + (l + 1)] = unit(G.ally[l]); if (G.enemy[l]) out['e' + (l + 1)] = unit(G.enemy[l]); // empty spaces are left out
      if (G.aen[l]) out['sa' + (l + 1)] = G.c[G.aen[l]].id; if (G.een[l]) out['se' + (l + 1)] = G.c[G.een[l]].id;
    }
    out.allies = G.ally.filter(Boolean).length; out.enemies = G.enemy.filter(Boolean).length;
    const ids = a => a.map(u => G.c[u].id);
    G.players.forEach((P, i) => { out['P' + (i + 1)] = { ruler: P.ruler, mana: P.mana, max: P.max, insight: P.insight, overload: P.overload, passed: P.passed, lanes: Ex.lanesOf(G, i).map(l => l + 1),
      hand: ids(P.hand), deck: P.deck.length, top: ids(P.deck.slice(0, 3)), grave: ids(P.grave), edicts: ids(P.edicts), rz: P.rz.length }; });
    out.foes = {}; for (const [k, f] of Object.entries(G.foes)) out.foes[k] = { name: f.name, threat: f.threat, tp: f.tp, deck: f.deck.length, top: ids(f.deck.slice(0, 3)), grave: f.grave.length };
    out.intents = G.intents.map(I => ({ p: I.for + 1, id: G.c[I.uid].id, at: I.lane != null ? (I.side || 'e') + (I.lane + 1) : null, tgt: I.tgt ? K.tname(G, I.tgt) : null, speed: I.speed, hidden: !!I.hidden, done: !!I.done, locked: !!I.locked, cancelled: !!I.cancelled }));
    out.errs = (G.errs || []).slice(); out.log = G.log.slice(-80).map(L => `[${L.r}] ${L.m}`);
    return out;
  };
  // Checks on the summary. expect: { "path": want }. A path walks the summary (e3.atk, P1.hand.length, log).
  // want: a value (equal), null (nothing there), or a string with an operator: ">= 20", "< 3", "!= 0", "has d_tracker"
  // (an array holds it, or a text or the log contains it), "!has Ambush".
  K.check = (G, expect = {}) => {
    const S = K.summary(G), get = path => absRef(G, path.split('.')[0]).concat(path.includes('.') ? path.slice(path.indexOf('.')) : '').split('.').reduce((o, k) => (o == null ? undefined : o[k]), S);
    return Object.entries(expect).map(([path, want]) => {
      const got = get(path); let ok;
      const m = typeof want === 'string' && /^(>=|<=|!=|>|<|=|!has |has )\s*(.*)$/.exec(want);
      if (!m) ok = JSON.stringify(got === undefined ? null : got) === JSON.stringify(want);
      else {
        const [, op, raw] = m, n = Number(raw), v = raw === '' || isNaN(n) ? raw : n;
        const has = () => (Array.isArray(got) ? (path === 'log' || path === 'errs' ? got.some(x => String(x).includes(raw)) : got.includes(v) || got.includes(raw)) : String(got).includes(raw));
        ok = op === '>=' ? got >= v : op === '<=' ? got <= v : op === '>' ? got > v : op === '<' ? got < v : op === '!=' ? JSON.stringify(got) !== JSON.stringify(v) : op === '=' ? JSON.stringify(got) === JSON.stringify(v) : op.trim() === 'has' ? has() : !has();
      }
      return { path, want, got: got === undefined ? null : got, ok: !!ok };
    });
  };
  // The AI teammates (bot.js) play every seat. to: 'round' (to the next Main Phase), a round number (to its Main Phase), or 'end'.
  let BOTM = null;
  K.auto = (G, to = 'end') => {
    const Ex = E(), bot = BOTM || (BOTM = globalThis.BOT.make(globalThis)), r0 = G.round, auto = G.auto; G.auto = true;
    const stop = () => G.phase === 'won' || G.phase === 'lost' || (to !== 'end' && G.phase === 'main' && !G.queue.length && (to === 'round' ? G.round > r0 : G.round >= to));
    for (let n = 0; n < 40000 && !stop(); n++) {
      if (G.round > 40) break;
      if (G.phase === 'mull') { for (const P of G.players) Ex.mulligan(G, P.i, []); continue; }
      if (G.queue.length) { Ex.resolveNext(G); continue; }
      if (G.phase === 'main') { for (const pi of G.seats) if (!G.players[pi].passed) bot.main(G, pi, {}); G.players.forEach(p => (p.passed = true)); Ex.endMain(G); continue; }
      Ex.advance(G);
    }
    G.auto = auto; return G.phase;
  };
  // The battle as it stands, written as a scenario (board, hands, numbers and intents; not decks or Graveyards).
  K.toScenario = G => {
    const unit = u => { const c = G.c[u], o = { id: c.id, lane: c.lane + 1 }; if (c.dmg) o.dmg = c.dmg; if (c.hidden) o.hidden = true; if (c.entered === G.round) o.fresh = true;
      for (const k of ['shield', 'emp', 'weak', 'exp']) if (c.st && c.st[k]) (o.status = o.status || {})[k] = c.st[k];
      const m = (c.mods || []).reduce((a, x) => ({ atk: a.atk + (x.atk || 0), def: a.def + (x.def || 0), kw: [...a.kw, ...(x.kw || [])] }), { atk: 0, def: 0, kw: [] });
      if (m.atk) o.atk = m.atk; if (m.def) o.def = m.def; if (m.kw.length) o.kw = [...new Set(m.kw)]; return o; };
    return { enc: G.enc, rulers: G.players.map(P => P.ruler), round: G.round, life: G.life, lifeMax: G.lifeMax, elife: G.elife, emax: G.emax,
      players: G.players.map(P => ({ clearHand: true, hand: P.hand.map(u => G.c[u].id), mana: P.mana, max: P.max, insight: P.insight || undefined, monarch: G.monarch === P.i || undefined })),
      ally: G.ally.filter(Boolean).map(unit), enemy: G.enemy.filter(Boolean).map(unit),
      intents: G.intents.filter(I => !I.done).map(I => ({ p: I.for + 1, id: G.c[I.uid].id, hidden: I.hidden || undefined })) };
  };
  // One whole test: build the battle, play it out if sc.play says so ('round', a round number, 'end'), then check sc.expect.
  K.run = (sc = {}) => {
    const G = K.battleFrom(sc);
    if (sc.play != null) K.auto(G, sc.play);
    const checks = K.check(G, sc.expect || {});
    if (sc.expect && !('errs' in sc.expect) && (G.errs || []).length) checks.push({ path: 'errs', want: [], got: G.errs.slice(), ok: false });
    return { G, checks, ok: checks.every(c => c.ok) };
  };

  // ---------- scenarios ----------
  // A whole situation in one object (docs/dev-tools.md lists every key). Applied to G in order: battle numbers, players,
  // units, spaces, foes, intents, then any raw ops ([name, ...args] calls of the operations above).
  K.apply = (G, sc = {}) => {
    const Ex = E();
    if (G.phase === 'mull' && !sc.mulligan) for (const P of G.players) Ex.mulligan(G, P.i, []);
    // A scenario starts in a Main Phase: the first one, or the one skipTo names (a round number, or 'enemy' or 'end').
    if (sc.skipTo != null) K.skip(G, sc.skipTo); else if (G.phase !== 'main') K.skip(G, 'main');
    K.battle(G, sc);
    (sc.players || []).forEach((po, k) => {
      if (!po) return; const p = po.p || k + 1;
      for (const z of ['hand', 'deck', 'grave']) if (po['clear' + z[0].toUpperCase() + z.slice(1)]) K.empty(G, p, z);
      for (const [key, where] of [['hand', 'hand'], ['top', 'top'], ['bottom', 'bottom'], ['shuffle', 'shuffle'], ['grave', 'grave'], ['curses', 'curse'], ['edicts', 'edict']]) for (const id of po[key] || []) K.add(G, p, id, where);
      K.player(G, p, po);
      if (po.monarch) K.crown(G, p);
    });
    for (const [side, key] of [['a', 'ally'], ['e', 'enemy']]) for (const u of sc[key] || []) K.unit(G, side, u.id, u.lane, u);
    for (const s of sc.spaces || []) K.space(G, s.side || 'e', s.id, s.lane, s);
    for (const f of sc.foes || []) { const p = f.p || 1; if (f.threat != null) K.threat(G, p, f.threat); if (f.top) K.foeTop(G, p, f.top); }
    if (sc.intents) { if (sc.intents.replace !== false) K.clearIntents(G); for (const I of sc.intents.list || sc.intents) if (I && I.id) K.intent(G, I.p || 1, I.id, I); }
    for (const op of sc.ops || []) { const [name, ...a] = op; if (typeof K[name] !== 'function' || name === 'apply') fail(`Unknown op "${name}".`); K[name](G, ...a); }
    Ex.flush(G); Ex.check(G);
    return G;
  };
  // A new battle from a scenario: { enc, rulers: [ids], seed, ...everything K.apply takes }.
  K.battleFrom = (sc = {}) => {
    const Ex = E(), rulers = (sc.rulers || ['r_minsabre', 'r_ktessa']).map(id => globalThis.RULERS.find(r => r.id === id) || fail(`No ruler ${id}.`));
    const enc = sc.enc || 'scrappers'; if (!globalThis.ENCOUNTERS.some(e => e.id === enc)) fail(`No encounter ${enc}.`);
    const n = rulers.length, decks = sc.decks || [];
    const players = rulers.map((r, i) => ({ name: 'P' + (i + 1), faction: r.fac, ruler: r.id, deck: (decks[i] || globalThis.STARTERS[r.id] || globalThis.STARTERS[r.fac]).slice() }));
    const G = Ex.newBattle({ players, enc, life: sc.startLife || 30 * n, lifeMax: 30 * n, seed: sc.seed || 1, ring: true });
    return K.apply(G, sc);
  };
})();
