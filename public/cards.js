// Demo card data. Throwaway: every name, number and card here is a placeholder for playtesting.
'use strict';
(function () {
  const L = (G, x) => (G.c[x.src] && G.c[x.src].zone === 'board' ? G.c[x.src].lane : x.data && x.data.lane);

  const PLAYER = [
    // ---------- Wardens: holding the line (Guard, Retaliate, Shielded, enchants) ----------
    { id: 'shieldbearer', fac: 'W', rar: 'C', name: 'Shieldbearer', type: 'unit', cost: 1, atk: 1, def: 3, kw: ['Guard'] },
    { id: 'sentry', fac: 'W', rar: 'C', name: 'Sentry', type: 'unit', cost: 1, atk: 1, def: 2,
      onPlay: { text: 'On play: friendly units in adjacent lanes get Shielded 2.', fn(G, x) { for (const l of E.adj(G, L(G, x))) if (G.ally[l]) E.status(G, G.ally[l], 'shield', 2); } } },
    { id: 'spearman', fac: 'W', rar: 'C', name: 'Spearman', type: 'unit', cost: 2, atk: 2, def: 3, kw: ['Retaliate'] },
    { id: 'medic', fac: 'W', rar: 'C', name: 'Field Medic', type: 'unit', cost: 2, atk: 1, def: 3,
      act: { cost: 1, tgt: 'friendlyUnit', text: '1 mana: remove up to 2 damage from target friendly unit.', fn(G, x) { E.heal(G, x.tgt.uid, 2); } } },
    { id: 'bastion', fac: 'W', rar: 'C', name: 'Bastion', type: 'unit', cost: 2, atk: 0, def: 6, kw: ['Guard', 'Immobile', 'CantAttack'] },
    { id: 'captain', fac: 'W', rar: 'C', name: 'Captain', type: 'unit', cost: 3, atk: 3, def: 4,
      aura: { text: 'Friendly units in adjacent lanes get +1 Atk.', fn(G, src, uid) { const s = G.c[src], u = G.c[uid]; if (u.side === 'a' && s.side === 'a' && Math.abs(u.lane - s.lane) === 1) return { atk: 1, label: '+1 Atk' }; } } },
    { id: 'pikewall', fac: 'W', rar: 'C', name: 'Pikewall', type: 'unit', cost: 4, atk: 3, def: 6, kw: ['Guard', 'Retaliate'] },
    { id: 'watchtower', fac: 'W', rar: 'C', name: 'Watchtower', type: 'enchant', cost: 1, space: 'ally',
      spaceAura: { text: 'The unit in this space gets +1 Atk and +1 Def.', fn() { return { atk: 1, def: 1, label: '+1 Atk, +1 Def' }; } } },
    { id: 'mend', fac: 'W', rar: 'C', name: 'Mend', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Remove all damage from target friendly unit. It gets Shielded 1.', fn(G, x) { E.heal(G, x.tgt.uid, 99); E.status(G, x.tgt.uid, 'shield', 1); },
      burn: { text: 'Burn: your life gains 2.', fn(G) { E.gainLife(G, 2); } } },
    { id: 'holdline', fac: 'W', rar: 'C', name: 'Hold the Line', type: 'spell', cost: 2,
      text: 'Each friendly unit gets Shielded 2.', fn(G) { for (const u of E.units(G, 'a')) E.status(G, u, 'shield', 2); } },

    // ---------- Raiders: getting through (Sneak, Overrun, Charge, Swift, Breach) ----------
    { id: 'cutpurse', fac: 'R', rar: 'C', name: 'Cutpurse', type: 'unit', cost: 1, atk: 1, def: 2, kw: ['Sneak'],
      breach: { text: 'Breach: you get 1 mana.', fn(G, x) { E.gainMana(G, x.who, 1); } } },
    { id: 'outrider', fac: 'R', rar: 'C', name: 'Outrider', type: 'unit', cost: 1, atk: 2, def: 1, kw: ['Charge'] },
    { id: 'skirmisher', fac: 'R', rar: 'C', name: 'Skirmisher', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Swift'] },
    { id: 'berserker', fac: 'R', rar: 'C', name: 'Berserker', type: 'unit', cost: 2, atk: 3, def: 2, kw: ['Overrun'] },
    { id: 'scout', fac: 'R', rar: 'C', name: 'Scout', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Teleport'] },
    { id: 'raidcaptain', fac: 'R', rar: 'C', name: 'Raid Captain', type: 'unit', cost: 3, atk: 3, def: 3,
      onAttack: { text: 'Attack: friendly units in adjacent lanes get Empowered 1.', fn(G, x) { for (const l of E.adj(G, L(G, x))) if (G.ally[l]) E.status(G, G.ally[l], 'emp', 1); } } },
    { id: 'marked', fac: 'R', rar: 'C', name: 'Marked for Death', type: 'spell', cost: 1, tgt: 'enemyUnit',
      text: 'Target enemy unit gets Exposed 2.', fn(G, x) { E.status(G, x.tgt.uid, 'exp', 2); },
      burn: { text: 'Burn: draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    { id: 'ambush', fac: 'R', rar: 'C', name: 'Ambush', type: 'spell', cost: 2, tgt: 'enemyUnit',
      text: 'Deal 3 damage to target enemy unit.', fn(G, x) { E.dmgUnit(G, x.tgt.uid, 3, x.src); } },
    { id: 'warcry', fac: 'R', rar: 'C', name: 'War Cry', type: 'spell', cost: 2,
      text: 'Friendly units get Empowered 1. Draw a card.', fn(G, x) { for (const u of E.units(G, 'a')) E.status(G, u, 'emp', 1); E.draw(G, x.who, 1); } },
    { id: 'smoketrap', fac: 'R', rar: 'C', name: 'Smoke Trap', type: 'enchant', cost: 1, space: 'enemy', tax: 1,
      text: 'Goes on an enemy space in your lanes. Enchants played on this space cost 1 more.',
      onEnter: { text: 'When an enemy unit enters this space, it\'s Stunned. Then this goes to the Graveyard.', fn(G, x) { const u = G.c[x.data.uid]; if (u && u.zone === 'board' && u.side === 'e' && u.lane === G.c[x.src].lane && G.c[x.src].zone === 'ench') { E.status(G, x.data.uid, 'stun'); E.toGrave(G, x.src); } } } },

    // ---------- Uncommons and rares: found in packs and Events ----------
    { id: 'towershield', fac: 'W', rar: 'U', name: 'Tower Shield', type: 'spell', cost: 2, tgt: 'friendlyUnit',
      text: 'Target friendly unit gets +0/+3 this battle, and Guard this round.', fn(G, x) { E.mod(G, x.tgt.uid, { def: 3, until: 'battle', label: '+3 Def' }, 'Tower Shield'); E.mod(G, x.tgt.uid, { kw: ['Guard'], until: 'round', label: 'Guard' }, 'Tower Shield'); } },
    { id: 'sanctuary', fac: 'W', rar: 'U', name: 'Sanctuary', type: 'enchant', cost: 2, space: 'ally',
      endRound: { text: 'At the end of the round, remove all damage from the unit in this space.', fn(G, x) { const e = G.c[x.src]; if (e.zone === 'ench' && G.ally[e.lane]) E.heal(G, G.ally[e.lane], 99); } } },
    { id: 'vanguard', fac: 'W', rar: 'U', name: 'Vanguard', type: 'unit', cost: 2, atk: 2, def: 3, kw: ['Guard', 'Charge'] },
    { id: 'titan', fac: 'W', rar: 'R', name: 'Bulwark Titan', type: 'unit', cost: 5, atk: 4, def: 8, kw: ['Guard', 'Retaliate', 'Immobile'] },
    { id: 'laststand', fac: 'W', rar: 'R', name: 'Last Stand', type: 'spell', cost: 3,
      text: 'This round, damage dealt to your life is reduced by 2.', fn(G) { E.gaura(G, { kind: 'lifeReduce', n: 2, until: 'round', label: 'Damage to your life −2', src: 'Last Stand' }); } },
    { id: 'feint', fac: 'R', rar: 'U', name: 'Feint', type: 'spell', cost: 1, tgt: 'friendlyUnit',
      text: 'Target friendly unit can Mobilise one extra time this round. It gets Empowered 1.', fn(G, x) { G.c[x.tgt.uid].extraMob = (G.c[x.tgt.uid].extraMob || 0) + 1; E.status(G, x.tgt.uid, 'emp', 1); } },
    { id: 'bladedancer', fac: 'R', rar: 'U', name: 'Blade Dancer', type: 'unit', cost: 3, atk: 2, def: 3, kw: ['Swift', 'Nimble'] },
    { id: 'plunder', fac: 'R', rar: 'U', name: 'Plunder', type: 'spell', cost: 2,
      text: 'Deal 2 damage to the foe facing you (enemy life).', fn(G, x) { E.dmgLife(G, 'e', 2, x.src); } },
    { id: 'reaver', fac: 'R', rar: 'R', name: 'Reaver', type: 'unit', cost: 4, atk: 4, def: 3, kw: ['Overrun', 'Charge'],
      breach: { text: 'Breach: draw a card.', fn(G, x) { E.draw(G, x.who, 1); } } },
    { id: 'ghostblade', fac: 'R', rar: 'R', name: 'Ghost Blade', type: 'unit', cost: 3, atk: 3, def: 2, kw: ['Sneak', 'Lurk'] },
    { id: 'merc', fac: 'N', rar: 'U', name: 'Wandering Merc', type: 'unit', cost: 2, atk: 2, def: 2, kw: ['Mobile 2'] },
    { id: 'draught', fac: 'N', rar: 'U', name: 'Healing Draught', type: 'spell', cost: 1, noBurn: true,
      text: 'Your life gains 3.', fn(G) { E.gainLife(G, 3); } },
    { id: 'oldmap', fac: 'N', rar: 'U', name: 'Old Map', type: 'spell', cost: 1,
      text: 'Draw a card.', fn(G, x) { E.draw(G, x.who, 1); },
      burnInstead: { text: 'Burn instead: draw 2 cards.', fn(G, x) { E.draw(G, x.who, 2); } } },
    { id: 'golem', fac: 'N', rar: 'R', name: 'Clockwork Golem', type: 'unit', cost: 3, atk: 4, def: 5,
      upkeep: { cost: 1, text: 'At the start of each round, pay 1 mana. Fail: destroy this.' } },

    // ---------- Signature cards (played from the Ruler Zone once per battle) ----------
    { id: 'rampart', fac: 'W', rar: 'S', name: 'Rampart', type: 'spell', cost: 0, kw: ['Ethereal'], tgt: 'mySpace', tie: '→',
      text: 'Summon a 1/4 Sentinel with Guard into target empty space in your lanes.', fn(G, x) { E.summon(G, 'a', x.who, 'sentinel', x.tgt.lane, '→'); } },
    { id: 'renewal', fac: 'W', rar: 'S', name: 'Renewal', type: 'spell', cost: 2, kw: ['Ethereal'],
      text: 'Remove all damage from friendly units. Your life gains 4.', fn(G) { for (const u of E.units(G, 'a')) E.heal(G, u, 99); E.gainLife(G, 4); } },
    { id: 'blitz', fac: 'R', rar: 'S', name: 'Blitz', type: 'spell', cost: 0, kw: ['Ethereal'],
      text: 'This round, your units can Mobilise one extra time.', fn(G, x) { E.gaura(G, { kind: 'extraMob', who: x.who, until: 'round', label: 'Mobilise one extra time', src: 'Blitz' }); } },
    { id: 'shadeswarm', fac: 'R', rar: 'S', name: 'Shade Swarm', type: 'spell', cost: 2, kw: ['Ethereal'], tgt: 'mySpace', tie: '→',
      text: 'Summon a 1/1 Shade with Sneak and Charge into target empty space in your lanes, and another into the nearest empty space in your lanes (→).',
      fn(G, x) { E.summon(G, 'a', x.who, 'shade', x.tgt.lane, '→'); E.summon(G, 'a', x.who, 'shade', x.tgt.lane, '→'); } },
  ];

  const TOKENS = [
    { id: 'sentinel', name: 'Sentinel', type: 'unit', token: true, atk: 1, def: 4, kw: ['Guard'] },
    { id: 'shade', name: 'Shade', type: 'unit', token: true, atk: 1, def: 1, kw: ['Sneak', 'Charge'] },
    { id: 'mite', name: 'Mite', type: 'unit', token: true, atk: 1, def: 1, kw: [], tie: '←', enemy: true },
    { id: 'drone', name: 'Drone', type: 'unit', token: true, atk: 1, def: 2, kw: ['Lurk'], tie: '→', enemy: true },
  ];

  const RULERS = [
    { id: 'steward', fac: 'W', type: 'ruler', name: 'The Steward', sig: 'rampart',
      passive: 'Your units with Guard get +1 Def.',
      aura(G, pi, uid) { const u = G.c[uid]; if (u.side === 'a' && E.ctl(G, uid) === pi && E.baseKw(G, uid).includes('Guard')) return { def: 1, label: '+1 Def' }; } },
    { id: 'matron', fac: 'W', type: 'ruler', name: 'The Matron', sig: 'renewal',
      passive: 'At the end of each round, your life gains 1.',
      endRound: { text: 'At the end of each round, your life gains 1.', fn(G) { E.gainLife(G, 1); } } },
    { id: 'raidlord', fac: 'R', type: 'ruler', name: 'The Raid-Lord', sig: 'blitz',
      passive: 'Your units with Sneak get +1 Atk.',
      aura(G, pi, uid) { const u = G.c[uid]; if (u.side === 'a' && E.ctl(G, uid) === pi && E.baseKw(G, uid).includes('Sneak')) return { atk: 1, label: '+1 Atk' }; } },
    { id: 'shadow', fac: 'R', type: 'ruler', name: 'The Shadow', sig: 'shadeswarm',
      passive: 'The first unit you play each round costs 1 less.',
      costMod(G, pi, uid) { const d = CARDS[G.c[uid].id]; return d.type === 'unit' && G.players[pi].unitsRound === 0 ? -1 : 0; } },
  ];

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
  const FACTIONS = { W: { name: 'Wardens', blurb: 'Holds the line: Guard, Retaliate, shields and enchants.' }, R: { name: 'Raiders', blurb: 'Gets through: Sneak, Overrun, Charge, Swift and Breach.' }, N: { name: 'Neutral' } };
  const PLACE = {
    oppHighAtk: 'Enters opposite the unit with the highest Atk in your lanes.',
    oppLowDef: 'Enters opposite the unit with the lowest remaining Def in your lanes.',
    oppGap: 'Enters opposite an empty ally space.',
    random: 'Enters a random empty space (rolled when revealed).',
    edge: 'Enters the empty space furthest along its tie arrow.',
    allyHighAtk: '',
  };
  Object.assign(globalThis, { CARDS, RULERS, ENCOUNTERS, FACTIONS, PLACE, PLAYER_CARDS: PLAYER });
})();
