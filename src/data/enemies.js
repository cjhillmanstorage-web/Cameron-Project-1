// Enemies, grouped by region. Each region mirrors a faction; farming a region
// drops that faction's cards.
//
// Move fields: dmg, hits, block, self {status:n}, player {status:n},
// allies {status:n}, heal, addCard {id, to, count}.
// `pattern` is cycled (starting at a random offset unless `opener` is set).

export const ENEMIES = {
  // ---------------- Neon Undercity (chrome) ----------------
  gutter_drone: { name: 'Gutter Drone', hp: [16, 20], moves: {
      zap: { name: 'Zap', dmg: 5 },
      sweep: { name: 'Sweep Laser', dmg: 3, hits: 2 },
      hover: { name: 'Hover', block: 6 } }, pattern: ['zap', 'sweep', 'hover'] },
  cyber_thug: { name: 'Cyber-Thug', hp: [36, 42], moves: {
      punch: { name: 'Chrome Punch', dmg: 9 },
      stim: { name: 'Combat Stim', self: { might: 2 }, block: 5 },
      stomp: { name: 'Boot Stomp', dmg: 6, player: { frail: 1 } } }, pattern: ['punch', 'stim', 'stomp', 'punch'] },
  riot_mech: { name: 'Riot Mech', hp: [46, 52], moves: {
      shield: { name: 'Riot Shield', block: 12 },
      slam: { name: 'Hydraulic Slam', dmg: 14 },
      taser: { name: 'Taser', dmg: 4, player: { weak: 1 } } }, pattern: ['shield', 'slam', 'taser'] },
  netrunner: { name: 'Netrunner', hp: [26, 30], moves: {
      breach: { name: 'ICE Breach', player: { weak: 2 }, addCard: { id: 'glitch', to: 'discard', count: 1 } },
      spike: { name: 'Data Spike', dmg: 8 },
      firewall: { name: 'Firewall', block: 7, allies: { might: 1 } } }, pattern: ['breach', 'spike', 'firewall', 'spike'] },
  enforcer: { name: 'Enforcer Mk.II', elite: true, hp: [82, 90], moves: {
      missiles: { name: 'Micro-Missiles', dmg: 4, hits: 3 },
      plate: { name: 'Armor Up', block: 10, self: { plating: 3 } },
      crush: { name: 'Crusher Claw', dmg: 17 } }, pattern: ['plate', 'missiles', 'crush'], opener: 'plate' },
  corp_assassin: { name: 'Corp Assassin', elite: true, hp: [64, 70], moves: {
      mono: { name: 'Monowire', dmg: 6, hits: 2 },
      cloak: { name: 'Optic Cloak', block: 12, self: { might: 1 } },
      neurotoxin: { name: 'Neurotoxin', dmg: 5, player: { venom: 4 } } }, pattern: ['neurotoxin', 'mono', 'cloak', 'mono'] },
  argus: { name: 'Overmind ARGUS', boss: true, hp: [130, 130], moves: {
      boot: { name: 'Boot Sequence', block: 20, self: { might: 1, plating: 4 } },
      beam: { name: 'Purge Beam', dmg: 20 },
      storm: { name: 'Data Storm', dmg: 6, hits: 3, addCard: { id: 'glitch', to: 'discard', count: 2 } },
      lockdown: { name: 'Lockdown', player: { weak: 1, frail: 2 }, block: 12 },
      overload: { name: 'Overload', self: { might: 2 } } }, pattern: ['beam', 'storm', 'lockdown', 'overload'], opener: 'boot' },

  // ---------------- Misty Avalon (avalon) ----------------
  bandit_knight: { name: 'Bandit Knight', hp: [38, 44], moves: {
      slash: { name: 'Rusty Blade', dmg: 10 },
      shield: { name: 'Raise Shield', block: 9 },
      taunt: { name: 'Jeer', player: { exposed: 1 }, dmg: 5 } }, pattern: ['slash', 'shield', 'taunt'] },
  wisp: { name: "Will-o'-Wisp", hp: [14, 18], moves: {
      lure: { name: 'Lure', player: { weak: 1 } },
      burn: { name: 'Faefire', dmg: 6 } }, pattern: ['lure', 'burn', 'burn'] },
  hill_troll: { name: 'Hill Troll', hp: [56, 62], moves: {
      club: { name: 'Club', dmg: 15 },
      regrow: { name: 'Regrow', self: { regen: 5 } },
      roar: { name: 'Roar', self: { might: 3 } } }, pattern: ['roar', 'club', 'regrow', 'club'] },
  redcap: { name: 'Redcap', hp: [24, 28], moves: {
      stab: { name: 'Pike Stab', dmg: 7 },
      bloodlust: { name: 'Dip the Cap', self: { might: 2 } },
      frenzy: { name: 'Frenzy', dmg: 3, hits: 3 } }, pattern: ['stab', 'bloodlust', 'frenzy'] },
  black_knight: { name: 'The Black Knight', elite: true, hp: [80, 86], moves: {
      none_shall_pass: { name: 'None Shall Pass', block: 12, self: { thorns: 1 } },
      cleave: { name: 'Black Cleave', dmg: 15 },
      bash: { name: 'Pommel Bash', dmg: 8, player: { weak: 2 } } }, pattern: ['none_shall_pass', 'cleave', 'bash', 'cleave'], opener: 'none_shall_pass' },
  fae_duchess: { name: 'Duchess of Thorns', elite: true, hp: [70, 76], moves: {
      briars: { name: 'Briar Lash', dmg: 5, hits: 3 },
      glamour: { name: 'Glamour', player: { weak: 2, exposed: 2 } },
      court: { name: 'Summer Court', allies: { might: 2 }, block: 10 } }, pattern: ['glamour', 'briars', 'court', 'briars'] },
  morgan: { name: 'Morgan le Fay', boss: true, hp: [132, 132], moves: {
      hex: { name: 'Witch Hex', player: { weak: 1, exposed: 1 }, dmg: 6 },
      bolt: { name: 'Shadow Bolt', dmg: 19 },
      mirror: { name: 'Mirror Ward', block: 20, self: { thorns: 1 } },
      storm: { name: 'Fae Tempest', dmg: 5, hits: 4 },
      enchant: { name: 'Dark Enchantment', self: { might: 2, regen: 5 } } }, pattern: ['hex', 'bolt', 'mirror', 'storm', 'enchant'], opener: 'hex' },

  // ---------------- Innsmouth Docks (abyss) ----------------
  cultist: { name: 'Cultist', hp: [30, 36], moves: {
      chant: { name: 'Dark Chant', self: { growth: 2 } },
      knife: { name: 'Sacrificial Knife', dmg: 6 } }, pattern: ['chant', 'knife', 'knife', 'knife'], opener: 'chant' },
  deep_one: { name: 'Deep One', hp: [40, 46], moves: {
      claw: { name: 'Webbed Claw', dmg: 11 },
      submerge: { name: 'Submerge', block: 10 },
      bite: { name: 'Bite', dmg: 7, player: { venom: 2 } } }, pattern: ['claw', 'submerge', 'bite'] },
  mob_goon: { name: 'Mob Goon', hp: [32, 36], moves: {
      tommy: { name: 'Spray & Pray', dmg: 2, hits: 4 },
      brass: { name: 'Brass Knuckles', dmg: 9 },
      cover: { name: 'Take Cover', block: 8 } }, pattern: ['tommy', 'brass', 'cover'] },
  byakhee: { name: 'Byakhee', hp: [20, 24], moves: {
      shriek: { name: 'Shriek', addCard: { id: 'dread', to: 'draw', count: 2 } },
      rend: { name: 'Rend', dmg: 8 } }, pattern: ['shriek', 'rend', 'rend'] },
  shoggoth: { name: 'Shoggoth', elite: true, hp: [88, 96], moves: {
      engulf: { name: 'Engulf', dmg: 12, player: { frail: 2 } },
      ooze: { name: 'Protoplasmic Ooze', self: { regen: 6, plating: 3 } },
      lash: { name: 'Pseudopod Lash', dmg: 5, hits: 3 } }, pattern: ['lash', 'engulf', 'ooze'] },
  crime_boss: { name: "Mob Boss 'Fingers' Malone", elite: true, hp: [72, 78], moves: {
      order: { name: 'Make an Example', allies: { might: 1 }, block: 10 },
      chicago: { name: 'Chicago Typewriter', dmg: 3, hits: 4 },
      shakedown: { name: 'Shakedown', dmg: 10, player: { weak: 2 } } }, pattern: ['shakedown', 'chicago', 'order'] },
  dagon: { name: 'Father Dagon', boss: true, hp: [140, 140], moves: {
      rise: { name: 'Rise from the Deep', block: 30, self: { regen: 8 } },
      crash: { name: 'Tidal Crash', dmg: 20 },
      maddening: { name: 'Maddening Hymn', addCard: { id: 'dread', to: 'draw', count: 3 }, player: { weak: 2 } },
      tentacles: { name: 'Tentacle Barrage', dmg: 4, hits: 5 },
      hunger: { name: 'Ancient Hunger', self: { might: 3 } } }, pattern: ['crash', 'maddening', 'tentacles', 'hunger', 'crash', 'rise'], opener: 'rise' },

  // ---------------- Jade Peaks (jade) ----------------
  kappa: { name: 'Kappa', hp: [30, 34], moves: {
      grapple: { name: 'Grapple', dmg: 7, player: { frail: 1 } },
      splash: { name: 'Splash', block: 8 },
      sumo: { name: 'Sumo Slam', dmg: 11 } }, pattern: ['grapple', 'splash', 'sumo'] },
  ronin: { name: 'Ronin', hp: [40, 44], moves: {
      stance: { name: 'Draw Stance', block: 6, self: { might: 2 } },
      iai: { name: 'Iai Cut', dmg: 13 },
      flurry: { name: 'Flurry', dmg: 4, hits: 2 } }, pattern: ['stance', 'iai', 'flurry'] },
  shinobi: { name: 'Shinobi', hp: [22, 26], moves: {
      shuriken: { name: 'Shuriken', dmg: 2, hits: 3 },
      poison: { name: 'Poisoned Needle', dmg: 3, player: { venom: 3 } },
      smoke: { name: 'Smoke Screen', block: 10 } }, pattern: ['poison', 'shuriken', 'smoke'] },
  jiangshi: { name: 'Jiangshi', hp: [44, 50], moves: {
      hop: { name: 'Hop', dmg: 8 },
      drain: { name: 'Qi Drain', dmg: 6, heal: 6 },
      stiff: { name: 'Rigor Mortis', block: 12 } }, pattern: ['hop', 'drain', 'stiff'] },
  oni_warlord: { name: 'Oni Warlord', elite: true, hp: [96, 104], moves: {
      kanabo: { name: 'Kanabo Smash', dmg: 17 },
      rage: { name: 'Demonic Rage', self: { might: 2 }, block: 8 },
      quake: { name: 'Quake', dmg: 7, player: { weak: 1, frail: 1 } } }, pattern: ['quake', 'rage', 'kanabo'] },
  nine_tails: { name: 'Nine-Tailed Fox', elite: true, hp: [66, 72], moves: {
      foxfire: { name: 'Foxfire', dmg: 3, hits: 4 },
      illusion: { name: 'Illusion', block: 16, player: { weak: 1 } },
      charm: { name: 'Charm', player: { exposed: 1 }, self: { might: 1 } } }, pattern: ['charm', 'foxfire', 'illusion', 'foxfire'] },
  orochi: { name: 'Orochi, the Eight-Headed', boss: true, hp: [135, 135], moves: {
      heads: { name: 'Eight Heads', dmg: 2, hits: 8 },
      venom: { name: 'Venom Spray', player: { venom: 5 }, dmg: 5 },
      coil: { name: 'Coil', block: 24, self: { might: 2 } },
      devour: { name: 'Devour', dmg: 22 },
      sake: { name: 'Sake Stupor', self: { regen: 10 } } }, pattern: ['venom', 'heads', 'coil', 'devour', 'sake'], opener: 'venom' },
};

