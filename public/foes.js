// The Dragon Tower: the foes of the campaign's lower floors (Ascensions 1 to 6), beyond the five original encounters in cards.js.
// Each encounter has its own trick. cards.js adds these cards, tokens and encounters to the game, and campaign.js
// places every encounter on the tower's floors.
'use strict';
(function () {
  // ---------- helpers (E and CARDS are looked up when a card resolves) ----------
  const lanes = (G, x) => E.lanesOf(G, x.for);
  const allies = (G, x) => lanes(G, x).map(l => G.ally[l]).filter(Boolean);
  const foesIn = (G, x) => lanes(G, x).map(l => G.enemy[l]).filter(Boolean);
  const isT = (G, u, t) => ((CARDS[G.c[u].id].tribe || '') + ' ').includes(t + ' ');
  const hitP = (G, x, n) => E.dmgLife(G, 'a', n, x.src);
  const sum = (G, x, id, tie, lane) => E.summon(G, 'e', x.who, id, lane == null ? null : lane, tie || '←', x.for);
  const emp = (G, x, n, t) => { for (const u of foesIn(G, x)) if (!t || isT(G, u, t)) E.status(G, u, 'emp', n); };
  const pump = (G, u, a, d, src, until = 'battle') => E.mod(G, u, { atk: a, def: d, until, label: `${a ? (a > 0 ? '+' : '') + a + ' Atk' : ''}${a && d ? ', ' : ''}${d ? (d > 0 ? '+' : '') + d + ' Def' : ''}` }, src);
  const beside = (G, u) => E.adj(G, G.c[u].lane).map(l => G.enemy[l]).filter(Boolean);
  const oppOf = (G, u) => { const c = G.c[u]; return c && c.zone === 'board' ? G.ally[c.lane] : null; };
  const pickBy = (G, us, val, pi) => { if (!us.length) return null; const m = Math.max(...us.map(val)); return us.filter(u => val(u) === m).sort((a, b) => E.lpos(G, pi, G.c[a].lane) - E.lpos(G, pi, G.c[b].lane))[0]; };
  const highAtk = (G, x) => pickBy(G, allies(G, x), u => E.stats(G, u).atk, x.for);
  // A trap card the enemy lays down from a spell: a fresh copy goes onto an empty friendly space in the player's lanes.
  const layTrap = (G, x, id) => {
    const free = lanes(G, x).filter(l => !G.ally[l] && !G.aen[l]); if (!free.length) return;
    const l = free.sort((a, b) => E.lpos(G, x.for, a) - E.lpos(G, x.for, b))[0];
    const u = E.mk(G, id, x.who); G.c[u].token = true; E.attach(G, u, 'a', l); E.log(G, `${CARDS[id].name} is laid on the ally space of ${E.ln(l)}.`, 'bad');
  };
  // A trap's own text when a friendly unit walks into it; it's spent afterwards.
  const spring = (G, x, fn) => {
    const u = x.data && x.data.uid, me = G.c[x.src]; if (!u || !me || me.zone !== 'ench' || G.c[u].side !== 'a') return;
    fn(u); G.aen[me.lane] = null; me.zone = 'gone'; E.log(G, `${CARDS[me.id].name} is sprung and spent.`, 'good');
  };
  // A unit's pack bonus: +1 Atk while another unit of its tribe stands beside it.
  const pack = (t, n = 1) => ({ text: `Pack: +${n} Atk while another ${t} stands beside it.`, fn(G, p, u) { return u === p && beside(G, u).some(v => isT(G, v, t)) ? { atk: n, label: `Pack +${n} Atk` } : null; } });

  const C = [
    // ---------- Rat pack ----------
    { id: 'e_rat', name: 'Giant Rat', tribe: 'Rat', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 2, place: 'oppGap' },
    { id: 'e_plaguerat', name: 'Plague Rat', tribe: 'Rat', type: 'unit', speed: 'slow', tie: '→', atk: 1, def: 1, place: 'oppLowDef',
      onDeath: { text: 'Last Words: summon a 1/1 Ratling into its space.', fn(G, x) { sum(G, x, 'e_ratling', '→', x.data.lane); } } },
    { id: 'e_scurry', name: 'Scurry', type: 'spell', speed: 'fast', tie: '←', text: 'Each Rat in front of the player you face gets Empowered 1.', fn(G, x) { emp(G, x, 1, 'Rat'); } },
    { id: 'e_gnaw', name: 'Gnaw', type: 'spell', speed: 'slow', tie: '←', text: 'Deal 1 damage to each friendly unit in the lanes of the player you face that has an enemy unit opposite it.',
      fn(G, x) { for (const l of lanes(G, x)) if (G.ally[l] && G.enemy[l]) E.dmgUnit(G, G.ally[l], 1, x.src); } },
    { id: 'e_nest', name: 'Rat Nest', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: 'Summon a 1/1 Ratling into the leftmost empty space in front of the player you face (←).', fn(G, x) { sum(G, x, 'e_ratling', '←'); } },
    // Rat King (elite)
    { id: 'e_ratking', name: 'Rat King', tribe: 'Rat', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 4, place: 'oppHighAtk',
      aura: { text: 'Each other Rat in front of the player it faces gets +1 Atk.', fn(G, p, u) { const s = G.c[p], c = G.c[u]; return u !== p && c.side === 'e' && isT(G, u, 'Rat') && E.lanesOf(G, s.for).includes(c.lane) ? { atk: 1, label: '+1 Atk' } : null; } },
      endRound: { text: 'At the end of the round, summon a 1/1 Ratling in front of the player it faces (→).', fn(G, x) { sum(G, x, 'e_ratling', '→'); } } },
    { id: 'e_tithe', name: 'Rat Tithe', type: 'spell', speed: 'slow', tie: '←', text: 'Deal 1 damage to the player you face for each Rat in front of them (at most 3).', fn(G, x) { hitP(G, x, Math.min(3, foesIn(G, x).filter(u => isT(G, u, 'Rat')).length)); } },

    // ---------- Slime puddles ----------
    { id: 'e_slime', name: 'Green Slime', tribe: 'Slime', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 3, place: 'random',
      onDeath: { text: 'Last Words: it splits into two 1/1 Slimelings, as near its space as they fit.', fn(G, x) { sum(G, x, 'e_slimeling', '←', x.data.lane); sum(G, x, 'e_slimeling', '→', x.data.lane); } } },
    { id: 'e_acidslime', name: 'Acid Slime', tribe: 'Slime', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 2, place: 'oppHighAtk',
      onDeath: { text: 'Last Words: deal 1 damage to the friendly unit opposite it.', fn(G, x) { const t = G.ally[x.data.lane]; if (t) E.dmgUnit(G, t, 1, x.src); } } },
    { id: 'e_slimetrail', name: 'Slime Trail', type: 'enchant', speed: 'slow', tie: '←', place: 'allyHighAtk',
      text: 'Goes on the ally space of the unit with the highest Atk in the lanes of the player you face.',
      spaceAura: { text: 'The unit in this space is stuck: it can\'t move by itself (Immobile).', fn() { return { kw: ['Immobile'], label: 'Stuck in slime: Immobile' }; } } },
    { id: 'e_merge', name: 'Merge', type: 'spell', speed: 'slow', tie: '←', text: 'If two or more Slimelings stand in front of the player you face, two of them merge into a Green Slime.',
      fn(G, x) { const s = foesIn(G, x).filter(u => G.c[u].id === 'e_slimeling'); if (s.length < 2) return; const l = G.c[s[0]].lane; E.destroy(G, s[0], '(merged)'); E.destroy(G, s[1], '(merged)'); const u = E.summon(G, 'e', x.who, 'e_slime', l, '←', x.for); if (u) G.c[u].token = true; } },
    { id: 'e_bubble', name: 'Bubbling Pool', type: 'spell', speed: 'slow', tie: '→', kw: ['Escalate'], text: 'Summon a 1/1 Slimeling into the rightmost empty space in front of the player you face (→).', fn(G, x) { sum(G, x, 'e_slimeling', '→'); } },
    // Mother Ooze (boss)
    { id: 'e_engulf', name: 'Engulf', type: 'spell', speed: 'slow', tie: '←', pick: 'lowDef', text: 'Deal 3 damage to the unit with the lowest remaining Def in the lanes of the player you face. If there\'s none, deal 2 damage to that player.',
      fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.dmgUnit(G, x.tgt.uid, 3, x.src); else hitP(G, x, 2); } },
    { id: 'e_greatsplit', name: 'Great Split', type: 'spell', speed: 'fast', tie: '←', text: 'Summon two Green Slimes in front of the player you face (←).', fn(G, x) { for (let k = 0; k < 2; k++) { const u = sum(G, x, 'e_slime', '←'); if (u) G.c[u].token = true; } } },
    { id: 'e_bigslime', name: 'Ooze Spawn', tribe: 'Slime', type: 'unit', tc: 2, speed: 'slow', tie: '→', atk: 2, def: 5, place: 'oppHighAtk',
      onDeath: { text: 'Last Words: it splits into two Green Slimes, as near its space as they fit.', fn(G, x) { for (const t of ['←', '→']) { const u = sum(G, x, 'e_slime', t, x.data.lane); if (u) G.c[u].token = true; } } } },

    // ---------- Creeping thorns ----------
    { id: 'e_thornbush', name: 'Thornbush', tribe: 'Plant', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 3, kw: ['Immobile', 'Retaliate'], place: 'oppHighAtk' },
    { id: 'e_strangler', name: 'Strangler Vine', tribe: 'Plant', type: 'unit', speed: 'slow', tie: '→', atk: 1, def: 2, kw: ['Immobile', 'Grow'], place: 'oppGap' },
    { id: 'e_snapjaw', name: 'Snapjaw Flower', tribe: 'Plant', type: 'unit', speed: 'slow', tie: '←', atk: 3, def: 1, kw: ['Immobile'], place: 'oppLowDef' },
    { id: 'e_lash', name: 'Bramble Lash', type: 'spell', speed: 'fast', tie: '→', pick: 'lowDef', text: 'Deal 1 damage to the unit with the lowest remaining Def in the lanes of the player you face. If there\'s none, deal 1 damage to that player.',
      fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.dmgUnit(G, x.tgt.uid, 1, x.src); else hitP(G, x, 1); } },
    { id: 'e_seeds', name: 'Seed Pods', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: 'Summon a 0/2 Sapling with Grow into the leftmost empty space in front of the player you face (←).', fn(G, x) { sum(G, x, 'e_sapling', '←'); } },
    // Thornmother (elite)
    { id: 'e_thornmother', name: 'Thornmother', tribe: 'Plant', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 5, kw: ['Immobile'], place: 'oppHighAtk',
      endRound: { text: 'At the end of the round, a Sapling sprouts in front of the player it faces (←).', fn(G, x) { sum(G, x, 'e_sapling', '←'); } } },
    { id: 'e_entangle', name: 'Entangle', type: 'spell', speed: 'fast', tie: '←', pick: 'highAtk', text: 'Stun the unit with the highest Atk in the lanes of the player you face.', fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.status(G, x.tgt.uid, 'stun'); } },

    // ---------- Toadstool ring ----------
    { id: 'e_puffball', name: 'Puffball', tribe: 'Fungus', type: 'unit', speed: 'slow', tie: '←', atk: 0, def: 2, kw: ['CantAttack'], place: 'oppHighAtk',
      onDeath: { text: 'Last Words: it bursts, dealing 1 damage to the friendly unit opposite it and to the units beside that one.', fn(G, x) { for (const l of [x.data.lane, ...E.adj(G, x.data.lane)]) if (G.ally[l]) E.dmgUnit(G, G.ally[l], 1, x.src); } } },
    { id: 'e_shroom', name: 'Shroomling', tribe: 'Fungus', type: 'unit', speed: 'slow', tie: '→', atk: 1, def: 2, place: 'oppGap' },
    { id: 'e_sporetoad', name: 'Spore Toad', tribe: 'Fungus', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 3, kw: ['Lurk'], place: 'edge' },
    { id: 'e_spores', name: 'Spore Cloud', type: 'spell', speed: 'fast', tie: '←', text: 'Each friendly unit in the lanes of the player you face gets Weakened 1 (−1 Atk this round).', fn(G, x) { for (const u of allies(G, x)) E.status(G, u, 'weak', 1); } },
    { id: 'e_mycelium', name: 'Mycelium', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: 'Each enemy unit in front of the player you face gets +0/+1 this battle.', fn(G, x) { for (const u of foesIn(G, x)) pump(G, u, 0, 1, 'Mycelium'); } },

    // ---------- Cellar bats ----------
    { id: 'e_bat', name: 'Cave Bat', tribe: 'Bat', type: 'unit', speed: 'fast', tie: '→', atk: 1, def: 1, kw: ['Swift', 'Sneak', 'Charge'], place: 'random' },
    { id: 'e_vampbat', name: 'Vampire Bat', tribe: 'Bat', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 2, kw: ['Sneak'], place: 'oppGap',
      endRound: { text: 'At the end of the round, the enemy gains 1 life.', fn(G) { E.gainELife(G, 1); } } },
    { id: 'e_screech', name: 'Screech', type: 'spell', speed: 'fast', tie: '→', pick: 'highAtk', text: 'Stun the unit with the highest Atk in the lanes of the player you face.', fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.status(G, x.tgt.uid, 'stun'); } },
    { id: 'e_swoop', name: 'Swoop', type: 'spell', speed: 'fast', tie: '←', text: 'Each Bat in front of the player you face gets Empowered 1.', fn(G, x) { emp(G, x, 1, 'Bat'); } },
    { id: 'e_roost', name: 'Roost', type: 'spell', speed: 'slow', tie: '→', kw: ['Escalate'], text: 'Summon a 1/1 Cave Bat into the rightmost empty space in front of the player you face (→).', fn(G, x) { sum(G, x, 'e_battoken', '→'); } },

    // ---------- Goblin trappers ----------
    { id: 'e_netter', name: 'Goblin Netter', tribe: 'Goblin', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 3, place: 'oppHighAtk',
      onPlay: { text: 'When it enters, Stun the friendly unit opposite it.', fn(G, x) { const t = oppOf(G, x.src); if (t) E.status(G, t, 'stun'); } } },
    { id: 'e_trapper', name: 'Goblin Trapper', tribe: 'Goblin', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 2, kw: ['Sneak'], place: 'oppGap' },
    { id: 'e_snare', name: 'Snare', type: 'enchant', speed: 'slow', tie: '←', place: 'allyGap',
      text: 'Goes on the leftmost empty ally space in the lanes of the player you face (←).',
      onEnter: { text: 'When a friendly unit enters this space, deal 2 damage to it and Stun it. Then the Snare is spent.', fn(G, x) { spring(G, x, u => { E.dmgUnit(G, u, 2, x.src); E.status(G, u, 'stun'); }); } } },
    { id: 'e_traps', name: 'Lay Traps', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: 'Put a Snare on the leftmost empty ally space in the lanes of the player you face (←).', fn(G, x) { layTrap(G, x, 'e_snare'); } },
    { id: 'e_tripwire', name: 'Tripwire', type: 'spell', speed: 'fast', tie: '←', text: 'Deal 1 damage to each friendly unit in the lanes of the player you face that has no enemy unit opposite it.',
      fn(G, x) { for (const l of lanes(G, x)) if (G.ally[l] && !G.enemy[l]) E.dmgUnit(G, G.ally[l], 1, x.src); } },
    // Goblin King (boss)
    { id: 'e_rabble', name: 'Goblin Rabble', tribe: 'Goblin', type: 'unit', speed: 'slow', tie: '→', atk: 1, def: 1, place: 'oppGap' },
    { id: 'e_kingsguard', name: 'King\'s Guard', tribe: 'Goblin', type: 'unit', tc: 2, speed: 'slow', tie: '←', atk: 3, def: 5, kw: ['Guard'], place: 'oppHighAtk' },
    { id: 'e_tribute', name: 'Tribute!', type: 'spell', speed: 'slow', tie: '←', text: 'Deal 1 damage to the player you face for each Goblin in front of them (at most 4). The enemy gains that much life.',
      fn(G, x) { const n = Math.min(4, foesIn(G, x).filter(u => isT(G, u, 'Goblin')).length); hitP(G, x, n); E.gainELife(G, n); } },
    { id: 'e_crownfury', name: 'Crown\'s Fury', type: 'spell', speed: 'fast', tie: '←', text: 'Enemy units in front of the player you face get Empowered 2.', fn(G, x) { emp(G, x, 2); } },

    // ---------- Goblin wolf riders (elite) ----------
    { id: 'e_rider', name: 'Wolf Rider', tribe: 'Goblin Wolf', type: 'unit', tc: 2, speed: 'fast', tie: '→', atk: 3, def: 3, kw: ['Charge', 'Swift'], place: 'oppGap' },
    { id: 'e_riderchief', name: 'Rider Chief', tribe: 'Goblin Wolf', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 5, kw: ['Overrun'], place: 'oppHighAtk',
      slay: { text: 'Slay: the enemy gains 2 life.', fn(G) { E.gainELife(G, 2); } } },
    { id: 'e_charge', name: 'Riders\' Charge', type: 'spell', speed: 'fast', tie: '←', text: 'Each Wolf in front of the player you face gets Empowered 2.', fn(G, x) { emp(G, x, 2, 'Wolf'); } },

    // ---------- Wolf pack ----------
    { id: 'e_wolf', name: 'Grey Wolf', tribe: 'Wolf', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 2, place: 'oppGap', aura: pack('Wolf') },
    { id: 'e_direwolf', name: 'Dire Wolf', tribe: 'Wolf', type: 'unit', tc: 2, speed: 'slow', tie: '→', atk: 3, def: 4, kw: ['Overrun'], place: 'oppLowDef', aura: pack('Wolf') },
    { id: 'e_lurker', name: 'Stalking Wolf', tribe: 'Wolf', type: 'unit', speed: 'fast', tie: '→', atk: 2, def: 1, kw: ['Charge', 'Sneak'], place: 'random', ai: 'hunter', aiText: 'Attacks only units. If it threatens none, it moves toward the nearest one.' },
    { id: 'e_howl', name: 'Howl', type: 'spell', speed: 'fast', tie: '←', text: 'Each Wolf in front of the player you face gets Empowered 1.', fn(G, x) { emp(G, x, 1, 'Wolf'); } },
    { id: 'e_callpack', name: 'Call of the Pack', type: 'spell', speed: 'slow', tie: '→', kw: ['Escalate'], text: 'Summon a 1/1 Wolf Pup into the rightmost empty space in front of the player you face (→).', fn(G, x) { sum(G, x, 'e_pup', '→'); } },
    // Pack alpha (elite)
    { id: 'e_alpha', name: 'Pack Alpha', tribe: 'Wolf', type: 'unit', speed: 'slow', tie: '←', atk: 3, def: 5, place: 'oppHighAtk',
      aura: { text: 'Each other Wolf in front of the player it faces gets +1 Atk.', fn(G, p, u) { const s = G.c[p], c = G.c[u]; return u !== p && c.side === 'e' && isT(G, u, 'Wolf') && E.lanesOf(G, s.for).includes(c.lane) ? { atk: 1, label: '+1 Atk' } : null; } } },

    // ---------- Highway bandits ----------
    { id: 'e_cutpurse', name: 'Cutpurse', tribe: 'Bandit', type: 'unit', speed: 'slow', tie: '→', atk: 1, def: 2, kw: ['Sneak'], place: 'oppGap',
      onPlay: { text: 'When it enters, the player it faces has 1 less mana next round (Overload 1).', fn(G, x) { const P = G.players[x.for]; if (P) { P.overload += 1; E.log(G, `${P.name}'s purse is cut: 1 less mana next round.`, 'bad'); } } } },
    { id: 'e_thug', name: 'Bandit Thug', tribe: 'Bandit', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 4, place: 'oppHighAtk' },
    { id: 'e_highwayman', name: 'Highwayman', tribe: 'Bandit', type: 'unit', speed: 'fast', tie: '→', atk: 3, def: 2, kw: ['Charge'], place: 'oppGap' },
    { id: 'e_toll', name: 'Road Toll', type: 'spell', speed: 'slow', tie: '←', text: 'Deal 1 damage to the player you face for each of their lanes with no friendly unit (at most 3).',
      fn(G, x) { hitP(G, x, Math.min(3, lanes(G, x).filter(l => !E.visA(G, l)).length)); } },
    { id: 'e_ambushers', name: 'Ambush on the Road', type: 'spell', speed: 'fast', tie: '→', text: 'Summon a 2/1 Footpad with Charge into the rightmost empty space in front of the player you face (→).', fn(G, x) { sum(G, x, 'e_footpad', '→'); } },
    { id: 'e_loot', name: 'Divide the Loot', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: 'The enemy gains 3 life.', fn(G) { E.gainELife(G, 3); } },
    // Bandit captain (elite)
    { id: 'e_bcaptain', name: 'Bandit Captain', tribe: 'Bandit', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 5, place: 'oppHighAtk',
      endRound: { text: 'At the end of the round, the enemy gains 1 life for each Bandit in front of the player it faces.', fn(G, x) { E.gainELife(G, foesIn(G, x).filter(u => isT(G, u, 'Bandit')).length); } } },

    // ---------- Kobold diggers ----------
    { id: 'e_digger', name: 'Kobold Digger', tribe: 'Kobold', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 2, place: 'oppGap',
      onDeath: { text: 'Last Words: put a Kobold Mine on the ally space opposite, if it\'s empty.', fn(G, x) { const l = x.data.lane; if (G.ally[l] || G.aen[l]) return; const u = E.mk(G, 'e_mine', x.who); G.c[u].token = true; E.attach(G, u, 'a', l); } } },
    { id: 'e_sapper', name: 'Kobold Sapper', tribe: 'Kobold', type: 'unit', speed: 'fast', tie: '→', atk: 2, def: 1, kw: ['Charge'], place: 'oppHighAtk',
      onDeath: { text: 'Last Words: deal 2 damage to the friendly unit opposite it.', fn(G, x) { const t = G.ally[x.data.lane]; if (t) E.dmgUnit(G, t, 2, x.src); } } },
    { id: 'e_kspear', name: 'Kobold Spearman', tribe: 'Kobold', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 4, kw: ['Guard'], place: 'oppHighAtk' },
    { id: 'e_mine', name: 'Kobold Mine', type: 'enchant', speed: 'slow', tie: '→', place: 'allyGap',
      text: 'Goes on the rightmost empty ally space in the lanes of the player you face (→).',
      onEnter: { text: 'When a friendly unit enters this space, deal 3 damage to it. Then the Mine is spent.', fn(G, x) { spring(G, x, u => E.dmgUnit(G, u, 3, x.src)); } } },
    { id: 'e_powder', name: 'Blasting Powder', type: 'spell', speed: 'slow', tie: '←', pick: 'highDef', text: 'Deal 3 damage to the unit with the highest Def in the lanes of the player you face. If there\'s none, deal 3 damage to that player.',
      fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.dmgUnit(G, x.tgt.uid, 3, x.src); else hitP(G, x, 3); } },
    { id: 'e_dig', name: 'Dig Deeper', type: 'spell', speed: 'slow', tie: '→', kw: ['Escalate'], text: 'Put a Kobold Mine on the rightmost empty ally space in the lanes of the player you face (→).',
      fn(G, x) { const free = lanes(G, x).filter(l => !G.ally[l] && !G.aen[l]); if (!free.length) return; const l = free.sort((a, b) => E.lpos(G, x.for, b) - E.lpos(G, x.for, a))[0]; const u = E.mk(G, 'e_mine', x.who); G.c[u].token = true; E.attach(G, u, 'a', l); } },
    // Trapmaster (elite)
    { id: 'e_trapmaster', name: 'Kobold Trapmaster', tribe: 'Kobold', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 5, kw: ['Lurk'], place: 'edge',
      endRound: { text: 'At the end of the round, put a Kobold Mine on the leftmost empty ally space in the lanes of the player it faces (←).', fn(G, x) { layTrap(G, x, 'e_mine'); } } },

    // ---------- Kobold dragon-cult ----------
    { id: 'e_kilnpriest', name: 'Kiln Priest', tribe: 'Kobold', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 3, kw: ['Lurk'], place: 'edge',
      endRound: { text: 'At the end of the round, each other Kobold in front of the player it faces gets +1 Atk this battle.', fn(G, x) { for (const u of foesIn(G, x)) if (u !== x.src && isT(G, u, 'Kobold')) pump(G, u, 1, 0, 'Kiln Priest'); } } },
    { id: 'e_firebreather', name: 'Firebreather', tribe: 'Kobold', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 2, place: 'oppHighAtk',
      onPlay: { text: 'When it enters, deal 1 damage to the friendly unit opposite it and to each unit beside that one.', fn(G, x) { const l = G.c[x.src].lane; for (const k of [l, ...E.adj(G, l)]) if (G.ally[k]) E.dmgUnit(G, G.ally[k], 1, x.src); } } },
    { id: 'e_egg', name: 'Drake Egg', tribe: 'Dragon', type: 'unit', speed: 'slow', tie: '←', atk: 0, def: 4, kw: ['Immobile', 'CantAttack'], place: 'edge',
      endRound: { text: 'At the end of the round after the one it entered, it hatches into a 3/3 Drakeling with Swift.', fn(G, x) { const c = G.c[x.src]; if (c.zone === 'board' && G.round > c.entered) E.transform(G, x.src, 'e_drakeling'); } } },
    { id: 'e_drakeling', name: 'Drakeling', tribe: 'Dragon', type: 'unit', speed: 'slow', tie: '←', atk: 3, def: 3, kw: ['Swift'], place: 'random' },
    { id: 'e_dragonfire', name: 'Dragonfire', type: 'spell', speed: 'slow', tie: '←', pick: 'highAtk', text: 'Deal 3 damage to the unit with the highest Atk in the lanes of the player you face.', fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.dmgUnit(G, x.tgt.uid, 3, x.src); } },
    { id: 'e_scalerite', name: 'Scale Rite', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: 'Each Kobold and Dragon in front of the player you face gets +1 Atk this battle.', fn(G, x) { for (const u of foesIn(G, x)) if (isT(G, u, 'Kobold') || isT(G, u, 'Dragon')) pump(G, u, 1, 0, 'Scale Rite'); } },
    // Drake-tamer (elite)
    { id: 'e_tamer', name: 'Drake-tamer', tribe: 'Kobold', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 4, kw: ['Guard'], place: 'oppHighAtk',
      endRound: { text: 'At the end of the round, each Dragon in front of the player it faces gets +1/+1 this battle.', fn(G, x) { for (const u of foesIn(G, x)) if (isT(G, u, 'Dragon')) pump(G, u, 1, 1, 'Drake-tamer'); } } },
    { id: 'e_tamedrake', name: 'Tamed Drake', tribe: 'Dragon', type: 'unit', tc: 2, speed: 'slow', tie: '→', atk: 4, def: 4, kw: ['Overrun'], place: 'oppLowDef' },

    // ---------- Gnoll hunting party ----------
    { id: 'e_gnoll', name: 'Gnoll Raider', tribe: 'Gnoll', type: 'unit', speed: 'slow', tie: '←', atk: 3, def: 3, place: 'oppLowDef',
      slay: { text: 'Slay: it gets +1/+1 this battle.', fn(G, x) { pump(G, x.src, 1, 1, 'Bloodlust'); } } },
    { id: 'e_hyena', name: 'Hyena', tribe: 'Gnoll Beast', type: 'unit', speed: 'fast', tie: '→', atk: 2, def: 2, kw: ['Charge'], place: 'oppLowDef', aura: pack('Gnoll') },
    { id: 'e_gnollarcher', name: 'Gnoll Archer', tribe: 'Gnoll', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 3, place: 'edge', ai: 'lowestDef', aiText: 'Attacks the target with the lowest remaining Def it can attack.' },
    { id: 'e_carrion', name: 'Carrion Feast', type: 'spell', speed: 'slow', tie: '←', text: 'Deal 1 damage to each damaged friendly unit in the lanes of the player you face. The enemy gains 1 life for each.',
      fn(G, x) { for (const u of allies(G, x)) if (G.c[u].dmg > 0) { E.dmgUnit(G, u, 1, x.src); E.gainELife(G, 1); } } },
    { id: 'e_frenzyg', name: 'Blood Frenzy', type: 'spell', speed: 'fast', tie: '←', text: 'Enemy units in front of the player you face get Empowered 1.', fn(G, x) { emp(G, x, 1); } },
    { id: 'e_hunt', name: 'The Hunt Is On', type: 'spell', speed: 'slow', tie: '→', kw: ['Escalate'], text: 'Summon a 2/2 Hyena into the rightmost empty space in front of the player you face (→).', fn(G, x) { const u = sum(G, x, 'e_hyena', '→'); } },
    // Gnoll packlord (elite)
    { id: 'e_packlord', name: 'Gnoll Packlord', tribe: 'Gnoll', type: 'unit', speed: 'slow', tie: '←', atk: 3, def: 5, kw: ['Overrun'], place: 'oppHighAtk',
      slay: { text: 'Slay: summon a 2/2 Hyena into the nearest empty space in front of the player it faces.', fn(G, x) { sum(G, x, 'e_hyena', '←', G.c[x.src].lane); } } },

    // ---------- Sellsword company ----------
    { id: 'e_sellsword', name: 'Sellsword', tribe: 'Mercenary', type: 'unit', speed: 'slow', tie: '←', atk: 3, def: 3, place: 'oppHighAtk' },
    { id: 'e_pikeman', name: 'Pikeman', tribe: 'Mercenary', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 4, kw: ['Guard', 'Retaliate'], place: 'oppHighAtk' },
    { id: 'e_paymaster', name: 'Paymaster', tribe: 'Mercenary', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 4, kw: ['Lurk'], place: 'edge',
      endRound: { text: 'At the end of the round, each other Mercenary in front of the player it faces gets +1 Def this battle.', fn(G, x) { for (const u of foesIn(G, x)) if (u !== x.src && isT(G, u, 'Mercenary')) pump(G, u, 0, 1, 'Paymaster'); } } },
    { id: 'e_holdline', name: 'Hold the Line', type: 'spell', speed: 'fast', tie: '←', text: 'Each enemy unit in front of the player you face gets Shielded 2.', fn(G, x) { for (const u of foesIn(G, x)) E.status(G, u, 'shield', 2); } },
    { id: 'e_volley', name: 'Volley', type: 'spell', speed: 'fast', tie: '←', text: 'Deal 1 damage to each friendly unit in the lanes of the player you face.', fn(G, x) { for (const u of allies(G, x)) E.dmgUnit(G, u, 1, x.src); } },
    { id: 'e_bloodmoney', name: 'Blood Money', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: 'The enemy gains 2 life, and each Mercenary in front of the player you face gets +1 Atk this battle.',
      fn(G, x) { E.gainELife(G, 2); for (const u of foesIn(G, x)) if (isT(G, u, 'Mercenary')) pump(G, u, 1, 0, 'Blood Money'); } },
    // Sellsword captain (elite)
    { id: 'e_mcaptain', name: 'Sellsword Captain', tribe: 'Mercenary', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 5, kw: ['Guard'], place: 'oppHighAtk',
      endRound: { text: 'At the end of the round, each other enemy unit in front of the player it faces gets +1 Atk this battle.', fn(G, x) { for (const u of foesIn(G, x)) if (u !== x.src) pump(G, u, 1, 0, 'Sellsword Captain'); } } },
    // The Iron Marshal (boss)
    { id: 'e_marshalguard', name: 'Marshal\'s Guard', tribe: 'Mercenary', type: 'unit', tc: 2, speed: 'slow', tie: '←', atk: 3, def: 5, kw: ['Guard'], place: 'oppHighAtk' },
    { id: 'e_warhorn', name: 'War Horn', type: 'spell', speed: 'fast', tie: '←', text: 'Enemy units in front of the player you face get Empowered 2 and Shielded 1.', fn(G, x) { for (const u of foesIn(G, x)) { E.status(G, u, 'emp', 2); E.status(G, u, 'shield', 1); } } },
    { id: 'e_lancers', name: 'Lancer Charge', type: 'spell', tc: 2, speed: 'fast', tie: '→', text: 'Summon a 4/3 Lancer with Charge and Overrun into the rightmost empty space in front of the player you face (→).', fn(G, x) { sum(G, x, 'e_lancer', '→'); } },

    // ---------- Crossbow line ----------
    { id: 'e_xbow', name: 'Crossbowman', tribe: 'Mercenary', type: 'unit', speed: 'slow', tie: '→', atk: 1, def: 3, kw: ['CantAttack'], place: 'edge',
      endRound: { text: 'At the end of the round, it shoots: 2 damage to the friendly unit opposite it, or 1 damage to the player it faces if there\'s none.', fn(G, x) { const t = oppOf(G, x.src); if (t) E.dmgUnit(G, t, 2, x.src); else hitP(G, x, 1); } } },
    { id: 'e_pavise', name: 'Pavise Bearer', tribe: 'Mercenary', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 5, kw: ['Guard'], place: 'oppHighAtk' },
    { id: 'e_sergeant', name: 'Drill Sergeant', tribe: 'Mercenary', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 3, place: 'oppGap',
      aura: { text: 'Each enemy unit beside it gets +1 Atk.', fn(G, p, u) { return u !== p && G.c[u].side === 'e' && E.dist(G, G.c[u].lane, G.c[p].lane) === 1 ? { atk: 1, label: '+1 Atk' } : null; } } },
    { id: 'e_firearrows', name: 'Fire Arrows', type: 'spell', speed: 'slow', tie: '→', pick: 'lowDef', text: 'Deal 3 damage to the unit with the lowest remaining Def in the lanes of the player you face. If there\'s none, deal 2 damage to that player.',
      fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.dmgUnit(G, x.tgt.uid, 3, x.src); else hitP(G, x, 2); } },
    { id: 'e_quarrels', name: 'Fresh Quarrels', type: 'spell', speed: 'slow', tie: '←', kw: ['Escalate'], text: 'Summon a Crossbowman into the leftmost empty space in front of the player you face (←).', fn(G, x) { const u = sum(G, x, 'e_xbow', '←'); } },

    // ---------- Harpy flock ----------
    { id: 'e_harpy', name: 'Harpy', tribe: 'Harpy', type: 'unit', speed: 'slow', tie: '→', atk: 2, def: 2, kw: ['Swift', 'Sneak'], place: 'random' },
    { id: 'e_shrieker', name: 'Harpy Shrieker', tribe: 'Harpy', type: 'unit', speed: 'slow', tie: '←', atk: 1, def: 3, place: 'oppGap',
      onPlay: { text: 'When it enters, Stun the friendly unit with the highest Atk in the lanes of the player it faces.', fn(G, x) { const t = highAtk(G, x); if (t) E.status(G, t, 'stun'); } } },
    { id: 'e_talon', name: 'Talon Dive', type: 'spell', speed: 'fast', tie: '→', pick: 'lowDef', text: 'Deal 2 damage to the unit with the lowest remaining Def in the lanes of the player you face. If there\'s none, deal 2 damage to that player.',
      fn(G, x) { if (x.tgt && x.tgt.k === 'unit') E.dmgUnit(G, x.tgt.uid, 2, x.src); else hitP(G, x, 2); } },
    { id: 'e_siren', name: 'Siren Song', type: 'spell', speed: 'fast', tie: '←', text: 'Each friendly unit in the lanes of the player you face gets Weakened 1 and Exposed 1.', fn(G, x) { for (const u of allies(G, x)) { E.status(G, u, 'weak', 1); E.status(G, u, 'exp', 1); } } },
    { id: 'e_harpynest', name: 'Harpy Eyrie', type: 'spell', speed: 'slow', tie: '→', kw: ['Escalate'], text: 'Summon a 2/2 Harpy into the rightmost empty space in front of the player you face (→).', fn(G, x) { const u = sum(G, x, 'e_harpy', '→'); } },
    // Harpy matriarch (elite)
    { id: 'e_matriarch', name: 'Harpy Matriarch', tribe: 'Harpy', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 5, kw: ['Swift'], place: 'oppHighAtk',
      endRound: { text: 'At the end of the round, Stun the friendly unit with the highest Atk in the lanes of the player it faces.', fn(G, x) { const t = highAtk(G, x); if (t) E.status(G, t, 'stun'); } } },

    // ---------- Hexer coven (elite) and Hexmother Vael (boss) ----------
    { id: 'e_hexwitch', name: 'Coven Witch', tribe: 'Hexer', type: 'unit', speed: 'slow', tie: '←', atk: 2, def: 6, kw: ['Lurk'], place: 'edge',
      endRound: { text: 'At the end of the round, deal 1 damage to the player it faces, and the enemy gains 1 life.', fn(G, x) { hitP(G, x, 1); E.gainELife(G, 1); } } },
    { id: 'e_curse', name: 'Hex of Binding', type: 'spell', speed: 'fast', tie: '←', pick: 'highAtk', text: 'The unit with the highest Atk in the lanes of the player you face gets −2 Atk this battle.',
      fn(G, x) { if (x.tgt && x.tgt.k === 'unit') pump(G, x.tgt.uid, -2, 0, 'Hex of Binding'); } },
    { id: 'e_soulrend', name: 'Soul Rend', type: 'spell', tc: 2, speed: 'slow', tie: '←', text: 'Deal 3 damage to the player you face. The enemy gains 3 life.', fn(G, x) { hitP(G, x, 3); E.gainELife(G, 3); } },
    { id: 'e_shade', name: 'Bound Shade', tribe: 'Hexer', type: 'unit', speed: 'fast', tie: '→', atk: 2, def: 2, kw: ['Charge', 'Sneak'], place: 'random' },

    // ---------- Ssarak the Brood-drake (boss) ----------
    { id: 'e_wingbeat', name: 'Wingbeat', type: 'spell', speed: 'fast', tie: '←', text: 'Deal 1 damage to each friendly unit in the lanes of the player you face, and Stun the one with the highest Atk.',
      fn(G, x) { const t = highAtk(G, x); for (const u of allies(G, x)) E.dmgUnit(G, u, 1, x.src); if (t && G.c[t].zone === 'board') E.status(G, t, 'stun'); } },
    { id: 'e_broodguard', name: 'Brood Guard', tribe: 'Kobold', type: 'unit', tc: 2, speed: 'slow', tie: '←', atk: 3, def: 5, kw: ['Guard'], place: 'oppHighAtk' },
  ];
  const T = [
    { id: 'e_ratling', name: 'Ratling', tribe: 'Rat', type: 'unit', token: true, atk: 1, def: 1, kw: [], tie: '←', enemy: true },
    { id: 'e_slimeling', name: 'Slimeling', tribe: 'Slime', type: 'unit', token: true, atk: 1, def: 1, kw: [], tie: '←', enemy: true },
    { id: 'e_sapling', name: 'Sapling', tribe: 'Plant', type: 'unit', token: true, atk: 0, def: 2, kw: ['Immobile', 'Grow'], tie: '←', enemy: true },
    { id: 'e_battoken', name: 'Cave Bat', tribe: 'Bat', type: 'unit', token: true, atk: 1, def: 1, kw: ['Swift', 'Sneak'], tie: '→', enemy: true, art: 'e_bat' },
    { id: 'e_pup', name: 'Wolf Pup', tribe: 'Wolf', type: 'unit', token: true, atk: 1, def: 1, kw: [], tie: '→', enemy: true },
    { id: 'e_footpad', name: 'Footpad', tribe: 'Bandit', type: 'unit', token: true, atk: 2, def: 1, kw: ['Charge'], tie: '→', enemy: true },
    { id: 'e_lancer', name: 'Lancer', tribe: 'Mercenary', type: 'unit', token: true, atk: 4, def: 3, kw: ['Charge', 'Overrun'], tie: '→', enemy: true },
  ];

  // ---------- encounters ----------
  // lifePer: enemy life for each player. start: a unit placed in front of each player before the battle. art: the card shown for the foe.
  // Bosses: rule (shown to players), hide (intents kept face down each round), phase (cards shuffled in at half life),
  // endRound (the boss's own end-of-round rule).
  const ENC = [
    { id: 'rats', kind: 'battle', name: 'Rat pack', foe: 'Rat pack', art: 'e_rat', lifePer: 9,
      deck: [['e_rat', 3], ['e_plaguerat', 2], ['e_scurry', 1], ['e_gnaw', 1], ['e_nest', 1]] },
    { id: 'slimes', kind: 'battle', name: 'Slime puddles', foe: 'Slime puddle', art: 'e_slime', lifePer: 12,
      deck: [['e_slime', 3], ['e_acidslime', 2], ['e_slimetrail', 1], ['e_merge', 1], ['e_bubble', 1]] },
    { id: 'thorns', kind: 'battle', name: 'Creeping thorns', foe: 'Thorn thicket', art: 'e_strangler', lifePer: 10,
      deck: [['e_thornbush', 2], ['e_strangler', 2], ['e_snapjaw', 2], ['e_lash', 2], ['e_seeds', 1]] },
    { id: 'spores', kind: 'battle', name: 'Toadstool ring', foe: 'Toadstool ring', art: 'e_sporetoad', lifePer: 13,
      deck: [['e_puffball', 3], ['e_shroom', 2], ['e_sporetoad', 1], ['e_spores', 2], ['e_mycelium', 1]] },
    { id: 'bats', kind: 'battle', name: 'Cellar bats', foe: 'Bat roost', art: 'e_vampbat', lifePer: 11,
      deck: [['e_bat', 3], ['e_vampbat', 2], ['e_screech', 1], ['e_swoop', 2], ['e_roost', 1]] },
    { id: 'ratking', kind: 'elite', name: 'Rat King (elite)', foe: 'Rat King\'s court', art: 'e_ratking', lifePer: 12,
      deck: [['e_ratking', 2], ['e_rat', 3], ['e_plaguerat', 2], ['e_scurry', 2], ['e_tithe', 2], ['e_gnaw', 1], ['e_nest', 1]] },
    { id: 'thornmother', kind: 'elite', name: 'Thornmother (elite)', foe: 'Thornmother', art: 'e_thornmother', lifePer: 11, start: ['e_thornmother'],
      deck: [['e_strangler', 2], ['e_snapjaw', 3], ['e_thornbush', 1], ['e_lash', 2], ['e_entangle', 2], ['e_seeds', 1]] },
    { id: 'ooze', kind: 'boss', name: 'Mother Ooze (boss)', foe: 'Mother Ooze', art: 'e_bigslime', lifePer: 8, boss: true,
      rule: 'At the end of each round, a Slimeling oozes out in front of each player (←). Phase: when enemy life first drops to half or below, 3 Great Split cards are shuffled into the boss deck.',
      phase: [['e_greatsplit', 3]],
      endRound: { text: 'A Slimeling oozes out in front of each player', fn(G) { for (const pi of G.seats) E.summon(G, 'e', 'f0', 'e_slimeling', null, '←', pi); } },
      deck: [['e_slime', 4], ['e_acidslime', 3], ['e_bigslime', 3], ['e_slimetrail', 2], ['e_engulf', 2], ['e_merge', 2], ['e_bubble', 2]] },

    { id: 'trappers', kind: 'battle', name: 'Goblin trappers', foe: 'Goblin trappers', art: 'e_netter', lifePer: 18,
      deck: [['e_netter', 2], ['e_trapper', 2], ['e_grunt', 2], ['e_snare', 2], ['e_tripwire', 1], ['e_firebomb', 1], ['e_traps', 1]] },
    { id: 'riders', kind: 'elite', name: 'Wolf riders (elite)', foe: 'Wolf riders', art: 'e_rider', lifePer: 12, start: ['e_riderchief'],
      deck: [['e_rider', 2], ['e_wolf', 3], ['e_trapper', 2], ['e_charge', 2], ['e_howl', 1], ['e_whoop', 1], ['e_callpack', 1]] },
    { id: 'goblinking', kind: 'boss', name: 'The Goblin King (boss)', foe: 'King Grizzletooth', art: 'e_kingsguard', lifePer: 4, threat: 2, boss: true, hide: 1,
      rule: 'One of the boss\'s intents each round is hidden (Reveal turns it face up). At the end of each round, a 1/1 Goblin Rabble joins the fight in front of each player (→). Phase: when enemy life first drops to half or below, 3 Crown\'s Fury cards are shuffled into the boss deck.',
      phase: [['e_crownfury', 3]],
      endRound: { text: 'Goblin Rabble join the fight', fn(G) { for (const pi of G.seats) E.summon(G, 'e', 'f0', 'e_rabble', null, '→', pi); } },
      deck: [['e_grunt', 3], ['e_kingsguard', 2], ['e_skulker', 2], ['e_netter', 2], ['e_firebomb', 2], ['e_tribute', 2], ['e_snare', 2], ['e_scavenge', 2]] },

    { id: 'wolves', kind: 'battle', name: 'Wolf pack', foe: 'Wolf pack', art: 'e_direwolf', lifePer: 13, threat: 2,
      deck: [['e_wolf', 4], ['e_direwolf', 1], ['e_lurker', 2], ['e_howl', 2], ['e_callpack', 1]] },
    { id: 'bandits', kind: 'battle', name: 'Highway bandits', foe: 'Bandit gang', art: 'e_highwayman', lifePer: 12,
      deck: [['e_cutpurse', 2], ['e_thug', 2], ['e_highwayman', 2], ['e_toll', 2], ['e_ambushers', 1], ['e_loot', 1]] },
    { id: 'alpha', kind: 'elite', name: 'Pack alpha (elite)', foe: 'Pack alpha', art: 'e_alpha', lifePer: 6, start: ['e_alpha'],
      deck: [['e_wolf', 4], ['e_direwolf', 2], ['e_lurker', 2], ['e_howl', 2], ['e_callpack', 1]] },
    { id: 'bcaptain', kind: 'elite', name: 'Bandit captain (elite)', foe: 'Bandit captain', art: 'e_bcaptain', lifePer: 11,
      deck: [['e_bcaptain', 2], ['e_cutpurse', 2], ['e_thug', 2], ['e_highwayman', 3], ['e_toll', 2], ['e_ambushers', 2], ['e_loot', 1]] },

    { id: 'kobolds', kind: 'battle', name: 'Kobold diggers', foe: 'Kobold warren', art: 'e_digger', lifePer: 22, start: ['e_digger'], threat: 1,
      deck: [['e_digger', 3], ['e_sapper', 2], ['e_kspear', 2], ['e_mine', 2], ['e_powder', 1], ['e_dig', 1]] },
    { id: 'kcult', kind: 'battle', name: 'Kobold dragon-cult', foe: 'Kiln of the drake', art: 'e_kilnpriest', lifePer: 18, start: ['e_kilnpriest'], threat: 1,
      deck: [['e_kilnpriest', 2], ['e_firebreather', 3], ['e_egg', 2], ['e_digger', 1], ['e_dragonfire', 1], ['e_scalerite', 1]] },
    { id: 'trapmaster', kind: 'elite', name: 'Kobold trapmaster (elite)', foe: 'Trapmaster', art: 'e_trapmaster', lifePer: 22, start: ['e_trapmaster'],
      deck: [['e_digger', 3], ['e_sapper', 3], ['e_kspear', 2], ['e_mine', 2], ['e_powder', 2], ['e_dig', 1]] },
    { id: 'coven', kind: 'elite', name: 'Black coven (elite)', foe: 'Black coven', art: 'e_hexwitch', lifePer: 16, threat: 2, start: ['e_hexwitch'],
      deck: [['e_cultist', 1], ['e_glyph', 2], ['e_stunbolt', 2], ['e_stalker', 2], ['e_warlock', 2], ['e_curse', 2], ['e_ritual', 3]] },
    { id: 'vael', kind: 'boss', name: 'Hexmother Vael (boss)', foe: 'Hexmother Vael', art: 'e_hexwitch', lifePer: 14, boss: true, hide: 1,
      rule: 'One of the boss\'s intents each round is hidden (Reveal turns it face up). At the end of each round, Vael drinks: each player\'s side loses 1 life and the enemy gains 1 for each player. Phase: when enemy life first drops to half or below, 3 Soul Rend cards are shuffled into the boss deck.',
      phase: [['e_soulrend', 3]],
      endRound: { text: 'Vael drinks life', fn(G) { for (const pi of G.seats) { E.dmgLife(G, 'a', 1, null); E.gainELife(G, 1); } } },
      deck: [['e_hexwitch', 2], ['e_cultist', 2], ['e_warlock', 2], ['e_stalker', 2], ['e_shade', 2], ['e_glyph', 2], ['e_curse', 2], ['e_stunbolt', 2], ['e_drain', 2], ['e_ritual', 2]] },

    { id: 'gnolls', kind: 'battle', name: 'Gnoll hunting party', foe: 'Gnoll hunters', art: 'e_gnoll', lifePer: 18, threat: 1,
      deck: [['e_gnoll', 3], ['e_hyena', 2], ['e_gnollarcher', 2], ['e_carrion', 1], ['e_frenzyg', 2], ['e_hunt', 3]] },
    { id: 'sellswords', kind: 'battle', name: 'Sellsword company', foe: 'Sellsword company', art: 'e_sellsword', lifePer: 18, threat: 1,
      deck: [['e_sellsword', 3], ['e_pikeman', 2], ['e_paymaster', 1], ['e_holdline', 2], ['e_volley', 1], ['e_bloodmoney', 3]] },
    { id: 'crossbows', kind: 'battle', name: 'Crossbow line', foe: 'Crossbow line', art: 'e_xbow', lifePer: 18, threat: 1,
      deck: [['e_xbow', 3], ['e_pavise', 2], ['e_sergeant', 1], ['e_sellsword', 2], ['e_firearrows', 2], ['e_quarrels', 2]] },
    { id: 'packlord', kind: 'elite', name: 'Gnoll packlord (elite)', foe: 'Gnoll packlord', art: 'e_packlord', lifePer: 11, start: ['e_packlord'],
      deck: [['e_gnoll', 3], ['e_hyena', 3], ['e_gnollarcher', 2], ['e_carrion', 2], ['e_frenzyg', 2], ['e_hunt', 1]] },
    { id: 'tamer', kind: 'elite', name: 'Drake-tamer (elite)', foe: 'Drake-tamer', art: 'e_tamedrake', lifePer: 9, start: ['e_tamer'],
      deck: [['e_tamedrake', 2], ['e_egg', 3], ['e_firebreather', 2], ['e_kilnpriest', 1], ['e_dragonfire', 2], ['e_scalerite', 2]] },
    { id: 'ssarak', kind: 'boss', name: 'Ssarak the Brood-drake (boss)', foe: 'Ssarak the Brood-drake', art: 'e_tamedrake', lifePer: 17, boss: true, hide: 1,
      rule: 'One of the boss\'s intents each round is hidden (Reveal turns it face up). At the end of each round, Ssarak breathes fire: 2 damage to the friendly unit with the highest Atk in each player\'s lanes. Phase: when enemy life first drops to half or below, 3 Wingbeat cards are shuffled into the boss deck.',
      phase: [['e_wingbeat', 3]],
      endRound: { text: 'Ssarak breathes fire', fn(G) { for (const pi of G.seats) { const us = E.lanesOf(G, pi).map(l => G.ally[l]).filter(u => u && !E.hidden(G, u)); if (!us.length) continue; const m = Math.max(...us.map(u => E.stats(G, u).atk)); E.dmgUnit(G, us.find(u => E.stats(G, u).atk === m), 2, null); } } },
      deck: [['e_tamedrake', 1], ['e_drakeling', 2], ['e_egg', 2], ['e_broodguard', 2], ['e_firebreather', 2], ['e_kilnpriest', 2], ['e_dragonfire', 2], ['e_scalerite', 2], ['e_powder', 2]] },

    { id: 'harpies', kind: 'battle', name: 'Harpy flock', foe: 'Harpy flock', art: 'e_harpy', lifePer: 32, threat: 2,
      deck: [['e_harpy', 3], ['e_shrieker', 2], ['e_talon', 2], ['e_siren', 1], ['e_swoop', 1], ['e_harpynest', 1]] },
    { id: 'mcaptain', kind: 'elite', name: 'Sellsword captain (elite)', foe: 'Sellsword captain', art: 'e_mcaptain', lifePer: 20, start: ['e_mcaptain'],
      deck: [['e_sellsword', 3], ['e_pikeman', 2], ['e_xbow', 2], ['e_holdline', 2], ['e_volley', 2], ['e_bloodmoney', 1]] },
    { id: 'hmatriarch', kind: 'elite', name: 'Harpy matriarch (elite)', foe: 'Harpy matriarch', art: 'e_matriarch', lifePer: 28, start: ['e_matriarch'],
      deck: [['e_harpy', 4], ['e_shrieker', 2], ['e_talon', 3], ['e_siren', 2], ['e_harpynest', 2]] },
    { id: 'marshal', kind: 'boss', name: 'The Iron Marshal (boss)', foe: 'The Iron Marshal', art: 'e_marshalguard', lifePer: 15, boss: true, hide: 1,
      rule: 'One of the boss\'s intents each round is hidden (Reveal turns it face up). At the end of every second round, a Sellsword marches in front of each player (←). Phase: when enemy life first drops to half or below, 3 War Horn cards are shuffled into the boss deck.',
      phase: [['e_warhorn', 3]],
      endRound: { text: 'Sellswords march in', fn(G) { if (G.round % 2) return; for (const pi of G.seats) E.summon(G, 'e', 'f0', 'e_sellsword', null, '←', pi); } },
      deck: [['e_marshalguard', 2], ['e_sellsword', 3], ['e_pikeman', 2], ['e_xbow', 2], ['e_sergeant', 2], ['e_lancers', 2], ['e_holdline', 2], ['e_volley', 2], ['e_firearrows', 2], ['e_bloodmoney', 2]] },
  ];
  globalThis.FOES = { cards: C, tokens: T, encounters: ENC };
})();
