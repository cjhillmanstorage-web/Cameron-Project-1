// The West Reaches: witches, liches and the monsters of the Isles.
// Last Words, Devour, Bloodied, Flashback, Curses for power, Overload, Undying and Risen.
'use strict';
(function () {
  const K = CK, { U, S, N, Tk } = K.mkFac('W'), D = K.D;
  const LW = (text, fn) => ({ onDeath: { text: 'Last Words: ' + text, fn } });
  const blood = L => K.self(K.bloodied, L);
  const undead = (G, u) => K.tribe(G, u, 'Undead');
  const forb = x => x.data && x.data.school === 'Forbidden';
  const oppL = (G, l, n, src) => { const t = G.enemy[l]; if (t) E.dmgUnit(G, t, n, src); };
  const around = (G, l, n, src) => { for (const a of [l, ...E.adj(G, l)]) oppL(G, a, n, src); };
  const graveUnits = (G, pi, f) => K.grave(G, pi, (d, u) => d.type === 'unit' && !G.c[u].token && (!f || f(d)));
  const best = (G, us) => us.slice().sort((a, b) => (D(G.c[b].id).cost || 0) - (D(G.c[a].id).cost || 0))[0];
  const rise = (G, pi, f, lane) => { const u = best(G, graveUnits(G, pi, f)); return u ? E.raise(G, pi, u, lane) : null; };
  const sacrifice = (G, pi, tgt) => { const st = E.stats(G, tgt), cost = D(G.c[tgt].id).cost || 0, lane = G.c[tgt].lane; E.destroy(G, tgt, '(sacrificed)'); return { atk: st.atk, cost, lane }; };
  const hurt = (G, u, n) => { if (u) { G.c[u].dmg += n; E.log(G, `${E.cname(G, u)} takes ${n} damage.`); } };
  const curse = (G, pi, ...ids) => { for (const id of ids) E.addCurse(G, pi, id); };
  const fromGrave = (G, pi, f) => { const u = K.grave(G, pi, f).reverse()[0]; if (u) E.toHand(G, pi, u); return u; };
  const forbSpell = d => d.type === 'spell' && d.school === 'Forbidden';
  const anyDeath = fn => ({ onDie: K.on(fn) });
  const cards = [
    // ----- commons -----
    U('w_corpse', 'C', 1, 'Shambling Corpse', 'Undead', '1/2', ['Undying'], ''),
    U('w_rat', 'C', 1, 'Grave Rat', 'Monster', '1/1', [], '', LW('deal 1 damage to the enemy unit opposite this.', (G, x) => oppL(G, x.data.lane, 1, x.src))),
    U('w_thrall', 'C', 2, 'Bone Thrall', 'Undead', '2/2', [], '', LW('a friendly Undead gets +1/+1.', (G, x) => { const u = K.strongest(G, K.myUnits(G, x.who).filter(v => undead(G, v)), x.who); if (u) K.buff(G, u, 1, 1, 'Bone Thrall'); })),
    U('w_hag', 'C', 2, 'Coven Hag', 'Witch', '1/3', [], 'Whenever you cast a Forbidden spell, this gets +1 Atk this battle.', { onCast: K.on((G, x) => { if (forb(x)) K.buff(G, x.src, 1, 0, 'Coven Hag'); }) }),
    U('w_ghoul', 'C', 2, 'Ghoul', 'Undead', '2/2', [], 'Bloodied: +2 Atk.', { aura: blood({ atk: 2, label: 'Bloodied +2 Atk' }) }),
    U('w_digger', 'C', 2, 'Gravedigger', 'Necromancer', '2/3', [], '', LW('draw a card.', (G, x) => E.draw(G, x.who, 1))),
    U('w_bats', 'C', 2, 'Bat Swarm', 'Monster', '2/2', ['Mobile 2'], 'Bloodied: Nimble.', { aura: blood({ kw: ['Nimble'], label: 'Bloodied: Nimble' }) }),
    U('w_ogre', 'C', 2, 'Marsh Ogre', 'Monster', '4/3', [], 'On play: add a Rot to your deck.', { onPlay: K.on((G, x) => curse(G, x.who, 'cu_rot')) }),
    U('w_feeder', 'C', 3, 'Corpse Feeder', 'Monster', '3/3', ['Devour'], ''),
    U('w_lichapp', 'C', 3, 'Lich\'s Apprentice', 'Necromancer', '2/3', [], 'On play: return a unit that costs 2 or less from your Graveyard to an empty space beside this as Risen.',
      { onPlay: K.on((G, x) => { const l = E.adj(G, G.c[x.src].lane).find(a => !G.ally[a] && E.lanesOf(G, x.who).includes(a)); if (l != null) rise(G, x.who, d => (d.cost || 0) <= 2, l); }) }),
    U('w_plague', 'C', 3, 'Plague Bearer', 'Undead', '2/3', [], '', LW('deal 1 damage to the enemy units opposite this lane and the lanes beside it.', (G, x) => around(G, x.data.lane, 1, x.src))),
    S('w_offering', 'C', 0, 'Blood Offering', 'Forbidden', 'friendlyUnit', 'A friendly unit takes 2 damage. You have 2 more mana this round.', (G, x) => { hurt(G, x.tgt.uid, 2); E.gainMana(G, x.who, 2); }, { kw: ['Overload 1'] }),
    S('w_bolt', 'C', 1, 'Necrotic Bolt', 'Forbidden', 'enemyUnit', 'Deal 2 damage to an enemy unit. Flashback (3).', (G, x) => K.zap(G, x, x.tgt.uid, 2), { fb: 3 }),
    S('w_frailty', 'C', 1, 'Hex of Frailty', 'Forbidden', 'enemyUnit', 'An enemy unit gets Weakened 2 and Exposed 1.', (G, x) => { E.status(G, x.tgt.uid, 'weak', 2); E.status(G, x.tgt.uid, 'exp', 1); }),
    S('w_pact', 'C', 1, 'Grave Pact', 'Forbidden', 'friendlyUnit', 'Destroy a friendly unit. Draw 2 cards.', (G, x) => { sacrifice(G, x.who, x.tgt.uid); E.draw(G, x.who, 2); }),
    S('w_raise', 'C', 2, 'Raise Dead', 'Forbidden', 'mySpace', 'Return a unit that costs 3 or less from your Graveyard to an empty space in your lanes as Risen.', (G, x) => rise(G, x.who, d => (d.cost || 0) <= 3, x.tgt.lane)),
    S('w_bargain', 'C', 2, 'Dark Bargain', 'Forbidden', 'none', 'Draw 3 cards. Add a Blood Debt to your deck.', (G, x) => { E.draw(G, x.who, 3); curse(G, x.who, 'cu_debt'); }),
    S('w_spear', 'C', 2, 'Bone Spear', 'Forbidden', 'enemyUnit', 'A friendly unit takes 1 damage. Deal 3 damage to an enemy unit.', (G, x) => { hurt(G, K.myUnits(G, x.who).sort(K.byRem(G, x.who)).reverse()[0], 1); K.zap(G, x, x.tgt.uid, 3); }),
    N('w_withering', 'C', 1, 'Withering Curse', 'Forbidden', 'enemy', 'Enchant an enemy space: the unit here has Wither.', { spaceAura: K.on(() => ({ kw: ['Wither'], label: 'Wither' })) }),
    N('w_opengrave', 'C', 2, 'Open Grave', 'Forbidden', 'ally', 'Enchant a friendly space: when a unit here that isn\'t a token is destroyed, summon a 2/2 Ghoul here.',
      { onDie: K.on((G, x) => { const l = G.c[x.src].lane; if (x.data.side === 'a' && x.data.lane === l && !x.data.token) E.summon(G, 'a', x.who, 't_ghoul', l, '→'); }) }),
    // ----- uncommons -----
    U('w_plaguerats', 'U', 1, 'Plague Rats', 'Monster', '1/1', [], '', LW('the enemy unit opposite this gets Wither.', (G, x) => { const t = G.enemy[x.data.lane]; if (t) K.give(G, t, 'Wither', 'Plague Rats'); })),
    U('w_puppet', 'U', 1, 'Bone Puppet', 'Undead', '1/1', ['Undying'], '', LW('a friendly unit gets Shielded 1.', (G, x) => { const u = K.myUnits(G, x.who).sort(K.byRem(G, x.who))[0]; if (u) K.shield(G, u, 1); })),
    U('w_imp', 'U', 1, 'Blood Imp', 'Monster', '2/1', ['Charge', 'Overload 1'], ''),
    U('w_hound', 'U', 2, 'Shadow Hound', 'Monster', '2/2', ['Sneak'], 'Bloodied: +2 Atk.', { aura: blood({ atk: 2, label: 'Bloodied +2 Atk' }) }),
    U('w_cursedsquire', 'U', 2, 'Cursed Squire', 'Undead', '3/3', [], 'On play: add a Rot to your deck.', { onPlay: K.on((G, x) => curse(G, x.who, 'cu_rot')) }),
    U('w_bloodletter', 'U', 2, 'Bloodletter Witch', 'Witch', '1/3', [], '',
      { act: K.order(0, 0, 'friendlyUnit', 'Order: this takes 1 damage, and a friendly unit gets Empowered 2.', (G, x) => { hurt(G, x.src, 1); K.emp(G, x.tgt.uid, 2); }) }),
    U('w_cryptkeeper', 'U', 2, 'Crypt Keeper', 'Necromancer', '1/3', [], '', { act: K.order(0, 2, 'none', 'Order (Cooldown 2): your next Flashback this round costs 2 less.', (G, x) => E.addDisc(G, x.who, 'fb', 2)) }),
    U('w_crow', 'U', 2, 'Carrion Crow', 'Monster', '2/1', ['Mobile 2'], 'Whenever a unit is destroyed, this gets +1 Atk this round.', anyDeath((G, x) => { if (G.c[x.src].zone === 'board') K.buff(G, x.src, 1, 0, 'Carrion Crow', 'round'); })),
    U('w_curseeater', 'U', 2, 'Curse Eater', 'Witch', '2/2', [], 'On play: Cleanse your hand. This gets +1/+1 for each Curse removed.', { onPlay: K.on((G, x) => { const n = E.cleanse(G, x.who); if (n) K.buff(G, x.src, n, n, 'Curse Eater'); }) }),
    U('w_drowned', 'U', 3, 'Drowned Witch', 'Witch', '2/4', [], '', LW('return a Forbidden spell from your Graveyard to your hand.', (G, x) => fromGrave(G, x.who, forbSpell))),
    U('w_deathknight', 'U', 3, 'Death Knight', 'Undead', '3/3', ['Undying'], 'Bloodied: Overrun.', { aura: blood({ kw: ['Overrun'], label: 'Bloodied: Overrun' }) }),
    U('w_gnasher', 'U', 3, 'Gnasher', 'Monster', '2/2', ['Devour'], 'Bloodied: +2 Atk.', { aura: blood({ atk: 2, label: 'Bloodied +2 Atk' }) }),
    U('w_hexchamp', 'U', 3, 'Hexed Champion', 'Undead', '4/4', [], 'On play: add a Gnawing Hunger to your deck.', { onPlay: K.on((G, x) => curse(G, x.who, 'cu_hunger')) }),
    U('w_barrowwitch', 'U', 3, 'Witch of the Barrows', 'Witch', '2/3', [], 'Whenever you draw a Curse, deal 2 damage to an enemy unit.', { onCurse: K.on((G, x) => { const t = K.weakest(G, x.who); if (t) E.dmgUnit(G, t, 2, x.src); }) }),
    U('w_gravecaller', 'U', 3, 'Gravecaller', 'Necromancer', '2/4', [], '',
      { act: K.order(2, 1, 'none', 'Order (2, Cooldown 1): summon a 1/1 Husk as Risen into an empty space beside this.', (G, x) => { const u = K.summonBeside(G, x.who, x.src, 't_husk'); if (u) G.c[u].risen = true; }) }),
    U('w_wailing', 'U', 3, 'Wailing Spirit', 'Undead', '2/2', ['Lurk'], '', LW('enemy units get Weakened 1.', (G) => { for (const u of K.foes(G)) E.status(G, u, 'weak', 1); })),
    U('w_leech', 'U', 3, 'Mire Leech', 'Monster', '2/3', [], 'Bloodied: Retaliate. At the end of each round, remove 1 damage from this.', { aura: blood({ kw: ['Retaliate'], label: 'Bloodied: Retaliate' }), endRound: K.on((G, x) => E.heal(G, x.src, 1)) }),
    U('w_toadstool', 'U', 3, 'Toadstool Familiar', 'Monster', '1/3', [], '', LW('a friendly Witch gets +2/+2.', (G, x) => { const u = K.myUnits(G, x.who).find(v => K.tribe(G, v, 'Witch')); if (u) K.buff(G, u, 2, 2, 'Toadstool Familiar'); })),
    U('w_bonegolem', 'U', 4, 'Bone Golem', 'Undead', '4/5', [], '', LW('summon a 1/1 Husk into this space and one into an empty space beside it.',
      (G, x) => { const l = x.data.lane; E.summon(G, 'a', x.who, 't_husk', l, '→'); const b = E.adj(G, l).find(a => !G.ally[a] && E.lanesOf(G, x.who).includes(a)); if (b != null) E.summon(G, 'a', x.who, 't_husk', b, '→'); })),
    U('w_manticore', 'U', 4, 'Manticore', 'Monster', '4/4', ['Devour', 'Nimble'], ''),
    U('w_ghastlord', 'U', 4, 'Ghast Lord', 'Undead', '3/4', [], 'Your other Undead have "Last Words: deal 1 damage to the enemy unit opposite this."', { ghast: true }),
    U('w_fleshweaver', 'U', 4, 'Flesh Weaver', 'Necromancer', '2/5', [], 'Whenever a friendly unit Devours, draw a card.', { onDevour: K.on((G, x) => E.draw(G, x.who, 1)) }),
    U('w_covenelder', 'U', 4, 'Coven Elder', 'Witch', '3/4', [], 'Your Forbidden spells cost 1 less, and each has Overload 1.', { forbOvl: true, costAura: (G, pi, uid) => (forbSpell(D(G.c[uid].id)) ? -1 : 0) }),
    U('w_bloodogre', 'U', 4, 'Blood Ogre', 'Monster', '5/4', [], 'Bloodied: +2 Atk and Overrun.', { aura: blood({ atk: 2, kw: ['Overrun'], label: 'Bloodied: +2 Atk, Overrun' }) }),
    U('w_matron', 'U', 5, 'Ghoul Matron', 'Undead', '3/5', [], 'At the end of each round, if a friendly unit was destroyed this round, summon a 2/2 Ghoul into an empty space beside this.',
      { endRound: K.on((G, x) => { if (K.P(G, x.who).n.deathsR > 0) K.summonBeside(G, x.who, x.src, 't_ghoul'); }) }),
    U('w_chimera', 'U', 5, 'Chimera of the Isles', 'Monster', '5/5', ['Devour'], 'If it Devours, it also gains the Devoured unit\'s keywords.', { devourKw: true }),
    U('w_wight', 'U', 5, 'Barrow Wight', 'Undead', '4/4', ['Undying'], '', LW('return a Forbidden spell from your Graveyard to your hand.', (G, x) => fromGrave(G, x.who, forbSpell))),
    U('w_colossus', 'U', 6, 'Corpse Colossus', 'Undead', '5/7', ['Guard'], 'Costs 1 less for each friendly unit destroyed this battle (up to 3 less).', { costMod: (G, pi) => -Math.min(3, K.P(G, pi).n.deaths) }),
    S('w_exhume', 'U', 1, 'Exhume', 'Forbidden', 'none', 'Return a unit from your Graveyard to your hand. Flashback (2).', (G, x) => { const u = best(G, graveUnits(G, x.who)); if (u) E.toHand(G, x.who, u); }, { fb: 2 }),
    S('w_feast', 'U', 1, 'Feast of Flesh', 'Forbidden', 'friendlyUnit', 'A friendly unit Devours a friendly unit beside it.', (G, x) => E.devour(G, x.tgt.uid), { tf: (G, pi, u) => K.beside(G, u).length > 0 }),
    S('w_whisper', 'U', 1, 'Death Whisper', 'Forbidden', 'friendlyUnit', 'A friendly unit gets +1 Atk and gains "Last Words: draw a card."', (G, x) => E.mod(G, x.tgt.uid, { atk: 1, lw: 'draw', until: 'battle', label: '+1 Atk, Last Words: draw a card' }, 'Death Whisper')),
    S('w_bleed', 'U', 1, 'Bleed', 'Forbidden', 'friendlyUnit', 'A friendly unit takes 1 damage and gets Empowered 3.', (G, x) => { hurt(G, x.tgt.uid, 1); K.emp(G, x.tgt.uid, 3); }),
    S('w_harvest', 'U', 2, 'Soul Harvest', 'Forbidden', 'friendlyUnit', 'Destroy a friendly unit. Deal damage equal to its Atk to an enemy unit. Flashback (4).',
      (G, x) => { const r = sacrifice(G, x.who, x.tgt.uid), t = K.foesIn(G, x.who).sort(K.byAtk(G, x.who)).find(u => E.stats(G, u).rem <= r.atk + E.sp(G, x.who)) || K.foesIn(G, x.who).sort(K.byAtk(G, x.who))[0]; if (t) K.zap(G, x, t, r.atk); }, { fb: 4 }),
    S('w_ritual', 'U', 2, 'Harvest Ritual', 'Forbidden', 'friendlyUnit', 'Destroy a friendly unit. You have mana equal to its cost more this round.', (G, x) => { const r = sacrifice(G, x.who, x.tgt.uid); E.gainMana(G, x.who, r.cost); }, { kw: ['Overload 1'] }),
    S('w_explosion', 'U', 2, 'Corpse Explosion', 'Forbidden', 'friendlyUnit', 'Destroy a friendly unit. Deal 2 damage to the enemy units opposite its lane and the lanes beside it.',
      (G, x) => { const r = sacrifice(G, x.who, x.tgt.uid); for (const a of [r.lane, ...E.adj(G, r.lane)]) { const t = G.enemy[a]; if (t) K.zap(G, x, t, 2); } }),
    S('w_bloodprice', 'U', 2, 'Blood Price', 'Forbidden', 'none', 'Your life loses 3. Draw 2 cards. You have 1 more mana this round.', (G, x) => { E.loseLife(G, 3); E.draw(G, x.who, 2); E.gainMana(G, x.who, 1); }),
    S('w_surge', 'U', 2, 'Necrotic Surge', 'Forbidden', 'none', 'Friendly Undead get Empowered 2. Flashback (3).', (G, x) => K.emp(G, K.myUnits(G, x.who).filter(u => undead(G, u)), 2), { fb: 3 }),
    S('w_graverot', 'U', 2, 'Grave Rot', 'Forbidden', 'enemyUnit', 'An enemy unit gets Wither and Weakened 1. Flashback (2).', (G, x) => { K.give(G, x.tgt.uid, 'Wither', 'Grave Rot'); E.status(G, x.tgt.uid, 'weak', 1); }, { fb: 2 }),
    S('w_pyre', 'U', 2, 'Cleansing Pyre', 'Folk', 'none', 'Cleanse your hand. For each Curse removed, deal 2 damage to an enemy unit.', (G, x) => { const n = E.cleanse(G, x.who); for (let k = 0; k < n; k++) { const t = K.weakest(G, x.who); if (t) K.zap(G, x, t, 2); } }),
    S('w_unmaking', 'U', 3, 'Hex of Unmaking', 'Forbidden', 'enemyUnit', 'Deal 5 damage to an enemy unit.', (G, x) => K.zap(G, x, x.tgt.uid, 5), { kw: ['Overload 2'] }),
    S('w_drownedcurse', 'U', 3, 'Curse of the Drowned', 'Forbidden', 'none', 'Deal 3 damage to each enemy unit. Add a Rot and a Blood Debt to your deck.', (G, x) => { for (const u of K.foesIn(G, x.who)) K.zap(G, x, u, 3); curse(G, x.who, 'cu_rot', 'cu_debt'); }),
    S('w_unholy', 'U', 3, 'Unholy Pact', 'Forbidden', 'none', 'Draw 3 cards.', (G, x) => E.draw(G, x.who, 3), { kw: ['Overload 2'] }),
    S('w_massgrave', 'U', 4, 'Mass Grave', 'Forbidden', 'none', 'Return up to 3 units that cost 2 or less from your Graveyard to empty spaces in your lanes as Risen.', (G, x) => { for (let k = 0; k < 3; k++) if (!rise(G, x.who, d => (d.cost || 0) <= 2)) break; }),
    S('w_nightdead', 'U', 4, 'Night of the Dead', 'Forbidden', 'none', 'Summon a 1/1 Husk into each empty space in your lanes. Add a Rot to your deck.', (G, x) => { K.fill(G, x.who, 't_husk'); curse(G, x.who, 'cu_rot'); }),
    N('w_circle', 'U', 1, 'Coven Circle', 'Forbidden', 'ally', 'Enchant a friendly space: whenever you cast a Forbidden spell, the unit here gets +1/+1.', { onCast: K.on((G, x) => { const u = G.ally[G.c[x.src].lane]; if (u && forb(x)) K.buff(G, u, 1, 1, 'Coven Circle'); }) }),
    N('w_rotcurse', 'U', 2, 'Curse of Rot', 'Forbidden', 'enemy', 'Enchant an enemy space: the unit here takes 1 damage at the end of each round.', { endRound: K.on((G, x) => { const u = G.enemy[G.c[x.src].lane]; if (u) E.dmgUnit(G, u, 1, x.src); }) }),
    N('w_bonepit', 'U', 2, 'Bone Pit', 'Forbidden', 'ally', 'Enchant a friendly space: when the unit here is destroyed, its Last Words trigger twice.', { lwTwice: true }),
    N('w_altar', 'U', 2, 'Blood Altar', 'Forbidden', 'ally', 'Enchant a friendly space: the unit here has +2 Atk and Wither.', { spaceAura: K.on(() => ({ atk: 2, kw: ['Wither'], label: '+2 Atk, Wither' })) }),
    N('w_lantern', 'U', 2, 'Hex Lantern', 'Forbidden', 'ally', 'Enchant a friendly space: whenever you draw a Curse, the unit here gets +2/+2.', { onCurse: K.on((G, x) => { const u = G.ally[G.c[x.src].lane]; if (u) K.buff(G, u, 2, 2, 'Hex Lantern'); }) }),
    N('w_gibbet', 'U', 3, 'Gibbet', 'Forbidden', 'enemy', 'Enchant an enemy space: when the unit here is destroyed, summon a 1/1 Husk into the friendly space opposite.',
      { onDie: K.on((G, x) => { const l = G.c[x.src].lane; if (x.data.side === 'e' && x.data.lane === l && !G.ally[l]) E.summon(G, 'a', x.who, 't_husk', l, '→'); }) }),
    // ----- rares -----
    U('w_gravekeeper', 'R', 3, 'The Pale Gravekeeper', 'Necromancer', '2/4', [], 'The first time each round a friendly unit\'s Last Words trigger, they trigger again.', { lwAgain: true }),
    U('w_hagmatriarch', 'R', 4, 'Hag Matriarch', 'Witch', '3/5', [], 'Whenever you draw a Curse, deal 3 damage to an enemy unit and draw a card.', { onCurse: K.on((G, x) => { const t = K.weakest(G, x.who); if (t) E.dmgUnit(G, t, 3, x.src); E.draw(G, x.who, 1); }) }),
    U('w_bonewyrm', 'R', 5, 'Bone Wyrm', 'Undead', '5/5', ['Undying'], '', LW('deal 2 damage to the enemy units opposite this lane and the lanes beside it.', (G, x) => around(G, x.data.lane, 2, x.src))),
    U('w_broodmother', 'R', 5, 'Brood-Mother of the Isles', 'Monster', '4/5', [], 'Whenever a friendly unit Devours, it gets an extra +1/+1.',
      { devourBonus: true, ...LW('summon two 2/2 Ghouls into this space and an empty space beside it.', (G, x) => { const l = x.data.lane; E.summon(G, 'a', x.who, 't_ghoul', l, '→'); const b = E.adj(G, l).find(a => !G.ally[a] && E.lanesOf(G, x.who).includes(a)); if (b != null) E.summon(G, 'a', x.who, 't_ghoul', b, '→'); }) }),
    U('w_lich', 'R', 6, 'Lich of the Drowned Isle', 'Undead', '4/6', [], 'Your Forbidden spells without Flashback have Flashback (their cost + 2).', { grantFb: true }),
    U('w_nightmare', 'R', 6, 'Nightmare Beast', 'Monster', '5/4', ['Devour'], 'Bloodied: Nimble and Overrun.', { aura: blood({ kw: ['Nimble', 'Overrun'], label: 'Bloodied: Nimble, Overrun' }) }),
    U('w_abomination', 'R', 8, 'Stitched Abomination', 'Undead', '6/7', ['Devour'], 'Costs 1 less for each unit in your Graveyard (up to 6 less).', { costMod: (G, pi) => -Math.min(6, E.graveUnits(G, pi).length) }),
    S('w_hollowcrown', 'R', 3, 'Pact of the Hollow Crown', 'Forbidden', 'none', 'Add 3 Curses to your deck. For the rest of this battle, your Forbidden spells cost 2 less.', (G, x) => { curse(G, x.who, 'cu_rot', 'cu_debt', 'cu_hunger'); K.P(G, x.who).forbDisc = (K.P(G, x.who).forbDisc || 0) + 2; }),
    S('w_tide', 'R', 4, 'Necromantic Tide', 'Forbidden', 'none', 'Return every unit that costs 3 or less from your Graveyard to empty spaces in your lanes as Risen.', (G, x) => { for (let k = 0; k < 8; k++) if (!rise(G, x.who, d => (d.cost || 0) <= 3)) break; }, { kw: ['Overload 2'] }),
    S('w_army', 'R', 5, 'Army of the Dead', 'Forbidden', 'none', 'Summon a 2/2 Ghoul into each empty space in your lanes. Flashback (7).', (G, x) => K.fill(G, x.who, 't_ghoul'), { fb: 7 }),
    N('w_cauldron', 'R', 2, 'Witch-Queen\'s Cauldron', 'Forbidden', 'ally', 'Enchant a friendly space: whenever you draw a Curse, draw a card and you have 1 more mana this round.', { onCurse: K.on((G, x) => { E.draw(G, x.who, 1); E.gainMana(G, x.who, 1); }) }),
  ];
  const sigs = [
    S('s_riseagain', 'S', 2, 'Rise Again', 'Forbidden', 'mySpace', 'Return a unit that isn\'t rare from your Graveyard to an empty space in your lanes as Risen.', (G, x) => rise(G, x.who, d => d.rar !== 'R', x.tgt.lane)),
    S('s_covencurse', 'S', 1, 'The Coven\'s Curse', 'Forbidden', 'enemyUnit', 'Deal 3 damage to an enemy unit. It gets Weakened 1.', (G, x) => { K.zap(G, x, x.tgt.uid, 3); E.status(G, x.tgt.uid, 'weak', 1); }, { kw: ['Overload 1'] }),
    S('s_frenzy', 'S', 1, 'Feeding Frenzy', 'Forbidden', 'friendlyUnit', 'A friendly unit Devours a friendly unit beside it.', (G, x) => E.devour(G, x.tgt.uid), { tf: (G, pi, u) => K.beside(G, u).length > 0 }),
  ];
  const tokens = [
    Tk('t_husk', 'Husk', 'Undead', '1/1', []),
    Tk('t_ghoul', 'Ghoul', 'Undead', '2/2', [], { text: 'Bloodied: +2 Atk.', aura: blood({ atk: 2, label: 'Bloodied +2 Atk' }) }),
    { id: 'cu_rot', fac: 'W', type: 'curse', token: true, noBurn: true, name: 'Rot', cost: 0, kw: [], text: 'Curse. Unplayable. When you draw it, a friendly unit takes 1 damage.',
      onDraw: K.on((G, x) => { const u = K.myUnits(G, x.who).sort(K.byRem(G, x.who)).reverse()[0]; if (u) hurt(G, u, 1); }) },
    { id: 'cu_debt', fac: 'W', type: 'curse', token: true, noBurn: true, name: 'Blood Debt', cost: 1, kw: [], debt: 2, discard: true, text: 'Curse. Costs 1 to discard. If it\'s still in your hand at the end of the round, your life loses 2.' },
    { id: 'cu_hunger', fac: 'W', type: 'curse', token: true, noBurn: true, name: 'Gnawing Hunger', cost: 0, kw: [], shrink: true, text: 'Curse. Unplayable. While it\'s in your hand, your hand size is 1 smaller.' },
  ];
  const rulers = [
    { id: 'r_vaelthar', fac: 'W', type: 'ruler', name: 'Vaelthar the Unburied', title: 'Lich-lord of the West Reaches', sig: 's_riseagain', sigN: 2, sigOnce: true,
      passive: 'The first time each round a friendly unit that isn\'t a token and doesn\'t have Undying is destroyed, summon a 1/1 Husk into its space. Your Husks get +0/+1. Your Flashback costs are 1 less.',
      deckRule: { text: 'Your deck may contain 3 copies of each uncommon Undead.', lim: d => (d.rar === 'U' && (d.tribe || '').includes('Undead') ? 3 : null) },
      fbMod: -1,
      aura(G, pi, uid) { if (G.c[uid].side === 'a' && E.ctl(G, uid) === pi && G.c[uid].id === 't_husk') return { def: 1, label: '+0/+1' }; },
      onDie: K.on((G, x) => { const d = x.data; if (d.side === 'a' && d.who === x.who && !d.token && !d.undying && !G.ally[d.lane] && K.P(G, x.who).huskR !== G.round) { K.P(G, x.who).huskR = G.round; E.summon(G, 'a', x.who, 't_husk', d.lane, '→'); } }) },
    { id: 'r_gristle', fac: 'W', type: 'ruler', name: 'Mother Gristle', title: 'Eldest of the Coven', sig: 's_covencurse', sigN: 2, sigOnce: true,
      passive: 'Whenever you cast a Forbidden spell, deal 2 damage to the enemy unit with the lowest remaining Def in your lanes, and your life gains 1.',
      deckRule: { text: 'Your deck holds 3 Curses (Rot, Blood Debt and Gnawing Hunger) on top of its 30 cards. In return, you may include 2 copies of each rare.', lim: d => (d.rar === 'R' ? 2 : null) },
      deckCurses: ['cu_rot', 'cu_debt', 'cu_hunger'],
      onCast: K.on((G, x) => { if (!forb(x)) return; const t = K.weakest(G, x.who); if (t) E.dmgUnit(G, t, 2, x.src); E.gainLife(G, 1); }) },
    { id: 'r_skarrow', fac: 'W', type: 'ruler', name: 'Skarrow', title: 'the Beast of the Isles', sig: 's_frenzy', sigN: 2, sigOnce: true,
      passive: 'Whenever a friendly unit is destroyed, your unit with the highest Atk gets +1/+1 this battle. Your Bloodied units have +1 Atk.',
      deckRule: { text: 'Your deck may include up to 4 Beasts from Lómen.', extra: d => d.fac === 'L' && (d.tribe || '').includes('Beast'), extraMax: 4 },
      aura(G, pi, uid) { if (G.c[uid].side === 'a' && E.ctl(G, uid) === pi && K.bloodied(G, uid)) return { atk: 1, label: 'Bloodied +1 Atk' }; },
      onDie: K.on((G, x) => { const d = x.data; if (d.side !== 'a' || d.who !== x.who) return; const u = K.strongest(G, K.myUnits(G, x.who), x.who); if (u) K.buff(G, u, 1, 1, 'Skarrow'); }) },
  ];
  FAC.W = { cards, sigs, tokens, rulers };
})();
