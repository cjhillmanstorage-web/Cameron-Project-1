// Drakengarde: the Crown's Royal Guard and the dragon-blooded houses of Pyrulia.
// Guard, Orders, Inspire, Edicts, Drakmetamorphs that Transform into Dragons when burned, Slay.
// Dragons are extinct: every Dragon on the table is a Drakmetamorph in its dragon form.
'use strict';
(function () {
  const tc = (G, I) => globalThis.CARDS[G.c[I.uid].id].tc || 1;
  const tc2 = (G, pi, I) => tc(G, I) <= 2;
  const K = CK, { U, S, N, Ed, Tk, F } = K.mkFac('D'), D = K.D;
  const knight = (G, u) => K.tribe(G, u, 'Knight');
  const guard = (G, u) => E.baseKw(G, u).includes('Guard');
  // A Drakmetamorph still in its own form, with a Dragon to become.
  const drak = (G, u) => K.tribe(G, u, 'Drakmetamorph') && !!K.dragonOf(G, u);
  const dragonIn = (G, pi, u) => K.isDragon(G, u);
  const bestOther = (G, pi, uid) => K.strongest(G, K.myUnits(G, pi).filter(u => u !== uid), pi);
  const swap = (G, a, b) => { const ca = G.c[a], cb = G.c[b], la = ca.lane, lb = cb.lane; G.ally[la] = b; G.ally[lb] = a; ca.lane = lb; cb.lane = la; E.log(G, `${E.cname(G, a)} and ${E.cname(G, b)} swap places.`); };
  const hasEdict = (G, pi) => G.players[pi].edicts.length > 0;
  // A Drakmetamorph and its Dragon: the unit, and "Burn: Transform this into ..." naming the Dragon's cost and stats.
  const B = f => { const parts = [...f.kw, ...(f.text ? [`"${f.text}"`] : [])], list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] || '';
    const s = `${/^[8]/.test(f.cost) ? 'an' : 'a'} ${f.cost}-mana ${f.atk}/${f.def} ${f.name} (Dragon)${list ? ' with ' + list : ''}`; return K.burnT(f.id, /\.["]$/.test(s) ? s : s + '.'); };
  const cards = [
    // ----- commons -----
    U('d_recruit', 'C', 1, 'Royal Recruit', 'Soldier', '1/3', ['Guard'], ''),
    U('d_herald', 'C', 1, 'Royal Herald', 'Soldier', '1/1', [], 'On play: Inspire your other unit with the highest Atk.',
      { onPlay: K.on((G, x) => { const u = bestOther(G, x.who, x.src); if (u) E.inspire(G, u); }) }),
    U('d_initiate', 'C', 1, 'Smoulderscale Page', 'Drakmetamorph', '1/2', [], '', { burn: 'f_whelp' }),
    U('d_sergeant', 'C', 2, 'Pike Sergeant', 'Soldier', '2/3', ['Retaliate'], ''),
    U('d_marksman', 'C', 2, 'Crossbow Marksman', 'Soldier', '2/2', [], 'On play: deal 1 damage to the enemy unit with the lowest remaining Def in your lanes.',
      { onPlay: K.on((G, x) => { const t = K.weakest(G, x.who); if (t) E.dmgUnit(G, t, 1, x.src); }) }),
    U('d_squire', 'C', 2, 'Ember-Blooded Squire', 'Drakmetamorph', '2/2', [], '', { burn: 'f_emberdrake' }),
    U('d_ashguard', 'C', 2, 'Ash-Scale Shieldbearer', 'Drakmetamorph Soldier', '1/3', ['Guard'], '', { burn: 'f_ashscale' }),
    U('d_gate', 'C', 2, 'Castle Gatehouse', 'Fortification', '0/6', ['Guard', 'Immobile', 'CantAttack'], 'Flank: +0/+2.',
      { aura: K.self(K.flank, { def: 2, label: 'Flank +0/+2' }) }),
    U('d_chaplain', 'C', 2, 'Chaplain of Dromok', 'Priest', '1/3', [], 'At the end of each round, remove 1 damage from each friendly unit beside this.',
      { endRound: K.on((G, x) => K.heal(G, K.beside(G, x.src), 1)) }),
    U('d_gatewarden', 'C', 2, 'Gate Warden', 'Soldier', '1/4', ['Guard'], '',
      { act: K.order(0, 2, 'none', 'Order (Cooldown 2): this gets Shielded 2.', (G, x) => K.shield(G, x.src, 2)) }),
    U('d_shieldknight', 'C', 3, 'Shieldwall Knight', 'Knight', '2/5', ['Guard'], 'Friendly units beside this get +0/+1.',
      { aura: K.others(K.besideTest, { def: 1, label: '+0/+1' }) }),
    U('d_lancer', 'C', 3, 'Cavalry Lancer', 'Knight', '3/3', ['Charge'], 'While Inspired, also Nimble.', { aura: K.self(K.insp, { kw: ['Nimble'], label: 'Inspired: Nimble' }) }),
    U('d_drillmaster', 'C', 3, 'Drillmaster', 'Knight', '2/4', [], '',
      { act: K.order(1, 0, 'friendlyUnit', 'Order (1): Inspire a friendly Soldier.', (G, x) => E.inspire(G, x.tgt.uid), { tf: (G, src, u) => K.tribe(G, u, 'Soldier') }) }),
    U('d_escort', 'C', 3, 'Royal Escort', 'Knight', '2/4', ['Guard'], 'Opposed: +1 Atk.', { aura: K.self(K.opposed, { atk: 1, label: 'Opposed +1 Atk' }) }),
    S('d_valour', 'C', 1, 'Decree of Valour', 'Sanctioned', 'friendlyUnit', 'Inspire a friendly unit. If it has Guard, Inspire it again.', (G, x) => E.inspire(G, x.tgt.uid, guard(G, x.tgt.uid) ? 2 : 1)),
    S('d_shielddrill', 'C', 1, 'Shield Drill', 'Sanctioned', 'friendlyUnit', 'A friendly unit with Guard gets Shielded 3.', (G, x) => K.shield(G, x.tgt.uid, 3), { tf: (G, pi, u) => guard(G, u) }),
    S('d_volley', 'C', 2, 'Dragonfire Volley', 'Sanctioned', 'enemyUnit', 'Deal 2 damage to an enemy unit. If you control a Dragon, deal 3 instead.',
      (G, x) => K.zap(G, x, x.tgt.uid, K.myUnits(G, x.who).some(u => K.isDragon(G, u)) ? 3 : 2)),
    S('d_rally', 'C', 2, 'Rally the Guard', 'Sanctioned', 'mySpace', 'Summon a 1/3 Royal Guard with Guard into an empty space in your lanes.', (G, x) => K.summon(G, x.who, 't_guard', x.tgt.lane)),
    N('d_banner', 'C', 1, 'Banner of House Pyrulia', 'Sanctioned', 'ally', 'Enchant a friendly space: the unit here has +1 Atk, or +2 Atk if it\'s a Dragon.',
      { spaceAura: K.on((G, en, uid) => (K.isDragon(G, uid) ? { atk: 2, label: '+2 Atk' } : { atk: 1, label: '+1 Atk' })) }),
    Ed('d_edmuster', 'C', 2, 'Edict of Muster', 'Edict. At the start of each round, Inspire your leftmost unit.', { startRound: K.on((G, x) => { const u = K.leftmost(G, x.who); if (u) E.inspire(G, u); }) }),
    Ed('d_edsanctuary', 'C', 2, 'Edict of Sanctuary', 'Edict. At the end of each round, remove 1 damage from each of your units and you gain 1 life.',
      { endRound: K.on((G, x) => { K.heal(G, K.myUnits(G, x.who), 1); E.gainLife(G, 1); }) }),
    // ----- uncommons -----
    U('d_courier', 'U', 1, 'Courier of the Capital', 'Soldier', '1/1', ['Swift'], 'On play: draw a card.', { onPlay: K.on((G, x) => E.draw(G, x.who, 1)) }),
    U('d_whelpkeeper', 'U', 1, 'Pyrulia Whelp-Keeper', 'Priest', '1/2', [], 'Each round, you can burn a second card if it\'s a Drakmetamorph.', { extraBurn: 1 }),
    U('d_coronation', 'U', 2, 'Coronation Guard', 'Knight', '2/3', ['Guard'], 'While you have an Edict, this gets +1/+1.', { aura: K.self((G, u) => hasEdict(G, E.ctl(G, u)), { atk: 1, def: 1, label: 'Edict +1/+1' }) }),
    U('d_bannerman', 'U', 2, 'Royal Bannerman', 'Soldier', '1/3', [], '',
      { act: K.order(0, 2, 'friendlyUnit', 'Order (Cooldown 2): a friendly unit beside this gets Shielded 2.', (G, x) => K.shield(G, x.tgt.uid, 2), { tf: (G, src, u) => K.beside(G, src).includes(u) }) }),
    U('d_crownherald', 'U', 2, 'Herald of the Crown', 'Soldier', '1/2', [], 'Whenever you play an Edict, Inspire this and the unit beside it with the highest Atk.',
      { onEdict: K.on((G, x) => { if (G.c[x.src].zone !== 'board') return; E.inspire(G, x.src); const b = K.strongest(G, K.beside(G, x.src), x.who); if (b) E.inspire(G, b); }) }),
    U('d_lancesquire', 'U', 2, 'Squire of the Lance', 'Soldier', '2/2', [], 'Flank: +2 Atk.', { aura: K.self(K.flank, { atk: 2, label: 'Flank +2 Atk' }) }),
    U('d_oathsworn', 'U', 2, 'Oathsworn Shieldbearer', 'Soldier', '1/4', ['Guard'], 'Whenever a friendly unit becomes Inspired, this gets Shielded 1.',
      { onInspire: K.on((G, x) => K.shield(G, x.src, 1)) }),
    U('d_drakinit', 'U', 2, 'Drakmetamorph Initiate', 'Drakmetamorph', '2/3', [], '', { burn: 'f_smoulder' }),
    U('d_firebrand', 'U', 2, 'Young Firebrand', 'Drakmetamorph', '2/1', ['Charge'], '', { burn: 'f_firebrand' }),
    U('d_tracker', 'U', 2, 'Ember-Eyed Tracker', 'Drakmetamorph', '2/2', [], 'On play: deal 1 damage to the enemy unit with the lowest remaining Def in your lanes.',
      { burn: 'f_emberhunter', onPlay: K.on((G, x) => { const t = K.weakest(G, x.who); if (t) E.dmgUnit(G, t, 1, x.src); }) }),
    U('d_skyherald', 'U', 2, 'Sky-Herald of Pyrulia', 'Drakmetamorph Soldier', '2/2', ['Mobile 2'], '', { burn: 'f_ashwing' }),
    U('d_acolyte', 'U', 2, 'Temple Acolyte', 'Priest', '1/3', [], 'At the end of each round, if you have an Edict, you gain 1 life.', { endRound: K.on((G, x) => { if (hasEdict(G, x.who)) E.gainLife(G, 1); }) }),
    U('d_veteran', 'U', 3, 'Royal Guard Veteran', 'Knight', '3/4', ['Guard', 'Retaliate'], ''),
    U('d_duelist', 'U', 3, 'Pyrulia Duelist', 'Drakmetamorph', '3/2', ['Nimble'], '', { burn: 'f_duelist' }),
    U('d_wyvern', 'U', 3, 'Wyvern Rider', 'Knight', '3/2', ['Mobile 2'], 'Slay: draw a card.', { slay: K.on((G, x) => E.draw(G, x.who, 1)) }),
    U('d_watchcaptain', 'U', 3, 'Tower Watch Captain', 'Knight', '2/4', ['Guard'], 'Friendly units with Guard beside this get +1 Atk.',
      { aura: K.others((G, s, u) => K.besideTest(G, s, u) && guard(G, u), { atk: 1, label: '+1 Atk' }) }),
    U('d_marshal', 'U', 3, 'Inspiring Marshal', 'Knight', '2/3', [], 'On play: Inspire each friendly unit beside this.', { onPlay: K.on((G, x) => { for (const u of K.beside(G, x.src)) E.inspire(G, u); }) }),
    U('d_templar', 'U', 3, 'Scale-Sworn Templar', 'Drakmetamorph Knight', '2/4', ['Guard'], '', { burn: 'f_templar' }),
    U('d_gatecaptain', 'U', 3, 'Captain of the Gate', 'Knight', '2/5', ['Guard'], '',
      { act: K.order(0, 0, 'friendlyUnit', 'Order: a friendly unit with Guard gets Empowered 2.', (G, x) => K.emp(G, x.tgt.uid, 2), { tf: (G, s, u) => guard(G, u) }) }),
    U('d_crownsguard', 'U', 3, 'Crownsguard Herald', 'Soldier', '2/3', [], '',
      { act: K.order(1, 1, 'friendlyUnit', 'Order (1, Cooldown 1): Inspire a friendly unit.', (G, x) => E.inspire(G, x.tgt.uid)) }),
    U('d_halberdier', 'U', 3, 'Crown Halberdier', 'Soldier', '3/3', [], 'Opposed: Retaliate.', { aura: K.self(K.opposed, { kw: ['Retaliate'], label: 'Opposed: Retaliate' }) }),
    U('d_surgeon', 'U', 3, 'Field Surgeon of Dromok', 'Priest', '1/4', [], '',
      { act: K.order(0, 1, 'friendlyUnit', 'Order (Cooldown 1): remove 3 damage from a friendly unit.', (G, x) => E.heal(G, x.tgt.uid, 3)) }),
    U('d_embersentry', 'U', 3, 'Ember Sentry', 'Drakmetamorph', '1/4', ['Guard'], '', { burn: 'f_warden' }),
    U('d_dragonknight', 'U', 4, 'Dragon Knight', 'Drakmetamorph Knight', '3/5', ['Guard'], '', { burn: 'f_crimson' }),
    U('d_ballista', 'U', 4, 'Siege Ballista', 'Siege', '3/4', ['Immobile'], '',
      { act: K.order(0, 1, 'enemyUnit', 'Order (Cooldown 1): deal 2 damage to the enemy unit opposite this or opposite a lane beside it.', (G, x) => E.dmgUnit(G, x.tgt.uid, 2, x.src),
        { tf: (G, src, u) => E.dist(G, G.c[u].lane, G.c[src].lane) <= 1 }) }),
    U('d_longwatch', 'U', 4, 'Knight of the Long Watch', 'Knight', '3/5', ['Guard'], '',
      { act: K.order(0, 2, 'friendlyUnit', 'Order (Cooldown 2): swap places with a friendly unit beside this. Both get Shielded 1.', (G, x) => { swap(G, x.src, x.tgt.uid); K.shield(G, [x.src, x.tgt.uid], 1); },
        { tf: (G, src, u) => K.beside(G, src).includes(u) }) }),
    U('d_lancecaptain', 'U', 4, 'Lancer Captain', 'Knight', '4/3', ['Charge'], 'Flank: Nimble.', { aura: K.self(K.flank, { kw: ['Nimble'], label: 'Flank: Nimble' }) }),
    U('d_bannerknight', 'U', 4, 'Banner Knight of Pyrulia', 'Knight', '3/4', [], 'Inspired friendly units beside this have Retaliate.',
      { aura: K.others((G, s, u) => K.besideTest(G, s, u) && K.insp(G, u), { kw: ['Retaliate'], label: 'Retaliate' }) }),
    U('d_sentinel', 'U', 5, 'Royal Guard Sentinel', 'Knight', '3/7', ['Guard'], '',
      { act: K.order(0, 2, 'none', 'Order (Cooldown 2): friendly units with Guard get Shielded 2.', (G, x) => K.shield(G, K.friends(G).filter(u => guard(G, u)), 2)) }),
    U('d_paladin', 'U', 5, 'Paladin of Dromok', 'Knight', '4/5', ['Guard'], 'On play: Inspire each other friendly Knight.',
      { onPlay: K.on((G, x) => { for (const u of K.friends(G)) if (u !== x.src && knight(G, u)) E.inspire(G, u); }) }),
    S('d_awaken', 'U', 1, 'Awaken the Blood', 'Sanctioned', 'none', 'Draw the Dragon nearest the top of your deck. If there\'s no Dragon in your deck, draw a card.',
      (G, x) => { if (!K.drawDragon(G, x.who)) E.draw(G, x.who, 1); }),
    S('d_holdline', 'U', 1, 'Hold the Line', 'Sanctioned', 'none', 'Friendly units with Guard get Shielded 2 and Retaliate this round.',
      (G) => { for (const u of K.friends(G)) if (guard(G, u)) { K.shield(G, u, 2); K.give(G, u, 'Retaliate', 'Hold the Line', 'round'); } }),
    S('d_steady', 'U', 1, 'Steady the Shields', 'Sanctioned', 'friendlyUnit', 'A friendly unit gets Shielded 2. Its Order is ready again (its cooldown ends).',
      (G, x) => { K.shield(G, x.tgt.uid, 2); Object.assign(G.c[x.tgt.uid], { cdUntil: 0, actUsed: false }); }),
    S('d_horn', 'U', 1, 'Rallying Horn', 'Sanctioned', 'none', 'Inspire your leftmost and rightmost units.',
      (G, x) => { const a = K.leftmost(G, x.who), b = K.rightmost(G, x.who); if (a) E.inspire(G, a); if (b && b !== a) E.inspire(G, b); }),
    S('d_scales', 'U', 2, 'Scales of the Dragonlord', 'Sanctioned', 'none', 'Each Drakmetamorph in your hand Transforms into its Dragon.',
      (G, x) => { for (const u of G.players[x.who].hand.slice()) if (drak(G, u)) E.transformCard(G, u, K.dragonOf(G, u)); }),
    S('d_knighting', 'U', 2, 'Knighting Ceremony', 'Sanctioned', 'friendlyUnit', 'Inspire a friendly unit twice. It gains Guard.', (G, x) => { E.inspire(G, x.tgt.uid, 2); K.give(G, x.tgt.uid, 'Guard', 'Knighting Ceremony'); }),
    S('d_muster', 'U', 2, 'Call to Muster', 'Sanctioned', 'none', 'Summon a 1/3 Royal Guard into each of your empty shared lanes.',
      (G, x) => { for (const l of K.shared(G, x.who)) if (!G.ally[l]) E.summon(G, 'a', x.who, 't_guard', l, '→'); }),
    S('d_due', 'U', 2, 'Dragon\'s Due', 'Sanctioned', 'friendlyUnit', 'A friendly Dragon gets +2/+2. If it destroys a unit this round, draw a card.',
      (G, x) => { K.buff(G, x.tgt.uid, 2, 2, 'Dragon\'s Due'); G.c[x.tgt.uid].dueDraw = G.round; }, { tf: (G, pi, u) => K.isDragon(G, u) }),
    S('d_decree', 'U', 2, 'Royal Decree', 'Sanctioned', 'intent', 'Cancel an enemy intent with threat cost 2 or less. Inspire your unit with the highest Atk.',
      (G, x) => { E.cancelI(G, x.who, E.chosenIntent(G, x.tgt)); const u = K.strongest(G, K.myUnits(G, x.who), x.who); if (u) E.inspire(G, u); }, { tf: tc2 }),
    S('d_wyrmfire', 'U', 3, 'Wyrmfire Breath', 'Sanctioned', 'enemyUnit', 'Deal 3 damage to an enemy unit and 1 damage to each enemy unit beside it. If you control a Dragon, deal 2 to those instead.',
      (G, x) => { const side = K.beside(G, x.tgt.uid), n = K.myUnits(G, x.who).some(u => K.isDragon(G, u)) ? 2 : 1; K.zap(G, x, x.tgt.uid, 3); for (const u of side) K.zap(G, x, u, n); }),
    S('d_crowncharge', 'U', 3, 'Charge of the Crown', 'Sanctioned', 'none', 'Inspired friendly units get Empowered 2 and Charge this round.',
      (G) => { for (const u of K.friends(G)) if (K.insp(G, u)) { K.emp(G, u, 2); K.give(G, u, 'Charge', 'Charge of the Crown', 'round'); } }),
    N('d_battlements', 'U', 2, 'Crystal Battlements', 'Sanctioned', 'ally', 'Enchant a friendly space: the unit here has Guard and +0/+2.', { spaceAura: K.on(() => ({ def: 2, kw: ['Guard'], label: 'Guard, +0/+2' })) }),
    N('d_roost', 'U', 2, 'Dragon\'s Roost', 'Sanctioned', 'ally', 'Enchant one of your shared lanes: a Dragon here has +2 Atk.',
      { where: (G, pi, l) => K.shared(G, pi).includes(l), spaceAura: K.on((G, en, uid) => (K.isDragon(G, uid) ? { atk: 2, label: '+2 Atk' } : null)) }),
    Ed('d_eddragonlord', 'U', 2, 'Edict of the Dragonlord', 'Edict. Your Dragons cost 1 less.', { costMod: (G, pi, uid) => (dragonIn(G, pi, uid) ? -1 : 0) }),
    Ed('d_edcrown', 'U', 3, 'Edict of the Crown', 'Edict. Your units with Guard get +1/+1.', { aura: (G, pi, uid) => (G.c[uid].side === 'a' && E.ctl(G, uid) === pi && guard(G, uid) ? { atk: 1, def: 1, label: '+1/+1' } : null) }),
    Ed('d_edvalour', 'U', 3, 'Edict of Valour', 'Edict. Whenever a friendly unit becomes Inspired, it also gets Shielded 2.', { onInspire: K.on((G, x) => K.shield(G, x.data.uid, 2)) }),
    Ed('d_edreadiness', 'U', 3, 'Edict of Readiness', 'Edict. Your Orders\' cooldowns are 1 shorter (minimum 1), and the first Order you use each round costs 1 less.', { cdMod: 1, firstOrder: 1 }),
    Ed('d_edhunt', 'U', 3, 'Edict of the Hunt', 'Edict. Whenever a friendly Dragon destroys a unit, deal 1 damage to each enemy unit beside where it stood.',
      { onSlay: K.on((G, x) => { if (!G.c[x.data.by] || !K.isDragon(G, x.data.by)) return; for (const u of K.besideLane(G, x.data.lane, 'e')) E.dmgUnit(G, u, 1, x.src); }) }),
    // ----- rares -----
    U('d_pilgrim', 'R', 2, 'Dragon Tower Pilgrim', 'Priest', '1/3', [], 'Whenever you play an Edict, draw a card.', { onEdict: K.on((G, x) => E.draw(G, x.who, 1)) }),
    U('d_ambrel', 'R', 3, 'Lady Ambrel, Voice of Dromok', 'Priest', '2/4', [], 'Whenever an Inspired friendly unit is destroyed, Inspire each friendly unit beside where it stood twice.',
      { onDie: K.on((G, x) => { if (x.data.side !== 'a' || !x.data.insp || G.c[x.src].zone !== 'board') return; for (const u of K.besideLane(G, x.data.lane)) E.inspire(G, u, 2); }) }),
    U('d_towerkeeper', 'R', 3, 'Keeper of the Dragon Tower', 'Drakmetamorph Priest', '1/5', ['Guard'], 'Your Dragons get +1/+1.',
      { burn: 'f_elderwyrm', aura: K.others((G, s, u) => K.isDragon(G, u), { atk: 1, def: 1, label: '+1/+1' }) }),
    U('d_varen', 'R', 4, 'Knight-Commander Varen', 'Knight', '3/4', ['Charge'], '',
      { act: K.order(0, 1, 'none', 'Order (Cooldown 1): Inspire each friendly Knight.', (G) => { for (const u of K.friends(G)) if (knight(G, u)) E.inspire(G, u); }) }),
    U('d_matriarch', 'R', 4, 'Pyrulia Matriarch', 'Drakmetamorph', '3/5', [], 'Whenever you burn a Drakmetamorph, draw a card.',
      { burn: 'f_elder', onBurn: K.on((G, x) => { if (G.c[x.src].zone === 'board' && x.data.drak) E.draw(G, x.who, 1); }) }),
    U('d_heir', 'R', 4, 'Heir of Dromok', 'Drakmetamorph Knight', '3/4', ['Charge'], '', { burn: 'f_scion' }),
    U('d_phalanx', 'R', 5, 'Royal Guard Phalanx', 'Knight', '4/7', ['Guard'], 'Friendly units with Guard beside this have Retaliate.',
      { aura: K.others((G, s, u) => K.besideTest(G, s, u) && guard(G, u), { kw: ['Retaliate'], label: 'Retaliate' }),
        act: K.order(0, 3, 'none', 'Order (Cooldown 3): summon a 1/3 Royal Guard into an empty space beside this.', (G, x) => K.summonBeside(G, x.who, x.src, 't_guard'), { tf: null }) }),
    U('d_wyrmguard', 'R', 5, 'Wyrmguard Champion', 'Drakmetamorph Knight', '4/5', ['Guard'], '', { burn: 'f_wyrmguard' }),
    S('d_lastcharge', 'R', 3, 'The Last Charge', 'Sanctioned', 'none', 'Friendly units get +2 Atk and Charge this round. Inspired units also get Nimble.',
      (G) => { for (const u of K.friends(G)) { K.emp(G, u, 2); K.give(G, u, K.insp(G, u) ? ['Charge', 'Nimble'] : ['Charge'], 'The Last Charge', 'round'); } }),
    S('d_mandate', 'R', 4, 'Dragonlord\'s Mandate', 'Sanctioned', 'none', 'Each friendly Drakmetamorph on the Board Transforms into its Dragon until it leaves the Board. They get Charge this round.',
      (G) => { for (const u of K.friends(G)) if (drak(G, u)) { E.transform(G, u, K.dragonOf(G, u)); K.give(G, u, 'Charge', 'Dragonlord\'s Mandate', 'round'); } }),
    Ed('d_edtreasury', 'R', 3, 'Edict of the Crown Treasury', 'Edict. At the start of each round, if you control 3 or more Inspired units, you have 1 more mana this round and draw a card.',
      { startRound: K.on((G, x) => { if (K.myUnits(G, x.who).filter(u => K.insp(G, u)).length >= 3) { E.gainMana(G, x.who, 1); E.draw(G, x.who, 1); } }) }),
    Ed('d_charter', 'R', 4, 'The Great Charter', 'Edict. You can have 3 Edicts instead of 2. Whenever you play an Edict, Inspire each friendly unit.',
      { edictSlots: 1, onEdict: K.on((G, x) => { for (const u of K.myUnits(G, x.who)) E.inspire(G, u); }) }),
  ];
  const sigs = [
    S('s_rescue', 'S', 2, 'Rescue Mission', 'Sanctioned', 'friendlyUnit', 'Summon a 1/3 Royal Guard with Guard into each empty space beside a friendly unit. That unit gets Shielded 2.',
      (G, x) => { const l = G.c[x.tgt.uid].lane; for (const a of E.adj(G, l)) if (!G.ally[a] && E.lanesOf(G, x.who).includes(a)) E.summon(G, 'a', x.who, 't_guard', a, '→'); K.shield(G, x.tgt.uid, 2); }),
    // You choose the first intent; the rest of the 5 threat cost goes on the costliest other revealed intents that still fit.
    S('s_peace', 'S', 0, 'The Gentle King\'s Peace', 'Sanctioned', 'intent', 'Select enemy intents with total threat cost 5 or less. Cancel them and gain 2 life.',
      (G, x) => {
        const first = E.chosenIntent(G, x.tgt); if (!first) { E.cancelI(G, x.who, null); return; }
        let left = 5 - tc(G, first); E.cancelI(G, x.who, first);
        const rest = G.intents.filter(I => !I.done && !I.hidden && !I.locked).sort((a, b) => tc(G, b) - tc(G, a) || (a.for === x.who ? -1 : 0) - (b.for === x.who ? -1 : 0));
        for (const I of rest) if (tc(G, I) <= left) { left -= tc(G, I); E.cancelI(G, x.who, I); }
        E.gainLife(G, 2);
      }, { tf: (G, pi, I) => tc(G, I) <= 5 }),
    S('s_wings', 'S', 1, 'Wings of the Dragonlord', 'Sanctioned', 'friendlyUnit', 'A friendly unit gets +1 Atk and Overrun. Move each Dragon in your deck 3 spaces towards the top.',
      (G, x) => { K.buff(G, x.tgt.uid, 1, 0, 'Wings of the Dragonlord'); K.give(G, x.tgt.uid, 'Overrun', 'Wings of the Dragonlord'); K.raiseDragons(G, x.who, 3); }),
  ];
  // Dragon forms: what a Drakmetamorph becomes when it's burned (or Transformed by a card). Each has a cost, so it can be played from hand.
  const DF = (id, name, cost, ad, kw, text, x = {}) => ({ ...F(id, name, ad, kw, text, x), cost });
  const tokens = [
    Tk('t_guard', 'Royal Guard', 'Soldier', '1/3', ['Guard']),
    DF('f_whelp', 'Smoulder Whelp', 3, '3/4', ['Swift'], ''),
    DF('f_emberdrake', 'Ember Drake', 4, '5/4', ['Overrun'], ''),
    DF('f_ashscale', 'Ash-Scale Drake', 4, '3/6', ['Guard', 'Retaliate'], '', { art: 'd_hatchling' }),
    DF('f_smoulder', 'Smoulder Drake', 4, '4/5', ['Retaliate'], ''),
    DF('f_firebrand', 'Firebrand Drake', 4, '5/3', ['Charge'], ''),
    DF('f_emberhunter', 'Emberscale Hunter', 5, '5/5', [], 'Slay: gets +1/+1 and can Mobilise again this round.',
      { art: 'd_emberhunter', slay: K.on((G, x) => { K.buff(G, x.src, 1, 1, 'Slay'); if (G.c[x.src].zone === 'board') G.c[x.src].extraMob++; }) }),
    DF('f_ashwing', 'Ashwing Drake', 5, '5/5', ['Mobile 2'], 'Slay: deal 2 damage to the enemy\'s life.', { art: 'd_ashwing', slay: K.on((G, x) => E.dmgLife(G, 'e', 2, x.src)) }),
    DF('f_duelist', 'Duelist Drake', 5, '6/4', ['Nimble', 'Swift'], 'Slay: Inspire this.', { slay: K.on((G, x) => E.inspire(G, x.src)) }),
    DF('f_templar', 'Templar Drake', 5, '5/7', ['Guard', 'Retaliate'], ''),
    DF('f_warden', 'Ember Warden', 5, '5/6', ['Guard'], 'On play: deal 2 damage to the enemy unit opposite this.', { onPlay: K.on((G, x) => { const o = K.opp(G, x.src); if (o) E.dmgUnit(G, o, 2, x.src); }) }),
    DF('f_crimson', 'Crimson Dragon', 6, '7/7', ['Overrun'], 'Slay: Inspire each friendly unit beside this.', { slay: K.on((G, x) => { for (const u of K.beside(G, x.src)) E.inspire(G, u); }) }),
    DF('f_scion', 'Scion of Dromok', 7, '8/7', ['Overrun', 'Nimble'], 'Slay: can Mobilise again this round (once per round).',
      { art: 'd_scion', slay: K.on((G, x) => { const c = G.c[x.src]; if (c.zone === 'board' && c.slayR !== G.round) { c.slayR = G.round; c.extraMob++; } }) }),
    DF('f_wyrmguard', 'Wyrmguard Dragon', 7, '8/8', ['Guard'], 'Slay: friendly units get Shielded 2.', { slay: K.on((G) => K.shield(G, K.friends(G), 2)) }),
    DF('f_elder', 'Elder Flame Dragon', 8, '9/9', ['Overrun'], 'On play: each other friendly Dragon gets +2/+2.',
      { onPlay: K.on((G, x) => { for (const u of K.friends(G)) if (u !== x.src && K.isDragon(G, u)) K.buff(G, u, 2, 2, 'Elder Flame Dragon'); }) }),
    DF('f_elderwyrm', 'Elder Wyrm of the Tower', 8, '8/9', ['Overrun'], 'Slay: Inspire each friendly unit.', { art: 'd_elderwyrm', slay: K.on((G) => { for (const u of K.friends(G)) E.inspire(G, u); }) }),
  ];
  // Write each Drakmetamorph's Burn line from its Dragon.
  for (const d of cards) if (typeof d.burn === 'string') d.burn = B(tokens.find(t => t.id === d.burn));
  const isK = (d, t) => ((d.tribe || '') + ' ').includes(t);
  const rulers = [
    { id: 'r_minsabre', fac: 'D', type: 'ruler', name: 'Lord Minsabre', title: 'Commander of the Royal Guard', sig: 's_rescue', sigN: 1,
      passive: 'Your units with Guard get +1/+1.',
      deckRule: { text: 'Your deck may contain 3 copies of each Soldier and Knight unit, whatever its rarity.', lim: d => (d.type === 'unit' && (isK(d, 'Soldier') || isK(d, 'Knight')) ? 3 : null) },
      aura(G, pi, uid) { if (G.c[uid].side === 'a' && E.ctl(G, uid) === pi && guard(G, uid)) return { atk: 1, def: 1, label: '+1/+1' }; } },
    { id: 'r_luthric', fac: 'D', type: 'ruler', name: 'King Luthric II', title: 'the Gentle, remembered', sig: 's_peace', sigN: 1, sigOnce: true,
      passive: 'Your Edicts cost 1 less. Each time you play an Edict, each ally plays it for free. An ally can only have one of these at a time, and it doesn\'t use one of their Edict slots.',
      deckRule: { text: 'Your deck can\'t contain Forbidden spells. It may include up to 4 Sanctioned or Folk cards from any faction.', forbid: d => d.school === 'Forbidden', extra: d => d.school === 'Sanctioned' || d.school === 'Folk', extraMax: 4 },
      costMod(G, pi, uid) { return D(G.c[uid].id).edict ? -1 : 0; },
      shareEdicts: true },
    { id: 'r_aldric', fac: 'D', type: 'ruler', name: 'Prince Aldric Pyrulia', title: 'the Ember Heir', sig: 's_wings', sigN: 2, sigOnce: true,
      passive: 'Your burned cards cost 1 less. Your Dragons have "Slay: gets +1/+1."',
      deckRule: { text: 'Your deck is 25 cards and must contain at least 6 Drakmetamorphs.', size: 25, req: [{ text: 'at least 6 Drakmetamorphs', n: 6, test: d => isK(d, 'Drakmetamorph') }] },
      costMod(G, pi, uid) { return G.c[uid].burned ? -1 : 0; },
      onSlay: K.on((G, x) => { const k = x.data.by; if (k && G.c[k].zone === 'board' && G.c[k].side === 'a' && K.isDragon(G, k)) K.buff(G, k, 1, 1, 'Slay'); }) },
  ];
  FAC.D = { cards, sigs, tokens, rulers };
})();
