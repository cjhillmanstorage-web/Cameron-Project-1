// The Dragon Tower: helpers shared by the faction card files (fac/*.js). Card text lives in `text`;
// hooks only carry code. Everything here runs at play time, so it can use the engine (E).
'use strict';
(function () {
  const K = globalThis.CK = {};
  globalThis.FAC = globalThis.FAC || {};
  const D = id => globalThis.CARDS[id];
  K.D = D;
  // ---------- who and where ----------
  K.mine = (G, pi) => E.lanesOf(G, pi);
  K.vis = (G, u) => u && !E.hidden(G, u);
  K.myUnits = (G, pi) => G.ally.filter(u => u && E.ctl(G, u) === pi && !E.hidden(G, u));
  K.friends = G => G.ally.filter(u => u && !E.hidden(G, u));
  K.foes = G => G.enemy.filter(Boolean);
  K.foesIn = (G, pi) => E.lanesOf(G, pi).map(l => G.enemy[l]).filter(Boolean);
  K.lane = (G, uid) => G.c[uid].lane;
  K.beside = (G, uid) => { const c = G.c[uid]; if (!c || c.zone !== 'board') return []; const arr = c.side === 'a' ? G.ally : G.enemy; return E.adj(G, c.lane).map(l => arr[l]).filter(u => u && !E.hidden(G, u)); };
  K.besideLane = (G, l, side = 'a') => E.adj(G, l).map(x => (side === 'a' ? G.ally : G.enemy)[x]).filter(u => u && !E.hidden(G, u));
  K.opp = (G, uid) => { const c = G.c[uid]; if (!c || c.zone !== 'board') return null; return c.side === 'a' ? G.enemy[c.lane] : E.visA(G, c.lane); };
  K.oppLanes = (G, l) => E.threat(G, l);
  K.tribe = (G, uid, t) => ((D(G.c[uid].id).tribe || '') + ' ').includes(t);
  K.insp = (G, uid) => (G.c[uid].insp || 0) > 0;
  K.bloodied = (G, uid) => (G.c[uid].dmg || 0) > 0;
  K.isDragon = (G, uid) => K.tribe(G, uid, 'Dragon');
  K.mon = (G, pi) => G.monarch === pi;
  // The Dragon a Drakmetamorph becomes, or null.
  K.dragonOf = (G, uid) => { const b = D(G.c[uid].id).burn; return (b && b.into) || null; };
  // Draw the Dragon nearest the top of your deck. Returns it, or null if there's none.
  K.drawDragon = (G, pi) => { const P = G.players[pi], u = P.deck.find(v => K.isDragon(G, v)); if (!u) return null; P.deck.splice(P.deck.indexOf(u), 1); P.deck.unshift(u); E.draw(G, pi, 1); return u; };
  // Move each Dragon in your deck n spaces towards the top (the top is P.deck[0]).
  K.raiseDragons = (G, pi, n) => { const deck = G.players[pi].deck; let moved = 0; for (let i = 0; i < deck.length; i++) if (K.isDragon(G, deck[i])) { const u = deck.splice(i, 1)[0]; deck.splice(Math.max(0, i - n), 0, u); moved++; } if (moved) E.log(G, `${moved} Dragon${moved > 1 ? 's move' : ' moves'} up ${G.players[pi].name}'s deck.`, 'good'); };
  // Ties go to the leftmost, as player pi sees their lanes (looking in from the outside of the board).
  K.lr = (G, pi) => (a, b) => (pi == null ? G.c[a].lane - G.c[b].lane : E.lpos(G, pi, G.c[a].lane) - E.lpos(G, pi, G.c[b].lane));
  K.byRem = (G, pi) => (a, b) => E.stats(G, a).rem - E.stats(G, b).rem || K.lr(G, pi)(a, b);
  K.byAtk = (G, pi) => (a, b) => E.stats(G, b).atk - E.stats(G, a).atk || K.lr(G, pi)(a, b);
  K.weakest = (G, pi) => K.foesIn(G, pi).sort(K.byRem(G, pi))[0];
  K.strongest = (G, us, pi) => us.slice().sort(K.byAtk(G, pi))[0];
  K.emptyMine = (G, pi) => E.lanesOf(G, pi).filter(l => !G.ally[l]);
  K.leftmost = (G, pi) => K.myUnits(G, pi).sort((a, b) => E.lpos(G, pi, G.c[a].lane) - E.lpos(G, pi, G.c[b].lane))[0];
  K.rightmost = (G, pi) => K.myUnits(G, pi).sort((a, b) => E.lpos(G, pi, G.c[b].lane) - E.lpos(G, pi, G.c[a].lane))[0];
  K.combo = (G, x) => !!(x.combo || (x.src && G.c[x.src] && G.c[x.src].combo && G.c[x.src].entered === G.round));
  K.P = (G, pi) => G.players[pi];
  // Spells in your Graveyard, most recent first.
  K.graveSpells = (G, pi, not) => G.players[pi].grave.filter(u => u !== not && D(G.c[u].id).type === 'spell').reverse();
  K.recall = (G, pi, uid, cmod) => { if (!uid) return; E.toHand(G, pi, uid); if (cmod) { G.c[uid].cmod = cmod; G.c[uid].cmodR = null; } };
  K.dmgSpell = d => /deal \d+ damage|deal \w+ damage/i.test(d.text || '');
  // ---------- position ----------
  // Flank: the unit is in a shared lane.
  K.flank = (G, uid) => E.isShared(G, G.c[uid].lane);
  K.shared = (G, pi) => E.sharedLanes(G, pi);
  K.vanguard = (G, uid) => { const c = G.c[uid], arr = c.side === 'a' ? G.ally : G.enemy;
    if (G.wrap) { const pi = c.side === 'a' ? E.ctl(G, uid) : (c.for != null ? c.for : G.lanes[c.lane].owners[0]), ls = E.lanesOf(G, pi), k = ls.indexOf(c.lane); return ls.slice(0, Math.max(0, k)).every(l => !arr[l] || E.hidden(G, arr[l])); }
    for (let l = 0; l < c.lane; l++) if (arr[l] && !E.hidden(G, arr[l])) return false; return true; };
  K.alone = (G, uid) => K.beside(G, uid).length === 0;
  K.opposed = (G, uid) => !!K.opp(G, uid);
  const words = t => (t || '').split(' ').filter(Boolean);
  K.bonded = (G, uid) => {
    const nb = K.beside(G, uid); if (!nb.length) return false;
    const banner = u => u && E.live(G, u) && D(G.c[u].id).bondAll;
    const c = G.c[uid];
    if (E.adj(G, c.lane).some(l => banner(G.ally[l]))) return true;
    const mine = words(D(c.id).tribe);
    return nb.some(u => words(D(G.c[u].id).tribe).some(w => mine.includes(w)));
  };
  // ---------- effects ----------
  K.zap = (G, x, uid, n) => E.dmgUnit(G, uid, n + E.sp(G, x.who), x.src);
  K.heal = (G, us, n) => { for (const u of us) E.heal(G, u, n); };
  K.shield = (G, us, n) => { for (const u of [].concat(us)) if (u) E.status(G, u, 'shield', n); };
  K.emp = (G, us, n) => { for (const u of [].concat(us)) if (u) E.status(G, u, 'emp', n); };
  K.buff = (G, uid, a, d, src, until) => { if (uid) E.mod(G, uid, { atk: a, def: d, until: until || 'battle', label: `${a >= 0 ? '+' : ''}${a}/${d >= 0 ? '+' : ''}${d}` }, src || 'Effect'); };
  K.give = (G, uid, kw, src, until) => { if (uid) E.mod(G, uid, { kw: [].concat(kw), until: until || 'battle', label: [].concat(kw).join(', ') }, src || 'Effect'); };
  K.summon = (G, pi, id, lane, n = 1, tie = '→') => { const out = []; for (let k = 0; k < n; k++) { const u = E.summon(G, 'a', pi, id, lane, tie); if (u) out.push(u); } return out; };
  // Empty friendly spaces beside a lane, whoever's lanes they are ("beside" doesn't mean "in your lanes").
  K.emptyBeside = (G, l) => E.adj(G, l).filter(x => !G.ally[x]);
  // Summon into a named space, whoever's lane it is; nothing if it's taken.
  K.summonAt = (G, pi, id, l) => E.summon(G, 'a', pi, id, l, '→', null, { exact: true });
  K.summonBeside = (G, pi, uid, id) => { const c = G.c[uid]; if (!c || c.zone !== 'board') return null; const l = K.emptyBeside(G, c.lane)[0]; return l == null ? null : K.summonAt(G, pi, id, l); };
  K.grave = (G, pi, f) => G.players[pi].grave.filter(u => !f || f(D(G.c[u].id), u));
  K.pool = f => globalThis.PLAYER_CARDS.filter(d => d.rar && d.rar !== 'S' && f(d)).map(d => d.id);
  K.sanct = (max = 99) => K.pool(d => d.type === 'spell' && d.school === 'Sanctioned' && (d.cost || 0) <= max);
  // ---------- hook builders ----------
  // An aura on the unit itself while cond holds: L is { atk, def, kw, label }.
  K.self = (cond, L) => ({ fn(G, src, uid) { if (src === uid && G.c[uid].zone === 'board' && cond(G, uid)) return L; } });
  // An aura on your other units (the same controller as this) that pass test. For "other friendly units", use K.allies.
  K.others = (test, L) => ({ fn(G, src, uid) { const s = G.c[src], u = G.c[uid]; if (src !== uid && s.side === 'a' && u.side === 'a' && E.ctl(G, uid) === E.ctl(G, src) && test(G, src, uid)) return typeof L === 'function' ? L(G, src, uid) : L; } });
  // An aura on other friendly units: any player's units, not only the ones this unit's controller controls.
  K.allies = (test, L) => ({ fn(G, src, uid) { const s = G.c[src], u = G.c[uid]; if (src !== uid && s.side === 'a' && u.side === 'a' && test(G, src, uid)) return typeof L === 'function' ? L(G, src, uid) : L; } });
  K.besideTest = (G, src, uid) => E.dist(G, G.c[src].lane, G.c[uid].lane) === 1;
  K.on = fn => ({ fn });
  K.order = (cost, cd, tgt, text, fn, x = {}) => ({ order: true, cost, cd, tgt, text, fn, ...x });
  K.T = (cost, into, text) => ({ cost, tgt: 'none', into, text: `Transform (${cost}): becomes ${text}`, fn(G, x) { E.transform(G, x.src, into); } });
  // Burn: Transform this into its Dragon. The engine does it as the card is burned, so the Dragon is shuffled into the deck.
  K.burnT = (into, text) => ({ into, text: `Burn: Transform this into ${text}` });
  K.adv = (cost, name, tgt, desc, fn, x = {}) => ({ cost, name, tgt, fn, text: `Adventure (${cost}), ${name}: ${desc}`, ...x });
  // Two empty spaces beside each other in your lanes (or the best you can get), left first.
  K.pair = (G, pi) => { const ls = E.lanesOf(G, pi).filter(l => !G.ally[l]); for (const l of ls) { const r = E.step(G, l, 1); if (r != null && ls.includes(r)) return [l, r]; } return ls.slice(0, 2); };
  K.fill = (G, pi, id) => { for (const l of K.emptyMine(G, pi)) E.summon(G, 'a', pi, id, l, '→'); };
  K.fromAdv = (G, x) => !!(G.c[x.src] && G.c[x.src].fromAdv);
  // ---------- card constructors ----------
  // kw: array; text: the card's rules text without its plain keywords; x: hooks and extras.
  K.mkFac = fac => ({
    U: (id, rar, cost, name, tribe, ad, kw, text, x = {}) => { const [atk, def] = ad.split('/').map(Number); return { id, fac, rar, type: 'unit', cost, name, tribe, atk, def, kw, text, ...x }; },
    S: (id, rar, cost, name, school, tgt, text, fn, x = {}) => ({ id, fac, rar, type: 'spell', cost, name, school, tgt, text, fn, kw: [], ...x }),
    N: (id, rar, cost, name, school, space, text, x = {}) => ({ id, fac, rar, type: 'enchant', cost, name, school, space, text, kw: [], ...x }),
    Ed: (id, rar, cost, name, text, x = {}) => ({ id, fac, rar, type: 'enchant', edict: true, school: 'Sanctioned', cost, name, text, kw: [], ...x }),
    Tk: (id, name, tribe, ad, kw, x = {}) => { const [atk, def] = ad.split('/').map(Number); return { id, fac, name, tribe, type: 'unit', token: true, atk, def, kw, ...x }; },
    F: (id, name, ad, kw, text, x = {}) => { const [atk, def] = ad.split('/').map(Number); return { id, fac, form: true, name, tribe: 'Dragon', type: 'unit', atk, def, kw, text, ...x }; },
  });
})();
