// The Dragon Tower: card data. Five factions of Dragontierra (fac/*.js), their rulers, and the enemies of the tower.
'use strict';
(function () {
  // ---------- helpers used by enemy card text ----------
  // ---------- helpers used by card text ----------
  const L = (G, x) => (G.c[x.src] && G.c[x.src].zone === 'board' ? G.c[x.src].lane : x.data && x.data.lane);
  const mine = (G, pi) => E.lanesOf(G, pi);
  const foesIn = (G, pi) => mine(G, pi).map(l => G.enemy[l]).filter(Boolean);
  const friends = G => G.ally.filter(Boolean);
  const lr = (G, pi) => (a, b) => (pi == null ? G.c[a].lane - G.c[b].lane : E.lpos(G, pi, G.c[a].lane) - E.lpos(G, pi, G.c[b].lane));
  const byRem = (G, pi) => (a, b) => E.stats(G, a).rem - E.stats(G, b).rem || lr(G, pi)(a, b);
  const byAtk = (G, pi) => (a, b) => E.stats(G, b).atk - E.stats(G, a).atk || lr(G, pi)(a, b);
  const weakest = (G, pi) => foesIn(G, pi).sort(byRem(G, pi))[0];
  const strongest = (G, us, pi) => us.slice().sort(byAtk(G, pi))[0];
  const facing = (G, uid) => (G.c[uid] && G.c[uid].zone === 'board' ? G.enemy[G.c[uid].lane] : null);
  const beside = (G, uid) => { const c = G.c[uid]; if (!c || c.zone !== 'board') return []; const arr = c.side === 'a' ? G.ally : G.enemy; return E.adj(G, c.lane).map(l => arr[l]).filter(Boolean); };
  const besideE = (G, uid) => { const c = G.c[uid]; return E.adj(G, c.lane).map(l => G.enemy[l]).filter(Boolean); };
  const tribe = (G, uid, t) => ((CARDS[G.c[uid].id].tribe || '') + ' ').includes(t);
  const mineU = (G, src, uid) => { const s = G.c[src], u = G.c[uid]; return u.side === 'a' && s.side === 'a' && s.zone === 'board'; };
  const self = (src, uid) => src === uid;
  const T = (cost, into, text) => ({ cost, tgt: 'self', into, text: `Transform (${cost}): becomes ${text}`, fn(G, x) { E.transform(G, x.src, into); } });
  const summonN = (G, who, id, lane, n, tie) => { for (let k = 0; k < n; k++) E.summon(G, 'a', who, id, lane, tie || '→'); };
  const emptyMine = (G, pi) => mine(G, pi).filter(l => !G.ally[l]);
  const heal = (G, us, n) => { for (const u of us) E.heal(G, u, n); };
  const shieldAll = (G, n) => { for (const u of friends(G)) E.status(G, u, 'shield', n); };
  const grow = (G, uid, n) => E.mod(G, uid, { atk: n, def: n, until: 'battle', label: `+${n}/+${n}` }, CARDS[G.c[uid].id].name);
  const buff = (G, uid, a, d, src, until) => E.mod(G, uid, { atk: a, def: d, until: until || 'battle', label: `${a >= 0 ? '+' : ''}${a}/${d >= 0 ? '+' : ''}${d}` }, src);
  const lastUnit = (G, pi) => { const g = E.graveUnits(G, pi); return g[g.length - 1]; };

  // ---------- player cards: assembled from the faction files ----------
  const FACS = ['D', 'A', 'I', 'L', 'W'];
  const PLAYER = [], TOKENS = [], RULERS = [];
  for (const f of FACS) { const F = globalThis.FAC[f]; PLAYER.push(...F.cards, ...F.sigs.map(s => ({ ...s, rar: 'S', sig: true }))); TOKENS.push(...F.tokens); RULERS.push(...F.rulers); }
  // Signature spells are not collectable: they live with their ruler.
  const COLLECT = PLAYER.filter(d => d.rar !== 'S');

  // ---------- starter decks, one per ruler, honouring its deck rule ----------
  // Every faction common once, then extra copies to meet the rule, then the keystone commons, then the cheapest units.
  const LIM = { C: 3, U: 2, R: 1 };
  const STARTERS = {};
  const build = r => {
    const rule = r.deckRule || {}, size = rule.size || 30, lim = d => (rule.lim && rule.lim(d)) || LIM[d.rar] || 1;
    const commons = COLLECT.filter(d => d.fac === r.fac && d.rar === 'C' && !(rule.forbid && rule.forbid(d)));
    const n = {}, deck = [];
    const add = d => { if ((n[d.id] || 0) >= lim(d) || deck.length >= size) return false; n[d.id] = (n[d.id] || 0) + 1; deck.push(d.id); return true; };
    for (const d of commons) add(d);
    for (const q of rule.req || []) { let have = deck.filter(id => q.test(globalThis.CARDS[id])).length; for (let pass = 0; pass < 3 && have < q.n; pass++) for (const d of commons) if (have < q.n && q.test(d) && add(d)) have++; }
    const order = commons.slice().sort((a, b) => (a.type === 'unit' ? 0 : 1) - (b.type === 'unit' ? 0 : 1) || a.cost - b.cost);
    for (let pass = 0; pass < 3 && deck.length < size; pass++) for (const d of order) add(d);
    return deck;
  };
  // ---------- Enemy cards ----------
  const toPlayer = (G, x, n) => { E.dmgLife(G, 'a', n, x.src); };
  const empFront = (G, x, n) => { for (const l of E.lanesOf(G, x.for)) if (G.enemy[l]) E.status(G, G.enemy[l], 'emp', n); };
  const ENEMY = [
    // Scrapper band
    { id: 'e_grunt', name: 'Grunt', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 3, place: 'oppHighAtk' },
    { id: 'e_skulker', name: 'Skulker', type: 'unit', speed: 'slow', tie: '→', atk: 1, def: 2, kw: ['Sneak'], place: 'oppGap' },
    { id: 'e_brute', name: 'Brute', type: 'unit', tc: 2, speed: 'slow', tie: '←', atk: 3, def: 5, place: 'random' },
    { id: 'e_rusher', name: 'Rusher', type: 'unit', speed: 'fast', tie: '→', atk: 2, def: 2, kw: ['Charge'], place: 'oppGap' },
    { id: 'e_firebomb', name: 'Firebomb', type: 'spell', speed: 'fast', tie: '←', pick: 'lowDef',
      text: 'Deal 2 damage to the unit with the lowest remaining Def in the lanes of the player you face. If there\'s none, deal 2 damage to that player.',
      fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.dmgUnit(G, x.tgt.uid, 2, x.src); else toPlayer(G, x, 2); } },
    { id: 'e_whoop', name: 'War Whoop', type: 'spell', speed: 'fast', tie: '←',
      text: 'Enemy units in front of the player you face get Empowered 1.', fn(G, x) { empFront(G, x, 1); } },
    { id: 'e_ringleader', name: 'Ringleader', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 3, kw: ['Escalate'], place: 'oppGap' },
    { id: 'e_scavenge', name: 'Scavenge', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: '', fn() {} },
    // Hexers
    { id: 'e_cultist', name: 'Cultist', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 3, kw: ['Lurk'], place: 'edge' },
    { id: 'e_glyph', name: 'Withering Glyph', type: 'enchant', speed: 'slow', tie: '←', place: 'allyHighAtk',
      text: 'Goes on the ally space of the unit with the highest Atk in the lanes of the player you face.',
      spaceAura: { text: 'The unit in this space gets −1 Atk.', fn() { return { atk: -1, label: '−1 Atk' }; } } },
    { id: 'e_stunbolt', name: 'Stun Bolt', type: 'spell', speed: 'fast', tie: '→', pick: 'highAtk',
      text: 'Stun the unit with the highest Atk in the lanes of the player you face.', fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.status(G, x.tgt.uid, 'stun'); } },
    { id: 'e_stalker', name: 'Stalker', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 2, kw: ['Swift'], place: 'random', ai: 'hunter',
      aiText: 'Attacks only units. If it threatens none, it moves toward the nearest one.' },
    { id: 'e_warlock', name: 'Warlock', type: 'unit', tc: 2, speed: 'slow', tie: '←', atk: 2, def: 4, place: 'oppGap',
      endRound: { text: 'At the end of the round, deal 1 damage to the player you face.', fn(G, x) { E.dmgLife(G, 'a', 1, x.src); } } },
    { id: 'e_drain', name: 'Drain', type: 'spell', speed: 'slow', tie: '←',
      text: 'Deal 2 damage to the player you face. The enemy gains 2 life.', fn(G, x) { toPlayer(G, x, 2); E.gainELife(G, 2); } },
    { id: 'e_ritual', name: 'Dark Ritual', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: '', fn() {} },
    // Swarm
    { id: 'e_brood', name: 'Broodmother', type: 'unit', tc: 2, speed: 'slow', tie: '←', atk: 1, def: 5, place: 'edge',
      endRound: { text: 'At the end of the round, summon a 1/1 Mite into the nearest empty space in front of the player you face (←).', fn(G, x) { const u = G.c[x.src]; E.summon(G, 'e', u.owner, 'mite', u.lane, '←', u.for); } } },
    { id: 'e_mites', name: 'Mite Swarm', type: 'spell', speed: 'slow', tie: '→',
      text: 'Summon two 1/1 Mites into the rightmost empty spaces in front of the player you face (→).',
      fn(G, x) { E.summon(G, 'e', x.who, 'mite', null, '→', x.for); E.summon(G, 'e', x.who, 'mite', null, '→', x.for); } },
    { id: 'e_leaper', name: 'Leaper', type: 'unit', speed: 'fast', tie: '→', atk: 2, def: 2, kw: ['Charge'], place: 'oppGap' },
    { id: 'e_gnasher', name: 'Gnasher', type: 'unit', speed: 'slow', tie: '←', atk: 3, def: 2, kw: ['Overrun'], place: 'oppLowDef' },
    { id: 'e_spitter', name: 'Spitter', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 2, kw: ['Sneak'], place: 'random' },
    { id: 'e_frenzy', name: 'Feeding Frenzy', type: 'spell', speed: 'fast', tie: '←',
      text: 'Each Mite gets +1 Atk this battle.', fn(G) { for (const u of E.units(G, 'e')) if (G.c[u].id === 'mite') E.mod(G, u, { atk: 1, until: 'battle', label: '+1 Atk' }, 'Feeding Frenzy'); } },
    { id: 'e_spawning', name: 'Spawning', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'],
      text: 'Summon a 1/1 Mite into the leftmost empty space in front of the player you face (←).', fn(G, x) { E.summon(G, 'e', x.who, 'mite', null, '←', x.for); } },
    // Warband (elite)
    { id: 'e_shieldguard', name: 'Shield Guard', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 5, kw: ['Guard'], place: 'oppHighAtk' },
    { id: 'e_veteran', name: 'Veteran', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 4, place: 'oppHighAtk' },
    { id: 'e_archer', name: 'Archer', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 2, place: 'edge', ai: 'lowestDef',
      aiText: 'Attacks the target with the lowest remaining Def it can attack.' },
    { id: 'e_drums', name: 'War Drums', type: 'spell', speed: 'fast', tie: '←',
      text: 'Enemy units in front of the player you face get Empowered 1.', fn(G, x) { empFront(G, x, 1); } },
    { id: 'e_knight', name: 'Knight', type: 'unit', tc: 2, speed: 'fast', tie: '←', atk: 3, def: 3, kw: ['Charge'], place: 'oppGap' },
    { id: 'e_shieldwall', name: 'Shield Wall', type: 'spell', speed: 'slow', tie: '←',
      text: 'Each enemy unit in front of the player you face gets Shielded 2.', fn(G, x) { for (const l of E.lanesOf(G, x.for)) if (G.enemy[l]) E.status(G, G.enemy[l], 'shield', 2); } },
    { id: 'e_warlord', name: 'Warlord', type: 'unit', tc: 2, speed: 'slow', tie: '←', atk: 3, def: 5, kw: ['Guard'], place: 'oppHighAtk',
      endRound: { text: 'At the end of the round, each other enemy unit in front of the player you face gets +1 Atk this battle.', fn(G, x) { const me = G.c[x.src]; for (const l of E.lanesOf(G, me.for)) { const v = G.enemy[l]; if (v && v !== x.src) E.mod(G, v, { atk: 1, until: 'battle', label: '+1 Atk' }, 'Warlord'); } } } },
    { id: 'e_muster', name: 'Muster', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'],
      text: 'Each enemy unit in front of the player you face gets Shielded 1.', fn(G, x) { for (const l of E.lanesOf(G, x.for)) if (G.enemy[l]) E.status(G, G.enemy[l], 'shield', 1); } },
    // Iron Colossus (boss)
    { id: 'e_golem', name: 'Iron Golem', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 5, kw: ['Guard'], place: 'oppHighAtk' },
    { id: 'e_drones', name: 'Spark Drones', type: 'spell', speed: 'slow', tie: '→',
      text: 'Summon two 1/2 Drones with Lurk into the rightmost empty spaces in front of the player you face (→).',
      fn(G, x) { E.summon(G, 'e', x.who, 'drone', null, '→', x.for); E.summon(G, 'e', x.who, 'drone', null, '→', x.for); } },
    { id: 'e_hammer', name: 'Hammerfall', type: 'spell', tc: 2, speed: 'slow', tie: '←', pick: 'highDef',
      text: 'Deal 4 damage to the unit with the highest Def in the lanes of the player you face. If there\'s none, deal 4 damage to that player.',
      fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.dmgUnit(G, x.tgt.uid, 4, x.src); else toPlayer(G, x, 4); } },
    { id: 'e_quake', name: 'Quake', type: 'spell', speed: 'fast', tie: '←',
      text: 'Deal 1 damage to each friendly unit in the lanes of the player you face.', fn(G, x) { for (const l of E.lanesOf(G, x.for)) if (G.ally[l]) E.dmgUnit(G, G.ally[l], 1, x.src); } },
    { id: 'e_enforcer', name: 'Enforcer', type: 'unit', tc: 2, speed: 'fast', tie: '→', atk: 3, def: 3, kw: ['Overrun', 'Charge'], place: 'oppLowDef' },
    { id: 'e_overload', name: 'Overload', type: 'spell', tc: 2, speed: 'slow', tie: '←',
      text: 'Deal 3 damage to the player you face.', fn(G, x) { toPlayer(G, x, 3); } },
    { id: 'e_rampage', name: 'Rampage', type: 'spell', speed: 'fast', tie: '←',
      text: 'Enemy units in front of the player you face get Empowered 2.', fn(G, x) { empFront(G, x, 2); } },
    { id: 'e_stoke', name: 'Stoke the Furnace', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: '', fn() {} },
  ];

  const ENCOUNTERS = [
    { id: 'scrappers', kind: 'battle', name: 'Scrapper band', foe: 'Scrapper band', art: 'e_ringleader', lifePer: 14,
      deck: [['e_grunt', 3], ['e_skulker', 2], ['e_brute', 1], ['e_rusher', 1], ['e_firebomb', 2], ['e_whoop', 1], ['e_ringleader', 1], ['e_scavenge', 1]] },
    { id: 'hexers', kind: 'battle', name: 'Hexers', foe: 'Hexer coven', art: 'e_warlock', lifePer: 18,
      deck: [['e_cultist', 1], ['e_glyph', 2], ['e_stunbolt', 2], ['e_stalker', 2], ['e_warlock', 2], ['e_drain', 2], ['e_ritual', 2]] },
    { id: 'swarm', kind: 'battle', name: 'The swarm', foe: 'Swarm nest', art: 'e_brood', lifePer: 17,
      deck: [['e_brood', 1], ['e_mites', 2], ['e_leaper', 2], ['e_gnasher', 2], ['e_spitter', 2], ['e_frenzy', 1], ['e_spawning', 2]] },
    { id: 'warband', kind: 'elite', name: 'Warband (elite)', foe: 'Warband', art: 'e_warlord', lifePer: 17, start: ['e_shieldguard'],
      deck: [['e_veteran', 2], ['e_archer', 2], ['e_drums', 2], ['e_knight', 1], ['e_shieldwall', 1], ['e_warlord', 1], ['e_muster', 2]] },
    { id: 'colossus', kind: 'boss', name: 'Iron Colossus (boss)', foe: 'Iron Colossus', lifePer: 18, boss: true, hide: 1,
      rule: 'One of the boss\'s intents each round is hidden (Reveal turns it face up). At the end of each round, the enemy unit with the highest Atk gets +1 Atk and +1 Def this battle (←). Phase: when enemy life first drops to half or below, 3 Rampage cards are shuffled into the boss deck.',
      phase: [['e_rampage', 3]], art: 'e_golem',
      endRound: { text: 'special rule', fn(G) {
        const us = E.units(G, 'e'); if (!us.length) return;
        us.sort((a, b) => E.stats(G, b).atk - E.stats(G, a).atk || G.c[a].lane - G.c[b].lane);
        E.mod(G, us[0], { atk: 1, def: 1, until: 'battle', label: '+1 Atk, +1 Def' }, 'Iron Colossus');
        E.log(G, `Iron Colossus: ${E.cname(G, us[0])} (${E.ln(G.c[us[0]].lane)}) gets +1 Atk and +1 Def.`, 'bad');
      } },
      deck: [['e_golem', 3], ['e_drones', 2], ['e_hammer', 2], ['e_quake', 2], ['e_enforcer', 2], ['e_overload', 1], ['e_grunt', 2], ['e_stoke', 3]] },
  ];
  // The campaign's other foes (foes.js).
  const FOES = globalThis.FOES || { cards: [], tokens: [], encounters: [] };
  ENEMY.push(...FOES.cards); ENCOUNTERS.push(...FOES.encounters); TOKENS.push(...FOES.tokens);
  // Enemy tokens.
  TOKENS.push(
    { id: 'mite', name: 'Mite', type: 'unit', token: true, atk: 1, def: 1, kw: [], tie: '←', enemy: true },
    { id: 'drone', name: 'Drone', type: 'unit', token: true, atk: 1, def: 2, kw: ['Lurk'], tie: '→', enemy: true });
  const CARDS = {};
  // Each ruler's introduction on the main menu: a line of lore, then a line on how they play.
  const LORE = {
    r_minsabre: ['Commander of the Crown\'s Royal Guard, Minsabre has held the palace gates through three sieges and never once given ground.', 'A wall of Guard knights that grows tougher, with up to 3 copies of any Soldier or Knight, rares included.'],
    r_luthric: ['The late King Luthric was so loved that his memory still sits the throne, and his gentle decrees keep the realm at peace.', 'The table\'s king: your Edicts are cheaper, and every one you pass is passed for your allies too. Cancel several enemy plans at once.'],
    r_aldric: ['Of a branch line of House Pyrulia, Aldric is the foremost of the Drakmetamorph nobles, and feels the ember in his veins burning hotter with every battle.', 'Burn your Drakmetamorphs to shuffle their Dragons into your deck, pull those Dragons up, cast them cheaply, and let each kill make them bigger.'],
    r_aridella: ['As head of the Barbitos, the Duchess decides which magic is taught in the Spires and which is burned.', 'A spell-chaining mage: your first spell each round is cheaper, and from your first spell on you have Spell Power for the rest of the round.'],
    r_ktessa: ['A Chitterfolk sage who earned her seat in the Spires the hard way, Ktessa teaches her magic knights to fight inside their own barriers.', 'Each spell shields your Chitterfolk once a round, and every Shielded unit you control hits harder and holds longer.'],
    r_corwin: ['The Barbitos Invigilator hunts outlawed texts across Dragontierra, and he reads every one he confiscates.', 'Each round\'s first spell brings an Apprentice that Studies; borrow Folk and Forbidden spells from any faction.'],
    r_bramble: ['Steward of the Vale, Lady Bramble knows every mouse, hare and hedgehog by name, and they all answer when she calls.', 'Go wide: fill your lanes with small Folk who hit harder when a friend stands beside them.'],
    r_hob: ['Old Hob has kept the hedgerows for longer than anyone can remember, and nothing gets through his line that he doesn\'t allow.', 'Defensive: your leftmost unit becomes a tough Guard, and when a friend falls the units beside it are shielded.'],
    r_wren: ['Herald of the Vale, Wren is always first to the next adventure and always brings friends back from it.', 'Adventure cards double as a spell and a unit: complete them to draw cards and grow; she makes a mouse when your lanes run thin.'],
    r_ithilwen: ['Queen of the elven forest of Lómen, Ithilwen rules a wood that grows and changes at her word, by Day and by Night.', 'Units with Grow grow twice as fast, and at Night they Lurk, so enemies must hit your other units first. Build a slow-growing forest of giants.'],
    r_saelith: ['First voice of the Council of Oracles, Saelith has seen how every battle ends and means to change it.', 'Control: Reveal enemy plans, Lock them in place, and draw cards whenever you cancel or Lock an intent.'],
    r_thorn: ['Thorn rides a great boar at the head of the Wild Hunt, and the forest itself sets traps for anyone they chase.', 'A trickster: cheap traps on enemy spaces, and Ambush units that jump out stronger when they flip face up.'],
    r_vaelthar: ['The Lich-lord of the West Reaches was buried three times, and three times he rose again.', 'Death is fuel: a fallen unit rises as a Husk, and your Forbidden spells come back cheaper through Flashback.'],
    r_gristle: ['Eldest of the Coven, Mother Gristle has made more bargains than anyone living, and collected on all of them.', 'Each Forbidden spell also burns the weakest enemy and heals you; you carry Curses in your deck but can run extra rares.'],
    r_skarrow: ['Skarrow is the Beast of the Isles, a monster the witches let loose, and it only grows wilder as its pack falls.', 'Aggressive: each friendly death feeds your strongest unit, and wounded (Bloodied) units hit harder.'],
  };
  for (const r of RULERS) if (LORE[r.id]) [r.lore, r.style] = LORE[r.id];
  for (const d of [...PLAYER, ...TOKENS, ...RULERS, ...ENEMY]) { d.kw = d.kw || []; CARDS[d.id] = d; }
  // Where enchants can go: a friendly space anywhere (any ally's), an enemy space in or next to your lanes.
  for (const d of PLAYER) if (d.type === 'enchant' && !d.edict && d.text) d.text = d.text.replace(/^Enchant an enemy space:/, 'Enchant an enemy space in or next to your lanes:').replace(/^Enchant a friendly space:/, 'Enchant a friendly space (yours or an ally\'s):');
  for (const d of ENEMY) d.enemy = true;
  globalThis.CARDS = CARDS;
  for (const r of RULERS) STARTERS[r.id] = build(r);
  for (const f of FACS) STARTERS[f] = STARTERS[RULERS.find(r => r.fac === f).id];
  // Old card names keep their pictures.
  const OLD = {"Edict of the Crown": "d_edict", "Tower Watch Captain": "d_captain", "Wyrmfire Breath": "d_breath", "The Last Charge": "d_charge", "Knight-Commander Varen": "d_commander", "Spire Warden": "a_spirewarden", "Prismatic Barrier": "a_barrier", "Chitterfolk Magic Knight": "a_knight", "Evening Study": "a_study", "Call the Apprentices": "a_summon", "Ward Glyph": "a_glyph", "Chitterfolk Lancer": "a_lancer", "Barbitos Invigilator": "a_invigilator", "Magic Knight Captain": "a_captain", "Spellblade": "a_spellblade", "Invigilation": "a_dispel", "Echoing Lecture": "a_lecture", "Crystal Spire": "a_crystal", "Archivist Golem": "a_golem", "Rune of Warding": "a_rune", "The Spires' Barrier": "a_bulwark", "Dromok's Lens": "a_lens", "Arcane Barrier": "s_arcbarrier", "Fox Skirmisher": "i_fox", "Stag Knight": "i_stag", "Chivalrous Charge": "i_charge", "Hedgerow": "i_hedge", "Harvest Feast": "i_feast", "Bear Guardian": "i_bear", "Steward's Knight": "i_knight", "Muster the Vale": "i_muster", "Rabbit Warren": "i_warren", "Mouse Captain": "i_captain", "Grizzled Bear Champion": "i_champion", "Feast of Edaghat": "i_bigfeast", "Wise Old Owl": "i_owlsage", "Rally the Vale": "s_rallyvale", "Thorn Pit": "l_pit", "Moonlit Archer": "l_archer", "Mossy Ground": "l_moss", "Thornback Boar": "l_boar", "Elder Treant": "l_treant", "Spirit Stag": "l_stag", "Heartwood Ancient": "l_ancient", "Moonwell": "l_moonwell", "The Boar Wakes": "l_wrath", "Ride of Nyphoros": "s_boarwakes", "Shambling Corpse": "w_husk", "Hex of Frailty": "w_hex", "Withering Curse": "w_curse", "Lich's Apprentice": "w_necro", "Bone Golem": "w_golem", "Plague Rats": "w_rats", "Drowned Witch": "w_witch", "Curse of Rot": "w_rot", "Death Knight": "w_knight", "Hag Matriarch": "w_matriarch", "Army of the Dead": "w_legion", "Field Mouse": "t_mouse", "Wild Boar": "t_boar", "Husk": "husk"};
  for (const d of [...PLAYER, ...TOKENS]) if (OLD[d.name] && !d.art) d.art = OLD[d.name];
  const FACTIONS = {
    D: { name: 'Drakengarde', blurb: 'The Crown\'s Royal Guard hold the line with Guard and Orders, heralds Inspire their comrades, the Crown rules through Edicts, and the dragon-blooded Drakmetamorphs, burned for mana, return as the Dragons the realm thought extinct.' },
    A: { name: 'Archaviosa', blurb: 'Barbitos mages chain spells for Combo, build Spell Power and store Insight; Chitterfolk magic knights hit hard but Wither unless their barriers hold.' },
    I: { name: 'Idavale', blurb: 'Small, brave beastfolk who go wide: Bonded kin, the Vanguard leads, Underdogs hit hardest, Adventures double as spell and unit, and the party passes the Monarch\'s crown.' },
    L: { name: 'Lómen', blurb: 'Oracles Reveal and Lock the enemy\'s plans, hunters Shift enemies into traps and spring Ambushes, and the forest Grows and turns between Day and Night.' },
    W: { name: 'The West Reaches', blurb: 'Witches, liches and monsters. Death is a resource: Last Words, Risen, Undying and Devour, with Forbidden power paid for in Overload and Curses.' },
  };
  const PLACE = {
    allyGap: '',
    oppHighAtk: 'Enters opposite the unit with the highest Atk in your lanes.',
    oppLowDef: 'Enters opposite the unit with the lowest remaining Def in your lanes.',
    oppGap: 'Enters opposite an empty ally space.',
    random: 'Enters a random empty space (rolled when revealed).',
    edge: 'Enters the empty space furthest along its tie arrow.',
    allyHighAtk: '',
  };
  // ---------- deck rules: a ruler can bend deckbuilding, for this run only ----------
  const DECK = {
    rule: rid => (RULERS.find(r => r.id === rid) || {}).deckRule || {},
    size: rid => DECK.rule(rid).size || 30,
    // Copies of a card a deck may hold under this ruler.
    lim: (rid, d) => { const rule = DECK.rule(rid); return (rule.lim && rule.lim(d)) || LIM[d.rar] || 1; },
    // Copies you may put in: what you own, plus any extra copies the ruler grants beyond the normal limit.
    allowed: (rid, d, owned) => Math.min(DECK.lim(rid, d), owned + Math.max(0, DECK.lim(rid, d) - (LIM[d.rar] || 1))),
    // Can a card from outside the ruler's faction go in?
    outside: (rid, d) => { const r = RULERS.find(x => x.id === rid), rule = DECK.rule(rid); return !!(r && d.fac !== r.fac && rule.extra && rule.extra(d)); },
    // Why a card can't go into this ruler's deck at all ('' if it can). deck: the cards already in it.
    illegal(rid, d, deck = []) {
      const r = RULERS.find(x => x.id === rid); if (!r) return 'Choose a ruler first.';
      const rule = DECK.rule(rid);
      if (rule.forbid && rule.forbid(d)) return `${r.name}'s deck can't contain this.`;
      if (d.fac !== r.fac) {
        if (!DECK.outside(rid, d)) return `From another faction: ${r.name}'s rule doesn't allow it.`;
        const extra = deck.filter(id => CARDS[id] && CARDS[id].fac !== r.fac).length;
        if (extra >= (rule.extraMax || 0)) return `Already ${rule.extraMax || 0} cards from other factions (the most allowed).`;
      }
      return '';
    },
    problems(rid, ids) {
      const r = RULERS.find(x => x.id === rid); if (!r) return ['Choose a ruler.'];
      const rule = DECK.rule(rid), min = DECK.size(rid), out = [], n = {};
      if (ids.length < min) out.push(`Add ${min - ids.length} more card${min - ids.length === 1 ? '' : 's'} (at least ${min}).`);
      if (ids.length > 60) out.push('At most 60 cards.');
      let extra = 0;
      for (const id of ids) { const d = CARDS[id]; if (!d) continue; n[id] = (n[id] || 0) + 1; if (d.fac !== r.fac) extra++; }
      for (const id of Object.keys(n)) { const d = CARDS[id];
        if (n[id] > DECK.lim(rid, d)) out.push(`At most ${DECK.lim(rid, d)} ${d.name}.`);
        if (d.fac !== r.fac && !DECK.outside(rid, d)) out.push(`${d.name} is from another faction, and ${r.name}'s rule doesn't allow it.`);
        if (rule.forbid && rule.forbid(d)) out.push(`${r.name}'s deck can't contain ${d.name}.`); }
      if (extra > (rule.extraMax || 0)) out.push(`At most ${rule.extraMax || 0} cards from other factions.`);
      for (const q of rule.req || []) { const have = ids.filter(id => CARDS[id] && q.test(CARDS[id])).length; if (have < q.n) out.push(`Needs ${q.text} (has ${have}).`); }
      return out;
    },
  };
  Object.assign(globalThis, { CARDS, RULERS, ENCOUNTERS, FACTIONS, PLACE, STARTERS, DECK, PLAYER_CARDS: COLLECT, SIG_CARDS: PLAYER.filter(d => d.rar === 'S') });
})();