export const REGIONS = {
  chrome: {
    name: 'Neon Undercity', emoji: '🌃',
    normal: [['gutter_drone', 'gutter_drone'], ['cyber_thug'], ['riot_mech'], ['netrunner', 'gutter_drone']],
    elite: [['enforcer'], ['corp_assassin', 'gutter_drone']],
    boss: [['argus']],
  },
  avalon: {
    name: 'Misty Avalon', emoji: '🌫️',
    normal: [['bandit_knight'], ['wisp', 'wisp', 'wisp'], ['hill_troll'], ['redcap', 'wisp']],
    elite: [['black_knight'], ['fae_duchess', 'wisp']],
    boss: [['morgan']],
  },
  abyss: {
    name: 'Innsmouth Docks', emoji: '⚓',
    normal: [['cultist', 'cultist'], ['deep_one'], ['mob_goon', 'byakhee'], ['byakhee', 'cultist']],
    elite: [['shoggoth'], ['crime_boss', 'mob_goon']],
    boss: [['dagon']],
  },
  jade: {
    name: 'Jade Peaks', emoji: '⛰️',
    normal: [['kappa', 'shinobi'], ['ronin'], ['jiangshi'], ['shinobi', 'shinobi']],
    elite: [['oni_warlord'], ['nine_tails', 'shinobi']],
    boss: [['orochi']],
  },
};
