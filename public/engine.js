// Demo rules engine, following rulebook draft 12. Throwaway prototype code.
// All state lives in one plain JSON object (G), so it can be cloned for the live preview and saved.
'use strict';
(function () {
  const E = globalThis.E = {};
  const D = id => globalThis.CARDS[id];

  // ---------- basics ----------
  E.rand = G => { let t = (G.seed = (G.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  E.shuffle = (G, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(E.rand(G) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  E.pick = (G, a) => a[Math.floor(E.rand(G) * a.length)];
  const log = E.log = (G, m, c) => { if (G.sim) return; G.log.push({ r: G.round, m, c: c || '' }); if (G.log.length > 400) G.log.splice(0, G.log.length - 400); };
  const ev = (G, e) => { G.ev.push(e); if (!G.sim && G.ev.length > 300) G.ev.splice(0, G.ev.length - 300); };
  E.isP = o => typeof o === 'number';
  E.D = D;
  E.cname = (G, uid) => D(G.c[uid].id).name;
  E.who = (G, o) => (E.isP(o) ? G.players[o].name : G.foes[o] ? G.foes[o].name : 'Enemy');
  E.mk = (G, id, owner) => { const uid = 'c' + (G.nid++); G.c[uid] = { uid, id, owner, zone: 'new' }; return uid; };
  // On a ring board (G.wrap) the last lane sits beside the first, so every seat has a neighbour on both sides.
  // A player's lanes are listed left to right from their own seat, which on a ring can run across lane 0.
  E.lanesOf = (G, pi) => { const o = []; for (let l = 0; l < G.N; l++) if (G.lanes[l].owners.includes(pi)) o.push(l);
    if (G.wrap && o.length < G.N) { const k = o.findIndex(l => !o.includes((l - 1 + G.N) % G.N)); if (k > 0) return [...o.slice(k), ...o.slice(0, k)]; } return o; };
  E.step = (G, l, d) => { const x = l + d; if (G.wrap) return ((x % G.N) + G.N) % G.N; return x >= 0 && x < G.N ? x : null; };
  E.dist = (G, a, b) => { const d = Math.abs(a - b); return G.wrap ? Math.min(d, G.N - d) : d; };
  // Which way from one lane to another: 1 to the right, -1 to the left (the short way round on a ring).
  E.sdir = (G, from, to) => { if (!G.wrap) return Math.sign(to - from); const d = (((to - from) % G.N) + G.N) % G.N; return d === 0 ? 0 : d <= G.N / 2 ? 1 : -1; };
  // Where a lane comes in a player's left-to-right order.
  E.lpos = (G, pi, l) => { if (!G.wrap) return l; const o = E.lanesOf(G, pi), i = o.indexOf(l); return i < 0 ? G.N + l : i; };
  E.adj = (G, l) => (l == null ? [] : [...new Set([E.step(G, l, -1), E.step(G, l, 1)])].filter(x => x != null && x !== l));
  E.threat = (G, l) => [...new Set([E.step(G, l, -1), l, E.step(G, l, 1)])].filter(x => x != null);
  E.units = (G, side) => (side === 'a' ? G.ally : G.enemy).filter(Boolean);
  E.ln = l => 'lane ' + (l + 1);
  const tieSort = tie => (a, b) => (tie === '→' ? b - a : a - b);
  // Tie-breaks read as a player sees their lanes, looking in from the outside of the board: ← prefers their leftmost lane, → their rightmost.
  const seatSort = (G, pi, tie) => (a, b) => (tie === '→' ? E.lpos(G, pi, b) - E.lpos(G, pi, a) : E.lpos(G, pi, a) - E.lpos(G, pi, b));
  E.seatSort = seatSort;
  // Which player a lane faces when reading ties: the given player if the lane is theirs, otherwise its first owner.
  E.laneSeat = (G, l, pi) => { const o = G.lanes[l] ? G.lanes[l].owners : []; return pi != null && o.includes(pi) ? pi : o[0]; };
  // Your shared lanes: lanes you share with a neighbouring player.
  E.sharedLanes = (G, pi) => E.lanesOf(G, pi).filter(l => G.lanes[l].owners.length > 1);
  E.isShared = (G, l) => !!(G.lanes[l] && G.lanes[l].owners.length > 1);

  // ---------- setup ----------
  E.newBattle = cfg => {
    const n = cfg.players.length;
    const G = { v: 1, seed: (cfg.seed >>> 0) || 1, nid: 1, clock: 1, round: 0, phase: 'mull', stage: '', c: {}, players: [], foes: {},
      queue: [], pend: [], log: [], ev: [], intents: [], gauras: [], acted: {}, enc: cfg.enc, sim: false, eDeckOuts: 0, chain: 0, phased: false, monarch: null, monarchDraw: 1, hits: {} };
    const enc = ENCOUNTERS.find(e => e.id === cfg.enc);
    G.seats = E.shuffle(G, [...Array(n).keys()]); // seat s holds player G.seats[s]
    // A ring board joins the last seat to the first with one more shared lane.
    G.ring = !!cfg.ring; G.wrap = G.ring && n > 1;
    G.N = n === 1 ? 7 : 7 * n - (G.wrap ? 0 : 1);
    G.lanes = Array.from({ length: G.N }, () => ({ owners: [] }));
    if (n === 1) G.lanes.forEach(L => (L.owners = [0]));
    else G.seats.forEach((p, s) => { for (let k = 0; k < 6; k++) G.lanes[s * 7 + k].owners = [p]; if (s < n - 1 || G.wrap) G.lanes[s * 7 + 6].owners = [p, G.seats[(s + 1) % n]]; });
    for (const k of ['ally', 'enemy', 'aen', 'een']) G[k] = Array(G.N).fill(null);
    G.life = cfg.life; G.lifeMax = cfg.lifeMax;
    cfg.players.forEach((pc, i) => {
      const P = { i, name: pc.name, faction: pc.faction, ruler: pc.ruler, seat: G.seats.indexOf(i), deck: [], hand: [], grave: [], removed: [], rz: [],
        adv: [], edicts: [], disc: [], cdisc: [], insight: 0, overload: 0, ovNow: 0, playsR: 0, ordersR: 0, sigR: 0, twice: 0, peek: null,
        mana: 0, max: 0, burnedRound: false, passed: false, mull: false, deckOuts: 0, unitsRound: 0, sigUsed: false,
        n: { spells: 0, spellsR: 0, forb: 0, forbR: 0, deaths: 0, deathsR: 0, cancels: 0, cancelsR: 0, forms: 0, advs: 0 } };
      G.players.push(P);
      const rd = D(pc.ruler);
      for (const id of pc.deck) { const u = E.mk(G, id, i); G.c[u].zone = 'deck'; P.deck.push(u); }
      for (const id of rd.deckCurses || []) { const u = E.mk(G, id, i); Object.assign(G.c[u], { zone: 'deck', token: true }); P.deck.push(u); }
      E.shuffle(G, P.deck);
      P.ruid = E.mk(G, pc.ruler, i); G.c[P.ruid].zone = 'ruler';
      for (let k = 0; k < (rd.sigN || 1); k++) { const sig = E.mk(G, rd.sig, i); G.c[sig].zone = 'rz'; P.rz.push(sig); }
    });
    const deckOf = () => { const a = []; for (const [id, k] of enc.deck) for (let j = 0; j < k; j++) a.push(id); return a; };
    const mkFoe = (k, facing) => { const f = { k, name: enc.foe + (enc.boss || n === 1 ? '' : ' ' + (facing + 1)), boss: !!enc.boss, facing, threat: enc.threat || 1, tp: {}, deck: [], grave: [] };
      for (const id of deckOf()) { const u = E.mk(G, id, k); G.c[u].zone = 'fdeck'; f.deck.push(u); } E.shuffle(G, f.deck); G.foes[k] = f; };
    if (enc.boss) mkFoe('f0', null); else for (let i = 0; i < n; i++) mkFoe('f' + i, i);
    G.elife = G.emax = enc.lifePer * n;
    if (enc.start) for (const pi of G.seats) for (const id of enc.start) {
      const lanes = E.lanesOf(G, pi).filter(l => !G.enemy[l]); const mid = lanes[Math.floor(lanes.length / 2)];
      const u = E.mk(G, id, E.foeFor(G, pi)); G.c[u].for = pi; E.enter(G, u, 'e', mid); G.c[u].entered = 0;
    }
    G.pend = [];
    log(G, `${enc.name}: enemy life ${G.elife}. Seats: ${G.seats.map(p => G.players[p].name).join(', ')} (left to right).`, 'round');
    for (const P of G.players) E.draw(G, P.i, 7);
    return G;
  };
  E.foeFor = (G, pi) => (G.foes.f0 && G.foes.f0.boss ? 'f0' : 'f' + pi);
  // A player's passive sources: their ruler, then their Edicts. Each is { d, uid }.
  E.pass = (G, pi) => { const P = G.players[pi]; return [{ d: D(P.ruler), uid: P.ruid }, ...P.edicts.map(u => ({ d: D(G.c[u].id), uid: u }))]; };
  E.passSum = (G, pi, key, ...a) => { let n = 0; for (const p of E.pass(G, pi)) { const f = p.d[key]; if (typeof f === 'function') n += f(G, pi, ...a) || 0; else if (typeof f === 'number') n += f; } return n; };
  // Fire a hook on every permanent the player controls and on their passives.
  E.fire = (G, pi, hook, data, desc, opts = {}) => {
    for (const u of permanents(G)) { const c = G.c[u], pd = D(c.id); if (!pd[hook] || !live(G, u)) continue; const who = c.zone === 'board' ? (c.side === 'a' ? E.ctl(G, u) : c.owner) : c.owner; if (who !== pi && !opts.any) continue; if (opts.skip === u) continue; trig(G, who, u, pd.id, hook, data, `${pd.name}: ${desc}`); }
    if (E.isP(pi)) for (const p of E.pass(G, pi)) if (p.d[hook] && p.d[hook].fn) trig(G, pi, p.uid, p.d.id, hook, data, `${p.d.name}: ${desc}`);
  };
  // A hook about any friendly unit ("whenever a friendly unit ..."): every player's permanents and passives hear it.
  E.fireAll = (G, hook, data, desc) => { for (const P of G.players) E.fire(G, P.i, hook, data, desc); };
  // Hidden (face-down Ambush) and Locked units have no abilities; hidden ones can't be seen by the enemy.
  E.hidden = (G, uid) => !!(uid && G.c[uid] && G.c[uid].hidden && G.c[uid].zone === 'board');
  E.locked = (G, uid) => { const c = G.c[uid]; return !!(c && c.lock && c.lock >= G.round); };
  const live = (G, uid) => !E.hidden(G, uid) && !E.locked(G, uid);
  E.live = live;
  E.visA = (G, l) => (G.ally[l] && !E.hidden(G, G.ally[l]) ? G.ally[l] : null);

  // ---------- control, stats, auras ----------
  E.ctl = (G, uid) => {
    const c = G.c[uid];
    if (c.zone !== 'board' || c.side === 'e') return c.owner;
    const ow = G.lanes[c.lane].owners;
    return ow.length === 1 ? ow[0] : c.owner;
  };
  E.baseKw = (G, uid) => { const c = G.c[uid]; const k = new Set(D(c.id).kw); for (const m of c.mods || []) (m.kw || []).forEach(x => k.add(x)); return [...k]; };
  E.layers = (G, uid) => {
    const c = G.c[uid], out = [];
    for (const m of c.mods || []) out.push({ t: m.t, atk: m.atk, def: m.def, kw: m.kw, label: m.label, src: m.src, on: 'unit', dur: m.until === 'round' ? 'this round' : 'this battle' });
    const st = c.st || {};
    if (st.emp) out.push({ t: st.empT, atk: st.emp, label: 'Empowered ' + st.emp, src: 'Status', on: 'unit', dur: 'this round' });
    if (st.weak) out.push({ t: st.weakT, atk: -st.weak, label: 'Weakened ' + st.weak, src: 'Status', on: 'unit', dur: 'this round' });
    if (st.exp) out.push({ t: st.expT, label: 'Exposed ' + st.exp + ': takes ' + st.exp + ' extra damage from each attack', src: 'Status', on: 'unit', dur: 'this round' });
    if (st.shield) out.push({ t: st.shieldT, label: 'Shielded ' + st.shield + ': prevents the next ' + st.shield + ' damage', src: 'Status', on: 'unit', dur: 'until used or the round ends' });
    if (st.stun) out.push({ t: st.stun, label: 'Stunned: skips its next chance to Mobilise', src: 'Status', on: 'unit', dur: 'until it skips' });
    const en = (c.side === 'a' ? G.aen : G.een)[c.lane];
    if (en && !c.hidden) { const ed = D(G.c[en].id); if (ed.spaceAura) { const L = ed.spaceAura.fn(G, en, uid); if (L) out.push({ t: G.c[en].t, ...L, src: ed.name, on: 'space', dur: 'while ' + ed.name + ' stays on this space' }); } }
    for (const arr of [G.ally, G.enemy, G.aen, G.een]) for (const p of arr) {
      if (!p || !live(G, p)) continue; const pd = D(G.c[p].id);
      if (pd.aura && !c.hidden) { const L = pd.aura.fn(G, p, uid); if (L) out.push({ t: G.c[p].t, ...L, src: pd.name, on: 'unit', dur: 'while ' + pd.name + ' is on the Board' }); }
    }
    if (!c.hidden) for (const P of G.players) for (const p of E.pass(G, P.i)) { if (typeof p.d.aura !== 'function') continue; const L = p.d.aura(G, P.i, uid); if (L) out.push({ t: p.d.type === 'ruler' ? 0.1 + P.seat / 10 : G.c[p.uid].t, ...L, src: p.d.name + (p.d.type === 'ruler' ? ' (passive)' : ''), on: 'unit', dur: p.d.type === 'ruler' ? 'this battle' : 'while ' + p.d.name + ' stands' }); }
    for (const a of G.gauras) if (a.kind === 'extraMob' && c.side === 'a' && E.ctl(G, uid) === a.who) out.push({ t: a.t, label: a.label, src: a.src, on: 'unit', dur: 'this round' });
    out.sort((a, b) => a.t - b.t);
    return out;
  };
  E.stats = (G, uid) => {
    const c = G.c[uid], d = D(c.id);
    let atk = d.atk || 0, def = d.def || 0; const kw = new Set(c.hidden || E.locked(G, uid) ? [] : d.kw);
    const layers = c.zone === 'board' ? E.layers(G, uid) : [];
    for (const L of layers) { if (L.self && E.locked(G, uid)) continue; atk += L.atk || 0; def += L.def || 0; (L.kw || []).forEach(k => kw.add(k)); (L.rm || []).forEach(k => kw.delete(k)); }
    if (c.hidden) kw.clear();
    if (kw.has('Guard') && kw.has('Lurk')) { kw.delete('Guard'); kw.delete('Lurk'); }
    atk = Math.max(0, atk);
    return { atk, def, kw: [...kw], rem: def - (c.dmg || 0), layers };
  };
  const has = (G, uid, k) => E.stats(G, uid).kw.includes(k);
  E.kwN = (kw, name) => { let x = 0; const re = new RegExp('^' + name + ' (\\d+)$'); for (const k of kw) { const m = re.exec(k); if (m) x += +m[1]; } return x; };
  // Spell Power: from your units, their spaces, and your passives.
  E.sp = (G, pi) => { if (!E.isP(pi)) return 0; let n = E.passSum(G, pi, 'spellPower'); for (const u of G.ally) if (u && E.ctl(G, u) === pi) n += E.kwN(E.stats(G, u).kw, 'Spell Power'); return n; };
  const mobileX = kw => { let x = 1; for (const k of kw) { const m = /^Mobile (\d+)$/.exec(k); if (m) x = Math.max(x, +m[1]); } return x; };
  E.gaura = (G, a) => { a.t = G.clock++; G.gauras.push(a); log(G, `${a.src}: ${a.label} (${a.until === 'round' ? 'this round' : 'this battle'}).`); };
  const extraMobGlobal = (G, uid) => G.gauras.filter(a => a.kind === 'extraMob' && G.c[uid].side === 'a' && E.ctl(G, uid) === a.who).length;
  E.maxMob = (G, uid) => 1 + (has(G, uid, 'Swift') ? 1 : 0) + (G.c[uid].extraMob || 0) + extraMobGlobal(G, uid);
  E.maxAtk = (G, uid) => 1 + (G.c[uid].extraMob || 0) + extraMobGlobal(G, uid);

  // ---------- zones ----------
  const zoneOwner = (G, uid) => { const o = G.c[uid].owner; return E.isP(o) ? G.players[o] : G.foes[o]; };
  E.toGrave = (G, uid) => {
    const c = G.c[uid]; let d = D(c.id);
    if (c.base) d = D(c.base);
    if (c.zone === 'board') (c.side === 'a' ? G.ally : G.enemy)[c.lane] = null;
    if (c.zone === 'ench') { const arr = c.side === 'a' ? G.aen : G.een; if (arr[c.lane] === uid) arr[c.lane] = null; }
    if (c.zone === 'edict') { const P = G.players[c.owner], i = P.edicts.indexOf(uid); if (i >= 0) P.edicts.splice(i, 1); }
    delete c.hidden; delete c.lock;
    if (c.base) { c.id = c.base; delete c.base; }
    if (c.token) { c.zone = 'gone'; return; }
    const O = zoneOwner(G, uid);
    if (c.risen || c.fbk) { delete c.risen; delete c.fbk; c.zone = 'removed'; if (O.removed) O.removed.push(uid); return; }
    if (d.kw.includes('Ethereal')) { c.zone = 'removed'; if (O.removed) O.removed.push(uid); return; }
    c.zone = E.isP(c.owner) ? 'grave' : 'fgrave'; O.grave.push(uid);
  };
  E.enter = (G, uid, side, lane, o = {}) => {
    const c = G.c[uid];
    Object.assign(c, { zone: 'board', side, lane, dmg: 0, mob: 0, atks: 0, extraMob: 0, actUsed: false, entered: G.round, st: {}, mods: [], t: G.clock++, lastMove: false, insp: 0, cdUntil: 0, hidden: !!o.hidden, played: !!o.played });
    delete c.lock;
    (side === 'a' ? G.ally : G.enemy)[lane] = uid;
    ev(G, { k: 'enter', uid, side, lane, hidden: !!o.hidden });
    const d = D(c.id);
    if (!o.hidden) {
      if (d.onPlay) trig(G, E.ctl(G, uid), uid, c.id, 'onPlay', { lane }, `${d.name}: on play`);
      if (o.played && side === 'a' && E.stats(G, uid).kw.includes('Devour')) sysTrig(G, E.ctl(G, uid), uid, 'devour', {}, `${d.name}: Devour`);
      if (side === 'a' && E.isP(c.owner)) E.fire(G, E.ctl(G, uid), 'onAllyEnter', { uid }, 'a friendly unit entered', { skip: uid });
    }
    spaceEnter(G, uid, o);
  };
  const spaceEnter = (G, uid, o = {}) => {
    const c = G.c[uid]; const en = (c.side === 'a' ? G.aen : G.een)[c.lane];
    if (en) { const ed = D(G.c[en].id); if (ed.onEnter) trig(G, G.c[en].owner, en, G.c[en].id, 'onEnter', { uid, shift: !!o.shift }, `${ed.name}: a unit ${o.shift ? 'was Shifted into' : 'entered'} its space`); }
    if (c.side === 'e' && E.hidden(G, G.ally[c.lane])) E.flip(G, G.ally[c.lane], uid);
  };
  // A face-down Ambush unit turns face up, and its Ambush text resolves.
  E.flip = (G, uid, by) => {
    const c = G.c[uid]; if (!E.hidden(G, uid)) return;
    c.hidden = false; const d = D(c.id), pi = E.ctl(G, uid);
    ev(G, { k: 'flip', uid }); log(G, `Ambush! ${d.name} is revealed in ${E.ln(c.lane)}.`, 'good');
    if (d.ambush) trig(G, pi, uid, d.id, 'ambush', { by, lane: c.lane }, `${d.name}: Ambush`);
    E.fire(G, pi, 'onFlip', { uid, by }, 'an Ambush was sprung');
    const en = G.aen[c.lane]; if (en && D(G.c[en].id).onFlipHere) trig(G, G.c[en].owner, en, G.c[en].id, 'onFlipHere', { uid }, `${D(G.c[en].id).name}: an Ambush was sprung here`);
  };
  E.attach = (G, uid, side, lane) => {
    const arr = side === 'a' ? G.aen : G.een; const old = arr[lane]; const c = G.c[uid];
    Object.assign(c, { zone: 'ench', side, lane, t: G.clock++ });
    arr[lane] = uid;
    if (old) { const oc = G.c[old]; oc.zone = 'x'; E.toGrave(G, old); log(G, `${D(c.id).name} overwrites ${D(oc.id).name} on ${E.ln(lane)}.`); }
    ev(G, { k: 'ench', uid, side, lane });
  };
  E.destroy = (G, uid, why) => {
    const c = G.c[uid]; if (c.zone !== 'board') return;
    const d = D(c.id), side = c.side, lane = c.lane, who = E.ctl(G, uid), st = E.stats(G, uid), undying = st.kw.includes('Undying'), id = c.id, silent = !live(G, uid);
    const lw = silent ? [] : (c.mods || []).filter(m => m.lw).map(m => m.lw), insp = c.insp || 0;
    if (!silent && side === 'a' && (d.tribe || '').includes('Undead') && G.ally.some(u => u && u !== uid && live(G, u) && D(G.c[u].id).ghast && E.ctl(G, u) === who)) lw.push('ghast');
    ev(G, { k: 'die', uid, side, lane, name: d.name });
    log(G, `${d.name} (${E.ln(lane)}) is destroyed${why ? ' ' + why : ''}.`, side === 'a' ? 'bad' : 'good');
    const killer = G.hits[uid];
    E.toGrave(G, uid);
    const data = { uid, side, lane, id, who, token: !!c.token, undying, atk: st.atk, def: st.def, insp, tribe: d.tribe || '', by: killer };
    if (side === 'a' && E.isP(who)) { const P = G.players[who]; P.n.deaths++; P.n.deathsR++; }
    if ((d.onDeath || lw.length) && !silent) {
      let times = 1; const pit = (side === 'a' ? G.aen : G.een)[lane];
      if (pit && D(G.c[pit].id).lwTwice) times++;
      if (side === 'a' && E.isP(who) && G.gkRound !== G.round && G.ally.some(u => u && live(G, u) && D(G.c[u].id).lwAgain)) { G.gkRound = G.round; times++; }
      for (let k = 0; k < times; k++) {
        if (d.onDeath) trig(G, who, uid, id, 'onDeath', data, `${d.name}: Last Words`);
        for (const f of lw) sysTrig(G, who, uid, 'lw_' + f, data, `${d.name}: Last Words`);
      }
      if (side === 'a' && E.isP(who)) E.fire(G, who, 'onLastWords', data, 'Last Words triggered');
    }
    if (undying) sysTrig(G, who, uid, 'undying', data, `${d.name}: Undying`);
    if (killer && G.c[killer] && G.c[killer].zone === 'board' && G.c[killer].side !== side) {
      const kd = D(G.c[killer].id), kp = G.c[killer].side === 'a' ? E.ctl(G, killer) : G.c[killer].owner;
      if (kd.slay && live(G, killer)) trig(G, kp, killer, kd.id, 'slay', data, `${kd.name}: Slay`);
      if (G.c[killer].dueDraw === G.round && E.isP(kp)) E.draw(G, kp, 1);
      if (G.c[killer].side === 'a') for (const P of G.players) for (const p of E.pass(G, P.i)) if (p.d.onSlay) trig(G, P.i, p.uid, p.d.id, 'onSlay', { ...data, by: killer }, `${p.d.name}: Slay`);
    }
    for (const u of permanents(G)) { const pd = D(G.c[u].id); if (pd.onDie && live(G, u)) trig(G, G.c[u].zone === 'board' ? E.ctl(G, u) : G.c[u].owner, u, pd.id, 'onDie', data, `${pd.name}: a unit was destroyed`); }
    for (const P of G.players) for (const p of E.pass(G, P.i)) if (p.d.onDie) trig(G, P.i, p.uid, p.d.id, 'onDie', data, `${p.d.name}: ${p.d.type === 'ruler' ? 'passive' : 'a unit was destroyed'}`);
  };
  // Turn a unit into another card (Transform). It keeps its damage, statuses and changes; it goes back to its own card when it leaves the Board.
  E.transform = (G, uid, into) => {
    const c = G.c[uid]; if (c.zone !== 'board') return;
    const from = D(c.id).name; if (!c.base) c.base = c.id; c.id = into;
    if (c.side === 'a' && E.isP(c.owner)) { G.players[E.ctl(G, uid)].n.forms++; G.players[E.ctl(G, uid)].formR = G.round; }
    ev(G, { k: 'transform', uid }); log(G, `${from} transforms into ${D(into).name}!`, 'good');
  };
  // Transform a card wherever it is. On the Board it's the Transform above; anywhere else (hand, deck) the card becomes
  // its new form for the rest of the battle, so a Drakmetamorph burned into the deck is drawn later as its Dragon.
  E.transformCard = (G, uid, into) => {
    const c = G.c[uid]; if (!c || !into) return;
    if (c.zone === 'board') { E.transform(G, uid, into); return; }
    const from = D(c.id).name; c.id = into;
    if (E.isP(c.owner)) G.players[c.owner].n.forms++;
    ev(G, { k: 'transform', uid }); log(G, `${from} transforms into ${D(into).name}!`, 'good');
  };
  // Bring a unit card from a player's Graveyard back onto the Board. Risen units leave the battle when they leave the Board.
  E.raise = (G, pi, uid, lane, o = {}) => {
    const P = G.players[pi], i = P.grave.indexOf(uid); if (i < 0) return null;
    const allowed = E.lanesOf(G, pi), l = o.exact ? (lane != null && !G.ally[lane] ? lane : null) : lane != null && !G.ally[lane] && allowed.includes(lane) ? lane : nearestEmpty(G, G.ally, allowed, lane == null ? -1 : lane, '←');
    if (l == null) { log(G, `No empty space for ${E.cname(G, uid)} to rise into.`); return null; }
    P.grave.splice(i, 1); E.enter(G, uid, 'a', l); G.c[uid].risen = true;
    log(G, `${E.cname(G, uid)} rises from the Graveyard into ${E.ln(l)}.`, 'good');
    return uid;
  };
  E.graveUnits = (G, pi) => G.players[pi].grave.filter(u => D(G.c[u].id).type === 'unit');
  E.toHand = (G, pi, uid) => {
    const P = G.players[pi], c = G.c[uid];
    for (const k of ['grave', 'deck']) { const i = P[k].indexOf(uid); if (i >= 0) P[k].splice(i, 1); }
    if (c.zone === 'board') { (c.side === 'a' ? G.ally : G.enemy)[c.lane] = null; if (c.base) { c.id = c.base; delete c.base; } if (c.token || c.risen) { c.zone = 'gone'; return; } }
    if (P.hand.length >= E.handMax(G, pi)) { if (c.token) { c.zone = 'gone'; return; } c.zone = 'grave'; P.grave.push(uid); return; }
    c.zone = 'hand'; P.hand.push(uid); ev(G, { k: 'tohand', uid });
  };
  // Cancel a revealed enemy intent for player pi: it goes to the bottom of its foe's deck. how: 'high' or 'low' threat cost; spellsOnly.
  E.cancelIntent = (G, pi, how, spellsOnly, maxTc = 99) => {
    const tc = I => D(G.c[I.uid].id).tc || 1;
    const its = G.intents.filter(I => !I.done && !I.hidden && I.for === pi && (!spellsOnly || D(G.c[I.uid].id).type !== 'unit') && tc(I) <= maxTc);
    if (!its.length) { log(G, 'There is no revealed intent to cancel.'); return null; }
    its.sort((a, b) => (how === 'low' ? tc(a) - tc(b) : tc(b) - tc(a)) || (a.speed === b.speed ? 0 : a.speed === 'fast' ? -1 : 1));
    return E.cancelI(G, pi, its[0]);
  };
  E.cancelI = (G, pi, I) => {
    if (!I) { log(G, 'The chosen intent is gone, so nothing is cancelled.'); return null; }
    const f = G.foes[I.foe];
    I.done = true; I.cancelled = true; G.c[I.uid].zone = 'fdeck'; f.deck.push(I.uid);
    G.players[pi].n.cancels++; G.players[pi].n.cancelsR++;
    ev(G, { k: 'cancel', uid: I.uid }); log(G, `${E.cname(G, I.uid)} is cancelled and goes to the bottom of ${f.name}'s deck.`, 'good');
    E.fire(G, pi, 'onCancel', { uid: I.uid }, 'an intent was cancelled');
    return I;
  };
  E.moveUnit = (G, uid, lane, o = {}) => {
    const c = G.c[uid], arr = c.side === 'a' ? G.ally : G.enemy;
    const from = c.lane, before = E.ctl(G, uid);
    arr[from] = null; arr[lane] = uid; c.lane = lane;
    ev(G, { k: 'move', uid, from, to: lane });
    const after = E.ctl(G, uid);
    log(G, `${D(c.id).name} ${o.shift ? 'is Shifted' : 'moves'} from ${E.ln(from)} to ${E.ln(lane)}${c.side === 'a' && before !== after ? `; ${G.players[after].name} now controls it` : ''}.`);
    spaceEnter(G, uid, o);
  };

  // ---------- effects used by cards ----------
  E.dmgUnit = (G, uid, n, src, attack) => {
    const c = G.c[uid]; if (!c || c.zone !== 'board' || n <= 0) return 0;
    if (attack && c.st.exp) n += c.st.exp;
    if (c.st.shield) { const p = Math.min(c.st.shield, n); c.st.shield -= p; n -= p; if (p) ev(G, { k: 'shield', uid, n: p }); }
    if (n <= 0) return 0;
    c.dmg += n; ev(G, { k: 'dmg', uid, n });
    return n;
  };
  E.dmgLife = (G, side, n, src) => {
    if (n <= 0) return 0;
    if (side === 'a') { for (const a of G.gauras) if (a.kind === 'lifeReduce') n = Math.max(0, n - a.n); if (!n) return 0; G.life -= n; }
    else G.elife -= n;
    ev(G, { k: 'life', side, n: -n });
    return n;
  };
  E.loseLife = (G, n) => { G.life -= n; ev(G, { k: 'life', side: 'a', n: -n }); };
  E.gainLife = (G, n) => { const b = G.life; G.life = Math.min(G.lifeMax, G.life + n); if (G.life > b) ev(G, { k: 'life', side: 'a', n: G.life - b }); };
  E.gainELife = (G, n) => { const b = G.elife; G.elife = Math.min(G.emax, G.elife + n); if (G.elife > b) ev(G, { k: 'life', side: 'e', n: G.elife - b }); };
  E.heal = (G, uid, n) => { const c = G.c[uid]; if (c.zone !== 'board') return; const h = Math.min(c.dmg, n); c.dmg -= h; if (h) ev(G, { k: 'heal', uid, n: h }); };
  E.gainMana = (G, pi, n) => { if (E.isP(pi)) G.players[pi].mana += n; };
  E.status = (G, uid, k, n) => {
    const c = G.c[uid]; if (!c || c.zone !== 'board') return;
    if (k === 'stun') c.st.stun = G.clock++;
    else { c.st[k] = (c.st[k] || 0) + n; if (!c.st[k + 'T']) c.st[k + 'T'] = G.clock++; }
    ev(G, { k: 'status', uid, s: k, n });
  };
  E.mod = (G, uid, m, src) => { const c = G.c[uid]; if (c.zone !== 'board') return; c.mods.push({ t: G.clock++, src, ...m }); };
  E.draw = (G, pi, n = 1) => {
    const P = G.players[pi];
    for (let k = 0; k < n; k++) {
      if (!P.deck.length) {
        if (!P.grave.length) { log(G, `${P.name} has no cards left to draw.`); return; }
        P.deck = E.shuffle(G, P.grave.splice(0)); P.deck.forEach(u => (G.c[u].zone = 'deck'));
        P.deckOuts++; const loss = 2 * P.deckOuts;
        log(G, `${P.name}'s deck is empty: their Graveyard is shuffled in, and the players lose ${loss} life.`, 'bad');
        E.loseLife(G, loss);
      }
      const uid = P.deck.shift(), dd = D(G.c[uid].id);
      if (P.hand.length >= E.handMax(G, pi)) { if (G.c[uid].token) G.c[uid].zone = 'gone'; else { G.c[uid].zone = 'grave'; P.grave.push(uid); } log(G, `${P.name}'s hand is full, so ${E.cname(G, uid)} goes to the Graveyard.`); }
      else { G.c[uid].zone = 'hand'; P.hand.push(uid); }
      if (dd.type === 'curse') { log(G, `${P.name} draws a Curse: ${dd.name}.`, 'bad'); if (dd.onDraw) trig(G, pi, uid, dd.id, 'onDraw', {}, `${dd.name}: drawn`); E.fire(G, pi, 'onCurse', { uid }, 'you drew a Curse'); }
    }
  };
  const nearestEmpty = (G, arr, allowed, from, tie) => {
    const c = allowed.filter(l => !arr[l]);
    if (!c.length) return null;
    if (G.wrap) { // from off the board means the player's first (←) or last (→) lane
      if (from < 0 || from >= G.N) return from < 0 ? c[0] : c[c.length - 1];
      c.sort((a, b) => E.dist(G, a, from) - E.dist(G, b, from) || (tie === '→' ? E.sdir(G, from, b) - E.sdir(G, from, a) : E.sdir(G, from, a) - E.sdir(G, from, b)));
      return c[0];
    }
    c.sort((a, b) => Math.abs(a - from) - Math.abs(b - from) || tieSort(tie)(a, b));
    return c[0];
  };
  E.handMax = (G, pi) => 8 - G.players[pi].hand.filter(u => D(G.c[u].id).shrink).length;
  // ---------- redesign mechanics ----------
  const opp = (G, uid) => { const c = G.c[uid]; return (c.side === 'a' ? G.enemy : G.ally)[c.lane]; };
  E.opp = opp;
  E.grow = (G, uid, k = 1) => { for (let i = 0; i < k; i++) SYS.grow(G, { src: uid }); };
  E.inspire = (G, uid, n = 1) => {
    const c = G.c[uid]; if (!c || c.zone !== 'board') return;
    for (let k = 0; k < n; k++) { c.insp = (c.insp || 0) + 1; E.mod(G, uid, { atk: 1, def: 1, until: 'battle', label: 'Inspired +1/+1' }, 'Inspire'); }
    ev(G, { k: 'status', uid, s: 'insp', n }); log(G, `${E.cname(G, uid)} is Inspired${n > 1 ? ' ×' + n : ''}.`, 'good');
    if (c.side === 'a') E.fireAll(G, 'onInspire', { uid }, 'a friendly unit was Inspired');
  };
  E.insight = (G, pi, n) => { if (!E.isP(pi)) return; const P = G.players[pi]; P.insight = Math.max(0, Math.min(10, P.insight + n)); if (n > 0) ev(G, { k: 'insight', pi, n }); };
  E.spendIns = (G, pi, n) => { const P = G.players[pi]; if (P.insight < n) return false; P.insight -= n; return true; };
  // Discounts on your next card(s) of a kind this round: spell, form (Transform), amb (Ambush), fb (Flashback), adv (Adventure).
  E.addDisc = (G, pi, kind, n, left = 1) => { G.players[pi].cdisc.push({ kind, n, left }); };
  const discOf = (G, pi, kind) => G.players[pi].cdisc.filter(x => x.kind === kind && x.left > 0).reduce((a, x) => a + x.n, 0);
  const useDisc = (G, pi, kind) => { for (const x of G.players[pi].cdisc) if (x.kind === kind && x.left > 0) x.left--; };
  // Shift an enemy unit one lane into an empty space: onto your enchant if it can, otherwise right (→), then left (←). dir forces a side.
  // Empty spaces a unit could be Shifted to: beside it, or up to n spaces away along its side's row.
  E.shiftOpts = (G, uid, n = 1) => {
    const c = G.c[uid]; if (!c || c.zone !== 'board') return [];
    const arr = c.side === 'a' ? G.ally : G.enemy, o = [];
    for (const dir of [-1, 1]) for (let k = 1; k <= n; k++) { const l = E.step(G, c.lane, dir * k); if (l == null || arr[l] || l === c.lane || o.includes(l)) break; o.push(l); }
    return o.sort((a, b) => a - b);
  };
  E.shiftTo = (G, uid, to) => {
    const c = G.c[uid]; if (!c || c.zone !== 'board') return false;
    const n = E.dist(G, to, c.lane) || 1;
    if (!E.shiftOpts(G, uid, n).includes(to)) return E.shift(G, uid, E.sdir(G, c.lane, to));
    E.moveUnit(G, uid, to, { shift: true }); return true;
  };
  E.shift = (G, uid, dir, pi) => {
    const c = G.c[uid]; if (!c || c.zone !== 'board') return false;
    const arr = c.side === 'a' ? G.ally : G.enemy, en = c.side === 'a' ? G.aen : G.een;
    let opts = [...new Set([E.step(G, c.lane, 1), E.step(G, c.lane, -1)])].filter(l => l != null && l !== c.lane && !arr[l]);
    if (dir) opts = opts.filter(l => E.sdir(G, c.lane, l) === dir);
    if (!opts.length) { log(G, `${E.cname(G, uid)} can't be Shifted: no empty space beside it.`); return false; }
    const trap = opts.find(l => en[l] && E.isP(G.c[en[l]].owner));
    E.moveUnit(G, uid, trap != null ? trap : opts[0], { shift: true });
    return true;
  };
  E.shiftToward = (G, uid, lane) => { const c = G.c[uid]; if (!c || c.lane === lane) return false; return E.shift(G, uid, E.sdir(G, c.lane, lane)); };
  E.swapEnemy = (G, l1, l2) => {
    if (G.wrap) l2 = ((l2 % G.N) + G.N) % G.N; if (l2 < 0 || l2 >= G.N) return false; const a = G.enemy[l1], b = G.enemy[l2]; if (!a && !b) return false;
    G.enemy[l1] = b; G.enemy[l2] = a;
    for (const [u, l] of [[a, l2], [b, l1]]) if (u) { G.c[u].lane = l; ev(G, { k: 'move', uid: u, to: l }); }
    log(G, `Enemy positions in ${E.ln(l1)} and ${E.ln(l2)} are swapped.`);
    for (const u of [a, b]) if (u) spaceEnter(G, u, { shift: true });
    return true;
  };
  // Lock: a unit loses its abilities and keywords until the end of next round, and can't attack this round. An intent doesn't resolve this round.
  E.lock = (G, uid) => { const c = G.c[uid]; if (!c || c.zone !== 'board') return; c.lock = G.round + 1; c.noAtkR = G.round; ev(G, { k: 'status', uid, s: 'lock' }); log(G, `${E.cname(G, uid)} is Locked.`, c.side === 'e' ? 'good' : 'bad'); };
  E.lockIntent = (G, pi, maxTc = 99, low = false) => {
    const tc = I => D(G.c[I.uid].id).tc || 1;
    const its = G.intents.filter(I => !I.done && !I.locked && I.for === pi && tc(I) <= maxTc).sort((a, b) => (low ? tc(a) - tc(b) : tc(b) - tc(a)) || (a.speed === b.speed ? 0 : a.speed === 'fast' ? -1 : 1));
    if (!its.length) { log(G, 'There is no revealed intent to Lock.'); return null; }
    return E.lockI(G, pi, its[0]);
  };
  // The intent a player chose (a target {k:'intent', idx}), or null if it has resolved or gone since.
  E.chosenIntent = (G, t) => { const I = t && t.k === 'intent' ? G.intents[t.idx] : null; return I && !I.done && !I.locked ? I : null; };
  E.lockI = (G, pi, I) => {
    if (!I) { log(G, 'The chosen intent is gone, so nothing is Locked.'); return null; }
    I.locked = true; I.hidden = false;
    ev(G, { k: 'cancel', uid: I.uid }); log(G, `${E.cname(G, I.uid)} is Locked: it won't resolve this round.`, 'good');
    G.players[pi].n.cancels++; G.players[pi].n.cancelsR++;
    E.fire(G, pi, 'onCancel', { uid: I.uid }, 'an intent was Locked');
    return I;
  };
  // Reveal: turn a hidden intent face up, or else look at the top card of the foe's deck.
  E.revealOne = (G, pi) => {
    const I = G.intents.find(x => x.hidden && !x.done && x.for === pi) || G.intents.find(x => x.hidden && !x.done);
    if (I) { I.hidden = false; ev(G, { k: 'reveal', uid: I.uid }); log(G, `Reveal: the hidden intent is ${E.cname(G, I.uid)}.`, 'good'); return I; }
    const f = G.foes[E.foeFor(G, pi)], top = f && f.deck[0];
    if (top) { G.players[pi].peek = G.c[top].id; log(G, `Reveal: the top card of ${f.name}'s deck is ${E.cname(G, top)}.`); }
    return null;
  };
  // Discover: choose 1 of 3 random cards from a pool. The chosen card is added to your hand for this battle only.
  E.discover = (G, pi, pool, o = {}) => {
    const P = G.players[pi], ids = [...new Set(pool)];
    const n = 3 + E.passSum(G, pi, 'discMore') + G.ally.filter(u => u && E.ctl(G, u) === pi && live(G, u) && D(G.c[u].id).discMore).length;
    const pick = []; while (pick.length < n && ids.length) pick.push(ids.splice(Math.floor(E.rand(G) * ids.length), 1)[0]);
    if (!pick.length) return;
    P.disc.push({ ids: pick, cmod: o.cmod || 0, why: o.why || 'Discover' });
    E.fire(G, pi, 'onDiscover', {}, 'you Discovered');
    if (G.auto) E.choose(G, pi, 0, E.autoPick(G, pi, pick));
  };
  E.autoPick = (G, pi, ids) => { const P = G.players[pi]; let b = 0, bv = -1e9; ids.forEach((id, k) => { const d = D(id), v = (d.cost || 0) <= P.max + 1 ? (d.cost || 0) + (d.rar === 'R' ? 2 : d.rar === 'U' ? 1 : 0) : -(d.cost || 0); if (v > bv) { bv = v; b = k; } }); return b; };
  E.choose = (G, pi, i, k) => {
    const P = G.players[pi], ch = P.disc[i]; if (!ch || ch.ids[k] == null) return false;
    P.disc.splice(i, 1);
    const uid = E.mk(G, ch.ids[k], pi); Object.assign(G.c[uid], { token: true, disc: true, zone: 'new' });
    if (ch.cmod) { G.c[uid].cmod = ch.cmod; G.c[uid].cmodR = G.round; }
    E.toHand(G, pi, uid); log(G, `${P.name} Discovers ${E.cname(G, uid)}.`, 'p' + P.seat);
    return true;
  };
  E.crown = (G, pi) => {
    if (G.monarch === pi) return false;
    G.monarch = pi; ev(G, { k: 'crown', pi }); log(G, `${G.players[pi].name} becomes the Monarch.`, 'good');
    E.fire(G, pi, 'onCrown', {}, 'you became the Monarch');
    return true;
  };
  // Rooted: a unit that has been on the board since an earlier round (or was made Rooted).
  E.rooted = (G, uid) => { const c = G.c[uid]; return !!(c && c.zone === 'board' && (c.entered < G.round || c.rooted)); };
  E.overload = (G, pi, n) => { if (E.isP(pi) && n > 0) { G.players[pi].overload += n; log(G, `Overload ${n}: ${G.players[pi].name} will have ${n} less mana next round.`); } };
  E.addCurse = (G, pi, id) => {
    const P = G.players[pi], u = E.mk(G, id, pi); Object.assign(G.c[u], { zone: 'deck', token: true });
    P.deck.splice(Math.floor(E.rand(G) * (P.deck.length + 1)), 0, u);
    log(G, `${D(id).name} (a Curse) is shuffled into ${P.name}'s deck.`, 'bad'); ev(G, { k: 'curse', pi });
  };
  E.cleanse = (G, pi) => { const P = G.players[pi], cs = P.hand.filter(u => D(G.c[u].id).type === 'curse'); for (const u of cs) { P.hand.splice(P.hand.indexOf(u), 1); G.c[u].zone = 'gone'; } if (cs.length) log(G, `${P.name} Cleanses ${cs.length} Curse${cs.length > 1 ? 's' : ''}.`, 'good'); return cs.length; };
  E.edictMax = (G, pi) => 2 + E.passSum(G, pi, 'edictSlots');
  // A shared Edict (King Luthric's) is a copy an ally holds: one at a time, outside their Edict slots.
  E.addEdict = (G, pi, uid) => {
    const P = G.players[pi], c = G.c[uid]; c.zone = 'edict'; c.t = G.clock++;
    if (c.shared) { for (const old of P.edicts.filter(u => G.c[u].shared)) { log(G, `${E.cname(G, old)} (shared) is replaced.`); E.toGrave(G, old); } }
    P.edicts.push(uid);
    const own = () => P.edicts.filter(u => !G.c[u].shared);
    while (own().length > E.edictMax(G, pi)) { const old = own()[0]; log(G, `${E.cname(G, old)} is replaced.`); G.c[old].zone = 'edict'; E.toGrave(G, old); }
    ev(G, { k: 'edict', uid }); log(G, c.shared ? `${P.name} also proclaims ${E.cname(G, uid)}, for free.` : `${P.name} proclaims ${E.cname(G, uid)}.`, 'p' + P.seat);
    E.fire(G, pi, 'onEdict', { uid }, 'you played an Edict');
    if (!c.shared && E.pass(G, pi)[0].d.shareEdicts) for (const Q of G.players) if (Q.i !== pi) { const cp = E.mk(G, c.id, Q.i); Object.assign(G.c[cp], { token: true, shared: true }); E.addEdict(G, Q.i, cp); }
  };
  // Devour: destroy the weakest friendly unit beside this (tokens first); this gets its Atk and Def.
  E.devour = (G, uid) => {
    const c = G.c[uid]; if (!c || c.zone !== 'board') return null;
    const arr = c.side === 'a' ? G.ally : G.enemy;
    const nb = E.adj(G, c.lane).map(l => arr[l]).filter(u => u && !E.hidden(G, u));
    if (!nb.length) { log(G, `${E.cname(G, uid)} has nothing beside it to Devour.`); return null; }
    const val = u => (G.c[u].token ? -100 : 0) + E.stats(G, u).atk + E.stats(G, u).rem;
    const v = nb.sort((a, b) => val(a) - val(b) || E.sdir(G, c.lane, G.c[a].lane) - E.sdir(G, c.lane, G.c[b].lane))[0], vs = E.stats(G, v);
    const bonus = G.ally.filter(u => u && live(G, u) && D(G.c[u].id).devourBonus).length;
    log(G, `${E.cname(G, uid)} Devours ${E.cname(G, v)}.`);
    const kw = D(c.id).devourKw ? vs.kw.filter(k => !['Devour', 'Undying'].includes(k)) : [];
    E.destroy(G, v, '(Devoured)');
    E.mod(G, uid, { atk: vs.atk + bonus, def: Math.max(0, vs.rem) + bonus, kw, until: 'battle', label: `Devoured +${vs.atk + bonus}/+${Math.max(0, vs.rem) + bonus}` }, 'Devour');
    if (c.side === 'a') E.fireAll(G, 'onDevour', { uid, v }, 'a friendly unit Devoured');
    return v;
  };
  // Summons go into the summoner's lanes unless the card names the space (o.exact: "into this space", "beside this"):
  // then it goes there whoever's lane it is, or isn't created if the space is taken.
  E.summon = (G, side, owner, tokenId, lane, tie, forP, o = {}) => {
    const arr = side === 'a' ? G.ally : G.enemy;
    const allowed = E.lanesOf(G, side === 'a' ? owner : forP);
    let l = lane;
    if (o.exact) { if (l == null || arr[l]) l = null; }
    else if (l == null || arr[l] || !allowed.includes(l)) l = nearestEmpty(G, arr, allowed, lane == null ? (tie === '→' ? G.N : -1) : lane, tie);
    if (l == null) { log(G, `No empty space for a ${D(tokenId).name}, so it isn't created.`); return null; }
    const uid = E.mk(G, tokenId, owner); G.c[uid].token = true; if (forP != null) G.c[uid].for = forP;
    E.enter(G, uid, side, l);
    log(G, `A ${D(tokenId).name} is summoned into ${E.ln(l)}.`);
    return uid;
  };

  // ---------- the Queue ----------
  const trig = E.trig = (G, who, src, card, hook, data, desc) => {
    let o;
    if (E.isP(who)) o = [0, G.players[who].seat];
    else if (G.c[src] && G.c[src].zone === 'board' && G.c[src].side === 'e') o = [2, G.c[src].lane];
    else { const f = G.foes[who]; o = [1, f && f.facing != null ? G.players[f.facing].seat : 0]; }
    o.push(G.c[src] ? G.c[src].t || 0 : 0, G.pend.length);
    G.pend.push({ type: 'trig', who, src, card, hook, data: data || {}, o, desc: desc || `${D(card).name}: triggered` });
  };
  const sysTrig = (G, who, src, fn, data, desc) => { trig(G, who, src, G.c[src] ? G.c[src].id : 'e_grunt', null, data, desc); G.pend[G.pend.length - 1].type = 'sys'; G.pend[G.pend.length - 1].fn = fn; };
  E.flush = G => {
    if (!G.pend.length) return;
    const p = G.pend.splice(0).sort((a, b) => { for (let i = 0; i < 4; i++) if (a.o[i] !== b.o[i]) return a.o[i] - b.o[i]; return 0; });
    G.chain += p.length;
    if (G.chain > 100) { log(G, 'Loop protection: more than 100 triggers from one action, so the rest of the chain fails.', 'bad'); return; }
    for (const x of p) { x.q = G.nid++; x.kind = 'trig'; }
    let i = G.queue.findIndex(x => x.kind === 'act'); if (i < 0) i = G.queue.length;
    G.queue.splice(i, 0, ...p);
  };
  const pushAct = (G, it) => { it.q = G.nid++; it.kind = 'act'; G.queue.push(it); };
  E.resolveNext = G => {
    if (!G.queue.length || G.phase === 'won' || G.phase === 'lost') return null;
    const it = G.queue.shift();
    if (it.kind === 'act') G.chain = 0;
    G.hits = {};
    G.now = it;
    // An Edict's effect is resolving: let the views flash its banner and point at what it changes.
    if (it.kind === 'trig' && G.c[it.src] && G.c[it.src].zone === 'edict') ev(G, { k: 'edictfx', uid: it.src });
    try { RES[it.type](G, it); } catch (e) { (G.errs = G.errs || []).push(`${e.message} @ ${it.desc || it.type}${it.hook ? ' [' + it.hook + ']' : ''} ${(e.stack || '').split('\n')[1] || ''}`.trim()); log(G, 'Engine error: ' + e.message, 'bad'); if (typeof console !== 'undefined') console.error(e); }
    G.now = null;
    E.check(G); E.flush(G);
    return it;
  };
  E.check = G => {
    if (G.phase === 'won' || G.phase === 'lost' || G.phase === 'mull') return;
    for (let guard = 0; guard < 50; guard++) {
      const dead = [];
      for (const arr of [G.ally, G.enemy]) for (const u of arr) if (u && E.stats(G, u).rem <= 0) dead.push(u);
      if (!dead.length) break;
      for (const u of dead) E.destroy(G, u);
    }
    if (G.life <= 0) { G.phase = 'lost'; G.queue = []; G.pend = []; log(G, 'The players\' life is 0 or less: the battle is lost.', 'bad'); return; }
    if (G.elife <= 0) { G.phase = 'won'; G.queue = []; G.pend = []; log(G, 'Enemy life is 0 or less: the battle is won.', 'good'); return; }
    const enc = ENCOUNTERS.find(e => e.id === G.enc);
    if (enc.boss && !G.phased && G.elife * 2 <= G.emax) {
      G.phased = true; const f = G.foes.f0, add = enc.phase || [['e_rampage', 3]];
      for (const [id, n] of add) for (let k = 0; k < n; k++) { const u = E.mk(G, id, 'f0'); G.c[u].zone = 'fdeck'; f.deck.push(u); }
      E.shuffle(G, f.deck);
      log(G, `Phase: enemy life has dropped to half. ${add.map(([id, n]) => `${n} ${D(id).name}`).join(' and ')} cards are shuffled into the boss deck.`, 'bad');
      ev(G, { k: 'phase' });
    }
  };

  // ---------- targets for players ----------
  // kind: enemyUnit, friendlyUnit, anyUnit, mySpace, none. f filters units. Face-down units can't be targeted.
  const targetList = (G, pi, kind, f) => {
    const ok = u => !E.hidden(G, u) && (!f || f(G, u));
    switch (kind) {
      case 'enemyUnit': return E.units(G, 'e').filter(ok).map(u => ({ k: 'unit', uid: u }));
      case 'friendlyUnit': return E.units(G, 'a').filter(ok).map(u => ({ k: 'unit', uid: u }));
      case 'anyUnit': return [...E.units(G, 'a'), ...E.units(G, 'e')].filter(ok).map(u => ({ k: 'unit', uid: u }));
      case 'mySpace': return E.lanesOf(G, pi).filter(l => !G.ally[l]).map(l => ({ k: 'space', side: 'a', lane: l }));
      // A revealed enemy intent that hasn't resolved, for any player. f gets the intent instead of a unit.
      case 'intent': return G.intents.map((I, idx) => ({ I, idx })).filter(o => !o.I.done && !o.I.hidden && !o.I.locked && (!f || f(G, o.I))).map(o => ({ k: 'intent', idx: o.idx }));
      default: return [{ k: 'none' }];
    }
  };
  E.targetList = targetList;
  // Where a player can play a card from: hand, Ruler Zone (signature copies), Adventure, or Graveyard (Flashback).
  E.zoneOf = (G, pi, uid) => {
    const P = G.players[pi]; if (!P) return null;
    if (P.hand.includes(uid)) return 'hand';
    if (P.rz.includes(uid)) return D(P.ruler).sigOnce && P.sigR === G.round ? null : P.rz[0] === uid ? 'rz' : null;
    if (P.adv.includes(uid)) return 'adv';
    if (P.grave.includes(uid) && E.fbCost(G, pi, uid) != null) return 'grave';
    return null;
  };
  E.playable = (G, pi) => { const P = G.players[pi]; return [...P.hand, ...P.rz.slice(0, 1), ...P.adv, ...P.grave.filter(u => E.fbCost(G, pi, u) != null)].filter(u => E.zoneOf(G, pi, u)); };
  E.fbCost = (G, pi, uid) => {
    const d = D(G.c[uid].id); let fb = d.fb;
    if (fb == null && d.type === 'spell' && d.school === 'Forbidden' && G.ally.some(u => u && E.ctl(G, u) === pi && live(G, u) && D(G.c[u].id).grantFb)) fb = (d.cost || 0) + 2;
    return fb;
  };
  const spaceTargets = (G, pi) => E.lanesOf(G, pi).filter(l => !G.ally[l]).map(l => ({ k: 'space', side: 'a', lane: l }));
  E.playTargets = (G, pi, uid) => {
    const d = D(G.c[uid].id), z = E.zoneOf(G, pi, uid);
    if (d.type === 'curse') return d.discard ? [{ k: 'none' }] : [];
    if (z === 'adv') return d.type === 'unit' ? spaceTargets(G, pi) : [];
    if (d.type === 'unit') { const o = spaceTargets(G, pi); if (d.adv && z === 'hand') o.push(...targetList(G, pi, d.adv.tgt, d.adv.tf ? (G2, u) => d.adv.tf(G2, pi, u) : null).map(t => ({ ...t, adv: 1 }))); return o; }
    if (d.edict) return [{ k: 'none' }];
    if (d.type === 'enchant') { const sp = d.space || 'ally', o = [], near = E.nearLanes(G, pi);
      // Friendly spaces: any ally's. Enemy spaces: in or next to your lanes.
      for (let l = 0; l < G.N; l++) { if (d.where && !d.where(G, pi, l)) continue; if (sp === 'ally' || sp === 'any') o.push({ k: 'espace', side: 'a', lane: l }); if ((sp === 'enemy' || sp === 'any') && near.includes(l)) o.push({ k: 'espace', side: 'e', lane: l }); }
      return o; }
    let T = targetList(G, pi, d.tgt, d.tf ? (G2, u) => d.tf(G2, pi, u) : null);
    // Two different units: every pair (or one, if only one can be chosen).
    if (d.two && T.length > 1) T = T.flatMap(a => T.filter(b => b.uid !== a.uid).map(b => ({ ...a, uid2: b.uid })));
    // Shift with a chosen destination: one target per empty space it could move to.
    if (d.shiftTo) T = T.flatMap(t => E.shiftOpts(G, t.uid, d.shiftTo).map(to => ({ ...t, to })));
    return T;
  };
  E.nearLanes = (G, pi) => { const ls = E.lanesOf(G, pi); return [...new Set(ls.flatMap(l => E.threat(G, l)))].sort((a, b) => a - b); };
  E.cost = (G, pi, uid, tgt) => {
    const cd = G.c[uid], d = D(cd.id), P = G.players[pi], z = E.zoneOf(G, pi, uid);
    if (tgt && tgt.adv) { const c = d.adv.cost - discOf(G, pi, 'adv') + E.passSum(G, pi, 'advMod', uid); return Math.max(0, c); }
    let c = z === 'grave' ? E.fbCost(G, pi, uid) - discOf(G, pi, 'fb') + E.passSum(G, pi, 'fbMod', uid) : d.cost || 0;
    if (z === 'adv') c -= d.advDisc || 0;
    c += E.passSum(G, pi, 'costMod', uid, tgt);
    if (d.costMod) c += d.costMod(G, pi, uid, tgt) || 0;
    for (const arr of [G.ally, G.aen]) for (const u of arr) if (u && E.ctl(G, u) === pi && live(G, u)) { const ud = D(G.c[u].id); if (ud.costAura) c += ud.costAura(G, pi, uid, u, tgt) || 0; }
    if (d.type === 'enchant' && tgt && tgt.k === 'espace') { const ex = (tgt.side === 'a' ? G.aen : G.een)[tgt.lane]; if (ex) c += D(G.c[ex].id).tax || 0; }
    if (cd.cmod && (cd.cmodR === G.round || cd.cmodR == null)) c += cd.cmod;
    if (d.type === 'spell') c -= discOf(G, pi, 'spell');
    if (d.type === 'spell' && d.school === 'Forbidden') c -= P.forbDisc || 0;
    if (d.ambush && tgt && tgt.k === 'space') c -= discOf(G, pi, 'amb');
    if (d.insDisc) c -= Math.min(3, Math.floor(P.insight / 2));
    return Math.max(0, c);
  };
  E.minCost = (G, pi, uid) => { const t = E.playTargets(G, pi, uid); return t.length ? Math.min(...t.map(x => E.cost(G, pi, uid, x))) : Infinity; };
  const sameT = (a, b) => a && b && a.k === b.k && !!a.adv === !!b.adv && (a.k === 'unit' ? a.uid === b.uid && (a.uid2 || '') === (b.uid2 || '') && (a.to == null ? -1 : a.to) === (b.to == null ? -1 : b.to) : a.k === 'intent' ? a.idx === b.idx : a.k === 'none' ? true : a.lane === b.lane && (a.side || '') === (b.side || ''));
  const inPlayZone = (G, pi, uid) => !!E.zoneOf(G, pi, uid);
  E.canPlay = (G, pi, uid) => G.phase === 'main' && inPlayZone(G, pi, uid) && E.minCost(G, pi, uid) <= G.players[pi].mana;
  E.play = (G, pi, uid, tgt) => {
    const P = G.players[pi], d = D(G.c[uid].id);
    if (G.phase !== 'main' || !inPlayZone(G, pi, uid)) return false;
    const t = E.playTargets(G, pi, uid).find(x => sameT(x, tgt)); if (!t) return false;
    const cost = E.cost(G, pi, uid, t); if (cost > P.mana) return false;
    const from = E.zoneOf(G, pi, uid), asSpell = d.type === 'spell' || !!t.adv, combo = P.n.spellsR > 0;
    if (d.insDisc && !t.adv) P.insight -= 2 * Math.min(3, Math.floor(P.insight / 2));
    P.mana -= cost; P.passed = false; P.playsR++;
    if (from === 'hand') P.hand.splice(P.hand.indexOf(uid), 1);
    else if (from === 'rz') { P.rz.splice(P.rz.indexOf(uid), 1); P.sigR = G.round; P.sigUsed = !P.rz.length; }
    else if (from === 'adv') P.adv.splice(P.adv.indexOf(uid), 1);
    else if (from === 'grave') { P.grave.splice(P.grave.indexOf(uid), 1); useDisc(G, pi, 'fb'); }
    G.c[uid].zone = 'queue';
    if (d.type === 'unit' && !t.adv) P.unitsRound++;
    if (t.adv) useDisc(G, pi, 'adv');
    if (d.ambush && t.k === 'space') useDisc(G, pi, 'amb');
    let ovl = E.kwN(d.kw, 'Overload');
    if (asSpell) {
      if (d.type === 'spell') useDisc(G, pi, 'spell');
      P.n.spells++; P.n.spellsR++; const school = t.adv ? 'Folk' : d.school || ''; if (school === 'Forbidden') { P.n.forb++; P.n.forbR++; ovl += E.passSum(G, pi, 'forbOvl') + G.ally.filter(u => u && E.ctl(G, u) === pi && live(G, u) && D(G.c[u].id).forbOvl).length; }
      let study = 0; for (const u of G.ally) if (u && E.ctl(G, u) === pi) study += E.stats(G, u).kw.includes('Study') ? 1 : 0;
      if (study) E.insight(G, pi, study);
      const data = { id: d.id, school, uid, combo, nR: P.n.spellsR, nB: P.n.spells };
      for (const u of permanents(G)) { if (u === uid || !live(G, u)) continue; const pd = D(G.c[u].id); if (pd.onCast && (G.c[u].zone === 'board' ? E.ctl(G, u) : G.c[u].owner) === pi) trig(G, pi, u, pd.id, 'onCast', data, `${pd.name}: you cast a spell`); }
      for (const p of E.pass(G, pi)) if (p.d.onCast) trig(G, pi, p.uid, p.d.id, 'onCast', data, `${p.d.name}: ${p.d.type === 'ruler' ? 'passive' : 'you cast a spell'}`);
    }
    E.overload(G, pi, ovl);
    const where = t.adv ? ' as an Adventure' : t.k === 'space' || t.k === 'espace' ? ` into ${t.side === 'e' ? 'the enemy space of ' : ''}${E.ln(t.lane)}${d.ambush && t.k === 'space' ? ' (face down)' : ''}` : t.k === 'unit' ? ` on ${E.cname(G, t.uid)}` : '';
    const name = t.adv ? d.adv.name || d.name : d.name;
    pushAct(G, { type: 'play', who: pi, uid, tgt: t, cost, from, combo, desc: `${P.name} plays ${name}${where}` });
    log(G, `${P.name} plays ${name}${from === 'grave' ? ' (Flashback)' : ''}${where} (${cost} mana).`, 'p' + P.seat);
    E.check(G); E.flush(G);
    return true;
  };
  E.burnable = (G, pi, uid) => G.players[pi].hand.includes(uid) && !G.c[uid].burned && !D(G.c[uid].id).noBurn;
  // One burn a round. Cards like Pyrulia Whelp-Keeper (extraBurn) allow more, but only of Drakmetamorphs.
  E.extraBurns = (G, pi) => E.passSum(G, pi, 'extraBurn') + G.ally.filter(u => u && E.ctl(G, u) === pi && live(G, u)).reduce((n, u) => n + (D(G.c[u].id).extraBurn || 0), 0);
  E.canBurn = (G, pi, uid) => {
    const P = G.players[pi]; if (G.phase !== 'main' || !E.burnable(G, pi, uid)) return false;
    if (!P.burnedRound) return true;
    const d = D(G.c[uid].id);
    return (P.burnsR || 1) < 1 + E.extraBurns(G, pi) && ((d.tribe || '') + ' ').includes('Drakmetamorph');
  };
  E.burn = (G, pi, uid) => {
    if (!E.canBurn(G, pi, uid)) return false;
    const P = G.players[pi], c = G.c[uid], d = D(c.id);
    P.hand.splice(P.hand.indexOf(uid), 1); P.burnsR = (P.burnedRound ? P.burnsR || 1 : 0) + 1; P.burnedRound = true; c.burned = true; P.passed = false;
    const drak = ((d.tribe || '') + ' ').includes('Drakmetamorph');
    if (d.burnInstead) trig(G, pi, uid, c.id, 'burnInstead', {}, `${d.name}: burn instead`);
    else { P.max++; P.mana++; if (d.burn && d.burn.into) E.transformCard(G, uid, d.burn.into); else if (d.burn) trig(G, pi, uid, c.id, 'burn', {}, `${d.name}: burn`); }
    const pos = P.deck.length ? 1 + Math.floor(E.rand(G) * P.deck.length) : 0;
    P.deck.splice(pos, 0, uid); c.zone = 'deck';
    log(G, `${P.name} burns ${d.name}${d.burnInstead ? '' : `: maximum mana ${P.max}`}.`, 'p' + P.seat);
    ev(G, { k: 'burn', pi });
    E.fire(G, pi, 'onBurn', { uid, drak }, 'you burned a card');
    E.check(G); E.flush(G);
    return true;
  };

  // ---------- movement and attacks ----------
  E.moveOpts = (G, uid) => {
    const c = G.c[uid], s = E.stats(G, uid), arr = c.side === 'a' ? G.ally : G.enemy;
    if (s.kw.includes('Immobile')) return [];
    const o = [];
    if (s.kw.includes('Teleport')) { for (let l = 0; l < G.N; l++) if (!arr[l]) o.push(l); return o; }
    const X = mobileX(s.kw);
    if (G.wrap) { for (let k = -X; k <= X; k++) { const l = E.step(G, c.lane, k); if (l !== c.lane && !arr[l] && !o.includes(l)) o.push(l); } return o.sort((a, b) => a - b); }
    for (let l = Math.max(0, c.lane - X); l <= Math.min(G.N - 1, c.lane + X); l++) if (l !== c.lane && !arr[l]) o.push(l);
    return o;
  };
  E.atkTargets = (G, uid) => {
    const c = G.c[uid], s = E.stats(G, uid);
    if (c.zone !== 'board' || s.kw.includes('CantAttack')) return [];
    const opp = c.side === 'a' ? G.enemy : G.ally.map(u => (E.hidden(G, u) ? null : u)), T = E.threat(G, c.lane);
    const blockers = T.filter(l => opp[l]).map(l => opp[l]);
    const empties = T.filter(l => !opp[l]).map(l => ({ k: 'lane', lane: l }));
    let units = [], lanesOk = !blockers.length || s.kw.includes('Sneak');
    if (blockers.length) {
      if (s.kw.includes('Nimble')) units = blockers;
      else {
        const kws = blockers.map(b => [b, E.stats(G, b).kw]);
        const guards = kws.filter(x => x[1].includes('Guard')).map(x => x[0]);
        if (guards.length) { units = guards; lanesOk = false; } // Guard beats Sneak ("can't" wins, 1.4.2)
        else { const nl = kws.filter(x => !x[1].includes('Lurk')).map(x => x[0]); units = nl.length ? nl : blockers; }
      }
    }
    const out = units.map(b => ({ k: 'unit', uid: b, lane: G.c[b].lane }));
    if (lanesOk) out.push(...empties);
    return out;
  };
  E.canMob = (G, uid) => {
    const c = G.c[uid];
    return c.zone === 'board' && !c.hidden && c.mob < E.maxMob(G, uid) && (c.entered < G.round || has(G, uid, 'Charge')) && !c.st.stun;
  };
  E.mobOptions = (G, uid) => {
    if (!E.canMob(G, uid)) return { atk: [], mv: [] };
    const c = G.c[uid];
    return { atk: c.atks < E.maxAtk(G, uid) && c.noAtkR !== G.round ? E.atkTargets(G, uid) : [], mv: E.moveOpts(G, uid) };
  };
  // Whether a unit has anything to do with a Mobilise right now: one left AND a legal move or attack.
  // E.canMob stays the rules check; this one drives the pips and the "ready" glow.
  E.hasMobChoice = (G, uid) => { const o = E.mobOptions(G, uid); return o.atk.length > 0 || o.mv.length > 0; };
  // Units that can never Mobilise by themselves (Immobile and Can't attack): show no pips at all.
  E.neverMobs = (G, uid) => { const kw = E.stats(G, uid).kw; return kw.includes('Immobile') && kw.includes('CantAttack'); };
  const tdesc = (G, t) => (t.k === 'unit' ? `${E.cname(G, t.uid)} (${E.ln(G.c[t.uid].lane)})` : `the empty ${E.ln(t.lane)}`);
  const attackTriggers = (G, uid, tgt) => {
    const c = G.c[uid], d = D(c.id);
    if (d.onAttack) trig(G, E.ctl(G, uid), uid, c.id, 'onAttack', { lane: c.lane, tgt }, `${d.name}: Attack trigger`);
    if (tgt.k === 'unit') { const td = D(G.c[tgt.uid].id); if (td.onAttacked && live(G, tgt.uid)) trig(G, E.ctl(G, tgt.uid), tgt.uid, td.id, 'onAttacked', { by: uid }, `${td.name}: when attacked`); }
    if (c.side === 'e' && tgt.k === 'lane' && E.hidden(G, G.ally[tgt.lane])) E.flip(G, G.ally[tgt.lane], uid);
  };
  E.mobilise = (G, pi, uid, ch) => {
    if (G.phase !== 'main' || G.c[uid].zone !== 'board' || G.c[uid].side !== 'a' || E.ctl(G, uid) !== pi) return false;
    const o = E.mobOptions(G, uid), c = G.c[uid], name = E.cname(G, uid), P = G.players[pi];
    if (ch.act === 'move') {
      if (!o.mv.includes(ch.lane)) return false;
      c.mob++; c.lastMove = true; P.passed = false;
      pushAct(G, { type: 'mob', act: 'move', who: pi, uid, lane: ch.lane, desc: `${name} moves to ${E.ln(ch.lane)}` });
    } else {
      const t = o.atk.find(x => sameT(x, ch.tgt)); if (!t) return false;
      c.mob++; c.atks++; c.lastMove = false; P.passed = false;
      pushAct(G, { type: 'mob', act: 'atk', who: pi, uid, tgt: t, desc: `${name} attacks ${tdesc(G, t)}` });
      attackTriggers(G, uid, t);
    }
    E.check(G); E.flush(G);
    return true;
  };
  E.doAttack = (G, uid, tgt) => {
    const c = G.c[uid], s = E.stats(G, uid), other = c.side === 'a' ? 'e' : 'a';
    ev(G, { k: 'atk', uid, side: c.side, lane: c.lane, tgt: tgt.k === 'unit' ? { k: 'unit', uid: tgt.uid, lane: G.c[tgt.uid].lane } : { k: 'lane', lane: tgt.lane }, n: s.atk });
    if (tgt.k === 'lane') {
      const n = E.dmgLife(G, other, s.atk, uid);
      if (n > 0 && other === 'a') monarchHit(G, tgt.lane);
      log(G, `${D(c.id).name} hits the empty ${E.ln(tgt.lane)}: ${other === 'a' ? 'the players lose' : 'enemy life loses'} ${n}.`, other === 'a' ? 'bad' : 'good');
      if (n > 0) breach(G, uid, n);
      return;
    }
    const rem = Math.max(0, E.stats(G, tgt.uid).rem);
    let atk = s.atk;
    if (s.kw.includes('Underdog') && E.stats(G, tgt.uid).atk > s.atk) { atk += 1; log(G, `Underdog: ${D(c.id).name} strikes above its weight (+1).`); }
    const dealt = E.dmgUnit(G, tgt.uid, atk, uid, true);
    if (dealt > 0) G.hits[tgt.uid] = uid;
    log(G, `${D(c.id).name} attacks ${E.cname(G, tgt.uid)} for ${dealt}.`, c.side === 'a' ? 'good' : 'bad');
    if (s.kw.includes('Overrun') && dealt > rem) { const n = E.dmgLife(G, other, dealt - rem, uid); if (n && other === 'a') monarchHit(G, G.c[tgt.uid].lane); if (n) { log(G, `Overrun: ${n} goes through to ${other === 'a' ? 'the players\'' : 'enemy'} life.`, other === 'a' ? 'bad' : 'good'); breach(G, uid, n); } }
    if (dealt > 0 && has(G, tgt.uid, 'Retaliate')) sysTrig(G, E.ctl(G, tgt.uid), tgt.uid, 'retaliate', { to: uid, atk: E.stats(G, tgt.uid).atk }, `${E.cname(G, tgt.uid)}: Retaliate`);
  };
  const monarchHit = (G, lane) => {
    const m = G.monarch; if (m == null || !G.lanes[lane].owners.includes(m)) return;
    const next = G.players.length > 1 ? G.seats[(G.players[m].seat + 1) % G.players.length] : null;
    G.monarch = next; ev(G, { k: 'crown', pi: next });
    log(G, next == null ? `${G.players[m].name} is no longer the Monarch.` : `The crown passes from ${G.players[m].name} to ${G.players[next].name}.`, 'bad');
    if (next != null) E.fire(G, next, 'onCrown', {}, 'you became the Monarch');
  };
  const breach = (G, uid, n) => { const d = D(G.c[uid].id); if (d.breach) trig(G, E.ctl(G, uid), uid, d.id, 'breach', { n, lane: G.c[uid].lane }, `${d.name}: Breach`); };

  // ---------- activated abilities (Transform and Orders) ----------
  E.abilTargets = (G, pi, uid) => { const A = D(G.c[uid].id).act; return targetList(G, pi, A.tgt, A.tf ? (G2, u) => A.tf(G2, uid, u) : null); };
  E.actCost = (G, pi, uid) => {
    const d = D(G.c[uid].id), A = d.act; let c = A.cost || 0;
    c += E.passSum(G, pi, 'actMod', uid);
    if (A.into) { c -= discOf(G, pi, 'form'); const en = G.aen[G.c[uid].lane]; if (en && live(G, en)) c -= D(G.c[en].id).formDisc || 0; for (const u of G.ally) if (u && E.ctl(G, u) === pi && live(G, u)) c -= D(G.c[u].id).formAura || 0; }
    if (A.order && !G.players[pi].ordersR) c -= E.passSum(G, pi, 'firstOrder');
    return Math.max(0, c);
  };
  E.cdLeft = (G, uid) => { const c = G.c[uid]; return c.cdUntil && c.cdUntil > G.round ? c.cdUntil - G.round : 0; };
  E.actBlock = (G, pi, uid) => {
    const c = G.c[uid], d = D(c.id), A = d.act;
    if (!A || c.zone !== 'board' || c.side !== 'a' || E.ctl(G, uid) !== pi) return 'none';
    if (c.hidden) return 'It\'s face down.';
    if (E.locked(G, uid)) return 'It\'s Locked.';
    if (c.actUsed) return A.order ? 'Its Order has been used this round.' : 'Already used this round.';
    if (E.cdLeft(G, uid)) return `Cooldown: ready in ${E.cdLeft(G, uid)} round${E.cdLeft(G, uid) > 1 ? 's' : ''}.`;
    if (A.order && c.entered === G.round && !has(G, uid, 'Charge')) return 'It entered this round, so its Order is ready next round.';
    if (A.ins && G.players[pi].insight < A.ins) return `Needs ${A.ins} Insight.`;
    if (A.req && !A.req(G, pi)) return A.reqWhy || 'Not now.';
    if (G.players[pi].mana < E.actCost(G, pi, uid)) return 'Not enough mana.';
    if (!E.abilTargets(G, pi, uid).length) return 'No legal target.';
    return '';
  };
  E.canActivate = (G, pi, uid) => G.phase === 'main' && !E.actBlock(G, pi, uid);
  E.activate = (G, pi, uid, tgt) => {
    if (!E.canActivate(G, pi, uid)) return false;
    const c = G.c[uid], d = D(c.id), P = G.players[pi], A = d.act;
    const t = E.abilTargets(G, pi, uid).find(x => sameT(x, tgt)); if (!t) return false;
    const cost = E.actCost(G, pi, uid);
    c.actUsed = true; P.mana -= cost; P.passed = false;
    if (A.ins) P.insight -= A.ins;
    if (A.into) useDisc(G, pi, 'form');
    if (A.order) { P.ordersR++; if (A.cd) c.cdUntil = G.round + Math.max(1, A.cd - E.passSum(G, pi, 'cdMod')) + 1; }
    pushAct(G, { type: 'abil', who: pi, uid, tgt: t, cost, ins: A.ins || 0, desc: `${d.name}: ${A.order ? 'Order' : 'ability'}${t.k === 'unit' ? ' on ' + E.cname(G, t.uid) : ''}` });
    log(G, `${P.name} ${A.order ? 'gives an Order to' : 'activates'} ${d.name}.`, 'p' + P.seat);
    E.check(G); E.flush(G);
    return true;
  };

  // ---------- resolution ----------
  const unitStillLegal = (G, kind, uid) => { const c = G.c[uid]; if (!c || c.zone !== 'board') return false; if (kind === 'enemyUnit') return c.side === 'e'; if (kind === 'friendlyUnit') return c.side === 'a'; return true; };
  const RES = {
    play(G, it) {
      const c = G.c[it.uid], d = D(c.id), P = G.players[it.who], adv = !!it.tgt.adv;
      const fizzle = why => { P.mana += it.cost;
        const z = { rz: 'rz', adv: 'adv', grave: 'grave' }[it.from] || 'hand';
        c.zone = z; P[z === 'rz' ? 'rz' : z].push(it.uid); if (z === 'rz') { P.sigR = 0; P.sigUsed = false; }
        if (d.type === 'unit' && !adv) P.unitsRound = Math.max(0, P.unitsRound - 1);
        log(G, `${d.name} fizzles (${why}): it goes back where it came from, and ${it.cost} mana is refunded.`); ev(G, { k: 'fizzle', uid: it.uid }); };
      if (adv) {
        if (it.tgt.k === 'unit' && !unitStillLegal(G, d.adv.tgt, it.tgt.uid)) return fizzle('its target is gone');
        d.adv.fn(G, { who: it.who, src: it.uid, tgt: it.tgt, combo: it.combo });
        c.zone = 'adv'; P.adv.push(it.uid); ev(G, { k: 'adv', uid: it.uid });
        log(G, `${d.name} goes on an Adventure: it can be played as a unit later this battle.`);
        return;
      }
      if (d.type === 'curse') { c.zone = 'gone'; log(G, `${P.name} discards ${d.name}.`); return; }
      if (d.type === 'unit') {
        if (G.ally[it.tgt.lane]) return fizzle('its space was filled');
        c.combo = it.combo; c.fromAdv = it.from === 'adv';
        E.enter(G, it.uid, 'a', it.tgt.lane, { played: true, hidden: !!d.ambush });
        if (c.fromAdv) { P.n.advs++; P.advRound = G.round; ev(G, { k: 'advdone', uid: it.uid }); log(G, `${d.name} completes its Adventure.`, 'good'); E.fire(G, it.who, 'onAdvDone', { uid: it.uid }, 'an Adventure was completed'); }
        return;
      }
      if (d.edict) { E.addEdict(G, it.who, it.uid); return; }
      if (d.type === 'enchant') { E.attach(G, it.uid, it.tgt.side, it.tgt.lane); return; }
      if (it.tgt.k === 'unit' && !unitStillLegal(G, d.tgt, it.tgt.uid)) return fizzle('its target is gone');
      const x = { who: it.who, src: it.uid, tgt: it.tgt, lane: it.tgt.lane, combo: it.combo };
      d.fn(G, x);
      if (P.twice > 0) { P.twice--; if (it.tgt.k !== 'unit' || unitStillLegal(G, d.tgt, it.tgt.uid)) { log(G, `${d.name} is cast a second time.`, 'good'); d.fn(G, x); } }
      if (it.from === 'grave') c.fbk = true;
      c.zone = 'x'; E.toGrave(G, it.uid);
    },
    mob(G, it) {
      const c = G.c[it.uid];
      if (c.zone !== 'board') { log(G, `${D(c.id).name} has left the Board, so its ${it.act === 'move' ? 'move' : 'attack'} does nothing.`); return; }
      const enemy = c.side === 'e';
      if (it.act === 'move') {
        if (!E.moveOpts(G, it.uid).includes(it.lane)) { if (!enemy) { c.mob--; log(G, `${D(c.id).name}'s move fizzles: it can Mobilise again.`); ev(G, { k: 'fizzle', uid: it.uid }); } return; }
        E.moveUnit(G, it.uid, it.lane); return;
      }
      let t = E.atkTargets(G, it.uid).find(x => sameT(x, it.tgt));
      if (!t) {
        if (enemy) { t = E.enemyAtkTarget(G, it.uid); if (!t) { log(G, `${D(c.id).name} has nothing to attack.`); return; } log(G, `${D(c.id).name}'s target changed, so it chooses again: ${tdesc(G, t)}.`); }
        else { c.mob--; c.atks--; log(G, `${D(c.id).name}'s attack fizzles (its target is no longer legal): it can Mobilise again.`); ev(G, { k: 'fizzle', uid: it.uid }); return; }
      }
      E.doAttack(G, it.uid, t);
    },
    abil(G, it) {
      const c = G.c[it.uid], d = D(c.id), P = G.players[it.who];
      if (c.zone !== 'board' || (it.tgt.k === 'unit' && !unitStillLegal(G, d.act.tgt, it.tgt.uid))) { P.mana += it.cost; P.insight += it.ins || 0; c.actUsed = false; log(G, `${d.name}'s ability fizzles: its cost is refunded.`); return; }
      d.act.fn(G, { who: it.who, src: it.uid, tgt: it.tgt });
    },
    trig(G, it) {
      const d = D(it.card), h = d[it.hook];
      if (!h || !h.fn) return;
      h.fn(G, { who: it.who, src: it.src, data: it.data, for: G.c[it.src] ? G.c[it.src].for : null });
      log(G, it.desc + '.');
    },
    sys(G, it) { SYS[it.fn](G, it); },
    intent(G, it) { const I = G.intents[it.idx]; if (I.done || I.locked) return; I.hidden = false; intentBody(G, it); escalate(G, I); },
  };
  // A boss keeps a separate Threat for each player; an Escalate card raises the one for the player it was revealed for.
  E.threatOf = (G, fk, pi) => { const f = G.foes[fk]; return f.boss ? (f.tp[pi] || f.threat) : f.threat; };
  const escalate = (G, I) => {
    if (!D(G.c[I.uid].id).kw.includes('Escalate')) return;
    const f = G.foes[I.foe], n = E.threatOf(G, I.foe, I.for) + 1;
    if (f.boss) f.tp[I.for] = n; else f.threat = n;
    log(G, `Escalate: ${f.name}'s Threat${f.boss && G.players.length > 1 ? ' for ' + G.players[I.for].name : ''} rises to ${n}.`, 'bad'); ev(G, { k: 'threat', foe: I.foe, n });
  };
  const intentBody = (G, it) => {
      const I = G.intents[it.idx]; I.done = true;
      const c = G.c[I.uid], d = D(c.id);
      if (d.type === 'unit') {
        let lane = I.lane; const allowed = E.lanesOf(G, I.for);
        if (lane == null || G.enemy[lane]) { const nl = nearestEmpty(G, G.enemy, allowed, lane == null ? (d.tie === '→' ? G.N : -1) : lane, d.tie); if (lane != null && nl != null) log(G, `${d.name}'s space was filled, so it enters the nearest empty space (${E.ln(nl)}).`); lane = nl; }
        if (lane == null) { log(G, `${d.name} has no empty space in front of ${G.players[I.for].name}, so it goes to its foe's Graveyard.`); c.zone = 'x'; E.toGrave(G, I.uid); return; }
        c.for = I.for; E.enter(G, I.uid, 'e', lane); ev(G, { k: 'ires', idx: it.idx, lane });
        log(G, `${E.who(G, I.foe)} plays ${d.name} into ${E.ln(lane)}.`, 'bad');
        return;
      }
      if (d.type === 'enchant') { E.attach(G, I.uid, I.side, I.lane); log(G, `${E.who(G, I.foe)} puts ${d.name} on ${I.side === 'a' ? 'the ally space of ' : ''}${E.ln(I.lane)}.`, 'bad'); return; }
      let tgt = I.tgt;
      if (d.pick && tgt && tgt.k === 'unit') {
        const u = G.c[tgt.uid];
        if (!u || u.zone !== 'board' || u.side !== 'a' || !E.lanesOf(G, I.for).includes(u.lane)) { tgt = E.enemyPick(G, d.pick, I.for, d.tie, true); log(G, `${d.name}'s target is gone, so it chooses again.`); }
      }
      log(G, `${E.who(G, I.foe)} plays ${d.name}${tgt && tgt.k === 'unit' ? ' on ' + E.cname(G, tgt.uid) : ''}.`, 'bad'); ev(G, { k: 'ires', idx: it.idx, tgt: tgt && tgt.k === 'unit' ? tgt.uid : null });
      d.fn(G, { who: I.foe, src: I.uid, for: I.for, tgt, tie: d.tie });
      c.zone = 'x'; E.toGrave(G, I.uid);
  };
  const SYS = {
    retaliate(G, it) {
      const to = G.c[it.data.to]; if (!to || to.zone !== 'board') return;
      const src = G.c[it.src]; const atk = src.zone === 'board' ? E.stats(G, it.src).atk : it.data.atk;
      const n = E.dmgUnit(G, it.data.to, atk, it.src);
      log(G, `${D(src.id).name} retaliates: ${n} damage to ${E.cname(G, it.data.to)}.`);
    },
    undying(G, it) { if (it.data.side === 'a') E.summon(G, 'a', it.data.who, 't_husk', it.data.lane, '←', null, { exact: true }); },
    devour(G, it) { E.devour(G, it.src); },
    lw_draw(G, it) { if (E.isP(it.who)) E.draw(G, it.who, 1); },
    lw_ghast(G, it) { const t = G.enemy[it.data.lane]; if (t) E.dmgUnit(G, t, 1, it.src); },
    grow(G, it) {
      const c = G.c[it.src]; if (!c || c.zone !== 'board') return;
      let n = 1; if (c.side === 'a') n += E.passSum(G, E.ctl(G, it.src), 'growBonus');
      const times = c.side === 'a' && G.ally.some(u => u && u !== it.src && live(G, u) && D(G.c[u].id).growTwice && E.ctl(G, u) === E.ctl(G, it.src)) ? 2 : 1;
      if (times > 1) n *= 2;
      E.mod(G, it.src, { atk: n, def: n, until: 'battle', label: `Grow +${n}/+${n}` }, 'Grow'); ev(G, { k: 'grow', uid: it.src });
      log(G, `${E.cname(G, it.src)} grows: +${n}/+${n}.`);
    },
    wither(G, it) {
      const c = G.c[it.src]; if (!c || c.zone !== 'board') return;
      if (c.st.shield) { log(G, `${E.cname(G, it.src)} is Shielded, so the Affliction doesn't wither it this round.`); return; }
      c.dmg += 1; ev(G, { k: 'dmg', uid: it.src, n: 1 }); log(G, `Wither: ${E.cname(G, it.src)} takes 1 damage from the Affliction.`);
    },
    fail(G, it) { log(G, `${E.cname(G, it.src)} Fails: it's destroyed.`, 'bad'); if (G.c[it.src].zone === 'board') E.destroy(G, it.src, '(Fail)'); },
    // A boss's own end-of-round rule (its encounter's endRound).
    bossEnd(G) { const enc = ENCOUNTERS.find(e => e.id === G.enc); if (enc && enc.endRound) enc.endRound.fn(G); },
  };

  // ---------- foes ----------
  const drawFoe = (G, fk) => {
    const f = G.foes[fk];
    if (!f.deck.length) {
      if (!f.grave.length) return null;
      f.deck = E.shuffle(G, f.grave.splice(0)); f.deck.forEach(u => (G.c[u].zone = 'fdeck'));
      G.eDeckOuts++; const n = 2 * G.eDeckOuts; G.elife -= n; ev(G, { k: 'life', side: 'e', n: -n });
      log(G, `${f.name}'s deck is empty: its Graveyard is shuffled in, and enemy life loses ${n}.`, 'good');
    }
    return f.deck.shift();
  };
  // Who/where words for explaining enemy choices.
  const whose = (G, pi) => (G.players.length > 1 ? `${G.players[pi].name}'s lanes` : 'your lanes');
  const yours = (G, pi) => (G.players.length > 1 ? `${G.players[pi].name}'s` : 'yours');
  const dirWord = tie => (tie === '→' ? 'rightmost' : 'leftmost');
  const tieNote = (k, tie) => (k > 1 ? `, tied with ${k - 1} other${k > 2 ? 's' : ''}, so the ${dirWord(tie)} (${tie})` : '');
  E.placeLane = (G, d, pi, taken) => {
    const VA = l => E.visA(G, l);
    const lanes = E.lanesOf(G, pi).filter(l => !G.enemy[l] && !taken.has(l)), W = whose(G, pi);
    if (!lanes.length) return { lane: null, why: `No empty space in front of ${G.players[pi].name}, so it won't enter` };
    const ts = seatSort(G, pi, d.tie);
    const bestOf = (cand, val) => { const m = Math.max(...cand.map(val)); const b = cand.filter(l => val(l) === m).sort(ts); return [b[0], m, b.length]; };
    const anyUnit = E.lanesOf(G, pi).some(l => VA(l));
    const fallback = why => ({ lane: lanes.slice().sort(ts)[0], why: `${why}, so the ${dirWord(d.tie)} empty space (${d.tie})` });
    const noFace = anyUnit ? `No unit in ${W} has an empty space opposite it` : `No units in ${W}`;
    switch (d.place) {
      case 'oppHighAtk': { const c = lanes.filter(l => VA(l)); if (!c.length) return fallback(noFace);
        const [l, m, k] = bestOf(c, x => E.stats(G, G.ally[x]).atk); return { lane: l, why: `Opposite ${E.cname(G, G.ally[l])} (${E.ln(l)}): the highest Atk (${m}) in ${W}${tieNote(k, d.tie)}` }; }
      case 'oppLowDef': { const c = lanes.filter(l => VA(l)); if (!c.length) return fallback(noFace);
        const [l, m, k] = bestOf(c, x => -E.stats(G, G.ally[x]).rem); return { lane: l, why: `Opposite ${E.cname(G, G.ally[l])} (${E.ln(l)}): the lowest remaining Def (${-m}) in ${W}${tieNote(k, d.tie)}` }; }
      case 'oppGap': { const c = lanes.filter(l => !VA(l)); if (!c.length) return fallback(`Every lane in ${W} has a unit`);
        const l = c.sort(ts)[0]; return { lane: l, why: `The ${dirWord(d.tie)} lane with no unit of ${yours(G, pi)} (${d.tie})` }; }
      case 'random': return { lane: E.pick(G, lanes), why: 'A random empty space, rolled when it was revealed' };
      case 'edge': return { lane: lanes.slice().sort(ts)[0], why: `The ${dirWord(d.tie)} empty space (${d.tie})` };
    }
    return fallback('By default');
  };
  E.enemyPick = (G, rule, pi, tie, noRandom) => {
    const us = E.lanesOf(G, pi).filter(l => E.visA(G, l)).map(l => G.ally[l]);
    const ts = (a, b) => seatSort(G, pi, tie)(G.c[a].lane, G.c[b].lane);
    const best = val => { if (!us.length) return null; const m = Math.max(...us.map(val)); return us.filter(u => val(u) === m).sort(ts)[0]; };
    let u = null;
    switch (rule) {
      case 'lowDef': u = best(x => -E.stats(G, x).rem); return u ? { k: 'unit', uid: u } : { k: 'player' };
      case 'highDef': u = best(x => E.stats(G, x).def); return u ? { k: 'unit', uid: u } : { k: 'player' };
      case 'highAtk': u = best(x => E.stats(G, x).atk); return u ? { k: 'unit', uid: u } : null;
      case 'randUnit': if (!us.length) return null; return { k: 'unit', uid: noRandom ? us.sort(ts)[0] : E.pick(G, us) };
    }
    return { k: 'player' };
  };
  const PICKV = { lowDef: ['the lowest remaining Def', (G, u) => E.stats(G, u).rem], highDef: ['the highest Def', (G, u) => E.stats(G, u).def], highAtk: ['the highest Atk', (G, u) => E.stats(G, u).atk] };
  E.pickWhy = (G, d, pi, tgt) => {
    const W = whose(G, pi);
    if (!tgt) return `No units in ${W}, so it does nothing`;
    if (tgt.k === 'player') return `No units in ${W}, so it hits your life`;
    const P = PICKV[d.pick]; if (!P) return `Targets ${E.cname(G, tgt.uid)} (${E.ln(G.c[tgt.uid].lane)}): chosen at random when it was revealed`;
    const v = P[1](G, tgt.uid), k = E.lanesOf(G, pi).filter(l => G.ally[l] && P[1](G, G.ally[l]) === v).length;
    return `Targets ${E.cname(G, tgt.uid)} (${E.ln(G.c[tgt.uid].lane)}): ${P[0]} (${v}) in ${W}${tieNote(k, d.tie)}`;
  };
  // What an unresolved intent will do now, if what it chose at reveal has changed.
  E.intentNow = (G, I) => {
    if (I.done) return '';
    const d = D(G.c[I.uid].id);
    if (d.type === 'unit' && I.lane != null && G.enemy[I.lane]) return `Its space has been filled, so it will enter the nearest empty space (${d.tie})`;
    if (d.pick && I.tgt && I.tgt.k === 'unit') {
      const u = G.c[I.tgt.uid];
      if (!u || u.zone !== 'board' || u.side !== 'a' || !E.lanesOf(G, I.for).includes(u.lane)) return `${D(u.id).name} is gone, so it will choose again. ${E.pickWhy(G, d, I.for, E.enemyPick(G, d.pick, I.for, d.tie, true))}`;
    }
    return '';
  };
  // One revealed enemy card as an intent: where it goes and what it aims at. taken and takenEn are the enemy and ally spaces
  // other intents this round already claimed (they are updated). Used by E.reveal and by the developer tools.
  E.makeIntent = (G, uid, fk, pi, taken = new Set(), takenEn = new Set()) => {
    const d = D(G.c[uid].id);
    const I = { uid, foe: fk, for: pi, speed: d.speed, lane: null, side: null, tgt: null, done: false, why: '' };
    if (d.type === 'unit') { const r = E.placeLane(G, d, pi, taken); I.lane = r.lane; I.why = r.why; if (I.lane != null) { taken.add(I.lane); I.side = 'e'; } }
    else if (d.type === 'enchant' && d.place === 'allyGap') {
      // A trap: the empty ally space furthest along its tie arrow with nothing on it yet.
      const ts = seatSort(G, pi, d.tie), free = E.lanesOf(G, pi).filter(l => !takenEn.has(l) && !G.ally[l] && !G.aen[l]).sort(ts);
      const any = free.length ? free : E.lanesOf(G, pi).filter(l => !takenEn.has(l)).sort(ts);
      I.lane = any[0]; I.side = 'a'; takenEn.add(I.lane); I.why = free.length ? `The ${dirWord(d.tie)} empty ally space (${d.tie}), where a unit may step` : `No empty ally space, so the ${dirWord(d.tie)} space (${d.tie})`;
    }
    else if (d.type === 'enchant') {
      const lanes = E.lanesOf(G, pi).filter(l => !takenEn.has(l)), ts = seatSort(G, pi, d.tie);
      const withU = lanes.filter(l => E.visA(G, l));
      if (withU.length) {
        const m = Math.max(...withU.map(l => E.stats(G, G.ally[l]).atk)), b = withU.filter(l => E.stats(G, G.ally[l]).atk === m).sort(ts);
        I.lane = b[0]; I.why = `On the space of ${E.cname(G, G.ally[b[0]])} (${E.ln(b[0])}): the highest Atk (${m}) in ${whose(G, pi)}${tieNote(b.length, d.tie)}`;
      } else { I.lane = lanes.sort(ts)[0]; I.why = `No units in ${whose(G, pi)}, so the ${dirWord(d.tie)} ally space (${d.tie})`; }
      I.side = 'a'; takenEn.add(I.lane);
    }
    if (d.pick) { I.tgt = E.enemyPick(G, d.pick, pi, d.tie); I.why = E.pickWhy(G, d, pi, I.tgt); }
    return I;
  };
  E.reveal = G => {
    const carry = G.intents.filter(I => I.locked && !I.done).map(I => ({ ...I, locked: false, carried: true }));
    const nCarry = carry.length; G.intents = carry; const taken = new Set(carry.filter(I => I.side === 'e' && I.lane != null).map(I => I.lane)), takenEn = new Set();
    const enc = ENCOUNTERS.find(e => e.id === G.enc);
    for (const pi of G.seats) {
      const fk = E.foeFor(G, pi), f = G.foes[fk];
      let spent = 0, n = 0; const first = G.intents.length;
      while (n < 8) {
        if (n > 0) { if (!f.deck.length) break; if (spent + (D(G.c[f.deck[0]].id).tc || 1) > E.threatOf(G, fk, pi)) break; }
        const uid = drawFoe(G, fk); if (!uid) break;
        const d = D(G.c[uid].id); spent += d.tc || 1; n++;
        const I = E.makeIntent(G, uid, fk, pi, taken, takenEn);
        G.c[uid].zone = 'intent'; G.intents.push(I);
        log(G, `${E.who(G, fk)} reveals ${d.name} (${d.speed}) for ${G.players[pi].name}.`);
      }
      if (enc.hide && G.intents.length > first) for (let k = 0; k < enc.hide; k++) { const I = G.intents[G.intents.length - 1 - k]; if (I && G.intents.indexOf(I) >= first) { I.hidden = true; } }
    }
    if (nCarry) log(G, `${nCarry} Locked intent${nCarry > 1 ? 's are' : ' is'} revealed again.`);
  };
  E.enemyAtkTarget = (G, uid) => {
    const c = G.c[uid], d = D(c.id), s = E.stats(G, uid);
    let T = E.atkTargets(G, uid);
    if (d.ai === 'hunter') T = T.filter(t => t.k === 'unit');
    if (!T.length) return null;
    const dir = d.tie === '→' ? 1 : -1, order = [c.lane, E.step(G, c.lane, dir), E.step(G, c.lane, -dir)].filter(l => l != null);
    if (d.ai === 'lowestDef') {
      const us = T.filter(t => t.k === 'unit');
      if (us.length) { const m = Math.min(...us.map(t => E.stats(G, t.uid).rem)); return us.filter(t => E.stats(G, t.uid).rem === m).sort((a, b) => order.indexOf(a.lane) - order.indexOf(b.lane))[0]; }
    }
    if (s.kw.includes('Sneak')) for (const l of order) { const t = T.find(x => x.k === 'lane' && x.lane === l); if (t) return t; }
    for (const l of order) { const t = T.find(x => x.lane === l); if (t) return t; }
    return T[0];
  };
  const enemyChoice = (G, uid) => {
    const c = G.c[uid], d = D(c.id);
    if (c.mob >= E.maxMob(G, uid)) return null;
    if (c.atks < E.maxAtk(G, uid)) { const t = E.enemyAtkTarget(G, uid); if (t) return { act: 'atk', tgt: t }; }
    const mv = E.moveOpts(G, uid); if (!mv.length) return null;
    const goals = [];
    for (let l = 0; l < G.N; l++) {
      const T = E.threat(G, l);
      if (d.ai === 'hunter' ? T.some(x => G.ally[x]) : !has(G, uid, 'CantAttack')) goals.push(l);
    }
    if (!goals.length || goals.includes(c.lane)) return null;
    const dist = l => Math.min(...goals.map(g => E.dist(G, g, l)));
    const ts = (a, b) => (d.tie === '→' ? E.sdir(G, c.lane, b) - E.sdir(G, c.lane, a) : E.sdir(G, c.lane, a) - E.sdir(G, c.lane, b));
    mv.sort((a, b) => dist(a) - dist(b) || ts(a, b));
    if (dist(mv[0]) >= dist(c.lane)) return null;
    return { act: 'move', lane: mv[0] };
  };
  E.nextEnemy = G => {
    for (let l = 0; l < G.N; l++) {
      const uid = G.enemy[l]; if (!uid) continue;
      const c = G.c[uid], a = G.acted[uid] || 0;
      if (a >= 1 && !(a === 1 && c.lastMove && has(G, uid, 'Swift'))) continue;
      if (c.entered === G.round && !has(G, uid, 'Charge')) { G.acted[uid] = 9; continue; }
      if (c.st.stun) { c.st.stun = 0; G.acted[uid] = 9; log(G, `${D(c.id).name} (${E.ln(l)}) is Stunned and skips its Mobilise.`); ev(G, { k: 'skip', uid }); return true; }
      let ch = enemyChoice(G, uid);
      if (ch && ch.act === 'atk' && c.noAtkR === G.round) { log(G, `${D(c.id).name} (${E.ln(l)}) is Locked and can't attack this round.`); ch = null; }
      G.acted[uid] = a + 1;
      if (!ch) continue;
      c.mob++; c.lastMove = ch.act === 'move'; if (ch.act === 'atk') c.atks++;
      const name = D(c.id).name;
      pushAct(G, ch.act === 'move' ? { type: 'mob', act: 'move', who: c.owner, uid, lane: ch.lane, desc: `${name} moves to ${E.ln(ch.lane)}` }
        : { type: 'mob', act: 'atk', who: c.owner, uid, tgt: ch.tgt, desc: `${name} (${E.ln(l)}) attacks ${tdesc(G, ch.tgt)}` });
      if (ch.act === 'atk') attackTriggers(G, uid, ch.tgt);
      E.flush(G);
      return true;
    }
    return false;
  };

  // ---------- round structure ----------
  const permanents = G => [...G.ally, ...G.enemy, ...G.aen, ...G.een].filter(Boolean).sort((a, b) => G.c[a].t - G.c[b].t);
  const phaseTriggers = (G, hook) => {
    if (hook === 'endRound') for (const u of permanents(G)) { const c = G.c[u]; if (c.zone !== 'board') continue; const kw = E.stats(G, u).kw, who = c.side === 'a' ? E.ctl(G, u) : c.owner;
      if (kw.includes('Grow')) sysTrig(G, who, u, 'grow', {}, `${D(c.id).name}: Grow`);
      if (kw.includes('Wither') && !(c.side === 'a' && G.players.some(P => P.noWither) && (D(c.id).tribe || '').includes('Chitterfolk'))) sysTrig(G, who, u, 'wither', {}, `${D(c.id).name}: Wither`); }
    const word = hook === 'startRound' ? 'start of round' : hook === 'endRound' ? 'end of round' : 'end of Main Phase';
    for (const u of permanents(G)) { const d = D(G.c[u].id); if (d[hook] && live(G, u)) trig(G, G.c[u].zone === 'board' ? E.ctl(G, u) : G.c[u].owner, u, d.id, hook, { lane: G.c[u].lane }, `${d.name}: ${word}`); }
    for (const P of G.players) for (const p of E.pass(G, P.i)) if (p.d[hook] && p.d[hook].fn) trig(G, P.i, p.uid, p.d.id, hook, {}, `${p.d.name}: ${p.d.type === 'ruler' ? 'passive' : word}`);
  };
  E.startRound = G => {
    G.round++; G.phase = 'recoup'; G.stage = ''; G.acted = {};
    log(G, `Round ${G.round}`, 'round');
    E.reveal(G);
    for (const P of G.players) { P.ovNow = Math.min(P.max, P.overload); P.mana = P.max - P.ovNow; P.overload = 0; P.burnedRound = false; P.burnsR = 0; P.passed = false; P.unitsRound = 0; P.playsR = 0; P.ordersR = 0; P.cdisc = []; P.twice = 0; P.peek = null; P.n.spellsR = 0; P.n.forbR = 0; P.n.deathsR = 0; P.n.cancelsR = 0;
      if (P.ovNow) log(G, `Overload: ${P.name} has ${P.ovNow} less mana this round.`); }
    for (const u of permanents(G)) { const c = G.c[u]; if (c.zone === 'board') Object.assign(c, { mob: 0, atks: 0, extraMob: 0, actUsed: false, lastMove: false }); }
    for (const u of E.units(G, 'a')) {
      const d = D(G.c[u].id); if (!d.upkeep) continue;
      const pi = E.ctl(G, u), P = G.players[pi];
      if (P.mana >= d.upkeep.cost) { P.mana -= d.upkeep.cost; log(G, `${P.name} pays ${d.upkeep.cost} mana for ${d.name}.`); }
      else sysTrig(G, pi, u, 'fail', {}, `${d.name}: Fail`);
    }
    phaseTriggers(G, 'startRound');
    E.check(G); E.flush(G);
  };
  E.mulligan = (G, pi, uids) => {
    const P = G.players[pi]; if (P.mull) return;
    for (const u of uids) { const i = P.hand.indexOf(u); if (i >= 0) { P.hand.splice(i, 1); P.deck.push(u); G.c[u].zone = 'deck'; } }
    E.draw(G, pi, uids.length); P.mull = true;
    if (uids.length) log(G, `${P.name} redraws ${uids.length} card${uids.length > 1 ? 's' : ''}.`);
    if (G.players.every(p => p.mull)) E.startRound(G);
  };
  E.setPass = (G, pi, v) => { if (G.phase === 'main') G.players[pi].passed = v; };
  E.allPassed = G => G.players.every(p => p.passed);
  E.endMain = G => {
    if (G.phase !== 'main') return;
    G.phase = 'endmain';
    for (const u of E.units(G, 'a')) { const c = G.c[u]; if (c.st.stun && (c.st.stun < G.mainStart || (c.mob === 0 && !(c.entered === G.round && !has(G, u, 'Charge'))))) c.st.stun = 0; }
    phaseTriggers(G, 'endMain');
    E.check(G); E.flush(G);
  };
  // Called when the Queue is empty and the game isn't waiting on players. Performs one step.
  E.advance = G => {
    if (G.queue.length || G.phase === 'won' || G.phase === 'lost' || G.phase === 'mull' || G.phase === 'main') return false;
    if (G.phase === 'recoup') { for (const pi of G.seats) { E.draw(G, pi, 1 + (G.monarch === pi ? G.monarchDraw || 1 : 0)); if (G.monarch === pi) log(G, `${G.players[pi].name} is the Monarch and draws an extra card.`); } G.phase = 'main'; G.mainStart = G.clock++; E.check(G); return true; }
    if (G.phase === 'endmain') { G.phase = 'enemy'; G.stage = 'fast'; log(G, 'Enemy Phase'); return true; }
    if (G.phase === 'enemy') {
      if (G.stage === 'fast') { G.intents.forEach((I, idx) => { if (I.speed === 'fast' && !I.done && !I.locked) pushAct(G, { type: 'intent', idx, who: I.foe, desc: `${E.who(G, I.foe)}: ${E.cname(G, I.uid)} (fast) for ${G.players[I.for].name}` }); }); G.stage = 'units'; return true; }
      if (G.stage === 'units') { if (!E.nextEnemy(G)) G.stage = 'slow'; return true; }
      if (G.stage === 'slow') { G.intents.forEach((I, idx) => { if (I.speed === 'slow' && !I.done && !I.locked) pushAct(G, { type: 'intent', idx, who: I.foe, desc: `${E.who(G, I.foe)}: ${E.cname(G, I.uid)} (slow) for ${G.players[I.for].name}` }); }); G.stage = 'done'; return true; }
      G.phase = 'end'; G.stage = 'trig';
      phaseTriggers(G, 'endRound');
      const enc = ENCOUNTERS.find(e => e.id === G.enc);
      if (enc.boss && enc.endRound) { G.pend.push({ type: 'sys', fn: 'bossEnd', who: 'f0', src: null, data: {}, o: [1, 0, 0, G.pend.length], desc: `${enc.foe}: ${enc.endRound.text || 'special rule'}` }); }
      E.check(G); E.flush(G);
      return true;
    }
    if (G.phase === 'end') {
      if (G.endPre !== G.round) {
        G.endPre = G.round;
        for (const P of G.players) for (const u of P.hand) { const cd = D(G.c[u].id); if (cd.debt) { log(G, `${cd.name}: ${P.name} still holds it, so the players lose ${cd.debt} life.`, 'bad'); E.loseLife(G, cd.debt); } }
        E.flush(G); if (G.queue.length) { E.check(G); return true; }
      }
      for (const u of E.units(G, 'a').concat(E.units(G, 'e'))) { const c = G.c[u]; if (c.lock && c.lock <= G.round) delete c.lock; c.mods = c.mods.filter(m => m.until !== 'round'); for (const k of ['emp', 'weak', 'exp', 'shield']) { delete c.st[k]; delete c.st[k + 'T']; } }
      G.gauras = G.gauras.filter(a => a.until !== 'round');
      for (const P of G.players) P.mana = 0;
      E.check(G);
      if (G.phase === 'won' || G.phase === 'lost') return true;
      E.startRound(G);
      return true;
    }
    return false;
  };

  // ---------- live preview: what happens if everyone passes now ----------
  E.preview = G => {
    if (G.phase !== 'main') return null;
    const S = JSON.parse(JSON.stringify(G)); S.sim = true; S.ev = [];
    // What the players can't see doesn't go into the forecast: hidden intents are left out.
    for (const I of S.intents) if (I.hidden && !I.done) { I.done = true; I.skip = true; }
    const life0 = S.life, el0 = S.elife;
    const before = new Set([...S.ally, ...S.enemy].filter(Boolean));
    for (let n = 0; n < 4000; n++) {
      if (S.phase === 'won' || S.phase === 'lost') break;
      if (S.queue.length) { E.resolveNext(S); continue; }
      if (S.phase === 'main') { S.players.forEach(p => (p.passed = true)); E.endMain(S); continue; }
      if (S.phase === 'end') break;
      E.advance(S);
    }
    const lost = [], killed = [];
    for (const u of before) if (S.c[u].zone !== 'board') (G.c[u].side === 'a' ? lost : killed).push(u);
    return { life: S.life - life0, elife: S.elife - el0, lifeAfter: S.life, elifeAfter: S.elife, lost, killed, ev: S.ev, outcome: S.phase === 'lost' ? 'lose' : S.phase === 'won' ? 'win' : null };
  };
})();
