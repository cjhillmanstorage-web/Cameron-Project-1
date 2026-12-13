// Lómen: the elven forest-realm of Queen Ithilwen and the Council of Oracles.
// Lock, Reveal, Ambush, Shift, Day/Night forms, Grow, traps on enemy spaces.
'use strict';
(function () {
  const K = CK, { U, S, N, Tk } = K.mkFac('L'), D = K.D;
  const night = G => !!G.night, day = G => !G.night;
  const atNight = L => K.self(G => night(G), L), atDay = L => K.self(G => day(G), L);
  const forms = (dL, nL) => ({ fn(G, src, uid) { if (src === uid && G.c[uid].zone === 'board') return night(G) ? nL : dL; } });
  const hasGrow = (G, u) => E.stats(G, u).kw.includes('Grow');
  const amb = (text, f) => ({ ambush: { text: 'Ambush: ' + text, fn: f.fn || f } });
  const by = x => { const u = x.data && x.data.by; return u && x.G.c[u] && x.G.c[u].zone === 'board' ? u : null; };
  const withG = f => K.on((G, x) => { x.G = G; f(G, x); });
  const shiftOpp = (G, uid) => { const t = K.opp(G, uid); if (t) E.shift(G, t); };
  const shiftAway = (G, uid) => { const l = G.c[uid].lane; for (const a of E.adj(G, l)) { const t = G.enemy[a]; if (t) E.shift(G, t, Math.sign(a - l)); } };
  const gainGrow = (G, u, src) => K.give(G, u, 'Grow', src || 'Grow');
  const boar = (G, pi, lane, id, over) => { const u = E.summon(G, 'a', pi, id, lane, '→'); if (u && over) K.give(G, u, 'Overrun', 'Ride of Nyphoros'); return u; };
  const trap = (G, x) => { const l = G.c[x.src].lane; return x.data.uid && G.c[x.data.uid].side === 'e' && G.c[x.data.uid].lane === l ? x.data.uid : null; };
  const spend = (G, en) => { E.log(G, `${E.cname(G, en)} is used up.`); E.toGrave(G, en); };
  const lockFoe = (G, pi, maxAtk) => { const t = K.foesIn(G, pi).filter(u => !E.locked(G, u) && E.stats(G, u).atk <= maxAtk).sort(K.byAtk(G))[0]; if (t) E.lock(G, t); };
  const cards = [
    // ----- commons -----
    U('l_sapling', 'C', 0, 'Dryad Sapling', 'Dryad', '0/3', ['Grow'], ''),
    U('l_scout', 'C', 1, 'Elven Scout', 'Elf', '1/1', [], 'On play: Reveal.', { onPlay: K.on((G, x) => E.revealOne(G, x.who)) }),
    U('l_sprite', 'C', 1, 'Glade Sprite', 'Spirit', '1/1', [], 'Day: Mobile 2. Night: Lurk.', { aura: forms({ kw: ['Mobile 2'], label: 'Day: Mobile 2' }, { kw: ['Lurk'], label: 'Night: Lurk' }) }),
    U('l_ranger', 'C', 2, 'Wildwood Ranger', 'Elf', '2/2', [], '', amb('deal 2 damage to the enemy unit that triggered this.', withG((G, x) => { const u = by(x); if (u) E.dmgUnit(G, u, 2, x.src); }))),
    U('l_keeper', 'C', 2, 'Grove Keeper', 'Elf', '1/2', ['Grow'], '', { act: K.order(0, 2, 'friendlyUnit', 'Order (Cooldown 2): a friendly unit gains Grow.', (G, x) => gainGrow(G, x.tgt.uid, 'Grove Keeper')) }),
    U('l_moonarcher', 'C', 2, 'Moonlit Archer', 'Elf', '2/1', [], 'Night: +2 Atk.', { aura: atNight({ atk: 2, label: 'Night: +2 Atk' }) }),
    U('l_boarling', 'C', 2, 'Thicket Boarling', 'Beast', '2/2', ['Charge'], 'On play: Shift the enemy unit opposite this.', { onPlay: K.on((G, x) => shiftOpp(G, x.src)) }),
    U('l_watcher', 'C', 2, 'Hedge Watcher', 'Elf', '1/3', [], '', amb('Lock the enemy unit that triggered this.', withG((G, x) => { const u = by(x); if (u) E.lock(G, u); }))),
    U('l_warden', 'C', 3, 'Sylvan Warden', 'Elf', '2/3', ['Guard', 'Grow'], ''),
    U('l_lurker', 'C', 3, 'Thornbriar Lurker', 'Treant', '2/4', ['Grow'], '', amb('this gets Shielded 3.', K.on((G, x) => K.shield(G, x.src, 3)).fn)),
    U('l_elk', 'C', 3, 'Dusk Elk', 'Beast', '3/3', [], 'Dayform: Charge. Nightform: Lurk and +0/+2.', { aura: forms({ kw: ['Charge'], label: 'Dayform: Charge' }, { def: 2, kw: ['Lurk'], label: 'Nightform: Lurk, +0/+2' }) }),
    S('l_dream', 'C', 1, 'Prophetic Dream', 'Folk', 'none', 'Reveal. Draw a card.', (G, x) => { E.revealOne(G, x.who); E.draw(G, x.who, 1); }),
    S('l_wildgrowth', 'C', 1, 'Wild Growth', 'Folk', 'friendlyUnit', 'A friendly unit gains Grow and gets +1/+1.', (G, x) => { gainGrow(G, x.tgt.uid, 'Wild Growth'); K.buff(G, x.tgt.uid, 1, 1, 'Wild Growth'); }),
    S('l_gust', 'C', 1, 'Gust of Leaves', 'Folk', 'enemyUnit', 'Shift an enemy unit. It gets Weakened 1.', (G, x) => { E.shift(G, x.tgt.uid); E.status(G, x.tgt.uid, 'weak', 1); }),
    S('l_glimpse', 'C', 2, 'Glimpse of Sylmorin', 'Folk', 'none', 'Lock an enemy intent with threat cost 2 or less.', (G, x) => E.lockIntent(G, x.who, 2)),
    S('l_rampage', 'C', 2, 'Nyphoros\' Rampage', 'Folk', 'friendlyUnit', 'A friendly Beast gets Empowered 2 and Overrun this round.', (G, x) => { K.emp(G, x.tgt.uid, 2); K.give(G, x.tgt.uid, 'Overrun', 'Nyphoros\' Rampage', 'round'); }, { tf: (G, pi, u) => K.tribe(G, u, 'Beast') }),
    N('l_snare', 'C', 1, 'Bramble Snare', 'Folk', 'enemy', 'Enchant an enemy space: the next unit that enters or is Shifted here takes 2 damage.', { onEnter: K.on((G, x) => { const u = trap(G, x); if (u) { E.dmgUnit(G, u, 2, x.src); spend(G, x.src); } }) }),
    N('l_mossy', 'C', 1, 'Mossy Ground', 'Folk', 'ally', 'Enchant a friendly space: the unit here has Grow.', { spaceAura: K.on(() => ({ kw: ['Grow'], label: 'Grow' })) }),
    N('l_thornpit', 'C', 2, 'Thorn Pit', 'Folk', 'enemy', 'Enchant an enemy space: the unit here has −1 Atk. A unit Shifted into this space takes 2 damage.',
      { spaceAura: K.on(() => ({ atk: -1, label: '−1 Atk' })), onEnter: K.on((G, x) => { const u = trap(G, x); if (u && x.data.shift) E.dmgUnit(G, u, 2, x.src); }) }),
    N('l_glade', 'C', 2, 'Moonlit Glade', 'Folk', 'ally', 'Enchant a friendly space: at Night, the unit here has +2 Atk.', { spaceAura: K.on(G => (night(G) ? { atk: 2, label: 'Night: +2 Atk' } : null)) }),
    // ----- uncommons -----
    U('l_wisp', 'U', 1, 'Fen Wisp', 'Spirit', '1/1', ['Ethereal'], 'On play: Lock an enemy unit with 2 or less Atk.', { onPlay: K.on((G, x) => lockFoe(G, x.who, 2)) }),
    U('l_acolyte', 'U', 2, 'Acolyte of Sylmorin', 'Elf', '1/3', [], '', { act: K.order(0, 2, 'none', 'Order (Cooldown 2): Reveal.', (G, x) => E.revealOne(G, x.who)) }),
    U('l_hound', 'U', 2, 'Briar Hound', 'Beast', '2/2', [], '', amb('deal 1 damage to the triggering unit and Shift it.', withG((G, x) => { const u = by(x); if (u) { E.dmgUnit(G, u, 1, x.src); E.shift(G, u); } }))),
    U('l_huntress', 'U', 2, 'Moonshade Huntress', 'Elf', '2/2', [], 'Night: +1 Atk and Sneak.', { aura: atNight({ atk: 1, kw: ['Sneak'], label: 'Night: +1 Atk, Sneak' }) }),
    U('l_dancer', 'U', 2, 'Sunleaf Dancer', 'Elf', '2/2', [], 'Day: Nimble. Night: Lurk.', { aura: forms({ kw: ['Nimble'], label: 'Day: Nimble' }, { kw: ['Lurk'], label: 'Night: Lurk' }) }),
    U('l_toad', 'U', 2, 'Mosshide Toad', 'Beast', '1/3', [], '', amb('Stun the triggering unit.', withG((G, x) => { const u = by(x); if (u) E.status(G, u, 'stun', 1); }))),
    U('l_dewdrop', 'U', 2, 'Dewdrop Dryad', 'Dryad', '1/2', ['Grow'], 'Day: at the end of each round, remove 1 damage from friendly units beside this.', { endRound: K.on((G, x) => { if (day(G)) K.heal(G, K.beside(G, x.src), 1); }) }),
    U('l_duelist', 'U', 3, 'Lómenethril Duelist', 'Elf', '3/3', ['Nimble'], 'Opposed: +1 Atk.', { aura: K.self(K.opposed, { atk: 1, label: 'Opposed +1 Atk' }) }),
    U('l_spiritstag', 'U', 3, 'Spirit Stag', 'Spirit', '2/3', [], 'Dayform: Mobile 2. Nightform: Teleport and +1 Atk.', { aura: forms({ kw: ['Mobile 2'], label: 'Dayform: Mobile 2' }, { atk: 1, kw: ['Teleport'], label: 'Nightform: Teleport, +1 Atk' }) }),
    U('l_seerapp', 'U', 3, 'Seer\'s Apprentice', 'Elf', '2/3', [], 'On play: Reveal. If that revealed a hidden boss intent, Lock it.',
      { onPlay: K.on((G, x) => { const I = E.revealOne(G, x.who); if (I && G.foes[I.foe] && G.foes[I.foe].boss) { I.locked = true; E.log(G, `${E.cname(G, I.uid)} is Locked: it won't resolve this round.`, 'good'); E.fire(G, x.who, 'onCancel', { uid: I.uid }, 'an intent was Locked'); } }) }),
    U('l_lasher', 'U', 3, 'Vine Lasher', 'Treant', '2/4', [], '', { act: K.order(0, 1, 'none', 'Order (Cooldown 1): Shift the enemy unit opposite this.', (G, x) => shiftOpp(G, x.src)) }),
    U('l_rootwarden', 'U', 3, 'Rootwarden', 'Treant', '1/5', ['Guard', 'Grow', 'Immobile'], ''),
    U('l_fae', 'U', 3, 'Fae Trickster', 'Spirit', '2/2', [], '',
      { act: K.order(0, 2, 'none', 'Order (Cooldown 2): swap the enemy unit opposite this with the enemy unit (or empty space) opposite a lane beside it.', (G, x) => { const l = G.c[x.src].lane; E.swapEnemy(G, l, l + 1 < G.N ? l + 1 : l - 1); }) }),
    U('l_owl', 'U', 3, 'Owl of Sylmorin', 'Spirit', '1/3', ['Lurk'], 'At the start of each round, Reveal.', { startRound: K.on((G, x) => E.revealOne(G, x.who)) }),
    U('l_gloomroot', 'U', 3, 'Gloomroot Ambusher', 'Treant', '3/3', [], '', amb('Lock the triggering unit. This gains Grow.', withG((G, x) => { const u = by(x); if (u) E.lock(G, u); gainGrow(G, x.src, 'Gloomroot Ambusher'); }))),
    U('l_wolf', 'U', 3, 'Wolf of the Wild Hunt', 'Beast', '3/2', ['Charge'], 'Night: Overrun.', { aura: atNight({ kw: ['Overrun'], label: 'Night: Overrun' }) }),
    U('l_moths', 'U', 3, 'Lantern Moth Swarm', 'Spirit', '2/2', [], 'Night: Lurk. On play: if it\'s Night, Reveal and draw a card.',
      { aura: atNight({ kw: ['Lurk'], label: 'Night: Lurk' }), onPlay: K.on((G, x) => { if (night(G)) { E.revealOne(G, x.who); E.draw(G, x.who, 1); } }) }),
    U('l_thornback', 'U', 4, 'Thornback Boar', 'Beast', '4/4', ['Overrun'], 'On play: Shift the enemy unit opposite this.', { onPlay: K.on((G, x) => shiftOpp(G, x.src)) }),
    U('l_seer', 'U', 4, 'Seer of the Council', 'Elf', '2/4', [], 'Whenever an enemy intent is Locked or cancelled, draw a card (once per round).',
      { onCancel: K.on((G, x) => { const c = G.c[x.src]; if (c.seerR !== G.round) { c.seerR = G.round; E.draw(G, x.who, 1); } }) }),
    U('l_moonblade', 'U', 4, 'Moonblade Sentinel', 'Elf', '3/4', [], 'Dayform: Guard. Nightform: +2 Atk and Sneak.', { aura: forms({ kw: ['Guard'], label: 'Dayform: Guard' }, { atk: 2, kw: ['Sneak'], label: 'Nightform: +2 Atk, Sneak' }) }),
    U('l_hunttreant', 'U', 4, 'Hunting Treant', 'Treant', '3/5', ['Grow'], '',
      { act: K.order(0, 2, 'enemyUnit', 'Order (Cooldown 2): Shift an enemy unit toward this lane, into the space opposite this if it\'s empty.', (G, x) => E.shiftToward(G, x.tgt.uid, G.c[x.src].lane), { tf: (G, src, u) => G.c[u].lane !== G.c[src].lane }) }),
    U('l_hiddenblade', 'U', 4, 'Hidden Blade of Lómen', 'Elf', '4/2', [], '', amb('destroy the triggering unit if it has 3 or less Def.', withG((G, x) => { const u = by(x); if (u && E.stats(G, u).def <= 3) E.destroy(G, u, 'by Hidden Blade of Lómen'); }))),
    U('l_mistwalker', 'U', 4, 'Mistwalker', 'Spirit', '3/3', ['Teleport'], 'Night: Lurk.', { aura: atNight({ kw: ['Lurk'], label: 'Night: Lurk' }) }),
    U('l_eldertreant', 'U', 5, 'Elder Treant', 'Treant', '3/7', ['Guard', 'Grow'], '', { act: K.order(0, 2, 'none', 'Order (Cooldown 2): friendly units beside this gain Grow.', (G, x) => { for (const u of K.beside(G, x.src)) gainGrow(G, u, 'Elder Treant'); }) }),
    U('l_stormhorn', 'U', 5, 'Stormhorn Elk', 'Beast', '5/4', ['Charge'], 'On play: Shift the enemy units opposite the lanes beside this away from it.', { onPlay: K.on((G, x) => shiftAway(G, x.src)) }),
    U('l_oracleguard', 'U', 5, 'Oracle Guard', 'Elf', '3/5', ['Guard'], 'On play: Lock an enemy intent.', { onPlay: K.on((G, x) => E.lockIntent(G, x.who)) }),
    U('l_moonwell', 'U', 6, 'Moonwell Guardian', 'Treant', '4/7', ['Guard', 'Grow'], 'Night: Retaliate.', { aura: atNight({ kw: ['Retaliate'], label: 'Night: Retaliate' }) }),
    S('l_entangle', 'U', 1, 'Entangle', 'Folk', 'enemyUnit', 'Lock an enemy unit with 3 or less Atk.', (G, x) => E.lock(G, x.tgt.uid), { tf: (G, pi, u) => E.stats(G, u).atk <= 3 }),
    S('l_nightfall', 'U', 1, 'Nightfall', 'Folk', 'none', 'It becomes Night. Draw a card.', (G, x) => { E.setNight(G, true); E.draw(G, x.who, 1); }),
    S('l_dawn', 'U', 1, 'Dawnbreak', 'Folk', 'friendlyUnit', 'It becomes Day. A friendly unit gets Shielded 2.', (G, x) => { E.setNight(G, false); K.shield(G, x.tgt.uid, 2); }),
    S('l_shadowpath', 'U', 1, 'Shadowed Path', 'Folk', 'none', 'Your next Ambush unit this round costs 2 less. Draw a card.', (G, x) => { E.addDisc(G, x.who, 'amb', 2); E.draw(G, x.who, 1); }),
    S('l_bloom', 'U', 2, 'Bloom', 'Folk', 'none', 'Friendly units with Grow get +1/+1.', (G, x) => { for (const u of K.myUnits(G, x.who)) if (hasGrow(G, u)) K.buff(G, u, 1, 1, 'Bloom'); }),
    S('l_riptide', 'U', 2, 'Riptide of Leaves', 'Folk', 'enemyUnit', 'Shift two enemy units.', (G, x) => { E.shift(G, x.tgt.uid); const o = K.foesIn(G, x.who).find(u => u !== x.tgt.uid && E.adj(G, G.c[u].lane).some(l => !G.enemy[l])); if (o) E.shift(G, o); }),
    S('l_secondsight', 'U', 2, 'Second Sight', 'Folk', 'none', 'Reveal twice. Then Lock a revealed enemy intent with threat cost 1.', (G, x) => { E.revealOne(G, x.who); E.revealOne(G, x.who); E.lockIntent(G, x.who, 1); }),
    S('l_lure', 'U', 2, 'Hunter\'s Lure', 'Folk', 'enemyUnit', 'Shift an enemy unit into the empty space opposite a friendly unit. That friendly unit gets Empowered 2.',
      (G, x) => { const u = x.tgt.uid, l = G.c[u].lane, to = E.adj(G, l).find(a => !G.enemy[a] && K.vis(G, G.ally[a])); if (to == null) return E.shift(G, u); E.moveUnit(G, u, to, { shift: true }); K.emp(G, G.ally[to], 2); }),
    S('l_overgrowth', 'U', 2, 'Overgrowth', 'Folk', 'friendlyUnit', 'A friendly unit with Grow grows twice now.', (G, x) => E.grow(G, x.tgt.uid, 2), { tf: (G, pi, u) => hasGrow(G, u) }),
    S('l_stars', 'U', 2, 'Read the Stars', 'Folk', 'none', 'Look at the top 3 cards of a foe\'s deck and put them back in any order. Reveal.',
      (G, x) => { const f = G.foes[E.foeFor(G, x.who)]; if (f) { const top = f.deck.splice(0, 3).sort((a, b) => (D(G.c[a].id).tc || 1) - (D(G.c[b].id).tc || 1)); f.deck.unshift(...top); E.log(G, `${K.P(G, x.who).name} rearranges the top of ${f.name}'s deck.`); } E.revealOne(G, x.who); }),
    S('l_unweave', 'U', 3, 'Unweave Fate', 'Folk', 'none', 'Cancel a revealed enemy intent. Reveal.', (G, x) => { E.cancelIntent(G, x.who, 'high'); E.revealOne(G, x.who); }),
    S('l_feral', 'U', 3, 'Feral Call', 'Folk', 'mySpace', 'Summon a 3/3 Wild Boar with Charge into an empty space in your lanes. Shift the enemy unit opposite it.', (G, x) => { const u = boar(G, x.who, x.tgt.lane, 't_wildboar'); if (u) shiftOpp(G, u); }),
    S('l_roots', 'U', 3, 'Binding Roots', 'Folk', 'enemyUnit', 'Lock an enemy unit and Stun it.', (G, x) => { E.lock(G, x.tgt.uid); E.status(G, x.tgt.uid, 'stun', 1); }),
    S('l_volley', 'U', 3, 'Moonlight Volley', 'Folk', 'none', 'Deal 2 damage to each enemy unit opposite a friendly Elf. Night: 3 damage instead.',
      (G, x) => { for (const u of K.myUnits(G, x.who)) if (K.tribe(G, u, 'Elf')) { const t = K.opp(G, u); if (t) K.zap(G, x, t, night(G) ? 3 : 2); } }),
    S('l_stampede', 'U', 4, 'Stampede', 'Folk', 'none', 'Shift each enemy unit. Friendly Beasts get Empowered 2.',
      (G, x) => { for (const u of K.foes(G).sort((a, b) => G.c[b].lane - G.c[a].lane)) E.shift(G, u); K.emp(G, K.myUnits(G, x.who).filter(u => K.tribe(G, u, 'Beast')), 2); }),
    N('l_fern', 'U', 1, 'Ferngrowth', 'Folk', 'ally', 'Enchant a friendly space: the unit here has Grow. Night: it also has Lurk.', { spaceAura: K.on(G => (night(G) ? { kw: ['Grow', 'Lurk'], label: 'Grow, Lurk' } : { kw: ['Grow'], label: 'Grow' })) }),
    N('l_snareline', 'U', 2, 'Snare Line', 'Folk', 'enemy', 'Enchant an enemy space: the next unit that enters or is Shifted here is Locked.', { onEnter: K.on((G, x) => { const u = trap(G, x); if (u) { E.lock(G, u); spend(G, x.src); } }) }),
    N('l_trench', 'U', 2, 'Spike Trench', 'Folk', 'enemy', 'Enchant an enemy space: whenever a unit is Shifted into this space, it takes 3 damage.', { onEnter: K.on((G, x) => { const u = trap(G, x); if (u && x.data.shift) E.dmgUnit(G, u, 3, x.src); }) }),
    N('l_wisps', 'U', 2, 'Will-o\'-the-Wisp Lights', 'Folk', 'enemy', 'Enchant an enemy space: at Night, the unit here has −2 Atk.', { spaceAura: K.on(G => (night(G) ? { atk: -2, label: 'Night: −2 Atk' } : null)) }),
    N('l_shrine', 'U', 2, 'Sylvan Shrine', 'Folk', 'ally', 'Enchant a friendly space: at the start of each round, Reveal.', { startRound: K.on((G, x) => E.revealOne(G, x.who)) }),
    N('l_rootbind', 'U', 3, 'Rootbind', 'Folk', 'enemy', 'Enchant an enemy space: the unit here is Immobile and can\'t Mobilise.', { spaceAura: K.on(() => ({ kw: ['Immobile', 'CantAttack'], label: 'Immobile, can\'t attack' })) }),
    N('l_hollowlog', 'U', 3, 'Hollow Log', 'Folk', 'ally', 'Enchant a friendly space: Ambush units played here cost 1 less and get +1/+1 when they flip.',
      { costAura: (G, pi, uid, en, tgt) => (D(G.c[uid].id).ambush && tgt && tgt.k === 'space' && tgt.lane === G.c[en].lane ? -1 : 0), onFlipHere: K.on((G, x) => K.buff(G, x.data.uid, 1, 1, 'Hollow Log')) }),
    N('l_tanglewood', 'U', 3, 'Tanglewood', 'Folk', 'enemy', 'Enchant an enemy space: the unit here can\'t Mobilise and takes 1 damage at the end of each round.',
      { spaceAura: K.on(() => ({ kw: ['Immobile', 'CantAttack'], label: 'Can\'t Mobilise' })), endRound: K.on((G, x) => { const u = G.enemy[G.c[x.src].lane]; if (u) E.dmgUnit(G, u, 1, x.src); }) }),
    // ----- rares -----
    U('l_twinstag', 'R', 3, 'Twin-Faced Stag', 'Spirit', '3/3', [], 'Dayform: Guard and Grow. Nightform: becomes 5/2 with Sneak and Overrun.', { aura: forms({ kw: ['Guard', 'Grow'], label: 'Dayform: Guard, Grow' }, { atk: 2, def: -1, kw: ['Sneak', 'Overrun'], label: 'Nightform: 5/2, Sneak, Overrun' }) }),
    U('l_blademaster', 'R', 4, 'Thornguard Blademaster', 'Elf', '4/4', [], '', amb('destroy the triggering unit. This gains Nimble.', withG((G, x) => { const u = by(x); if (u) E.destroy(G, u, 'by Thornguard Blademaster'); K.give(G, x.src, 'Nimble', 'Ambush'); }))),
    U('l_moonsinger', 'R', 4, 'Moonsinger of Sylmorin', 'Elf', '2/4', [], 'Whenever it becomes Night, draw a card and friendly units get Empowered 1. Whenever it becomes Day, friendly units get Shielded 1.',
      { onNight: K.on((G, x) => { E.draw(G, x.who, 1); K.emp(G, K.myUnits(G, x.who), 1); }), onDay: K.on((G, x) => K.shield(G, K.myUnits(G, x.who), 1)) }),
    U('l_herald', 'R', 5, 'Herald of Nyphoros', 'Beast', '5/5', ['Charge', 'Overrun'], 'On play: Shift up to 2 enemy units.',
      { onPlay: K.on((G, x) => { const l = G.c[x.src].lane; const ts = K.foes(G).sort((a, b) => Math.abs(G.c[a].lane - l) - Math.abs(G.c[b].lane - l)).slice(0, 2); for (const u of ts) E.shift(G, u); }) }),
    U('l_council', 'R', 5, 'The Oracle Council', 'Elf', '2/5', [], 'At the start of each round, Reveal, then Lock the enemy intent with the lowest threat cost.', { startRound: K.on((G, x) => { E.revealOne(G, x.who); E.lockIntent(G, x.who, 99, true); }) }),
    U('l_heartwood', 'R', 6, 'Heartwood Ancient', 'Treant', '4/9', ['Guard', 'Grow'], 'Your other units with Grow grow twice.', { growTwice: true }),
    S('l_equinox', 'R', 3, 'Spring Equinox', 'Folk', 'none', 'Friendly units with Grow grow twice. It becomes Day.', (G, x) => { for (const u of K.myUnits(G, x.who)) if (hasGrow(G, u)) E.grow(G, u, 2); E.setNight(G, false); }),
    S('l_prophecy', 'R', 5, 'Sylmorin\'s Prophecy', 'Folk', 'none', 'Reveal every hidden intent. Lock 2 enemy intents.',
      (G, x) => { for (const I of G.intents) if (I.hidden && !I.done) { I.hidden = false; E.log(G, `Reveal: the hidden intent is ${E.cname(G, I.uid)}.`, 'good'); } E.lockIntent(G, x.who); E.lockIntent(G, x.who); }),
    S('l_boarwakes', 'R', 5, 'The Boar Wakes', 'Folk', 'mySpace', 'Summon a 6/6 Boar of Nyphoros with Charge and Overrun into an empty space in your lanes. Shift each enemy unit opposite the lanes beside it away from it.',
      (G, x) => { const u = boar(G, x.who, x.tgt.lane, 't_greatboar'); if (u) shiftAway(G, u); }),
    N('l_moonwellench', 'R', 2, 'Moonwell', 'Folk', 'ally', 'Enchant a friendly space: whenever it becomes Night, draw a card and the unit here grows.',
      { onNight: K.on((G, x) => { E.draw(G, x.who, 1); const u = G.ally[G.c[x.src].lane]; if (u) E.grow(G, u); }) }),
    N('l_endless', 'R', 4, 'The Endless Hunt', 'Folk', 'enemy', 'Enchant an enemy space: whenever a unit enters or is Shifted here, it\'s Locked and takes 2 damage.', { onEnter: K.on((G, x) => { const u = trap(G, x); if (u) { E.lock(G, u); E.dmgUnit(G, u, 2, x.src); } }) }),
  ];
  const sigs = [
    S('s_heart', 'S', 2, 'Heart of the Forest', 'Folk', 'none', 'Friendly units gain Grow, then grow once. It becomes Night.', (G, x) => { for (const u of K.myUnits(G, x.who)) { gainGrow(G, u, 'Heart of the Forest'); E.grow(G, u); } E.setNight(G, true); }),
    S('s_dream', 'S', 1, 'Sylmorin\'s Dream', 'Folk', 'none', 'Reveal. Then Lock an enemy intent with threat cost 2 or less.', (G, x) => { E.revealOne(G, x.who); E.lockIntent(G, x.who, 2); }),
    S('s_ride', 'S', 3, 'Ride of Nyphoros', 'Folk', 'mySpace', 'Summon a 3/3 Wild Boar with Charge and Overrun into an empty space in your lanes. Shift the enemy unit opposite it.', (G, x) => { const u = boar(G, x.who, x.tgt.lane, 't_wildboar', true); if (u) shiftOpp(G, u); }),
  ];
  const tokens = [
    Tk('t_wildboar', 'Wild Boar', 'Beast', '3/3', ['Charge']),
    Tk('t_greatboar', 'Boar of Nyphoros', 'Beast', '6/6', ['Charge', 'Overrun']),
  ];
  const rulers = [
    { id: 'r_ithilwen', fac: 'L', type: 'ruler', name: 'Queen Ithilwen', title: 'Monarch of Lómen', sig: 's_heart', sigN: 1,
      passive: 'Your units grow by +2/+2 instead of +1/+1. At Night, your units with Grow also have Lurk.',
      deckRule: { text: 'Your deck may include up to 4 Folk units from Idavale.', extra: d => d.fac === 'I' && d.type === 'unit', extraMax: 4 },
      growBonus: 1, aura(G, pi, uid) { if (night(G) && G.c[uid].side === 'a' && E.ctl(G, uid) === pi && D(G.c[uid].id).kw.includes('Grow')) return { kw: ['Lurk'], label: 'Night: Lurk' }; } },
    { id: 'r_saelith', fac: 'L', type: 'ruler', name: 'Oracle Saelith', title: 'Voice of the Council of Oracles', sig: 's_dream', sigN: 3, sigOnce: true,
      passive: 'At the start of each round, if 2 or more enemy intents are revealed for you, Lock the one with the lowest threat cost. The first time each round you Lock or cancel an enemy intent, draw a card.',
      deckRule: { text: 'Your deck is 25 cards, and at least 10 must be spells.', size: 25, req: [{ text: 'at least 10 spells', n: 10, test: d => d.type === 'spell' }] },
      startRound: K.on((G, x) => { if (G.intents.filter(I => !I.done && !I.hidden && I.for === x.who).length >= 2) E.lockIntent(G, x.who, 99, true); }),
      onCancel: K.on((G, x) => { const P = K.P(G, x.who); if (P.saeR !== G.round) { P.saeR = G.round; E.draw(G, x.who, 1); } }) },
    { id: 'r_thorn', fac: 'L', type: 'ruler', name: 'Thorn of the Wild Hunt', title: 'Boar-rider of Nyphoros', sig: 's_ride', sigN: 1,
      passive: 'Enchants you put on enemy spaces cost 1 less. Your Ambush units get +1/+1 when they flip.',
      deckRule: { text: 'Your deck may contain 3 copies of each uncommon enchant.', lim: d => (d.rar === 'U' && d.type === 'enchant' ? 3 : null) },
      costMod(G, pi, uid, tgt) { return D(G.c[uid].id).type === 'enchant' && tgt && tgt.k === 'espace' && tgt.side === 'e' ? -1 : 0; },
      onFlip: K.on((G, x) => K.buff(G, x.data.uid, 1, 1, 'Thorn of the Wild Hunt')) },
  ];
  FAC.L = { cards, sigs, tokens, rulers };
})();
