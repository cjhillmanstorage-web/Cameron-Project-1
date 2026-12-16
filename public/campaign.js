// The Dragon Tower campaign: 100 floors in 20 Ascensions of 5 floors. Every run of the Full run mode is one Ascension.
// Ascension N covers floors 5N-4 to 5N: three standard battles (an event after the 2nd), an elite (an event after it), and the boss.
//
// THE ENCOUNTER TABLE (roster, below) is the one place to plan and add foes. Each row:
//   id      the encounter's id in ENCOUNTERS (cards.js / foes.js) once it's built
//   name    as players see it          theme   what it is, in a few words
//   kind    'standard' | 'elite' | 'boss'
//   floors  [first, last]: standard only. The floors it can appear on; ranges overlap so the foes change gradually.
//   asc     elite and boss only: the Ascension it belongs to (2 elites and 1 boss in each).
//   power   the share of a 2-player table's life it costs from full life with starter decks, in % (a loss counts 100).
//           Built rows: measured with  node scripts/sim.js --mode battle --games 4 --power  (60 battles or more each,
//           averaged over every run at the same settings; expect about ±5 of noise). Unbuilt rows: the power intended,
//           on the same scale: standards by the middle of their floor range, elites and bosses 3 more each Ascension.
//           Against starter decks the scale tops out at 100, so the late Ascensions assume the stronger decks a climb builds.
//   built   true once its cards exist and it can be played.
// An Ascension can be picked in the lobby only once every encounter it needs is built (CAMPAIGN.ready).
// node scripts/sim.js --check  checks the table: at least 6 standard encounters per Ascension, 2 elites, 1 boss, and power rising.
'use strict';
(function () {
  const S = (id, name, theme, floors, power, built = false) => ({ id, name, theme, kind: 'standard', floors, power, built });
  const EL = (id, name, theme, asc, power, built = false) => ({ id, name, theme, kind: 'elite', asc, power, built });
  const B = (id, name, theme, asc, power, built = false, idea = '') => ({ id, name, theme, kind: 'boss', asc, power, built, idea });
  const roster = [
    // ---------- standard encounters, by the floors they can appear on ----------
    S('rats', 'Rat pack', 'giant rats that breed Ratlings and gnaw at blockers', [1, 5], 0, true),
    S('slimes', 'Slime puddles', 'slimes that split when they die and glue your units in place', [1, 9], 0, true),
    S('thorns', 'Creeping thorns', 'rooted plants: thornbushes that hurt attackers, vines that grow', [1, 8], 2, true),
    S('spores', 'Toadstool ring', 'puffballs that burst on whoever kills them, spore clouds that weaken', [2, 10], 1, true),
    S('bats', 'Cellar bats', 'swift bats that slip past blockers and drink life', [3, 11], 4, true),
    S('swarm', 'The swarm', 'a brood of bugs that keeps hatching Mites', [1, 10], 4, true),
    S('scrappers', 'Scrapper band', 'goblin scrappers with firebombs', [5, 14], 3, true),
    S('trappers', 'Goblin trappers', 'goblins who net your units and lay snares in empty spaces', [7, 16], 2, true),
    S('hexers', 'Hexers', 'cultists with glyphs, stuns and life drain', [10, 19], 10, true),
    S('wolves', 'Wolf pack', 'wolves that hit harder side by side', [9, 18], 12, true),
    S('bandits', 'Highway bandits', 'cutpurses who steal mana, tolls for empty lanes', [12, 21], 12, true),
    S('kobolds', 'Kobold diggers', 'kobolds who leave mines behind them and blow up when they fall', [15, 26], 13, true),
    S('kcult', 'Kobold dragon-cult', 'kobold fire-priests guarding drake eggs that hatch', [17, 27], 18, true),
    S('gnolls', 'Gnoll hunting party', 'gnolls that grow with every kill and finish off the wounded', [19, 28], 18, true),
    S('sellswords', 'Sellsword company', 'disciplined mercenaries behind shields and pikes', [20, 30], 21, true),
    S('crossbows', 'Crossbow line', 'crossbowmen who shoot at the end of every round behind pavises', [22, 32], 23, true),
    S('harpies', 'Harpy flock', 'swift harpies whose shrieks stun your strongest unit', [25, 35], 23, true),
    S('orcs', 'Lesser orc raiders', 'young orcs, reckless and many', [29, 40], 25),
    S('spiders', 'Cave spiders', 'webs that hold your units while spiders feed', [28, 38], 24),
    S('mimics', 'Mimic hoard', 'chests and doors that bite', [30, 41], 26),
    S('orcarchers', 'Orc skirmishers', 'orc archers and wolf-mounted scouts', [31, 42], 26),
    S('ghostarmour', 'Ghostly armours', 'empty suits of armour that rise again unless destroyed twice', [35, 45], 28),
    S('ogres', 'Ogre brutes', 'slow, huge ogres that crush whole lanes', [34, 46], 28),
    S('trolls', 'Bridge trolls', 'trolls that heal fully unless burned', [37, 49], 30),
    S('basilisks', 'Basilisk brood', 'young basilisks whose gaze turns units to stone', [40, 50], 32),
    S('skeletons', 'Risen bones', 'skeleton soldiers the Necromancer keeps raising', [41, 54], 33),
    S('ghouls', 'Ghoul pack', 'ghouls that devour the fallen and grow', [44, 56], 35),
    S('acolytes', 'Necromancer\'s acolytes', 'acolytes who raise your own dead against you', [45, 58], 36),
    S('wraiths', 'Wraiths of the stair', 'wraiths that drain Def and pass through blockers', [49, 60], 38),
    S('plague', 'Plague bearers', 'plague carriers whose sickness spreads lane to lane', [50, 61], 39),
    S('gargoyles', 'Gargoyle roost', 'stone gargoyles, harmless by day and deadly at night', [50, 62], 39),
    S('wyverns', 'Wyvern brood', 'wyverns with poisoned tails', [54, 66], 41),
    S('thralls', 'Nephilim thralls', 'mortals bound to the Nephilim, fearless and burning', [55, 68], 42),
    S('elementals', 'Storm elementals', 'lightning that leaps between your units', [59, 71], 45),
    S('seraphs', 'Fallen seraphs', 'winged Nephilim kin who strike from above', [60, 72], 45),
    S('golems', 'Tower golems', 'the tower\'s own guardians, waking as you climb', [64, 76], 48),
    S('giants', 'Hill giants', 'giants who throw boulders across the board', [66, 79], 50),
    S('chimeras', 'Chimera pride', 'three-headed beasts that attack three ways', [70, 82], 52),
    S('drakes', 'Drake flight', 'young drakes circling the upper floors', [73, 86], 54),
    S('zealots', 'Nephilim zealots', 'zealots who sacrifice themselves to empower their kin', [74, 87], 55),
    S('vampires', 'Vampire court', 'vampires who feed on your life to heal', [77, 89], 56),
    S('deathknights', 'Death knights', 'the Necromancer\'s fallen knights', [80, 93], 59),
    S('voidspawn', 'Void spawn', 'things from between the stars that devour cards', [81, 95], 60),
    S('bonedrakes', 'Bone drakes', 'undead dragons summoned by the Necromancer', [85, 98], 62),
    S('necguard', 'Necromancer\'s honour guard', 'the Necromancer\'s chosen dead', [88, 99], 63),
    S('lichtouched', 'Lich-touched', 'living servants half turned to death', [89, 99], 64),
    S('revenants', 'Revenant host', 'heroes who fell climbing the tower, risen', [90, 99], 64),
    S('bonelegion', 'Dragon-bone legion', 'soldiers armoured in dragon bone', [94, 99], 65),
    S('shadows', 'Shadows of Nargis', 'the Necromancer\'s own shadows, loose on the crown', [95, 99], 66),

    // ---------- elites (2 per Ascension) and bosses (1 per Ascension) ----------
    EL('ratking', 'Rat King', 'a crowned rat that rules and breeds the pack', 1, 6, true),
    EL('warband', 'Warband', 'a disciplined human warband with a Warlord', 1, 11, true),
    B('ooze', 'Mother Ooze', 'a vast slime that spawns Slimelings every round', 1, 8, true, 'Idea: a large slime.'),
    EL('thornmother', 'Thornmother', 'a rooted mother-plant that sows saplings', 2, 21, true),
    EL('riders', 'Wolf riders', 'goblins on wolves, led by the Rider Chief', 2, 20, true),
    B('goblinking', 'The Goblin King', 'King Grizzletooth, his guard and his endless rabble', 3, 24, true, 'Idea: a Goblin King, for Ascension 2. Moved to 3: the Iron Colossus measured weaker, so it holds Ascension 2.'),
    EL('alpha', 'Pack alpha', 'the great wolf that leads the pack', 3, 32, true),
    EL('bcaptain', 'Bandit captain', 'the captain of the highway gang, who taxes your mana', 3, 14, true),
    B('colossus', 'Iron Colossus', 'an iron golem, its drones and hammers', 2, 18, true),
    EL('trapmaster', 'Kobold trapmaster', 'a kobold who mines every empty space', 4, 30, true),
    EL('coven', 'Black coven', 'the hexers\' coven and its witch', 4, 38, true),
    B('vael', 'Hexmother Vael', 'the witch-mother of the hexers, drinking life each round', 4, 34, true),
    EL('packlord', 'Gnoll packlord', 'the gnoll lord, calling hyenas with each kill', 5, 41, true),
    EL('tamer', 'Drake-tamer', 'a kobold tamer and her drakes', 5, 33, true),
    B('ssarak', 'Ssarak the Brood-drake', 'a young drake worshipped by the kobolds, breathing fire', 5, 46, true),
    EL('mcaptain', 'Sellsword captain', 'the captain of the sellswords', 6, 50, true),
    EL('hmatriarch', 'Harpy matriarch', 'the eldest harpy, whose shriek stuns', 6, 51, true),
    B('marshal', 'The Iron Marshal', 'the mercenary general who holds the sixth Ascension', 6, 51, true),
    EL('orcwarlord', 'Orc warlord', 'an orc who drives the raiders on', 7, 53),
    EL('spiderqueen', 'Spider queen', 'the queen of the webs', 7, 53),
    B('ogrechief', 'Ogre chieftain', 'a chieftain of the ogres, carried on a war-litter', 7, 56),
    EL('armoury', 'Haunted armoury', 'a whole armoury risen at once', 8, 56),
    EL('mauler', 'Ogre mauler', 'an ogre with a tree for a club', 8, 56),
    B('emptylord', 'The Empty Lord', 'the ghostly armour of a fallen king', 8, 59),
    EL('trollelder', 'Troll elder', 'an ancient troll who heals the others', 9, 59),
    EL('bonecolonel', 'Bone colonel', 'a skeleton officer drilling its dead', 9, 59),
    B('twintrolls', 'Gravelgut and Grist', 'two troll brothers who share their wounds', 9, 62),
    EL('matron', 'Basilisk matron', 'the mother of the brood, her gaze a weapon', 10, 62),
    EL('necrohand', 'Necromancer\'s hand', 'the Necromancer\'s herald on the middle floors', 10, 62),
    B('deadbasilisk', 'The Risen Basilisk', 'a giant basilisk raised from the dead by the Necromancer', 10, 65, false, 'Idea: a giant basilisk raised from the dead by the Necromancer (floor 50).'),
    EL('ghoullord', 'Ghoul lord', 'a ghoul grown huge on the fallen', 11, 65),
    EL('plaguedoctor', 'Plague doctor', 'a masked healer who spreads sickness', 11, 65),
    B('azrakel', 'Azrakel, Champion of the Nephilim', 'the first champion of the Nephilim', 11, 68, false, 'Idea: champions or vessels of the Nephilim for Ascensions 11 to 19.'),
    EL('wraithlord', 'Wraith lord', 'a wraith crowned in cold fire', 12, 68),
    EL('sentinel', 'Gargoyle sentinel', 'the great gargoyle over the stair', 12, 68),
    B('vesselsorrow', 'The Vessel of Sorrow', 'a mortal emptied and filled by a Nephilim', 12, 71, false, 'Idea: a vessel of the Nephilim.'),
    EL('wyvernqueen', 'Wyvern queen', 'the queen of the wyvern brood', 13, 71),
    EL('thrallmaster', 'Thrall-master', 'the overseer of the bound', 13, 71),
    B('morn', 'Morn the Seraph-killer', 'a champion of the Nephilim who hunts their fallen kin', 13, 74, false, 'Idea: a champion of the Nephilim.'),
    EL('fallenseraph', 'Fallen seraph', 'a seraph with burning wings', 14, 74),
    EL('stormcaller', 'Storm caller', 'a mage who rides the storm', 14, 74),
    B('vesselstorms', 'The Vessel of Storms', 'a vessel of the Nephilim crackling with lightning', 14, 77, false, 'Idea: a vessel of the Nephilim.'),
    EL('foreman', 'Golem foreman', 'the golem that commands the others', 15, 77),
    EL('giantchief', 'Giant chieftain', 'the chieftain of the hill giants', 15, 77),
    B('ozhar', 'Ozhar, Champion of the Nephilim', 'a giant champion of the Nephilim', 15, 80, false, 'Idea: a champion of the Nephilim.'),
    EL('chimeraalpha', 'Chimera alpha', 'the oldest chimera', 16, 80),
    EL('prophet', 'Zealot prophet', 'the prophet of the Nephilim zealots', 16, 80),
    B('vesselflame', 'The Vessel of Flame', 'a vessel of the Nephilim wreathed in fire', 16, 83, false, 'Idea: a vessel of the Nephilim.'),
    EL('countess', 'Vampire countess', 'the countess of the vampire court', 17, 83),
    EL('drakerider', 'Drake rider', 'a knight of the Nephilim on a drake', 17, 83),
    B('velkis', 'Velkis, Champion of the Nephilim', 'a winged champion of the Nephilim', 17, 86, false, 'Idea: a champion of the Nephilim.'),
    EL('dkcommander', 'Death knight commander', 'the commander of the fallen knights', 18, 86),
    EL('voidherald', 'Void herald', 'the herald of the things between the stars', 18, 86),
    B('vesselvoid', 'The Vessel of the Void', 'a vessel of the Nephilim, hollow as the night', 18, 89, false, 'Idea: a vessel of the Nephilim.'),
    EL('bonedrake', 'Bone dragon', 'a great undead dragon raised by the Necromancer', 19, 89),
    EL('stairlich', 'Lich of the stair', 'a lich who guards the last stair', 19, 89),
    B('lastchampion', 'The Last Champion', 'the last champion of the Nephilim before the crown', 19, 92, false, 'Idea: a champion of the Nephilim.'),
    EL('chosen', 'Necromancer\'s chosen', 'the Necromancer\'s chosen lieutenant', 20, 92),
    EL('bonecolossus', 'Dragon-bone colossus', 'a colossus built from dragon bones', 20, 92),
    B('nargis', 'Nargis the Necromancer', 'the Necromancer, on the crumbled crown', 20, 95, false, 'Nargis the Necromancer (floor 100).'),
  ];

  const ASC = 20, PER = 5, FLOORS = ASC * PER;
  const floorsOf = n => [PER * n - 4, PER * n - 3, PER * n - 2, PER * n - 1, PER * n];
  const ascOf = f => Math.ceil(f / PER);
  const built = id => { const r = roster.find(x => x.id === id); return !!(r && r.built && globalThis.ENCOUNTERS && globalThis.ENCOUNTERS.some(e => e.id === id)); };
  const standardsFor = (f, onlyBuilt = true) => roster.filter(r => r.kind === 'standard' && r.floors[0] <= f && r.floors[1] >= f && (!onlyBuilt || built(r.id)));
  const standardsOf = (n, onlyBuilt = true) => [...new Set(floorsOf(n).slice(0, 3).flatMap(f => standardsFor(f, onlyBuilt)))];
  const elitesOf = (n, onlyBuilt = true) => roster.filter(r => r.kind === 'elite' && r.asc === n && (!onlyBuilt || built(r.id)));
  const bossOf = (n, onlyBuilt = true) => roster.find(r => r.kind === 'boss' && r.asc === n && (!onlyBuilt || built(r.id))) || null;
  // Can Ascension n be played? Every standard floor needs a built encounter (never the same twice), 2 built elites and the built boss.
  function ready(n) {
    if (!(n >= 1 && n <= ASC)) return false;
    if (elitesOf(n).length < 2 || !bossOf(n)) return false;
    const fl = floorsOf(n).slice(0, 3), used = new Set();
    // the floors with the fewest choices go first
    for (const f of fl.slice().sort((a, b) => standardsFor(a).length - standardsFor(b).length)) { const r = standardsFor(f).find(x => !used.has(x.id)); if (!r) return false; used.add(r.id); }
    return standardsOf(n).length >= 6;
  }
  // The stops of a run of Ascension n. rnd() gives a number in [0, 1); events() gives an event id.
  function plan(n, rnd, events) {
    const fl = floorsOf(n), used = new Set(), pick = a => a[Math.floor(rnd() * a.length)];
    const std = {};
    for (const f of fl.slice(0, 3).sort((a, b) => standardsFor(a).length - standardsFor(b).length)) { const r = pick(standardsFor(f).filter(x => !used.has(x.id))); used.add(r.id); std[f] = r.id; }
    return [
      { k: 'battle', enc: std[fl[0]], floor: fl[0] },
      { k: 'battle', enc: std[fl[1]], floor: fl[1] }, { k: 'event', ev: events(), floor: fl[1] },
      { k: 'battle', enc: std[fl[2]], floor: fl[2] },
      { k: 'elite', enc: pick(elitesOf(n)).id, floor: fl[3] }, { k: 'event', ev: events(), floor: fl[3] },
      { k: 'boss', enc: bossOf(n).id, floor: fl[4] },
    ];
  }
  // The table's own checks (planned rows included): coverage, 2 elites and a boss per Ascension, and power rising on average.
  function check() {
    const out = [], avg = a => a.reduce((s, r) => s + r.power, 0) / (a.length || 1), prev = { s: -1, e: -1, b: -1 };
    for (const r of roster) if (r.built && !(globalThis.ENCOUNTERS || []).some(e => e.id === r.id)) out.push(`${r.name}: marked built, but there is no encounter "${r.id}".`);
    for (let n = 1; n <= ASC; n++) {
      const s = standardsOf(n, false), e = elitesOf(n, false), b = bossOf(n, false);
      if (s.length < 6) out.push(`Ascension ${n}: only ${s.length} standard encounters (needs 6).`);
      if (e.length !== 2) out.push(`Ascension ${n}: ${e.length} elites (needs exactly 2).`);
      if (!b || roster.filter(r => r.kind === 'boss' && r.asc === n).length !== 1) out.push(`Ascension ${n}: needs exactly 1 boss.`);
      const a = { s: avg(s), e: avg(e), b: b ? b.power : 0 };
      for (const k of ['s', 'e', 'b']) if (a[k] <= prev[k]) out.push(`Ascension ${n}: average ${{ s: 'standard', e: 'elite', b: 'boss' }[k]} power ${a[k].toFixed(1)} isn't above Ascension ${n - 1}'s (${prev[k].toFixed(1)}).`);
      Object.assign(prev, a);
    }
    return out;
  }
  // Per-Ascension averages, for the table's report.
  const summary = () => Array.from({ length: ASC }, (_, i) => { const n = i + 1, s = standardsOf(n, false), e = elitesOf(n, false), b = bossOf(n, false);
    return { n, floors: floorsOf(n), ready: ready(n), standard: s.map(r => r.id), sAvg: s.reduce((t, r) => t + r.power, 0) / s.length, elites: e.map(r => r.id), eAvg: e.reduce((t, r) => t + r.power, 0) / e.length, boss: b && b.id, bPow: b ? b.power : 0 }; });

  globalThis.CAMPAIGN = { ASC, PER, FLOORS, roster, floorsOf, ascOf, standardsFor, standardsOf, elitesOf, bossOf, ready, plan, check, summary };
})();
