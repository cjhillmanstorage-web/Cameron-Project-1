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
  E.lanesOf = (G, pi) => { const o = []; for (let l = 0; l < G.N; l++) if (G.lanes[l].owners.includes(pi)) o.push(l); return o; };
  E.adj = (G, l) => (l == null ? [] : [l - 1, l + 1].filter(x => x >= 0 && x < G.N));
  E.threat = (G, l) => [l - 1, l, l + 1].filter(x => x >= 0 && x < G.N);
  E.units = (G, side) => (side === 'a' ? G.ally : G.enemy).filter(Boolean);
  E.ln = l => 'lane ' + (l + 1);
  const tieSort = tie => (a, b) => (tie === '→' ? b - a : a - b);

  // ---------- setup ----------
  E.newBattle = cfg => {
    const n = cfg.players.length;
    const G = { v: 1, seed: (cfg.seed >>> 0) || 1, nid: 1, clock: 1, round: 0, phase: 'mull', stage: '', c: {}, players: [], foes: {},
      queue: [], pend: [], log: [], ev: [], intents: [], gauras: [], acted: {}, enc: cfg.enc, sim: false, eDeckOuts: 0, chain: 0, phased: false };
    const enc = ENCOUNTERS.find(e => e.id === cfg.enc);
    G.seats = E.shuffle(G, [...Array(n).keys()]); // seat s holds player G.seats[s]
    G.N = n === 1 ? 7 : 7 * n - 1;
    G.lanes = Array.from({ length: G.N }, () => ({ owners: [] }));
    if (n === 1) G.lanes.forEach(L => (L.owners = [0]));
    else G.seats.forEach((p, s) => { for (let k = 0; k < 6; k++) G.lanes[s * 7 + k].owners = [p]; if (s < n - 1) G.lanes[s * 7 + 6].owners = [p, G.seats[s + 1]]; });
    for (const k of ['ally', 'enemy', 'aen', 'een']) G[k] = Array(G.N).fill(null);
    G.life = cfg.life; G.lifeMax = cfg.lifeMax;
    cfg.players.forEach((pc, i) => {
      const P = { i, name: pc.name, faction: pc.faction, ruler: pc.ruler, seat: G.seats.indexOf(i), deck: [], hand: [], grave: [], removed: [], rz: [],
        mana: 0, max: 0, burnedRound: false, passed: false, mull: false, deckOuts: 0, unitsRound: 0, sigUsed: false,
        n: { spells: 0, spellsR: 0, forb: 0, forbR: 0, deaths: 0, deathsR: 0, cancels: 0, cancelsR: 0, forms: 0 } };
      G.players.push(P);
      for (const id of pc.deck) { const u = E.mk(G, id, i); G.c[u].zone = 'deck'; P.deck.push(u); }
      E.shuffle(G, P.deck);
      const sig = E.mk(G, D(pc.ruler).sig, i); G.c[sig].zone = 'rz'; P.rz.push(sig);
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
    if (en) { const ed = D(G.c[en].id); if (ed.spaceAura) { const L = ed.spaceAura.fn(G, en, uid); if (L) out.push({ t: G.c[en].t, ...L, src: ed.name, on: 'space', dur: 'while ' + ed.name + ' stays on this space' }); } }
    for (const arr of [G.ally, G.enemy]) for (const p of arr) {
      if (!p) continue; const pd = D(G.c[p].id);
      if (pd.aura) { const L = pd.aura.fn(G, p, uid); if (L) out.push({ t: G.c[p].t, ...L, src: pd.name, on: 'unit', dur: 'while ' + pd.name + ' is on the Board' }); }
    }
    for (const P of G.players) { const rd = D(P.ruler); if (rd.aura) { const L = rd.aura(G, P.i, uid); if (L) out.push({ t: 0.1 + P.seat / 10, ...L, src: rd.name + ' (passive)', on: 'unit', dur: 'this battle' }); } }
    for (const a of G.gauras) if (a.kind === 'extraMob' && c.side === 'a' && E.ctl(G, uid) === a.who) out.push({ t: a.t, label: a.label, src: a.src, on: 'unit', dur: 'this round' });
    out.sort((a, b) => a.t - b.t);
    return out;
  };
  E.stats = (G, uid) => {
    const c = G.c[uid], d = D(c.id);
    let atk = d.atk || 0, def = d.def || 0; const kw = new Set(d.kw);
    const layers = c.zone === 'board' ? E.layers(G, uid) : [];
    for (const L of layers) { atk += L.atk || 0; def += L.def || 0; (L.kw || []).forEach(k => kw.add(k)); (L.rm || []).forEach(k => kw.delete(k)); }
    if (kw.has('Guard') && kw.has('Lurk')) { kw.delete('Guard'); kw.delete('Lurk'); }
    atk = Math.max(0, atk);
    return { atk, def, kw: [...kw], rem: def - (c.dmg || 0), layers };
  };
  const has = (G, uid, k) => E.stats(G, uid).kw.includes(k);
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
    if (c.base) { c.id = c.base; delete c.base; }
    if (c.token) { c.zone = 'gone'; return; }
    const O = zoneOwner(G, uid);
    if (c.risen) { delete c.risen; c.zone = 'removed'; if (O.removed) O.removed.push(uid); return; }
    if (d.kw.includes('Ethereal')) { c.zone = 'removed'; if (O.removed) O.removed.push(uid); return; }
    c.zone = E.isP(c.owner) ? 'grave' : 'fgrave'; O.grave.push(uid);
  };
  E.enter = (G, uid, side, lane) => {
    const c = G.c[uid];
    Object.assign(c, { zone: 'board', side, lane, dmg: 0, mob: 0, atks: 0, extraMob: 0, actUsed: false, entered: G.round, st: {}, mods: [], t: G.clock++, lastMove: false });
    (side === 'a' ? G.ally : G.enemy)[lane] = uid;
    ev(G, { k: 'enter', uid, side, lane });
    const d = D(c.id);
    if (d.onPlay) trig(G, E.ctl(G, uid), uid, c.id, 'onPlay', { lane }, `${d.name}: on play`);
    spaceEnter(G, uid);
  };
  const spaceEnter = (G, uid) => {
    const c = G.c[uid]; const en = (c.side === 'a' ? G.aen : G.een)[c.lane];
    if (en) { const ed = D(G.c[en].id); if (ed.onEnter) trig(G, G.c[en].owner, en, G.c[en].id, 'onEnter', { uid }, `${ed.name}: a unit entered its space`); }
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
    const d = D(c.id), side = c.side, lane = c.lane, who = E.ctl(G, uid), undying = E.stats(G, uid).kw.includes('Undying'), id = c.id;
    ev(G, { k: 'die', uid, side, lane, name: d.name });
    log(G, `${d.name} (${E.ln(lane)}) is destroyed${why ? ' ' + why : ''}.`, side === 'a' ? 'bad' : 'good');
    E.toGrave(G, uid);
    const data = { uid, side, lane, id, who, token: !!c.token, undying };
    if (side === 'a' && E.isP(who)) { const P = G.players[who]; P.n.deaths++; P.n.deathsR++; }
    if (d.onDeath) trig(G, who, uid, id, 'onDeath', data, `${d.name}: when destroyed`);
    if (undying) sysTrig(G, who, uid, 'undying', data, `${d.name}: Undying`);
    for (const u of permanents(G)) { const pd = D(G.c[u].id); if (pd.onDie) trig(G, G.c[u].zone === 'board' ? E.ctl(G, u) : G.c[u].owner, u, pd.id, 'onDie', data, `${pd.name}: a unit was destroyed`); }
    for (const P of G.players) { const rd = D(P.ruler); if (rd.onDie) trig(G, P.i, P.rz[0] || uid, rd.id, 'onDie', data, `${rd.name}: passive`); }
  };
  // Turn a unit into another card (Transform). It keeps its damage, statuses and changes; it goes back to its own card when it leaves the Board.
  E.transform = (G, uid, into) => {
    const c = G.c[uid]; if (c.zone !== 'board') return;
    const from = D(c.id).name; if (!c.base) c.base = c.id; c.id = into;
    if (c.side === 'a' && E.isP(c.owner)) G.players[E.ctl(G, uid)].n.forms++;
    ev(G, { k: 'transform', uid }); log(G, `${from} transforms into ${D(into).name}!`, 'good');
  };
  // Bring a unit card from a player's Graveyard back onto the Board. Risen units leave the battle when they leave the Board.
  E.raise = (G, pi, uid, lane) => {
    const P = G.players[pi], i = P.grave.indexOf(uid); if (i < 0) return null;
    const allowed = E.lanesOf(G, pi), l = lane != null && !G.ally[lane] && allowed.includes(lane) ? lane : nearestEmpty(G, G.ally, allowed, lane == null ? -1 : lane, '←');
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
    if (P.hand.length >= 8) { c.zone = 'grave'; P.grave.push(uid); return; }
    c.zone = 'hand'; P.hand.push(uid); ev(G, { k: 'tohand', uid });
  };
  // Cancel a revealed enemy intent for player pi: it goes to the bottom of its foe's deck. how: 'high' or 'low' threat cost; spellsOnly.
  E.cancelIntent = (G, pi, how, spellsOnly) => {
    const its = G.intents.filter(I => !I.done && I.for === pi && (!spellsOnly || D(G.c[I.uid].id).type !== 'unit'));
    if (!its.length) { log(G, 'There is no revealed intent to cancel.'); return null; }
    const tc = I => D(G.c[I.uid].id).tc || 1;
    its.sort((a, b) => (how === 'low' ? tc(a) - tc(b) : tc(b) - tc(a)) || (a.speed === b.speed ? 0 : a.speed === 'fast' ? -1 : 1));
    const I = its[0], f = G.foes[I.foe];
    I.done = true; I.cancelled = true; G.c[I.uid].zone = 'fdeck'; f.deck.push(I.uid);
    G.players[pi].n.cancels++; G.players[pi].n.cancelsR++;
    ev(G, { k: 'cancel', uid: I.uid }); log(G, `${E.cname(G, I.uid)} is cancelled and goes to the bottom of ${f.name}'s deck.`, 'good');
    return I;
  };
  E.moveUnit = (G, uid, lane) => {
    const c = G.c[uid], arr = c.side === 'a' ? G.ally : G.enemy;
    const from = c.lane, before = E.ctl(G, uid);
    arr[from] = null; arr[lane] = uid; c.lane = lane;
    ev(G, { k: 'move', uid, from, to: lane });
    const after = E.ctl(G, uid);
    log(G, `${D(c.id).name} moves from ${E.ln(from)} to ${E.ln(lane)}${c.side === 'a' && before !== after ? `; ${G.players[after].name} now controls it` : ''}.`);
    spaceEnter(G, uid);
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
      const uid = P.deck.shift();
      if (P.hand.length >= 8) { G.c[uid].zone = 'grave'; P.grave.push(uid); log(G, `${P.name}'s hand is full, so ${E.cname(G, uid)} goes to the Graveyard.`); }
      else { G.c[uid].zone = 'hand'; P.hand.push(uid); }
    }
  };
  const nearestEmpty = (G, arr, allowed, from, tie) => {
    const c = allowed.filter(l => !arr[l]);
    if (!c.length) return null;
    c.sort((a, b) => Math.abs(a - from) - Math.abs(b - from) || tieSort(tie)(a, b));
    return c[0];
  };
  E.summon = (G, side, owner, tokenId, lane, tie, forP) => {
    const arr = side === 'a' ? G.ally : G.enemy;
    const allowed = E.lanesOf(G, side === 'a' ? owner : forP);
    let l = lane;
    if (l == null || arr[l] || !allowed.includes(l)) l = nearestEmpty(G, arr, allowed, lane == null ? (tie === '→' ? G.N : -1) : lane, tie);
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
    G.now = it;
    try { RES[it.type](G, it); } catch (e) { log(G, 'Engine error: ' + e.message, 'bad'); if (typeof console !== 'undefined') console.error(e); }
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
      G.phased = true; const f = G.foes.f0;
      for (let k = 0; k < 3; k++) { const u = E.mk(G, 'e_rampage', 'f0'); G.c[u].zone = 'fdeck'; f.deck.push(u); }
      E.shuffle(G, f.deck);
      log(G, 'Phase: enemy life has dropped to half. 3 Rampage cards are shuffled into the boss deck.', 'bad');
      ev(G, { k: 'phase' });
    }
  };

  // ---------- targets for players ----------
  const targetList = (G, pi, kind) => {
    switch (kind) {
      case 'enemyUnit': return E.units(G, 'e').map(u => ({ k: 'unit', uid: u }));
      case 'friendlyUnit': return E.units(G, 'a').map(u => ({ k: 'unit', uid: u }));
      case 'anyUnit': return [...E.units(G, 'a'), ...E.units(G, 'e')].map(u => ({ k: 'unit', uid: u }));
      case 'mySpace': return E.lanesOf(G, pi).filter(l => !G.ally[l]).map(l => ({ k: 'space', side: 'a', lane: l }));
      default: return [{ k: 'none' }];
    }
  };
  E.playTargets = (G, pi, uid) => {
    const d = D(G.c[uid].id);
    if (d.type === 'unit') return E.lanesOf(G, pi).filter(l => !G.ally[l]).map(l => ({ k: 'space', side: 'a', lane: l }));
    if (d.type === 'enchant') { const sp = d.space || 'ally', o = [];
      for (const l of E.lanesOf(G, pi)) { if (sp === 'ally' || sp === 'any') o.push({ k: 'espace', side: 'a', lane: l }); if (sp === 'enemy' || sp === 'any') o.push({ k: 'espace', side: 'e', lane: l }); }
      return o; }
    return targetList(G, pi, d.tgt);
  };
  E.cost = (G, pi, uid, tgt) => {
    const d = D(G.c[uid].id); let c = d.cost || 0;
    const rd = D(G.players[pi].ruler); if (rd.costMod) c += rd.costMod(G, pi, uid) || 0;
    if (d.costMod) c += d.costMod(G, pi, uid) || 0;
    for (const arr of [G.ally, G.aen]) for (const u of arr) if (u && E.ctl(G, u) === pi) { const ud = D(G.c[u].id); if (ud.costAura) c += ud.costAura(G, pi, uid, u) || 0; }
    if (d.type === 'enchant' && tgt && tgt.k === 'espace') { const ex = (tgt.side === 'a' ? G.aen : G.een)[tgt.lane]; if (ex) c += D(G.c[ex].id).tax || 0; }
    return Math.max(0, c);
  };
  E.minCost = (G, pi, uid) => { const t = E.playTargets(G, pi, uid); return t.length ? Math.min(...t.map(x => E.cost(G, pi, uid, x))) : Infinity; };
  const sameT = (a, b) => a && b && a.k === b.k && (a.k === 'unit' ? a.uid === b.uid : a.k === 'none' ? true : a.lane === b.lane && (a.side || '') === (b.side || ''));
  const inPlayZone = (G, pi, uid) => G.players[pi].hand.includes(uid) || (G.players[pi].rz.includes(uid) && !G.players[pi].sigUsed);
  E.canPlay = (G, pi, uid) => G.phase === 'main' && inPlayZone(G, pi, uid) && E.minCost(G, pi, uid) <= G.players[pi].mana;
  E.play = (G, pi, uid, tgt) => {
    const P = G.players[pi], d = D(G.c[uid].id);
    if (G.phase !== 'main' || !inPlayZone(G, pi, uid)) return false;
    const t = E.playTargets(G, pi, uid).find(x => sameT(x, tgt)); if (!t) return false;
    const cost = E.cost(G, pi, uid, t); if (cost > P.mana) return false;
    P.mana -= cost; P.passed = false;
    const from = P.hand.includes(uid) ? 'hand' : 'rz';
    if (from === 'hand') P.hand.splice(P.hand.indexOf(uid), 1); else { P.rz.splice(P.rz.indexOf(uid), 1); P.sigUsed = true; }
    G.c[uid].zone = 'queue';
    if (d.type === 'unit') P.unitsRound++;
    if (d.type === 'spell') {
      P.n.spells++; P.n.spellsR++; if (d.school === 'Forbidden') { P.n.forb++; P.n.forbR++; }
      const data = { id: d.id, school: d.school || '', uid };
      for (const u of permanents(G)) { if (u === uid) continue; const pd = D(G.c[u].id); if (pd.onCast && (G.c[u].zone === 'board' ? E.ctl(G, u) : G.c[u].owner) === pi) trig(G, pi, u, pd.id, 'onCast', data, `${pd.name}: you cast a spell`); }
      const rd = D(P.ruler); if (rd.onCast) trig(G, pi, P.rz[0] || uid, rd.id, 'onCast', data, `${rd.name}: passive`);
    }
    const where = t.k === 'space' || t.k === 'espace' ? ` into ${t.side === 'e' ? 'the enemy space of ' : ''}${E.ln(t.lane)}` : t.k === 'unit' ? ` on ${E.cname(G, t.uid)}` : '';
    pushAct(G, { type: 'play', who: pi, uid, tgt: t, cost, from, desc: `${P.name} plays ${d.name}${where}` });
    log(G, `${P.name} plays ${d.name}${where} (${cost} mana).`, 'p' + P.seat);
    E.check(G); E.flush(G);
    return true;
  };
  E.burnable = (G, pi, uid) => G.players[pi].hand.includes(uid) && !G.c[uid].burned && !D(G.c[uid].id).noBurn;
  E.canBurn = (G, pi, uid) => G.phase === 'main' && !G.players[pi].burnedRound && E.burnable(G, pi, uid);
  E.burn = (G, pi, uid) => {
    if (!E.canBurn(G, pi, uid)) return false;
    const P = G.players[pi], c = G.c[uid], d = D(c.id);
    P.hand.splice(P.hand.indexOf(uid), 1); P.burnedRound = true; c.burned = true; P.passed = false;
    if (d.burnInstead) trig(G, pi, uid, c.id, 'burnInstead', {}, `${d.name}: burn instead`);
    else { P.max++; P.mana++; if (d.burn) trig(G, pi, uid, c.id, 'burn', {}, `${d.name}: burn`); }
    const pos = P.deck.length ? 1 + Math.floor(E.rand(G) * P.deck.length) : 0;
    P.deck.splice(pos, 0, uid); c.zone = 'deck';
    log(G, `${P.name} burns ${d.name}${d.burnInstead ? '' : `: maximum mana ${P.max}`}.`, 'p' + P.seat);
    ev(G, { k: 'burn', pi });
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
    for (let l = Math.max(0, c.lane - X); l <= Math.min(G.N - 1, c.lane + X); l++) if (l !== c.lane && !arr[l]) o.push(l);
    return o;
  };
  E.atkTargets = (G, uid) => {
    const c = G.c[uid], s = E.stats(G, uid);
    if (c.zone !== 'board' || s.kw.includes('CantAttack')) return [];
    const opp = c.side === 'a' ? G.enemy : G.ally, T = E.threat(G, c.lane);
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
    return c.zone === 'board' && c.mob < E.maxMob(G, uid) && (c.entered < G.round || has(G, uid, 'Charge')) && !c.st.stun;
  };
  E.mobOptions = (G, uid) => {
    if (!E.canMob(G, uid)) return { atk: [], mv: [] };
    const c = G.c[uid];
    return { atk: c.atks < E.maxAtk(G, uid) ? E.atkTargets(G, uid) : [], mv: E.moveOpts(G, uid) };
  };
  const tdesc = (G, t) => (t.k === 'unit' ? `${E.cname(G, t.uid)} (${E.ln(G.c[t.uid].lane)})` : `the empty ${E.ln(t.lane)}`);
  const attackTriggers = (G, uid, tgt) => {
    const c = G.c[uid], d = D(c.id);
    if (d.onAttack) trig(G, E.ctl(G, uid), uid, c.id, 'onAttack', { lane: c.lane, tgt }, `${d.name}: Attack trigger`);
    if (tgt.k === 'unit') { const td = D(G.c[tgt.uid].id); if (td.onAttacked) trig(G, E.ctl(G, tgt.uid), tgt.uid, td.id, 'onAttacked', { by: uid }, `${td.name}: when attacked`); }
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
      log(G, `${D(c.id).name} hits the empty ${E.ln(tgt.lane)}: ${other === 'a' ? 'the players lose' : 'enemy life loses'} ${n}.`, other === 'a' ? 'bad' : 'good');
      if (n > 0) breach(G, uid, n);
      return;
    }
    const rem = Math.max(0, E.stats(G, tgt.uid).rem);
    let atk = s.atk;
    if (s.kw.includes('Underdog') && E.stats(G, tgt.uid).atk > s.atk) { atk += 1; log(G, `Underdog: ${D(c.id).name} strikes above its weight (+1).`); }
    const dealt = E.dmgUnit(G, tgt.uid, atk, uid, true);
    log(G, `${D(c.id).name} attacks ${E.cname(G, tgt.uid)} for ${dealt}.`, c.side === 'a' ? 'good' : 'bad');
    if (s.kw.includes('Overrun') && dealt > rem) { const n = E.dmgLife(G, other, dealt - rem, uid); if (n) { log(G, `Overrun: ${n} goes through to ${other === 'a' ? 'the players\'' : 'enemy'} life.`, other === 'a' ? 'bad' : 'good'); breach(G, uid, n); } }
    if (dealt > 0 && has(G, tgt.uid, 'Retaliate')) sysTrig(G, E.ctl(G, tgt.uid), tgt.uid, 'retaliate', { to: uid, atk: E.stats(G, tgt.uid).atk }, `${E.cname(G, tgt.uid)}: Retaliate`);
  };
  const breach = (G, uid, n) => { const d = D(G.c[uid].id); if (d.breach) trig(G, E.ctl(G, uid), uid, d.id, 'breach', { n, lane: G.c[uid].lane }, `${d.name}: Breach`); };

  // ---------- activated abilities ----------
  E.abilTargets = (G, pi, uid) => targetList(G, pi, D(G.c[uid].id).act.tgt);
  E.actCost = (G, pi, uid) => { const d = D(G.c[uid].id), rd = D(G.players[pi].ruler); return Math.max(0, d.act.cost + (rd.actMod ? rd.actMod(G, pi, uid) || 0 : 0)); };
  E.canActivate = (G, pi, uid) => { const c = G.c[uid], d = D(c.id); return G.phase === 'main' && d.act && c.zone === 'board' && c.side === 'a' && E.ctl(G, uid) === pi && !c.actUsed && G.players[pi].mana >= E.actCost(G, pi, uid) && E.abilTargets(G, pi, uid).length > 0; };
  E.activate = (G, pi, uid, tgt) => {
    if (!E.canActivate(G, pi, uid)) return false;
    const c = G.c[uid], d = D(c.id), P = G.players[pi];
    const t = E.abilTargets(G, pi, uid).find(x => sameT(x, tgt)); if (!t) return false;
    const cost = E.actCost(G, pi, uid);
    c.actUsed = true; P.mana -= cost; P.passed = false;
    pushAct(G, { type: 'abil', who: pi, uid, tgt: t, cost, desc: `${d.name}: ability${t.k === 'unit' ? ' on ' + E.cname(G, t.uid) : ''}` });
    log(G, `${P.name} activates ${d.name}.`, 'p' + P.seat);
    E.check(G); E.flush(G);
    return true;
  };

  // ---------- resolution ----------
  const unitStillLegal = (G, kind, uid) => { const c = G.c[uid]; if (!c || c.zone !== 'board') return false; if (kind === 'enemyUnit') return c.side === 'e'; if (kind === 'friendlyUnit') return c.side === 'a'; return true; };
  const RES = {
    play(G, it) {
      const c = G.c[it.uid], d = D(c.id), P = G.players[it.who];
      const fizzle = why => { P.mana += it.cost;
        if (it.from === 'rz') { c.zone = 'rz'; P.rz.push(it.uid); P.sigUsed = false; } else { c.zone = 'hand'; P.hand.push(it.uid); }
        if (d.type === 'unit') P.unitsRound = Math.max(0, P.unitsRound - 1);
        log(G, `${d.name} fizzles (${why}): it returns to ${P.name}'s ${it.from === 'rz' ? 'Ruler Zone (it can be played again)' : 'hand'}, and ${it.cost} mana is refunded.`); ev(G, { k: 'fizzle', uid: it.uid }); };
      if (d.type === 'unit') { if (G.ally[it.tgt.lane]) return fizzle('its space was filled'); E.enter(G, it.uid, 'a', it.tgt.lane); return; }
      if (d.type === 'enchant') { E.attach(G, it.uid, it.tgt.side, it.tgt.lane); return; }
      if (it.tgt.k === 'unit' && !unitStillLegal(G, d.tgt, it.tgt.uid)) return fizzle('its target is gone');
      d.fn(G, { who: it.who, src: it.uid, tgt: it.tgt, lane: it.tgt.lane });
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
      if (it.tgt.k === 'unit' && !unitStillLegal(G, d.act.tgt, it.tgt.uid)) { P.mana += it.cost; c.actUsed = false; log(G, `${d.name}'s ability fizzles: its cost is refunded.`); return; }
      d.act.fn(G, { who: it.who, src: it.uid, tgt: it.tgt });
    },
    trig(G, it) {
      const d = D(it.card), h = d[it.hook];
      h.fn(G, { who: it.who, src: it.src, data: it.data, for: G.c[it.src] ? G.c[it.src].for : null });
      log(G, it.desc + '.');
    },
    sys(G, it) { SYS[it.fn](G, it); },
    intent(G, it) { const I = G.intents[it.idx]; intentBody(G, it); escalate(G, I); },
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
        c.for = I.for; E.enter(G, I.uid, 'e', lane);
        log(G, `${E.who(G, I.foe)} plays ${d.name} into ${E.ln(lane)}.`, 'bad');
        return;
      }
      if (d.type === 'enchant') { E.attach(G, I.uid, I.side, I.lane); log(G, `${E.who(G, I.foe)} puts ${d.name} on ${I.side === 'a' ? 'the ally space of ' : ''}${E.ln(I.lane)}.`, 'bad'); return; }
      let tgt = I.tgt;
      if (d.pick && tgt && tgt.k === 'unit') {
        const u = G.c[tgt.uid];
        if (!u || u.zone !== 'board' || u.side !== 'a' || !E.lanesOf(G, I.for).includes(u.lane)) { tgt = E.enemyPick(G, d.pick, I.for, d.tie, true); log(G, `${d.name}'s target is gone, so it chooses again.`); }
      }
      log(G, `${E.who(G, I.foe)} plays ${d.name}${tgt && tgt.k === 'unit' ? ' on ' + E.cname(G, tgt.uid) : ''}.`, 'bad');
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
    undying(G, it) { if (it.data.side === 'a') E.summon(G, 'a', it.data.who, 'husk', it.data.lane, '←'); },
    grow(G, it) {
      const c = G.c[it.src]; if (!c || c.zone !== 'board') return;
      let n = 1; if (c.side === 'a') { const rd = D(G.players[E.ctl(G, it.src)].ruler); n += rd.growBonus || 0; }
      E.mod(G, it.src, { atk: n, def: n, until: 'battle', label: `Grow +${n}/+${n}` }, 'Grow'); ev(G, { k: 'grow', uid: it.src });
      log(G, `${E.cname(G, it.src)} grows: +${n}/+${n}.`);
    },
    wither(G, it) {
      const c = G.c[it.src]; if (!c || c.zone !== 'board') return;
      if (c.st.shield) { log(G, `${E.cname(G, it.src)} is Shielded, so the Affliction doesn't wither it this round.`); return; }
      c.dmg += 1; ev(G, { k: 'dmg', uid: it.src, n: 1 }); log(G, `Wither: ${E.cname(G, it.src)} takes 1 damage from the Affliction.`);
    },
    fail(G, it) { log(G, `${E.cname(G, it.src)} Fails: it's destroyed.`, 'bad'); if (G.c[it.src].zone === 'board') E.destroy(G, it.src, '(Fail)'); },
    bossEnd(G) {
      const us = E.units(G, 'e'); if (!us.length) return;
      us.sort((a, b) => E.stats(G, b).atk - E.stats(G, a).atk || G.c[a].lane - G.c[b].lane);
      E.mod(G, us[0], { atk: 1, def: 1, until: 'battle', label: '+1 Atk, +1 Def' }, 'Iron Colossus');
      log(G, `Iron Colossus: ${E.cname(G, us[0])} (${E.ln(G.c[us[0]].lane)}) gets +1 Atk and +1 Def.`, 'bad');
    },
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
    const lanes = E.lanesOf(G, pi).filter(l => !G.enemy[l] && !taken.has(l)), W = whose(G, pi);
    if (!lanes.length) return { lane: null, why: `No empty space in front of ${G.players[pi].name}, so it won't enter` };
    const ts = tieSort(d.tie);
    const bestOf = (cand, val) => { const m = Math.max(...cand.map(val)); const b = cand.filter(l => val(l) === m).sort(ts); return [b[0], m, b.length]; };
    const anyUnit = E.lanesOf(G, pi).some(l => G.ally[l]);
    const fallback = why => ({ lane: lanes.slice().sort(ts)[0], why: `${why}, so the ${dirWord(d.tie)} empty space (${d.tie})` });
    const noFace = anyUnit ? `No unit in ${W} has an empty space opposite it` : `No units in ${W}`;
    switch (d.place) {
      case 'oppHighAtk': { const c = lanes.filter(l => G.ally[l]); if (!c.length) return fallback(noFace);
        const [l, m, k] = bestOf(c, x => E.stats(G, G.ally[x]).atk); return { lane: l, why: `Opposite ${E.cname(G, G.ally[l])} (${E.ln(l)}): the highest Atk (${m}) in ${W}${tieNote(k, d.tie)}` }; }
      case 'oppLowDef': { const c = lanes.filter(l => G.ally[l]); if (!c.length) return fallback(noFace);
        const [l, m, k] = bestOf(c, x => -E.stats(G, G.ally[x]).rem); return { lane: l, why: `Opposite ${E.cname(G, G.ally[l])} (${E.ln(l)}): the lowest remaining Def (${-m}) in ${W}${tieNote(k, d.tie)}` }; }
      case 'oppGap': { const c = lanes.filter(l => !G.ally[l]); if (!c.length) return fallback(`Every lane in ${W} has a unit`);
        const l = c.sort(ts)[0]; return { lane: l, why: `The ${dirWord(d.tie)} lane with no unit of ${yours(G, pi)} (${d.tie})` }; }
      case 'random': return { lane: E.pick(G, lanes), why: 'A random empty space, rolled when it was revealed' };
      case 'edge': return { lane: lanes.slice().sort(ts)[0], why: `The ${dirWord(d.tie)} empty space (${d.tie})` };
    }
    return fallback('By default');
  };
  E.enemyPick = (G, rule, pi, tie, noRandom) => {
    const us = E.lanesOf(G, pi).filter(l => G.ally[l]).map(l => G.ally[l]);
    const ts = (a, b) => tieSort(tie)(G.c[a].lane, G.c[b].lane);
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
  E.reveal = G => {
    G.intents = []; const taken = new Set(), takenEn = new Set();
    for (const pi of G.seats) {
      const fk = E.foeFor(G, pi), f = G.foes[fk];
      let spent = 0, n = 0;
      while (n < 8) {
        if (n > 0) { if (!f.deck.length) break; if (spent + (D(G.c[f.deck[0]].id).tc || 1) > E.threatOf(G, fk, pi)) break; }
        const uid = drawFoe(G, fk); if (!uid) break;
        const d = D(G.c[uid].id); spent += d.tc || 1; n++;
        const I = { uid, foe: fk, for: pi, speed: d.speed, lane: null, side: null, tgt: null, done: false, why: '' };
        if (d.type === 'unit') { const r = E.placeLane(G, d, pi, taken); I.lane = r.lane; I.why = r.why; if (I.lane != null) { taken.add(I.lane); I.side = 'e'; } }
        else if (d.type === 'enchant') {
          const lanes = E.lanesOf(G, pi).filter(l => !takenEn.has(l)), ts = tieSort(d.tie);
          const withU = lanes.filter(l => G.ally[l]);
          if (withU.length) {
            const m = Math.max(...withU.map(l => E.stats(G, G.ally[l]).atk)), b = withU.filter(l => E.stats(G, G.ally[l]).atk === m).sort(ts);
            I.lane = b[0]; I.why = `On the space of ${E.cname(G, G.ally[b[0]])} (${E.ln(b[0])}): the highest Atk (${m}) in ${whose(G, pi)}${tieNote(b.length, d.tie)}`;
          } else { I.lane = lanes.sort(ts)[0]; I.why = `No units in ${whose(G, pi)}, so the ${dirWord(d.tie)} ally space (${d.tie})`; }
          I.side = 'a'; takenEn.add(I.lane);
        }
        if (d.pick) { I.tgt = E.enemyPick(G, d.pick, pi, d.tie); I.why = E.pickWhy(G, d, pi, I.tgt); }
        G.c[uid].zone = 'intent'; G.intents.push(I);
        log(G, `${E.who(G, fk)} reveals ${d.name} (${d.speed}) for ${G.players[pi].name}.`);
      }
    }
  };
  E.enemyAtkTarget = (G, uid) => {
    const c = G.c[uid], d = D(c.id), s = E.stats(G, uid);
    let T = E.atkTargets(G, uid);
    if (d.ai === 'hunter') T = T.filter(t => t.k === 'unit');
    if (!T.length) return null;
    const dir = d.tie === '→' ? 1 : -1, order = [c.lane, c.lane + dir, c.lane - dir];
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
    const dist = l => Math.min(...goals.map(g => Math.abs(g - l)));
    const ts = tieSort(d.tie);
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
      const ch = enemyChoice(G, uid);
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
      if (kw.includes('Wither')) sysTrig(G, who, u, 'wither', {}, `${D(c.id).name}: Wither`); }
    for (const u of permanents(G)) { const d = D(G.c[u].id); if (d[hook]) trig(G, G.c[u].zone === 'board' ? E.ctl(G, u) : G.c[u].owner, u, d.id, hook, { lane: G.c[u].lane }, `${d.name}: ${hook === 'startRound' ? 'start of round' : hook === 'endRound' ? 'end of round' : 'end of Main Phase'}`); }
    for (const P of G.players) { const rd = D(P.ruler); if (rd[hook]) { const rz = P.rz[0] || Object.keys(G.c).find(k => G.c[k].owner === P.i); trig(G, P.i, rz, rd.id, hook, {}, `${rd.name}: passive`); } }
  };
  E.startRound = G => {
    G.round++; G.phase = 'recoup'; G.stage = ''; G.acted = {};
    log(G, `Round ${G.round}`, 'round');
    E.reveal(G);
    for (const P of G.players) { P.mana = P.max; P.burnedRound = false; P.passed = false; P.unitsRound = 0; P.n.spellsR = 0; P.n.forbR = 0; P.n.deathsR = 0; P.n.cancelsR = 0; }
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
    if (G.phase === 'recoup') { for (const pi of G.seats) E.draw(G, pi, 1); G.phase = 'main'; G.mainStart = G.clock++; E.check(G); return true; }
    if (G.phase === 'endmain') { G.phase = 'enemy'; G.stage = 'fast'; log(G, 'Enemy Phase'); return true; }
    if (G.phase === 'enemy') {
      if (G.stage === 'fast') { G.intents.forEach((I, idx) => { if (I.speed === 'fast' && !I.done) pushAct(G, { type: 'intent', idx, who: I.foe, desc: `${E.who(G, I.foe)}: ${E.cname(G, I.uid)} (fast) for ${G.players[I.for].name}` }); }); G.stage = 'units'; return true; }
      if (G.stage === 'units') { if (!E.nextEnemy(G)) G.stage = 'slow'; return true; }
      if (G.stage === 'slow') { G.intents.forEach((I, idx) => { if (I.speed === 'slow' && !I.done) pushAct(G, { type: 'intent', idx, who: I.foe, desc: `${E.who(G, I.foe)}: ${E.cname(G, I.uid)} (slow) for ${G.players[I.for].name}` }); }); G.stage = 'done'; return true; }
      G.phase = 'end'; G.stage = 'trig';
      phaseTriggers(G, 'endRound');
      const enc = ENCOUNTERS.find(e => e.id === G.enc);
      if (enc.boss) { G.pend.push({ type: 'sys', fn: 'bossEnd', who: 'f0', src: null, data: {}, o: [1, 0, 0, G.pend.length], desc: 'Iron Colossus: special rule' }); }
      E.check(G); E.flush(G);
      return true;
    }
    if (G.phase === 'end') {
      for (const u of E.units(G, 'a').concat(E.units(G, 'e'))) { const c = G.c[u]; c.mods = c.mods.filter(m => m.until !== 'round'); for (const k of ['emp', 'weak', 'exp', 'shield']) { delete c.st[k]; delete c.st[k + 'T']; } }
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
