// The Dragon Tower: card data. Five factions of Dragontierra, their rulers, and the enemies of the tower.
'use strict';
(function () {
  // ---------- helpers used by card text ----------
  const L = (G, x) => (G.c[x.src] && G.c[x.src].zone === 'board' ? G.c[x.src].lane : x.data && x.data.lane);
  const mine = (G, pi) => E.lanesOf(G, pi);
  const foesIn = (G, pi) => mine(G, pi).map(l => G.enemy[l]).filter(Boolean);
  const friends = G => G.ally.filter(Boolean);
  const byRem = G => (a, b) => E.stats(G, a).rem - E.stats(G, b).rem || G.c[a].lane - G.c[b].lane;
  const byAtk = G => (a, b) => E.stats(G, b).atk - E.stats(G, a).atk || G.c[a].lane - G.c[b].lane;
  const weakest = (G, pi) => foesIn(G, pi).sort(byRem(G))[0];
  const strongest = (G, us) => us.slice().sort(byAtk(G))[0];
  const facing = (G, uid) => (G.c[uid] && G.c[uid].zone === 'board' ? G.enemy[G.c[uid].lane] : null);
  const beside = (G, uid) => { const c = G.c[uid]; if (!c || c.zone !== 'board') return []; const arr = c.side === 'a' ? G.ally : G.enemy; return E.adj(G, c.lane).map(l => arr[l]).filter(Boolean); };
  const besideE = (G, uid) => { const c = G.c[uid]; return E.adj(G, c.lane).map(l => G.enemy[l]).filter(Boolean); };
  const tribe = (G, uid, t) => ((CARDS[G.c[uid].id].tribe || '') + ' ').includes(t);
  const pure = (G, pi) => !G.players[pi].n.forb;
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

  // ======================================================================
  // DRAKENGARDE (D): the Crown. Royal Guard who hold the line, and the dragon-blooded who Transform.
  // ======================================================================
  const DRAK = [
    // ----- commons -----
    { id: 'd_recruit', fac: 'D', rar: 'C', tribe: 'Soldier', name: 'Royal Recruit', type: 'unit', cost: 1, atk: 1, def: 3, kw: ['Guard'] },
    { id: 'd_sergeant', fac: 'D', rar: 'C', tribe: 'Soldier', name: 'Pike Sergeant', type: 'unit', cost: 2, atk: 2, def: 3, kw: ['Retaliate'] },
    { id: 'd_marksman', fac: 'D', rar: 'C', tribe: 'Soldier', name: 'Crossbow Marksman', type: 'unit', cost: 2, atk: 2, def: 2,
      onPlay: { text: 'On play: deal 1 damage to the enemy unit with the lowest remaining Def in your lanes.', fn(G, x) { const t = weakest(G, x.who); if (t) E.dmgUnit(G, t, 1, x.src); } } },
    { id: 'd_shieldknight', fac: 'D', rar: 'C', tribe: 'Knight', name: 'Shieldwall Knight', type: 'unit', cost: 3, atk: 2, def: 5, kw: ['Guard'],
      aura: { text: 'Friendly units in adjacent lanes get +1 Def.', fn(G, src, uid) { const s = G.c[src], u = G.c[uid]; if (mineU(G, src, uid) && Math.abs(u.lane - s.lane) === 1) return { def: 1, label: '+1 Def' }; } } },
    { id: 'd_squire', fac: 'D', rar: 'C', tribe: 'Drakmetamorph', name: 'Ember-Blooded Squire', type: 'unit', cost: 2, atk: 2, def: 2, act: T(3, 'f_emberdrake', 'a 4/4 Ember Drake with Overrun.') },
    { id: 'd_initiate', fac: 'D', rar: 'C', tribe: 'Drakmetamorph', name: 'Smoulderscale Page', type: 'unit', cost: 1, atk: 1, def: 2, act: T(2, 'f_whelp', 'a 2/3 Smoulder Whelp with Swift.') },
    { id: 'd_herald', fac: 'D', rar: 'C', tribe: 'Soldier', name: 'Royal Herald', type: 'unit', cost: 1, atk: 1, def: 1,
      onPlay: { text: 'On play: friendly units get Shielded 1.', fn(G) { shieldAll(G, 1); } } },
    { id: 'd_lancer', fac: 'D', rar: 'C', tribe: 'Knight', name: 'Cavalry Lancer', type: 'unit', cost: 3, atk: 3, def: 3, kw: ['Charge'] },
    { id: 'd_gate', fac: 'D', rar: 'C', tribe: 'Fortification', name: 'Castle Gatehouse', type: 'unit', cost: 2, atk: 0, def: 6, kw: ['Guard', 'Immobile', 'CantAttack'] },
    { id: 'd_chaplain', fac: 'D', rar: 'C', tribe: 'Priest', name: 'Chaplain of Dromok', type: 'unit', cost: 2, atk: 1, def: 3,
      endRound: { text: 'At the end of the round, remove 1 damage from each friendly unit in adjacent lanes.', fn(G, x) { heal(G, beside(G, x.src), 1); } } },
    { id: 'd_volley', fac: 'D', rar: 'C', school: 'Sanctioned', name: 'Dragonfire Volley', type: 'spell', cost: 2, tgt: 'enemyUnit',
      text: 'Deal 2 damage to target enemy unit. Purity: deal 3 instead.', fn(G, x) { E.dmgUnit(G, x.tgt.uid, pure(G, x.who) ? 3 : 2, x.src); } },
    { id: 'd_valour', fac: 'D', rar: 'C', school: 'Sanctioned', name: 'Decree of Valour', type: 'spell', cost: 1,
      text: 'Friendly units with Guard get Empowered 2. Others get Empowered 1.', fn(G) { for (const u of friends(G)) E.status(G, u, 'emp', E.stats(G, u).kw.includes('Guard') ? 2 : 1); },
      burn: { text: 'Burn: friendly units get Shielded 1.', fn(G) { shieldAll(G, 1); } } },
    { id: 'd_rally', fac: 'D', rar: 'C', school: 'Sanctioned', name: 'Rally the Guard', type: 'spell', cost: 2, tgt: 'mySpace', tie: '→',
      text: 'Summon a 1/3 Royal Guard with Guard into target empty space in your lanes. Purity: summon another into the nearest empty space (→).',
      fn(G, x) { E.summon(G, 'a', x.who, 't_guard', x.tgt.lane, '→'); if (pure(G, x.who)) E.summon(G, 'a', x.who, 't_guard', x.tgt.lane, '→'); } },
    { id: 'd_banner', fac: 'D', rar: 'C', name: 'Banner of House Pyrulia', type: 'enchant', cost: 1, space: 'ally',
      spaceAura: { text: 'The unit in this space gets +1/+1, or +2/+2 if it\'s a Dragon.', fn(G, en, uid) { return tribe(G, uid, 'Dragon') ? { atk: 2, def: 2, label: '+2/+2' } : { atk: 1, def: 1, label: '+1/+1' }; } } },
    // ----- uncommons -----
    { id: 'd_dragonknight', fac: 'D', rar: 'U', tribe: 'Drakmetamorph Knight', name: 'Dragon Knight', type: 'unit', cost: 4, atk: 3, def: 5, kw: ['Guard'], act: T(3, 'f_crimson', 'a 6/6 Crimson Dragon with Guard and Retaliate.') },
    { id: 'd_veteran', fac: 'D', rar: 'U', tribe: 'Knight', name: 'Royal Guard Veteran', type: 'unit', cost: 3, atk: 3, def: 4, kw: ['Guard', 'Retaliate'] },
    { id: 'd_duelist', fac: 'D', rar: 'U', tribe: 'Drakmetamorph', name: 'Pyrulia Duelist', type: 'unit', cost: 3, atk: 3, def: 2, kw: ['Nimble'], act: T(3, 'f_duelist', 'a 5/4 Duelist Drake with Nimble and Swift.') },
    { id: 'd_scales', fac: 'D', rar: 'U', school: 'Sanctioned', name: 'Scales of the Dragonlord', type: 'spell', cost: 2, tgt: 'friendlyUnit',
      text: 'Target friendly unit gets +2/+2 this battle. If it\'s a Dragon, it also gets Overrun.', fn(G, x) { const u = x.tgt.uid; E.mod(G, u, { atk: 2, def: 2, kw: tribe(G, u, 'Dragon') ? ['Overrun'] : [], until: 'battle', label: '+2/+2' }, 'Scales of the Dragonlord'); } },
    { id: 'd_edict', fac: 'D', rar: 'U', school: 'Sanctioned', name: 'Edict of the Crown', type: 'spell', cost: 3,
      text: 'Friendly units get Shielded 2. Purity: they also get Empowered 1.', fn(G, x) { shieldAll(G, 2); if (pure(G, x.who)) for (const u of friends(G)) E.status(G, u, 'emp', 1); } },
    { id: 'd_wyvern', fac: 'D', rar: 'U', tribe: 'Knight', name: 'Wyvern Rider', type: 'unit', cost: 3, atk: 3, def: 2, kw: ['Swift'],
      breach: { text: 'Breach: draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    { id: 'd_captain', fac: 'D', rar: 'U', tribe: 'Knight', name: 'Tower Watch Captain', type: 'unit', cost: 3, atk: 2, def: 4,
      aura: { text: 'Friendly units with Guard in adjacent lanes get +1 Atk.', fn(G, src, uid) { const s = G.c[src], u = G.c[uid]; if (mineU(G, src, uid) && Math.abs(u.lane - s.lane) === 1 && E.baseKw(G, uid).includes('Guard')) return { atk: 1, label: '+1 Atk' }; } } },
    { id: 'd_awaken', fac: 'D', rar: 'U', school: 'Sanctioned', name: 'Awaken the Blood', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Target friendly unit Transforms for free. If it can\'t, it gets +1/+1 this battle.', fn(G, x) { const d = CARDS[G.c[x.tgt.uid].id]; if (d.act && d.act.into) E.transform(G, x.tgt.uid, d.act.into); else buff(G, x.tgt.uid, 1, 1, 'Awaken the Blood'); } },
    { id: 'd_ballista', fac: 'D', rar: 'U', tribe: 'Siege', name: 'Siege Ballista', type: 'unit', cost: 4, atk: 3, def: 4, kw: ['Immobile'],
      endRound: { text: 'At the end of the round, deal 2 damage to the enemy unit facing it.', fn(G, x) { const t = facing(G, x.src); if (t) E.dmgUnit(G, t, 2, x.src); } } },
    { id: 'd_courier', fac: 'D', rar: 'U', tribe: 'Soldier', name: 'Courier of the Capital', type: 'unit', cost: 1, atk: 1, def: 1, kw: ['Swift'],
      onPlay: { text: 'On play: draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    { id: 'd_coronation', fac: 'D', rar: 'U', tribe: 'Knight', name: 'Coronation Guard', type: 'unit', cost: 2, atk: 2, def: 3, kw: ['Guard'],
      aura: { text: 'Purity: this gets +1/+1.', fn(G, src, uid) { if (self(src, uid) && G.c[src].side === 'a' && pure(G, E.ctl(G, src))) return { atk: 1, def: 1, label: 'Purity +1/+1' }; } } },
    { id: 'd_breath', fac: 'D', rar: 'U', school: 'Sanctioned', name: 'Wyrmfire Breath', type: 'spell', cost: 3, tgt: 'enemyUnit',
      text: 'Deal 3 damage to target enemy unit and 1 to each enemy unit beside it. If you control a Dragon, deal 2 to those instead.',
      fn(G, x) { const side = besideE(G, x.tgt.uid), dr = friends(G).some(u => tribe(G, u, 'Dragon')); E.dmgUnit(G, x.tgt.uid, 3, x.src); for (const u of side) E.dmgUnit(G, u, dr ? 2 : 1, x.src); } },
    // ----- rares -----
    { id: 'd_matriarch', fac: 'D', rar: 'R', tribe: 'Drakmetamorph', name: 'Pyrulia Matriarch', type: 'unit', cost: 5, atk: 4, def: 6, kw: ['Guard'], act: T(4, 'f_elder', 'an 8/8 Elder Flame Dragon with Guard and Overrun.') },
    { id: 'd_mandate', fac: 'D', rar: 'R', school: 'Sanctioned', name: 'Dragonlord\'s Mandate', type: 'spell', cost: 4,
      text: 'Every friendly unit that can Transform does, for free. Each Dragon you control gets Empowered 1.', fn(G) { for (const u of friends(G)) { const d = CARDS[G.c[u].id]; if (d.act && d.act.into && !G.c[u].actUsed) { E.transform(G, u, d.act.into); G.c[u].actUsed = true; } } for (const u of friends(G)) if (tribe(G, u, 'Dragon')) E.status(G, u, 'emp', 1); } },
    { id: 'd_phalanx', fac: 'D', rar: 'R', tribe: 'Knight', name: 'Royal Guard Phalanx', type: 'unit', cost: 5, atk: 4, def: 7, kw: ['Guard', 'Retaliate'],
      aura: { text: 'Friendly units in adjacent lanes have Retaliate.', fn(G, src, uid) { const s = G.c[src], u = G.c[uid]; if (mineU(G, src, uid) && Math.abs(u.lane - s.lane) === 1) return { kw: ['Retaliate'], label: 'Retaliate' }; } } },
    { id: 'd_charge', fac: 'D', rar: 'R', school: 'Sanctioned', name: 'The Last Charge', type: 'spell', cost: 3,
      text: 'This round, your units can Mobilise one extra time and get Empowered 1.', fn(G, x) { E.gaura(G, { kind: 'extraMob', who: x.who, until: 'round', label: 'Mobilise one extra time', src: 'The Last Charge' }); for (const u of friends(G)) if (E.ctl(G, u) === x.who) E.status(G, u, 'emp', 1); } },
    { id: 'd_pilgrim', fac: 'D', rar: 'R', tribe: 'Priest', name: 'Dragon Tower Pilgrim', type: 'unit', cost: 2, atk: 1, def: 3,
      startRound: { text: 'At the start of each round, if you control a Dragon, gain 1 mana.', fn(G, x) { if (friends(G).some(u => tribe(G, u, 'Dragon') && E.ctl(G, u) === x.who)) E.gainMana(G, x.who, 1); } } },
    { id: 'd_treasury', fac: 'D', rar: 'R', name: 'Crown Treasury', type: 'enchant', cost: 3, space: 'ally',
      startRound: { text: 'At the start of each round, gain 1 mana.', fn(G, x) { E.gainMana(G, G.c[x.src].owner, 1); } } },
    { id: 'd_scion', fac: 'D', rar: 'R', tribe: 'Dragon', name: 'Scion of Dromok', type: 'unit', cost: 7, atk: 6, def: 6, kw: ['Charge', 'Overrun'],
      costMod(G, pi) { return -G.players[pi].n.forms; }, costText: 'Costs 1 less for each time your units have Transformed this battle.' },
    { id: 'd_commander', fac: 'D', rar: 'R', tribe: 'Knight', name: 'Knight-Commander Varen', type: 'unit', cost: 4, atk: 3, def: 4,
      aura: { text: 'Other friendly units with Guard get +1/+1.', fn(G, src, uid) { if (!self(src, uid) && mineU(G, src, uid) && E.baseKw(G, uid).includes('Guard')) return { atk: 1, def: 1, label: '+1/+1' }; } } },
    // ----- signature cards -----
    { id: 's_rescue', fac: 'D', rar: 'S', name: 'Rescue Mission', type: 'spell', cost: 3, kw: ['Ethereal'], tgt: 'mySpace', tie: '→',
      text: 'Summon two 1/3 Royal Guards with Guard, into target empty space in your lanes and the nearest one (→). Friendly units get Shielded 1.',
      fn(G, x) { summonN(G, x.who, 't_guard', x.tgt.lane, 2); shieldAll(G, 1); } },
    { id: 's_peace', fac: 'D', rar: 'S', name: 'The Gentle King\'s Peace', type: 'spell', cost: 2, kw: ['Ethereal'],
      text: 'Stun every enemy unit in your lanes. Your life gains 3.', fn(G, x) { for (const u of foesIn(G, x.who)) E.status(G, u, 'stun'); E.gainLife(G, 3); } },
    { id: 's_wings', fac: 'D', rar: 'S', name: 'Wings of the Dragonlord', type: 'spell', cost: 1, kw: ['Ethereal'], tgt: 'friendlyUnit',
      text: 'Target friendly unit Transforms for free. If it can\'t, it gets +2/+2 and Overrun this battle.',
      fn(G, x) { const d = CARDS[G.c[x.tgt.uid].id]; if (d.act && d.act.into) E.transform(G, x.tgt.uid, d.act.into); else E.mod(G, x.tgt.uid, { atk: 2, def: 2, kw: ['Overrun'], until: 'battle', label: '+2/+2, Overrun' }, 'Wings of the Dragonlord'); } },
  ];

  // ======================================================================
  // ARCHAVIOSA (A): the Barbitos and the Chitterfolk. Spells that fuel units, and magic knights held together by barriers.
  // ======================================================================
  const onCastSelf = (text, fn) => ({ text: 'Whenever you cast a spell, ' + text, fn });
  const ARCH = [
    // ----- commons -----
    { id: 'a_apprentice', fac: 'A', rar: 'C', tribe: 'Barbitos', name: 'Barbitos Apprentice', type: 'unit', cost: 1, atk: 1, def: 3,
      onCast: onCastSelf('this gets +1 Atk this battle.', (G, x) => buff(G, x.src, 1, 0, 'Barbitos Apprentice')) },
    { id: 'a_spirewarden', fac: 'A', rar: 'C', tribe: 'Barbitos', name: 'Spire Warden', type: 'unit', cost: 2, atk: 1, def: 4, kw: ['Guard'],
      onCast: onCastSelf('this gets Shielded 1.', (G, x) => E.status(G, x.src, 'shield', 1)) },
    { id: 'a_bolt', fac: 'A', rar: 'C', school: 'Sanctioned', name: 'Arcane Bolt', type: 'spell', cost: 1, tgt: 'enemyUnit',
      text: 'Deal 2 damage to target enemy unit.', fn(G, x) { E.dmgUnit(G, x.tgt.uid, 2, x.src); } },
    { id: 'a_barrier', fac: 'A', rar: 'C', school: 'Sanctioned', name: 'Prismatic Barrier', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Target friendly unit gets Shielded 3.', fn(G, x) { E.status(G, x.tgt.uid, 'shield', 3); },
      burn: { text: 'Burn: draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    { id: 'a_knight', fac: 'A', rar: 'C', tribe: 'Chitterfolk', name: 'Chitterfolk Magic Knight', type: 'unit', cost: 2, atk: 3, def: 3, kw: ['Wither'] },
    { id: 'a_scribe', fac: 'A', rar: 'C', tribe: 'Chitterfolk', name: 'Chitterfolk Scribe', type: 'unit', cost: 2, atk: 1, def: 4, kw: ['Wither'],
      onCast: onCastSelf('deal 1 damage to the enemy unit facing this.', (G, x) => { const t = facing(G, x.src); if (t) E.dmgUnit(G, t, 1, x.src); }) },
    { id: 'a_weaver', fac: 'A', rar: 'C', tribe: 'Barbitos', name: 'Mana Weaver', type: 'unit', cost: 2, atk: 1, def: 3,
      costAura(G, pi, uid) { const d = CARDS[G.c[uid].id]; return d.type === 'spell' && !G.players[pi].n.spellsR ? -1 : 0; }, costText: 'The first spell you cast each round costs 1 less.' },
    { id: 'a_frost', fac: 'A', rar: 'C', school: 'Sanctioned', name: 'Frost Lance', type: 'spell', cost: 2, tgt: 'enemyUnit',
      text: 'Deal 1 damage to target enemy unit and Stun it.', fn(G, x) { E.dmgUnit(G, x.tgt.uid, 1, x.src); E.status(G, x.tgt.uid, 'stun'); } },
    { id: 'a_study', fac: 'A', rar: 'C', school: 'Sanctioned', name: 'Evening Study', type: 'spell', cost: 1,
      text: 'Draw a card.', fn(G, x) { E.draw(G, x.who, 1); },
      burnInstead: { text: 'Burn instead: draw 2 cards.', fn(G, x) { E.draw(G, x.who, 2); } } },
    { id: 'a_summon', fac: 'A', rar: 'C', school: 'Sanctioned', name: 'Call the Apprentices', type: 'spell', cost: 2, tgt: 'mySpace', tie: '→',
      text: 'Summon two 1/1 Apprentices into target empty space in your lanes and the nearest one (→).', fn(G, x) { summonN(G, x.who, 't_apprentice', x.tgt.lane, 2); } },
    { id: 'a_glyph', fac: 'A', rar: 'C', name: 'Ward Glyph', type: 'enchant', cost: 1, space: 'ally',
      spaceAura: { text: 'The unit in this space gets +1 Atk.', fn() { return { atk: 1, label: '+1 Atk' }; } },
      startRound: { text: 'At the start of each round, the unit in this space gets Shielded 2.', fn(G, x) { const e = G.c[x.src]; if (e.zone === 'ench' && G.ally[e.lane]) E.status(G, G.ally[e.lane], 'shield', 2); } } },
    { id: 'a_battlemage', fac: 'A', rar: 'C', tribe: 'Barbitos', name: 'Battle Mage', type: 'unit', cost: 3, atk: 3, def: 3,
      onCast: onCastSelf('this gets Empowered 1.', (G, x) => E.status(G, x.src, 'emp', 1)) },
    { id: 'a_lancer', fac: 'A', rar: 'C', tribe: 'Chitterfolk', name: 'Chitterfolk Lancer', type: 'unit', cost: 3, atk: 4, def: 4, kw: ['Wither', 'Charge'] },
    { id: 'a_invigilator', fac: 'A', rar: 'C', tribe: 'Barbitos', name: 'Barbitos Invigilator', type: 'unit', cost: 2, atk: 2, def: 2,
      onPlay: { text: 'On play: if you\'ve cast a spell this round, draw a card.', fn(G, x) { if (G.players[x.who].n.spellsR) E.draw(G, x.who, 1); } } },
    // ----- uncommons -----
    { id: 'a_torrent', fac: 'A', rar: 'U', school: 'Sanctioned', name: 'Arcane Torrent', type: 'spell', cost: 3,
      text: 'Deal 1 damage to each enemy unit in your lanes, plus 1 for each other spell you\'ve cast this round.', fn(G, x) { const n = G.players[x.who].n.spellsR; for (const u of foesIn(G, x.who)) E.dmgUnit(G, u, n, x.src); } },
    { id: 'a_captain', fac: 'A', rar: 'U', tribe: 'Chitterfolk', name: 'Magic Knight Captain', type: 'unit', cost: 4, atk: 5, def: 5, kw: ['Wither', 'Guard'] },
    { id: 'a_spellblade', fac: 'A', rar: 'U', school: 'Sanctioned', name: 'Spellblade', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Target friendly unit gets Empowered 2 and Shielded 2.', fn(G, x) { E.status(G, x.tgt.uid, 'emp', 2); E.status(G, x.tgt.uid, 'shield', 2); } },
    { id: 'a_dispel', fac: 'A', rar: 'U', school: 'Sanctioned', name: 'Invigilation', type: 'spell', cost: 2,
      text: 'Cancel the revealed enemy spell or enchant for you with the highest threat cost. It goes to the bottom of its foe\'s deck.', fn(G, x) { E.cancelIntent(G, x.who, 'high', true); } },
    { id: 'a_lecture', fac: 'A', rar: 'U', school: 'Sanctioned', name: 'Echoing Lecture', type: 'spell', cost: 2,
      text: 'Draw 2 cards.', fn(G, x) { E.draw(G, x.who, 2); } },
    { id: 'a_crystal', fac: 'A', rar: 'U', name: 'Crystal Spire', type: 'enchant', cost: 2, space: 'ally',
      onCast: { text: 'Whenever you cast a spell, the unit in this space gets +1/+1 this battle.', fn(G, x) { const e = G.c[x.src]; if (e.zone === 'ench' && G.ally[e.lane]) grow(G, G.ally[e.lane], 1); } } },
    { id: 'a_golem', fac: 'A', rar: 'U', tribe: 'Construct', name: 'Archivist Golem', type: 'unit', cost: 4, atk: 2, def: 6, kw: ['Guard'],
      onCast: onCastSelf('remove 2 damage from this.', (G, x) => E.heal(G, x.src, 2)) },
    { id: 'a_chain', fac: 'A', rar: 'U', school: 'Sanctioned', name: 'Chain Lightning', type: 'spell', cost: 3, tgt: 'enemyUnit',
      text: 'Deal 2 damage to target enemy unit and to each enemy unit beside it.', fn(G, x) { const s = besideE(G, x.tgt.uid); E.dmgUnit(G, x.tgt.uid, 2, x.src); for (const u of s) E.dmgUnit(G, u, 2, x.src); } },
    { id: 'a_phantasm', fac: 'A', rar: 'U', school: 'Sanctioned', name: 'Phantasmal Knight', type: 'spell', cost: 2, tgt: 'mySpace',
      text: 'Summon a 3/1 Phantasm with Charge into target empty space in your lanes.', fn(G, x) { E.summon(G, 'a', x.who, 't_phantasm', x.tgt.lane, '→'); } },
    { id: 'a_siphon', fac: 'A', rar: 'U', school: 'Sanctioned', name: 'Aether Siphon', type: 'spell', cost: 0,
      text: 'Gain 1 mana. Draw a card if this is the third spell you\'ve cast this round.', fn(G, x) { E.gainMana(G, x.who, 1); if (G.players[x.who].n.spellsR >= 3) E.draw(G, x.who, 1); } },
    { id: 'a_rune', fac: 'A', rar: 'U', school: 'Sanctioned', name: 'Rune of Warding', type: 'spell', cost: 2,
      text: 'Friendly units get Shielded 2.', fn(G) { shieldAll(G, 2); } },
    { id: 'a_sorcerer', fac: 'A', rar: 'U', tribe: 'Barbitos', name: 'Archaviosan Sorcerer', type: 'unit', cost: 3, atk: 2, def: 3,
      onCast: onCastSelf('deal 1 damage to the enemy unit with the lowest remaining Def in your lanes.', (G, x) => { const t = weakest(G, x.who); if (t) E.dmgUnit(G, t, 1, x.src); }) },
    // ----- rares -----
    { id: 'a_lectern', fac: 'A', rar: 'R', name: 'Lectern of the Spires', type: 'enchant', cost: 2, space: 'ally',
      spaceAura: { text: 'The unit in this space gets +1/+1.', fn() { return { atk: 1, def: 1, label: '+1/+1' }; } },
      costAura(G, pi, uid) { return CARDS[G.c[uid].id].type === 'spell' && G.players[pi].n.spellsR === 1 ? -1 : 0; }, costText: 'The second spell you cast each round costs 1 less.' },
    { id: 'a_paladin', fac: 'A', rar: 'R', tribe: 'Chitterfolk', name: 'Chitterfolk Magic Paladin', type: 'unit', cost: 5, atk: 6, def: 6, kw: ['Wither', 'Nimble', 'Charge'] },
    { id: 'a_storm', fac: 'A', rar: 'R', school: 'Sanctioned', name: 'Archmage\'s Storm', type: 'spell', cost: 5,
      text: 'Deal 3 damage to each enemy unit in your lanes.', fn(G, x) { for (const u of foesIn(G, x.who)) E.dmgUnit(G, u, 3, x.src); } },
    { id: 'a_bulwark', fac: 'A', rar: 'R', school: 'Sanctioned', name: 'The Spires\' Barrier', type: 'spell', cost: 3,
      text: 'Friendly units get Shielded 4. Draw a card.', fn(G, x) { shieldAll(G, 4); E.draw(G, x.who, 1); } },
    { id: 'a_prodigy', fac: 'A', rar: 'R', tribe: 'Barbitos', name: 'Prodigy of the Spires', type: 'unit', cost: 2, atk: 1, def: 2,
      onCast: onCastSelf('this gets +1/+1 this battle.', (G, x) => grow(G, x.src, 1)) },
    { id: 'a_recall', fac: 'A', rar: 'R', school: 'Sanctioned', name: 'Arcane Recall', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Return target friendly unit to your hand. Draw a card.', fn(G, x) { E.toHand(G, E.isP(G.c[x.tgt.uid].owner) ? G.c[x.tgt.uid].owner : x.who, x.tgt.uid); E.draw(G, x.who, 1); } },
    { id: 'a_lens', fac: 'A', rar: 'R', school: 'Sanctioned', name: 'Dromok\'s Lens', type: 'spell', cost: 3,
      text: 'Draw 3 cards.', fn(G, x) { E.draw(G, x.who, 3); } },
    { id: 'a_colossus', fac: 'A', rar: 'R', tribe: 'Construct', name: 'Spellbound Colossus', type: 'unit', cost: 8, atk: 6, def: 8, kw: ['Guard'],
      costMod(G, pi) { return -G.players[pi].n.spells; }, costText: 'Costs 1 less for each spell you\'ve cast this battle.' },
    // ----- signature cards -----
    { id: 's_sorcery', fac: 'A', rar: 'S', name: 'Pyrulia Sorcery', type: 'spell', cost: 2, kw: ['Ethereal'], tgt: 'enemyUnit', school: 'Sanctioned',
      text: 'Deal 3 damage to target enemy unit. Draw a card.', fn(G, x) { E.dmgUnit(G, x.tgt.uid, 3, x.src); E.draw(G, x.who, 1); } },
    { id: 's_arcbarrier', fac: 'A', rar: 'S', name: 'Arcane Barrier', type: 'spell', cost: 1, kw: ['Ethereal'], school: 'Sanctioned',
      text: 'Friendly units get Shielded 3. Remove all damage from your Chitterfolk, and they get Empowered 2.', fn(G) { shieldAll(G, 3); for (const u of friends(G)) if (tribe(G, u, 'Chitterfolk')) { E.heal(G, u, 99); E.status(G, u, 'emp', 2); } } },
    { id: 's_oath', fac: 'A', rar: 'S', name: 'Oath of the Pure Flame', type: 'spell', cost: 2, kw: ['Ethereal'], school: 'Sanctioned',
      text: 'Cancel the revealed enemy intent for you with the highest threat cost. Draw a card.', fn(G, x) { E.cancelIntent(G, x.who, 'high'); E.draw(G, x.who, 1); } },
  ];

  // ======================================================================
  // IDAVALE (I): the Stewards and the Beastfolk. Small, brave, and strongest side by side.
  // ======================================================================
  const company = (G, src, uid, per, kind) => { if (!self(src, uid) || G.c[src].side !== 'a') return; const n = beside(G, src).length; if (!n) return; return kind === 'def' ? { def: n * per, label: `Company +${n * per} Def` } : { atk: n * per, label: `Company +${n * per} Atk` }; };
  const IDA = [
    // ----- commons -----
    { id: 'i_squire', fac: 'I', rar: 'C', tribe: 'Mouse', name: 'Mouse Squire', type: 'unit', cost: 1, atk: 1, def: 2, kw: ['Underdog'] },
    { id: 'i_courier', fac: 'I', rar: 'C', tribe: 'Hare', name: 'Hare Courier', type: 'unit', cost: 1, atk: 1, def: 1, kw: ['Swift'],
      onPlay: { text: 'On play: draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    { id: 'i_badger', fac: 'I', rar: 'C', tribe: 'Badger', name: 'Badger Warden', type: 'unit', cost: 3, atk: 1, def: 5, kw: ['Guard'] },
    { id: 'i_fox', fac: 'I', rar: 'C', tribe: 'Fox', name: 'Fox Skirmisher', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Sneak'] },
    { id: 'i_longbow', fac: 'I', rar: 'C', tribe: 'Mouse', name: 'Mouse Longbow', type: 'unit', cost: 2, atk: 1, def: 2, kw: ['Lurk'],
      endRound: { text: 'At the end of the round, deal 1 damage to the enemy unit with the lowest remaining Def in your lanes.', fn(G, x) { const t = weakest(G, x.who); if (t) E.dmgUnit(G, t, 1, x.src); } } },
    { id: 'i_stag', fac: 'I', rar: 'C', tribe: 'Stag', name: 'Stag Knight', type: 'unit', cost: 3, atk: 2, def: 3,
      aura: { text: 'Company: +1 Atk for each friendly unit beside this.', fn(G, src, uid) { return company(G, src, uid, 1); } } },
    { id: 'i_shieldmice', fac: 'I', rar: 'C', tribe: 'Mouse', name: 'Shield-Mice', type: 'unit', cost: 2, atk: 1, def: 3,
      aura: { text: 'Friendly units in adjacent lanes get +1 Atk.', fn(G, src, uid) { const s = G.c[src], u = G.c[uid]; if (mineU(G, src, uid) && Math.abs(u.lane - s.lane) === 1) return { atk: 1, label: '+1 Atk' }; } } },
    { id: 'i_callkin', fac: 'I', rar: 'C', school: 'Folk', name: 'Call the Kin', type: 'spell', cost: 2, tgt: 'mySpace', tie: '→',
      text: 'Summon two 1/1 Field Mice with Underdog into target empty space in your lanes and the nearest one (→).', fn(G, x) { summonN(G, x.who, 't_mouse', x.tgt.lane, 2); } },
    { id: 'i_healer', fac: 'I', rar: 'C', tribe: 'Rabbit', name: 'Village Healer', type: 'unit', cost: 2, atk: 1, def: 3,
      endRound: { text: 'At the end of the round, remove 2 damage from each friendly unit beside this.', fn(G, x) { heal(G, beside(G, x.src), 2); } } },
    { id: 'i_charge', fac: 'I', rar: 'C', school: 'Folk', name: 'Chivalrous Charge', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Target friendly unit gets Empowered 2. Each friendly unit beside it gets Empowered 1.', fn(G, x) { const b = beside(G, x.tgt.uid); E.status(G, x.tgt.uid, 'emp', 2); for (const u of b) E.status(G, u, 'emp', 1); },
      burn: { text: 'Burn: summon a 1/1 Field Mouse into the leftmost empty space in your lanes (←).', fn(G, x) { E.summon(G, 'a', x.who, 't_mouse', null, '←'); } } },
    { id: 'i_hedge', fac: 'I', rar: 'C', name: 'Hedgerow', type: 'enchant', cost: 1, space: 'ally',
      spaceAura: { text: 'The unit in this space gets +0/+2, and Guard if it has a friendly unit beside it.', fn(G, en, uid) { return beside(G, uid).length ? { def: 2, kw: ['Guard'], label: '+0/+2, Guard' } : { def: 2, label: '+0/+2' }; } } },
    { id: 'i_owl', fac: 'I', rar: 'C', tribe: 'Bird', name: 'Owl Sentinel', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Teleport'] },
    { id: 'i_boar', fac: 'I', rar: 'C', tribe: 'Boar', name: 'Boar Rider', type: 'unit', cost: 3, atk: 3, def: 2, kw: ['Overrun', 'Charge'] },
    { id: 'i_feast', fac: 'I', rar: 'C', school: 'Folk', name: 'Harvest Feast', type: 'spell', cost: 2,
      text: 'Your life gains 2. Remove 2 damage from each friendly unit.', fn(G) { E.gainLife(G, 2); heal(G, friends(G), 2); } },
    // ----- uncommons -----
    { id: 'i_bear', fac: 'I', rar: 'U', tribe: 'Bear', name: 'Bear Guardian', type: 'unit', cost: 4, atk: 3, def: 5, kw: ['Guard', 'Retaliate'] },
    { id: 'i_knight', fac: 'I', rar: 'U', tribe: 'Mouse', name: 'Steward\'s Knight', type: 'unit', cost: 3, atk: 2, def: 3, kw: ['Underdog', 'Retaliate'],
      aura: { text: 'Company: +1 Atk for each friendly unit beside this.', fn(G, src, uid) { return company(G, src, uid, 1); } } },
    { id: 'i_oath', fac: 'I', rar: 'U', school: 'Folk', name: 'Oath of the Vale', type: 'spell', cost: 2,
      text: 'Each friendly unit gets Shielded 1 for each friendly unit beside it.', fn(G) { for (const u of friends(G)) { const n = beside(G, u).length; if (n) E.status(G, u, 'shield', n); } } },
    { id: 'i_trickster', fac: 'I', rar: 'U', tribe: 'Fox', name: 'Fox Trickster', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Sneak'],
      breach: { text: 'Breach: summon a 1/1 Field Mouse into the nearest empty space in your lanes.', fn(G, x) { E.summon(G, 'a', x.who, 't_mouse', x.data.lane, '→'); } } },
    { id: 'i_muster', fac: 'I', rar: 'U', school: 'Folk', name: 'Muster the Vale', type: 'spell', cost: 3,
      text: 'Summon a 1/1 Field Mouse into each of the three leftmost empty spaces in your lanes (←).', fn(G, x) { for (let k = 0; k < 3; k++) E.summon(G, 'a', x.who, 't_mouse', null, '←'); } },
    { id: 'i_warren', fac: 'I', rar: 'U', name: 'Rabbit Warren', type: 'enchant', cost: 2, space: 'ally',
      endRound: { text: 'At the end of each round, if this space is empty, summon a 1/1 Hare with Swift into it.', fn(G, x) { const e = G.c[x.src]; if (e.zone === 'ench' && !G.ally[e.lane]) E.summon(G, 'a', e.owner, 't_hare', e.lane, '→'); } } },
    { id: 'i_hawk', fac: 'I', rar: 'U', tribe: 'Bird', name: 'Hawk Scout', type: 'unit', cost: 2, atk: 2, def: 1, kw: ['Teleport', 'Sneak'],
      breach: { text: 'Breach: draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    { id: 'i_blessing', fac: 'I', rar: 'U', school: 'Folk', name: 'Edaghat\'s Blessing', type: 'spell', cost: 2,
      text: 'Each friendly unit with a friendly unit beside it gets +1/+1 this battle.', fn(G) { for (const u of friends(G)) if (beside(G, u).length) grow(G, u, 1); } },
    { id: 'i_sappers', fac: 'I', rar: 'U', tribe: 'Badger', name: 'Badger Sappers', type: 'unit', cost: 3, atk: 3, def: 3,
      onPlay: { text: 'On play: deal 2 damage to the enemy unit facing this.', fn(G, x) { const t = facing(G, x.src); if (t) E.dmgUnit(G, t, 2, x.src); } } },
    { id: 'i_captain', fac: 'I', rar: 'U', tribe: 'Mouse', name: 'Mouse Captain', type: 'unit', cost: 3, atk: 2, def: 3, kw: ['Underdog'],
      aura: { text: 'Your other units with Underdog get +1/+1.', fn(G, src, uid) { if (!self(src, uid) && mineU(G, src, uid) && E.baseKw(G, uid).includes('Underdog')) return { atk: 1, def: 1, label: '+1/+1' }; } } },
    { id: 'i_together', fac: 'I', rar: 'U', school: 'Folk', name: 'Stand Together', type: 'spell', cost: 1,
      text: 'This round, each friendly unit with a friendly unit beside it gets Retaliate and Shielded 1.', fn(G) { for (const u of friends(G)) if (beside(G, u).length) { E.mod(G, u, { kw: ['Retaliate'], until: 'round', label: 'Retaliate' }, 'Stand Together'); E.status(G, u, 'shield', 1); } } },
    { id: 'i_bard', fac: 'I', rar: 'U', tribe: 'Fox', name: 'Wandering Bard', type: 'unit', cost: 2, atk: 1, def: 3,
      endRound: { text: 'At the end of the round, each friendly unit beside this gets +1 Atk this battle.', fn(G, x) { for (const u of beside(G, x.src)) buff(G, u, 1, 0, 'Wandering Bard'); } } },
    // ----- rares -----
    { id: 'i_greatstag', fac: 'I', rar: 'R', tribe: 'Stag', name: 'Great Stag of the Vale', type: 'unit', cost: 5, atk: 4, def: 5, kw: ['Charge'],
      aura: { text: 'Company: +1/+1 for each friendly unit beside this.', fn(G, src, uid) { if (!self(src, uid) || G.c[src].side !== 'a') return; const n = beside(G, src).length; if (n) return { atk: n, def: n, label: `Company +${n}/+${n}` }; } } },
    { id: 'i_standard', fac: 'I', rar: 'R', tribe: 'Mouse', name: 'Standard-Bearer of the Vale', type: 'unit', cost: 3, atk: 1, def: 3,
      aura: { text: 'Other friendly units get +1 Atk.', fn(G, src, uid) { if (!self(src, uid) && mineU(G, src, uid)) return { atk: 1, label: '+1 Atk' }; } } },
    { id: 'i_champion', fac: 'I', rar: 'R', tribe: 'Bear', name: 'Grizzled Bear Champion', type: 'unit', cost: 6, atk: 5, def: 7, kw: ['Guard', 'Retaliate'] },
    { id: 'i_bigfeast', fac: 'I', rar: 'R', school: 'Folk', name: 'Feast of Edaghat', type: 'spell', cost: 4,
      text: 'Each friendly unit gets +1/+2 this battle. Your life gains 3.', fn(G) { for (const u of friends(G)) buff(G, u, 1, 2, 'Feast of Edaghat'); E.gainLife(G, 3); } },
    { id: 'i_hero', fac: 'I', rar: 'R', tribe: 'Mouse', name: 'Hero of the Hedgerows', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Underdog', 'Nimble', 'Swift'] },
    { id: 'i_lastlight', fac: 'I', rar: 'R', school: 'Folk', name: 'The Vale\'s Last Light', type: 'spell', cost: 5,
      text: 'Summon a 1/1 Field Mouse into each empty space in your lanes.', fn(G, x) { for (const l of emptyMine(G, x.who)) E.summon(G, 'a', x.who, 't_mouse', l, '→'); } },
    { id: 'i_motherhare', fac: 'I', rar: 'R', tribe: 'Hare', name: 'Mother Hare', type: 'unit', cost: 3, atk: 2, def: 3,
      endRound: { text: 'At the end of the round, summon a 1/1 Hare with Swift into the nearest empty space in your lanes.', fn(G, x) { E.summon(G, 'a', x.who, 't_hare', L(G, x), '→'); } } },
    { id: 'i_owlsage', fac: 'I', rar: 'R', tribe: 'Bird', name: 'Wise Old Owl', type: 'unit', cost: 4, atk: 2, def: 4, kw: ['Teleport'],
      startRound: { text: 'At the start of each round, draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    // ----- signature cards -----
    { id: 's_longsword', fac: 'I', rar: 'S', name: 'Longsword and Bow', type: 'spell', cost: 2, kw: ['Ethereal'], tgt: 'enemyUnit',
      text: 'Deal 2 damage to target enemy unit, then 2 to the enemy unit with the lowest remaining Def in your lanes.', fn(G, x) { E.dmgUnit(G, x.tgt.uid, 2, x.src); E.check(G); const t = weakest(G, x.who); if (t) E.dmgUnit(G, t, 2, x.src); } },
    { id: 's_hedgerow', fac: 'I', rar: 'S', name: 'Hold the Hedgerow', type: 'spell', cost: 2, kw: ['Ethereal'], tgt: 'mySpace', tie: '→',
      text: 'Summon two 1/4 Badger Sentries with Guard, into target empty space in your lanes and the nearest one (→).', fn(G, x) { summonN(G, x.who, 't_badger', x.tgt.lane, 2); } },
    { id: 's_rallyvale', fac: 'I', rar: 'S', name: 'Rally the Vale', type: 'spell', cost: 2, kw: ['Ethereal'],
      text: 'Friendly units get Empowered 1. This round, your units can Mobilise one extra time.', fn(G, x) { for (const u of friends(G)) E.status(G, u, 'emp', 1); E.gaura(G, { kind: 'extraMob', who: x.who, until: 'round', label: 'Mobilise one extra time', src: 'Rally the Vale' }); } },
  ];

  // ======================================================================
  // LÓMEN (L): the Lómenethril. Oracles who unweave what the enemy means to do, and a forest that grows.
  // ======================================================================
  const LOM = [
    // ----- commons -----
    { id: 'l_sapling', fac: 'L', rar: 'C', tribe: 'Dryad', name: 'Dryad Sapling', type: 'unit', cost: 1, atk: 0, def: 3, kw: ['Guard', 'Grow'] },
    { id: 'l_ranger', fac: 'L', rar: 'C', tribe: 'Elf', name: 'Wildwood Ranger', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Sneak'] },
    { id: 'l_snare', fac: 'L', rar: 'C', name: 'Bramble Snare', type: 'enchant', cost: 1, space: 'enemy', tax: 1,
      text: 'Goes on an enemy space in your lanes.',
      onEnter: { text: 'When an enemy unit enters this space, it\'s Stunned and takes 2 damage. Then this goes to the Graveyard.', fn(G, x) { const u = G.c[x.data.uid]; if (u && u.zone === 'board' && u.side === 'e' && u.lane === G.c[x.src].lane && G.c[x.src].zone === 'ench') { E.status(G, x.data.uid, 'stun'); E.dmgUnit(G, x.data.uid, 2, x.src); E.toGrave(G, x.src); } } } },
    { id: 'l_pit', fac: 'L', rar: 'C', name: 'Thorn Pit', type: 'enchant', cost: 2, space: 'enemy',
      text: 'Goes on an enemy space in your lanes.',
      onEnter: { text: 'When an enemy unit enters this space, deal 3 damage to it. Then this goes to the Graveyard.', fn(G, x) { const u = G.c[x.data.uid]; if (u && u.zone === 'board' && u.side === 'e' && u.lane === G.c[x.src].lane && G.c[x.src].zone === 'ench') { E.dmgUnit(G, x.data.uid, 3, x.src); E.toGrave(G, x.src); } } } },
    { id: 'l_glimpse', fac: 'L', rar: 'C', school: 'Folk', name: 'Glimpse of Sylmorin', type: 'spell', cost: 2,
      text: 'Cancel the revealed enemy intent for you with the lowest threat cost. It goes to the bottom of its foe\'s deck.', fn(G, x) { E.cancelIntent(G, x.who, 'low'); } },
    { id: 'l_keeper', fac: 'L', rar: 'C', tribe: 'Elf', name: 'Grove Keeper', type: 'unit', cost: 2, atk: 1, def: 2, kw: ['Guard', 'Grow'] },
    { id: 'l_archer', fac: 'L', rar: 'C', tribe: 'Elf', name: 'Moonlit Archer', type: 'unit', cost: 2, atk: 2, def: 1, kw: ['Lurk'],
      endRound: { text: 'At the end of the round, deal 1 damage to the enemy unit facing this.', fn(G, x) { const t = facing(G, x.src); if (t) E.dmgUnit(G, t, 1, x.src); } } },
    { id: 'l_wildgrowth', fac: 'L', rar: 'C', school: 'Folk', name: 'Wild Growth', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Target friendly unit gets +1/+1 this battle, or +2/+2 if it has Grow.', fn(G, x) { grow(G, x.tgt.uid, E.stats(G, x.tgt.uid).kw.includes('Grow') ? 2 : 1); } },
    { id: 'l_scout', fac: 'L', rar: 'C', tribe: 'Elf', name: 'Elven Scout', type: 'unit', cost: 1, atk: 1, def: 1, kw: ['Sneak'],
      breach: { text: 'Breach: draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    { id: 'l_dream', fac: 'L', rar: 'C', school: 'Folk', name: 'Prophetic Dream', type: 'spell', cost: 1,
      text: 'Draw a card. If you\'ve cancelled an intent this round, draw another.', fn(G, x) { E.draw(G, x.who, G.players[x.who].n.cancelsR ? 2 : 1); } },
    { id: 'l_warden', fac: 'L', rar: 'C', tribe: 'Elf', name: 'Sylvan Warden', type: 'unit', cost: 3, atk: 2, def: 3, kw: ['Guard', 'Grow'] },
    { id: 'l_rampage', fac: 'L', rar: 'C', school: 'Folk', name: 'Nyphoros\' Rampage', type: 'spell', cost: 2, tgt: 'enemyUnit',
      text: 'Deal damage to target enemy unit equal to the highest Atk among friendly units.', fn(G, x) { const s = strongest(G, friends(G)); if (s) E.dmgUnit(G, x.tgt.uid, E.stats(G, s).atk, x.src); } },
    { id: 'l_boarling', fac: 'L', rar: 'C', tribe: 'Beast', name: 'Thicket Boarling', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Grow'] },
    { id: 'l_moss', fac: 'L', rar: 'C', name: 'Mossy Ground', type: 'enchant', cost: 1, space: 'ally',
      spaceAura: { text: 'The unit in this space gets +0/+1 and has Grow.', fn() { return { def: 1, kw: ['Grow'], label: '+0/+1, Grow' }; } } },
    // ----- uncommons -----
    { id: 'l_boar', fac: 'L', rar: 'U', tribe: 'Beast', name: 'Thornback Boar', type: 'unit', cost: 4, atk: 4, def: 4, kw: ['Overrun', 'Grow'] },
    { id: 'l_unweave', fac: 'L', rar: 'U', school: 'Folk', name: 'Unweave Fate', type: 'spell', cost: 3,
      text: 'Cancel the revealed enemy intent for you with the highest threat cost. It goes to the bottom of its foe\'s deck.', fn(G, x) { E.cancelIntent(G, x.who, 'high'); } },
    { id: 'l_entangle', fac: 'L', rar: 'U', school: 'Folk', name: 'Entangle', type: 'spell', cost: 1, tgt: 'enemyUnit',
      text: 'Stun target enemy unit.', fn(G, x) { E.status(G, x.tgt.uid, 'stun'); } },
    { id: 'l_treant', fac: 'L', rar: 'U', tribe: 'Treant', name: 'Elder Treant', type: 'unit', cost: 5, atk: 3, def: 7, kw: ['Guard', 'Grow'] },
    { id: 'l_bloom', fac: 'L', rar: 'U', school: 'Folk', name: 'Bloom', type: 'spell', cost: 2,
      text: 'Each friendly unit with Grow gets +1/+1 this battle. Draw a card.', fn(G, x) { for (const u of friends(G)) if (E.stats(G, u).kw.includes('Grow')) grow(G, u, 1); E.draw(G, x.who, 1); } },
    { id: 'l_stag', fac: 'L', rar: 'U', tribe: 'Spirit', name: 'Spirit Stag', type: 'unit', cost: 3, atk: 2, def: 3, kw: ['Teleport', 'Grow'] },
    { id: 'l_snareline', fac: 'L', rar: 'U', name: 'Snare Line', type: 'enchant', cost: 2, space: 'enemy',
      text: 'Goes on an enemy space in your lanes.',
      spaceAura: { text: 'The unit in this space gets −1 Atk.', fn() { return { atk: -1, label: '−1 Atk' }; } },
      onEnter: { text: 'When an enemy unit enters this space, it gets Exposed 2.', fn(G, x) { const u = G.c[x.data.uid]; if (u && u.zone === 'board' && u.side === 'e' && u.lane === G.c[x.src].lane && G.c[x.src].zone === 'ench') E.status(G, x.data.uid, 'exp', 2); } } },
    { id: 'l_duelist', fac: 'L', rar: 'U', tribe: 'Elf', name: 'Lómenethril Duelist', type: 'unit', cost: 3, atk: 3, def: 3, kw: ['Nimble', 'Grow'] },
    { id: 'l_acolyte', fac: 'L', rar: 'U', tribe: 'Elf', name: 'Acolyte of Sylmorin', type: 'unit', cost: 2, atk: 1, def: 3,
      endRound: { text: 'At the end of the round, if you cancelled an intent this round, draw a card.', fn(G, x) { if (G.players[x.who].n.cancelsR) E.draw(G, x.who, 1); } } },
    { id: 'l_feral', fac: 'L', rar: 'U', school: 'Folk', name: 'Feral Call', type: 'spell', cost: 3, tgt: 'mySpace',
      text: 'Summon a 3/3 Wild Boar with Overrun and Grow into target empty space in your lanes.', fn(G, x) { E.summon(G, 'a', x.who, 't_boar', x.tgt.lane, '→'); } },
    { id: 'l_rootbind', fac: 'L', rar: 'U', name: 'Rootbind', type: 'enchant', cost: 3, space: 'enemy',
      text: 'Goes on an enemy space in your lanes.',
      spaceAura: { text: 'The unit in this space has Immobile and can\'t attack.', fn() { return { kw: ['Immobile', 'CantAttack'], label: 'Immobile, can\'t attack' }; } } },
    { id: 'l_seer', fac: 'L', rar: 'U', tribe: 'Elf', name: 'Seer of the Council', type: 'unit', cost: 4, atk: 2, def: 4,
      onPlay: { text: 'On play: cancel the revealed enemy intent for you with the lowest threat cost.', fn(G, x) { E.cancelIntent(G, x.who, 'low'); } } },
    // ----- rares -----
    { id: 'l_herald', fac: 'L', rar: 'R', tribe: 'Beast', name: 'Herald of Nyphoros', type: 'unit', cost: 5, atk: 5, def: 5, kw: ['Overrun', 'Grow', 'Charge'] },
    { id: 'l_prophecy', fac: 'L', rar: 'R', school: 'Folk', name: 'Sylmorin\'s Prophecy', type: 'spell', cost: 5,
      text: 'Cancel every revealed enemy intent for you.', fn(G, x) { while (E.cancelIntent(G, x.who, 'high')); } },
    { id: 'l_ancient', fac: 'L', rar: 'R', tribe: 'Treant', name: 'Heartwood Ancient', type: 'unit', cost: 6, atk: 4, def: 9, kw: ['Guard', 'Retaliate', 'Grow'] },
    { id: 'l_council', fac: 'L', rar: 'R', tribe: 'Elf', name: 'The Oracle Council', type: 'unit', cost: 5, atk: 2, def: 5,
      startRound: { text: 'At the start of each round, cancel the revealed enemy intent for you with the lowest threat cost.', fn(G, x) { E.cancelIntent(G, x.who, 'low'); } } },
    { id: 'l_equinox', fac: 'L', rar: 'R', school: 'Folk', name: 'Spring Equinox', type: 'spell', cost: 3,
      text: 'Friendly units get Grow this battle, and +1/+1 now.', fn(G) { for (const u of friends(G)) { E.mod(G, u, { kw: ['Grow'], until: 'battle', label: 'Grow' }, 'Spring Equinox'); grow(G, u, 1); } } },
    { id: 'l_moonwell', fac: 'L', rar: 'R', name: 'Moonwell', type: 'enchant', cost: 2, space: 'ally',
      endRound: { text: 'At the end of each round, remove all damage from the unit in this space. It gets +1/+1 this battle.', fn(G, x) { const e = G.c[x.src]; const u = e.zone === 'ench' && G.ally[e.lane]; if (u) { E.heal(G, u, 99); grow(G, u, 1); } } } },
    { id: 'l_blademaster', fac: 'L', rar: 'R', tribe: 'Elf', name: 'Thornguard Blademaster', type: 'unit', cost: 4, atk: 4, def: 4, kw: ['Retaliate', 'Grow'] },
    { id: 'l_wrath', fac: 'L', rar: 'R', school: 'Folk', name: 'The Boar Wakes', type: 'spell', cost: 5,
      text: 'Deal 4 damage to each enemy unit in your lanes, and 1 to each friendly unit.', fn(G, x) { for (const u of foesIn(G, x.who)) E.dmgUnit(G, u, 4, x.src); for (const u of friends(G)) E.dmgUnit(G, u, 1, x.src); } },
    // ----- signature cards -----
    { id: 's_heart', fac: 'L', rar: 'S', name: 'Heart of the Forest', type: 'spell', cost: 2, kw: ['Ethereal'], school: 'Folk',
      text: 'Friendly units get Grow this battle, and +1/+1 now.', fn(G) { for (const u of friends(G)) { E.mod(G, u, { kw: ['Grow'], until: 'battle', label: 'Grow' }, 'Heart of the Forest'); grow(G, u, 1); } } },
    { id: 's_dream', fac: 'L', rar: 'S', name: 'Sylmorin\'s Dream', type: 'spell', cost: 2, kw: ['Ethereal'], school: 'Folk',
      text: 'Cancel the revealed enemy intent for you with the highest threat cost. Draw a card.', fn(G, x) { E.cancelIntent(G, x.who, 'high'); E.draw(G, x.who, 1); } },
    { id: 's_boarwakes', fac: 'L', rar: 'S', name: 'Ride of Nyphoros', type: 'spell', cost: 3, kw: ['Ethereal'], school: 'Folk',
      text: 'Deal 3 damage to each enemy unit in your lanes.', fn(G, x) { for (const u of foesIn(G, x.who)) E.dmgUnit(G, u, 3, x.src); } },
  ];

  // ======================================================================
  // THE WEST REACHES (W): witches, liches and monsters. Death is a resource, and Forbidden magic has a price.
  // ======================================================================
  const WEST = [
    // ----- commons -----
    { id: 'w_husk', fac: 'W', rar: 'C', tribe: 'Undead', name: 'Shambling Corpse', type: 'unit', cost: 1, atk: 1, def: 2, kw: ['Undying'] },
    { id: 'w_thrall', fac: 'W', rar: 'C', tribe: 'Undead', name: 'Bone Thrall', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Undying', 'Guard'] },
    { id: 'w_hag', fac: 'W', rar: 'C', tribe: 'Witch', name: 'Coven Hag', type: 'unit', cost: 2, atk: 1, def: 3,
      onCast: { text: 'Whenever you cast a Forbidden spell, deal 1 damage to enemy life.', fn(G, x) { if (x.data.school === 'Forbidden') E.dmgLife(G, 'e', 1, x.src); } } },
    { id: 'w_hex', fac: 'W', rar: 'C', school: 'Forbidden', name: 'Hex of Frailty', type: 'spell', cost: 1, tgt: 'enemyUnit',
      text: 'Target enemy unit gets −1/−1 this battle and Exposed 1.', fn(G, x) { buff(G, x.tgt.uid, -1, -1, 'Hex of Frailty'); E.status(G, x.tgt.uid, 'exp', 1); } },
    { id: 'w_curse', fac: 'W', rar: 'C', name: 'Withering Curse', type: 'enchant', cost: 1, space: 'enemy',
      text: 'Goes on an enemy space in your lanes.',
      spaceAura: { text: 'The unit in this space gets −1/−1.', fn() { return { atk: -1, def: -1, label: '−1/−1' }; } } },
    { id: 'w_pact', fac: 'W', rar: 'C', school: 'Forbidden', name: 'Grave Pact', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Destroy target friendly unit. Draw 2 cards.', fn(G, x) { E.destroy(G, x.tgt.uid, '(Grave Pact)'); E.draw(G, x.who, 2); } },
    { id: 'w_raise', fac: 'W', rar: 'C', school: 'Forbidden', name: 'Raise Dead', type: 'spell', cost: 2,
      text: 'Return the unit card most recently put in your Graveyard to the nearest empty space in your lanes. It\'s Risen.', fn(G, x) { const u = lastUnit(G, x.who); if (u) E.raise(G, x.who, u); } },
    { id: 'w_ghoul', fac: 'W', rar: 'C', tribe: 'Undead', name: 'Ghoul', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Charge', 'Undying'] },
    { id: 'w_feeder', fac: 'W', rar: 'C', tribe: 'Monster', name: 'Corpse Feeder', type: 'unit', cost: 3, atk: 3, def: 3,
      onDie: { text: 'Whenever another friendly unit is destroyed, this gets +1/+1 this battle.', fn(G, x) { if (x.data.side === 'a' && x.data.uid !== x.src && G.c[x.src].zone === 'board') grow(G, x.src, 1); } } },
    { id: 'w_bolt', fac: 'W', rar: 'C', school: 'Forbidden', name: 'Necrotic Bolt', type: 'spell', cost: 1, tgt: 'enemyUnit',
      text: 'Deal 3 damage to target enemy unit. You lose 2 life.', fn(G, x) { E.dmgUnit(G, x.tgt.uid, 3, x.src); E.loseLife(G, 2); } },
    { id: 'w_digger', fac: 'W', rar: 'C', tribe: 'Necromancer', name: 'Gravedigger', type: 'unit', cost: 2, atk: 2, def: 3,
      onPlay: { text: 'On play: return the unit card most recently put in your Graveyard to your hand.', fn(G, x) { const u = lastUnit(G, x.who); if (u) E.toHand(G, x.who, u); } } },
    { id: 'w_bats', fac: 'W', rar: 'C', tribe: 'Monster', name: 'Bat Swarm', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Swift', 'Lurk'] },
    { id: 'w_offering', fac: 'W', rar: 'C', school: 'Forbidden', name: 'Blood Offering', type: 'spell', cost: 0, tgt: 'friendlyUnit',
      text: 'Destroy target friendly unit. Gain 2 mana.', fn(G, x) { E.destroy(G, x.tgt.uid, '(Blood Offering)'); E.gainMana(G, x.who, 2); } },
    { id: 'w_necro', fac: 'W', rar: 'C', tribe: 'Necromancer', name: 'Lich\'s Apprentice', type: 'unit', cost: 3, atk: 2, def: 3,
      onDie: { text: 'Whenever another friendly unit (not a token) is destroyed, summon a 1/1 Husk into the nearest empty space in your lanes.', fn(G, x) { if (x.data.side === 'a' && !x.data.token && x.data.uid !== x.src && G.c[x.src].zone === 'board') E.summon(G, 'a', x.who, 'husk', x.data.lane, '←'); } } },
    // ----- uncommons -----
    { id: 'w_golem', fac: 'W', rar: 'U', tribe: 'Undead', name: 'Bone Golem', type: 'unit', cost: 4, atk: 4, def: 5, kw: ['Undying'] },
    { id: 'w_rats', fac: 'W', rar: 'U', tribe: 'Monster', name: 'Plague Rats', type: 'unit', cost: 2, atk: 1, def: 1,
      onDeath: { text: 'When destroyed, deal 2 damage to each enemy unit in its lane and the lanes beside it.', fn(G, x) { for (const l of E.threat(G, x.data.lane)) if (G.enemy[l]) E.dmgUnit(G, G.enemy[l], 2, x.src); } } },
    { id: 'w_harvest', fac: 'W', rar: 'U', school: 'Forbidden', name: 'Soul Harvest', type: 'spell', cost: 2,
      text: 'Draw a card for each friendly unit destroyed this round (up to 3).', fn(G, x) { E.draw(G, x.who, Math.min(3, G.players[x.who].n.deathsR)); } },
    { id: 'w_witch', fac: 'W', rar: 'U', tribe: 'Witch', name: 'Drowned Witch', type: 'unit', cost: 3, atk: 2, def: 4,
      onCast: { text: 'Whenever you cast a Forbidden spell, this gets +1/+1 this battle.', fn(G, x) { if (x.data.school === 'Forbidden') grow(G, x.src, 1); } } },
    { id: 'w_massgrave', fac: 'W', rar: 'U', school: 'Forbidden', name: 'Mass Grave', type: 'spell', cost: 4,
      text: 'Return the two unit cards most recently put in your Graveyard to the Board. They\'re Risen.', fn(G, x) { for (let k = 0; k < 2; k++) { const u = lastUnit(G, x.who); if (u) E.raise(G, x.who, u); } } },
    { id: 'w_rot', fac: 'W', rar: 'U', name: 'Curse of Rot', type: 'enchant', cost: 2, space: 'enemy',
      text: 'Goes on an enemy space in your lanes.',
      endRound: { text: 'At the end of each round, deal 3 damage to the unit in this space.', fn(G, x) { const e = G.c[x.src]; if (e.zone === 'ench' && G.enemy[e.lane]) E.dmgUnit(G, G.enemy[e.lane], 3, x.src); } } },
    { id: 'w_manticore', fac: 'W', rar: 'U', tribe: 'Monster', name: 'Manticore', type: 'unit', cost: 4, atk: 4, def: 4, kw: ['Sneak', 'Overrun'] },
    { id: 'w_knight', fac: 'W', rar: 'U', tribe: 'Undead', name: 'Death Knight', type: 'unit', cost: 3, atk: 3, def: 3, kw: ['Retaliate', 'Undying'] },
    { id: 'w_circle', fac: 'W', rar: 'U', name: 'Coven Circle', type: 'enchant', cost: 1, space: 'ally',
      endRound: { text: 'At the end of each round, if you cast a Forbidden spell this round, draw a card.', fn(G, x) { const o = G.c[x.src].owner; if (G.players[o].n.forbR) E.draw(G, o, 1); } } },
    { id: 'w_exhume', fac: 'W', rar: 'U', school: 'Forbidden', name: 'Exhume', type: 'spell', cost: 1,
      text: 'Return the unit card most recently put in your Graveyard to your hand. Draw a card.', fn(G, x) { const u = lastUnit(G, x.who); if (u) E.toHand(G, x.who, u); E.draw(G, x.who, 1); } },
    { id: 'w_hound', fac: 'W', rar: 'U', tribe: 'Monster', name: 'Shadow Hound', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Lurk'],
      onDie: { text: 'Whenever another friendly unit is destroyed, this gets Empowered 2.', fn(G, x) { if (x.data.side === 'a' && x.data.uid !== x.src && G.c[x.src].zone === 'board') E.status(G, x.src, 'emp', 2); } } },
    { id: 'w_ritual', fac: 'W', rar: 'U', school: 'Forbidden', name: 'Harvest Ritual', type: 'spell', cost: 2, tgt: 'friendlyUnit',
      text: 'Destroy target friendly unit. Deal damage equal to its Atk plus 2 to enemy life.', fn(G, x) { const n = E.stats(G, x.tgt.uid).atk + 2; E.destroy(G, x.tgt.uid, '(Harvest Ritual)'); E.dmgLife(G, 'e', n, x.src); } },
    // ----- rares -----
    { id: 'w_lich', fac: 'W', rar: 'R', tribe: 'Undead', name: 'Lich of the Drowned Isle', type: 'unit', cost: 6, atk: 4, def: 6,
      startRound: { text: 'At the start of each round, return the unit card most recently put in your Graveyard to the Board. It\'s Risen.', fn(G, x) { const u = lastUnit(G, x.who); if (u) E.raise(G, x.who, u); } } },
    { id: 'w_bonewyrm', fac: 'W', rar: 'R', tribe: 'Undead', name: 'Bone Wyrm', type: 'unit', cost: 5, atk: 5, def: 5, kw: ['Overrun', 'Undying'] },
    { id: 'w_tide', fac: 'W', rar: 'R', school: 'Forbidden', name: 'Necromantic Tide', type: 'spell', cost: 4,
      text: 'Destroy every enemy unit in your lanes with 3 or less remaining Def. You lose 3 life.', fn(G, x) { for (const u of foesIn(G, x.who)) if (E.stats(G, u).rem <= 3) E.destroy(G, u, '(Necromantic Tide)'); E.loseLife(G, 3); } },
    { id: 'w_cauldron', fac: 'W', rar: 'R', name: 'Witch-Queen\'s Cauldron', type: 'enchant', cost: 2, space: 'ally',
      startRound: { text: 'At the start of each round, summon a 1/1 Husk into the leftmost empty space in your lanes (←).', fn(G, x) { E.summon(G, 'a', G.c[x.src].owner, 'husk', null, '←'); } } },
    { id: 'w_abomination', fac: 'W', rar: 'R', tribe: 'Undead', name: 'Stitched Abomination', type: 'unit', cost: 8, atk: 6, def: 7, kw: ['Guard'],
      costMod(G, pi) { return -G.players[pi].n.deaths; }, costText: 'Costs 1 less for each friendly unit destroyed this battle.' },
    { id: 'w_matriarch', fac: 'W', rar: 'R', tribe: 'Witch', name: 'Hag Matriarch', type: 'unit', cost: 4, atk: 3, def: 5,
      costAura(G, pi, uid) { const d = CARDS[G.c[uid].id]; return d.school === 'Forbidden' ? -1 : 0; }, costText: 'Your Forbidden spells cost 1 less.' },
    { id: 'w_legion', fac: 'W', rar: 'R', school: 'Forbidden', name: 'Army of the Dead', type: 'spell', cost: 5,
      text: 'Summon a 1/1 Husk into each empty space in your lanes. Friendly units get Empowered 1.', fn(G, x) { for (const l of emptyMine(G, x.who)) E.summon(G, 'a', x.who, 'husk', l, '→'); for (const u of friends(G)) E.status(G, u, 'emp', 1); } },
    { id: 'w_nightmare', fac: 'W', rar: 'R', tribe: 'Monster', name: 'Nightmare Beast', type: 'unit', cost: 6, atk: 5, def: 4, kw: ['Sneak', 'Overrun'],
      costMod(G, pi) { return -G.players[pi].n.forb; }, costText: 'Costs 1 less for each Forbidden spell you\'ve cast this battle.' },
    // ----- signature cards -----
    { id: 's_riseagain', fac: 'W', rar: 'S', name: 'Rise Again', type: 'spell', cost: 2, kw: ['Ethereal'], school: 'Forbidden',
      text: 'Return the two unit cards most recently put in your Graveyard to the Board. They\'re Risen.', fn(G, x) { for (let k = 0; k < 2; k++) { const u = lastUnit(G, x.who); if (u) E.raise(G, x.who, u); } } },
    { id: 's_covencurse', fac: 'W', rar: 'S', name: 'The Coven\'s Curse', type: 'spell', cost: 2, kw: ['Ethereal'], school: 'Forbidden',
      text: 'Each enemy unit in your lanes gets −2/−1 this battle and Exposed 1.', fn(G, x) { for (const u of foesIn(G, x.who)) { buff(G, u, -2, -1, 'The Coven\'s Curse'); E.status(G, u, 'exp', 1); } } },
    { id: 's_frenzy', fac: 'W', rar: 'S', name: 'Feeding Frenzy', type: 'spell', cost: 1, kw: ['Ethereal'], school: 'Forbidden', tgt: 'friendlyUnit',
      text: 'Destroy target friendly unit and draw a card. Your other units get Empowered 2 and Overrun this round.', fn(G, x) { E.destroy(G, x.tgt.uid, '(Feeding Frenzy)'); E.draw(G, x.who, 1); for (const u of friends(G)) { E.status(G, u, 'emp', 2); E.mod(G, u, { kw: ['Overrun'], until: 'round', label: 'Overrun' }, 'Feeding Frenzy'); } } },
  ];

  // ---------- tokens and Transform forms ----------
  const TOKENS = [
    { id: 't_guard', fac: 'D', name: 'Royal Guard', tribe: 'Soldier', type: 'unit', token: true, atk: 1, def: 3, kw: ['Guard'] },
    { id: 't_apprentice', fac: 'A', name: 'Apprentice', tribe: 'Barbitos', type: 'unit', token: true, atk: 1, def: 1, kw: [],
      onCast: { text: 'Whenever you cast a spell, this gets Empowered 1.', fn(G, x) { E.status(G, x.src, 'emp', 1); } } },
    { id: 't_phantasm', fac: 'A', name: 'Phantasm', tribe: 'Spirit', type: 'unit', token: true, atk: 3, def: 1, kw: ['Charge'] },
    { id: 't_mouse', fac: 'I', name: 'Field Mouse', tribe: 'Mouse', type: 'unit', token: true, atk: 1, def: 1, kw: ['Underdog'] },
    { id: 't_hare', fac: 'I', name: 'Hare', tribe: 'Hare', type: 'unit', token: true, atk: 1, def: 1, kw: ['Swift'] },
    { id: 't_badger', fac: 'I', name: 'Badger Sentry', tribe: 'Badger', type: 'unit', token: true, atk: 1, def: 4, kw: ['Guard'] },
    { id: 't_boar', fac: 'L', name: 'Wild Boar', tribe: 'Beast', type: 'unit', token: true, atk: 3, def: 3, kw: ['Overrun', 'Grow'] },
    { id: 'husk', fac: 'W', name: 'Husk', tribe: 'Undead', type: 'unit', token: true, atk: 1, def: 1, kw: [] },
    { id: 'f_emberdrake', fac: 'D', form: true, name: 'Ember Drake', tribe: 'Dragon', type: 'unit', atk: 4, def: 4, kw: ['Overrun'] },
    { id: 'f_whelp', fac: 'D', form: true, name: 'Smoulder Whelp', tribe: 'Dragon', type: 'unit', atk: 2, def: 3, kw: ['Swift'] },
    { id: 'f_crimson', fac: 'D', form: true, name: 'Crimson Dragon', tribe: 'Dragon', type: 'unit', atk: 6, def: 6, kw: ['Guard', 'Retaliate'] },
    { id: 'f_duelist', fac: 'D', form: true, name: 'Duelist Drake', tribe: 'Dragon', type: 'unit', atk: 5, def: 4, kw: ['Nimble', 'Swift'] },
    { id: 'f_elder', fac: 'D', form: true, name: 'Elder Flame Dragon', tribe: 'Dragon', type: 'unit', atk: 8, def: 8, kw: ['Guard', 'Overrun'] },
    // tokens made by enemies
    { id: 'mite', name: 'Mite', type: 'unit', token: true, atk: 1, def: 1, kw: [], tie: '←', enemy: true },
    { id: 'drone', name: 'Drone', type: 'unit', token: true, atk: 1, def: 2, kw: ['Lurk'], tie: '→', enemy: true },
  ];

  // ---------- rulers ----------
  const ctlMine = (G, pi, uid) => { const u = G.c[uid]; return u.side === 'a' && E.ctl(G, uid) === pi; };
  const RULERS = [
    // Drakengarde
    { id: 'r_minsabre', fac: 'D', type: 'ruler', name: 'Lord Minsabre', title: 'Commander of the Royal Guard', sig: 's_rescue',
      passive: 'Your units with Guard get +1 Atk.',
      aura(G, pi, uid) { if (ctlMine(G, pi, uid) && E.baseKw(G, uid).includes('Guard')) return { atk: 1, label: '+1 Atk' }; } },
    { id: 'r_luthric', fac: 'D', type: 'ruler', name: 'King Luthric II', title: 'the Gentle, remembered', sig: 's_peace',
      passive: 'At the end of each round, remove 2 damage from each friendly unit. Purity: your life also gains 1.',
      endRound: { text: 'At the end of each round, remove 2 damage from each friendly unit. Purity: your life also gains 1.', fn(G, x) { heal(G, friends(G), 2); if (pure(G, x.who)) E.gainLife(G, 1); } } },
    { id: 'r_aldric', fac: 'D', type: 'ruler', name: 'Prince Aldric Pyrulia', title: 'the Ember Heir', sig: 's_wings',
      passive: 'Transform costs 1 less. Your Dragons get +1 Atk.',
      actMod(G, pi, uid) { const d = CARDS[G.c[uid].id]; return d.act && d.act.into ? -1 : 0; },
      aura(G, pi, uid) { if (ctlMine(G, pi, uid) && tribe(G, uid, 'Dragon')) return { atk: 1, label: '+1 Atk' }; } },
    // Archaviosa
    { id: 'r_aridella', fac: 'A', type: 'ruler', name: 'Duchess Aridella Pyrulia', title: 'Leader of the Barbitos', sig: 's_sorcery',
      passive: 'The first spell you cast each round costs 1 less.',
      costMod(G, pi, uid) { return CARDS[G.c[uid].id].type === 'spell' && !G.players[pi].n.spellsR ? -1 : 0; } },
    { id: 'r_ktessa', fac: 'A', type: 'ruler', name: 'Master Ktessa', title: 'Chitterfolk sage of the Spires', sig: 's_arcbarrier',
      passive: 'Your Chitterfolk get +1/+1. Whenever you cast a spell, your Chitterfolk get Shielded 1.',
      aura(G, pi, uid) { if (ctlMine(G, pi, uid) && tribe(G, uid, 'Chitterfolk')) return { atk: 1, def: 1, label: '+1/+1' }; },
      onCast: { text: 'Whenever you cast a spell, your Chitterfolk get Shielded 1.', fn(G, x) { for (const u of friends(G)) if (tribe(G, u, 'Chitterfolk') && E.ctl(G, u) === x.who) E.status(G, u, 'shield', 1); } } },
    { id: 'r_corwin', fac: 'A', type: 'ruler', name: 'Magister Corwin Hale', title: 'Barbitos Invigilator', sig: 's_oath',
      passive: 'Whenever you cast your first spell each round, summon a 1/1 Apprentice into the leftmost empty space in your lanes (←).',
      onCast: { text: 'Whenever you cast your first spell each round, summon a 1/1 Apprentice (←).', fn(G, x) { if (G.players[x.who].n.spellsR === 1) E.summon(G, 'a', x.who, 't_apprentice', null, '←'); } } },
    // Idavale
    { id: 'r_bramble', fac: 'I', type: 'ruler', name: 'Lady Bramble Thistledown', title: 'Steward of the Vale', sig: 's_longsword',
      passive: 'Your units with a friendly unit beside them get +1 Atk.',
      aura(G, pi, uid) { if (ctlMine(G, pi, uid) && beside(G, uid).length) return { atk: 1, label: '+1 Atk' }; } },
    { id: 'r_hob', fac: 'I', type: 'ruler', name: 'Old Hob Barrowmere', title: 'Badger Warden of the Hedgerows', sig: 's_hedgerow',
      passive: 'Whenever a friendly unit is destroyed, the friendly units beside where it stood get Shielded 2.',
      onDie: { text: 'Whenever a friendly unit is destroyed, the friendly units beside it get Shielded 2.', fn(G, x) { if (x.data.side !== 'a') return; for (const l of E.adj(G, x.data.lane)) if (G.ally[l]) E.status(G, G.ally[l], 'shield', 2); } } },
    { id: 'r_wren', fac: 'I', type: 'ruler', name: 'Wren Quickfeather', title: 'Herald of the Vale', sig: 's_rallyvale',
      passive: 'At the start of each round, if you control no units, summon a 1/1 Field Mouse into the leftmost empty space in your lanes (←).',
      startRound: { text: 'At the start of each round, if you control no units, summon a 1/1 Field Mouse (←).', fn(G, x) { if (friends(G).filter(u => E.ctl(G, u) === x.who).length === 0) E.summon(G, 'a', x.who, 't_mouse', null, '←'); } } },
    // Lómen
    { id: 'r_ithilwen', fac: 'L', type: 'ruler', name: 'Queen Ithilwen', title: 'Monarch of Lómen', sig: 's_heart', growBonus: 1,
      passive: 'Your units grow by +2/+2 instead of +1/+1.' },
    { id: 'r_saelith', fac: 'L', type: 'ruler', name: 'Oracle Saelith', title: 'Voice of the Council of Oracles', sig: 's_dream',
      passive: 'At the start of each round, if 4 or more enemy intents are revealed for you, cancel the one with the lowest threat cost.',
      startRound: { text: 'At the start of each round, if 4 or more enemy intents are revealed for you, cancel the one with the lowest threat cost.', fn(G, x) { if (G.intents.filter(I => I.for === x.who && !I.done).length >= 4) E.cancelIntent(G, x.who, 'low'); } } },
    { id: 'r_thorn', fac: 'L', type: 'ruler', name: 'Thorn of the Wild Hunt', title: 'Boar-rider of Nyphoros', sig: 's_boarwakes',
      passive: 'Enchants you put on enemy spaces cost 1 less. Your units with Overrun get +1 Atk.',
      costMod(G, pi, uid) { const d = CARDS[G.c[uid].id]; return d.type === 'enchant' && d.space === 'enemy' ? -1 : 0; },
      aura(G, pi, uid) { if (ctlMine(G, pi, uid) && E.baseKw(G, uid).includes('Overrun')) return { atk: 1, label: '+1 Atk' }; } },
    // West Reaches
    { id: 'r_vaelthar', fac: 'W', type: 'ruler', name: 'Vaelthar the Unburied', title: 'Lich-lord of the West Reaches', sig: 's_riseagain',
      passive: 'Whenever a friendly unit without Undying that isn\'t a token is destroyed, summon a 1/1 Husk into its space. Your Husks get +0/+1.',
      aura(G, pi, uid) { if (ctlMine(G, pi, uid) && G.c[uid].id === 'husk') return { def: 1, label: '+0/+1' }; },
      onDie: { text: 'Whenever a friendly unit without Undying that isn\'t a token is destroyed, summon a 1/1 Husk into its space.', fn(G, x) { if (x.data.side === 'a' && !x.data.token && !x.data.undying) E.summon(G, 'a', x.data.who, 'husk', x.data.lane, '←'); } } },
    { id: 'r_gristle', fac: 'W', type: 'ruler', name: 'Mother Gristle', title: 'Eldest of the Coven', sig: 's_covencurse',
      passive: 'Whenever you cast a Forbidden spell, deal 2 damage to the enemy unit with the lowest remaining Def in your lanes, and your life gains 1.',
      onCast: { text: 'Whenever you cast a Forbidden spell, deal 2 damage to the enemy unit with the lowest remaining Def in your lanes, and your life gains 1.', fn(G, x) { if (x.data.school === 'Forbidden') { const t = weakest(G, x.who); if (t) E.dmgUnit(G, t, 2, x.src); E.gainLife(G, 1); } } } },
    { id: 'r_skarrow', fac: 'W', type: 'ruler', name: 'Skarrow', title: 'the Beast of the Isles', sig: 's_frenzy',
      passive: 'Whenever a friendly unit is destroyed, your unit with the highest Atk gets +1/+1 this battle.',
      onDie: { text: 'Whenever a friendly unit is destroyed, your unit with the highest Atk gets +1/+1 this battle.', fn(G, x) { if (x.data.side !== 'a') return; const s = strongest(G, friends(G).filter(u => E.ctl(G, u) === x.who)); if (s) buff(G, s, 1, 1, 'Skarrow'); } } },
  ];

  // ---------- starter decks: 30 cards, every common twice and the faction's two keystone commons a third time ----------
  const PLAYER = [...DRAK, ...ARCH, ...IDA, ...LOM, ...WEST];
  const KEY = { D: ['d_recruit', 'd_squire'], A: ['a_apprentice', 'a_bolt'], I: ['i_squire', 'i_stag'], L: ['l_keeper', 'l_glimpse'], W: ['w_husk', 'w_hag'] };
  const STARTERS = {};
  for (const f of Object.keys(KEY)) STARTERS[f] = PLAYER.filter(d => d.fac === f && d.rar === 'C').flatMap(d => (KEY[f].includes(d.id) ? [d.id, d.id, d.id] : [d.id, d.id]));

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
      text: 'Deal 2 damage to the player you face. Enemy life gains 2.', fn(G, x) { toPlayer(G, x, 2); E.gainELife(G, 2); } },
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
    { id: 'scrappers', kind: 'battle', name: 'Scrapper band', foe: 'Scrapper band', lifePer: 14,
      deck: [['e_grunt', 3], ['e_skulker', 2], ['e_brute', 1], ['e_rusher', 1], ['e_firebomb', 2], ['e_whoop', 1], ['e_ringleader', 1], ['e_scavenge', 1]] },
    { id: 'hexers', kind: 'battle', name: 'Hexers', foe: 'Hexer coven', lifePer: 18,
      deck: [['e_cultist', 1], ['e_glyph', 2], ['e_stunbolt', 2], ['e_stalker', 2], ['e_warlock', 2], ['e_drain', 2], ['e_ritual', 2]] },
    { id: 'swarm', kind: 'battle', name: 'The swarm', foe: 'Swarm nest', lifePer: 15,
      deck: [['e_brood', 1], ['e_mites', 2], ['e_leaper', 2], ['e_gnasher', 2], ['e_spitter', 2], ['e_frenzy', 1], ['e_spawning', 2]] },
    { id: 'warband', kind: 'elite', name: 'Warband (elite)', foe: 'Warband', lifePer: 17, start: ['e_shieldguard'],
      deck: [['e_veteran', 2], ['e_archer', 2], ['e_drums', 2], ['e_knight', 1], ['e_shieldwall', 1], ['e_warlord', 1], ['e_muster', 2]] },
    { id: 'colossus', kind: 'boss', name: 'Iron Colossus (boss)', foe: 'Iron Colossus', lifePer: 18, boss: true,
      rule: 'At the end of each round, the enemy unit with the highest Atk gets +1 Atk and +1 Def this battle (←). Phase: when enemy life first drops to half or below, 3 Rampage cards are shuffled into the boss deck.',
      deck: [['e_golem', 3], ['e_drones', 2], ['e_hammer', 2], ['e_quake', 2], ['e_enforcer', 2], ['e_overload', 1], ['e_grunt', 2], ['e_stoke', 3]] },
  ];

  const CARDS = {};
  for (const d of [...PLAYER, ...TOKENS, ...RULERS, ...ENEMY]) { d.kw = d.kw || []; CARDS[d.id] = d; }
  for (const d of ENEMY) d.enemy = true;
  const FACTIONS = {
    D: { name: 'Drakengarde', blurb: 'The Crown\'s Royal Guard hold the line while the dragon-blooded Transform into dragons. Sanctioned decrees.' },
    A: { name: 'Archaviosa', blurb: 'Barbitos mages chain spells to power their units; Chitterfolk magic knights hit hard but Wither without barriers.' },
    I: { name: 'Idavale', blurb: 'Small, brave beastfolk who go wide and fight best side by side: Company and Underdog.' },
    L: { name: 'Lómen', blurb: 'Oracles cancel the enemy\'s intents while the forest Grows and traps the enemy\'s spaces.' },
    W: { name: 'The West Reaches', blurb: 'Witches, liches and monsters. Death is a resource: Undying, raising the dead, sacrifice and Forbidden magic.' },
  };
  const PLACE = {
    oppHighAtk: 'Enters opposite the unit with the highest Atk in your lanes.',
    oppLowDef: 'Enters opposite the unit with the lowest remaining Def in your lanes.',
    oppGap: 'Enters opposite an empty ally space.',
    random: 'Enters a random empty space (rolled when revealed).',
    edge: 'Enters the empty space furthest along its tie arrow.',
    allyHighAtk: '',
  };
  Object.assign(globalThis, { CARDS, RULERS, ENCOUNTERS, FACTIONS, PLACE, STARTERS, PLAYER_CARDS: PLAYER });
})();
