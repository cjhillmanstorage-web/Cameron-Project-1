// The card pool. Every card is pure data; the combat engine interprets `effects`
// and the rules text is generated from them (see engine/describe.js), so text can
// never drift from behaviour.

export const FACTIONS = {
  neutral: { name: 'Wanderer',        emoji: '🧭', color: 0x9e9e9e, blurb: 'Drifters between worlds. Plain, reliable tools.' },
  chrome:  { name: 'Neon Grid',       emoji: '🤖', color: 0x00e5ff, blurb: 'Mechs, netrunners and chrome. Store Charge, then unload it all at once.' },
  avalon:  { name: 'Avalon',          emoji: '🏰', color: 0xffc107, blurb: 'Knights, giants and the fae. Stack Block and Valor, then strike back.' },
  abyss:   { name: 'Abyssal Order',   emoji: '🐙', color: 0x7e57c2, blurb: 'Cultists, gumshoes and things beneath the waves. Pile on Doom, flirt with Madness.' },
  jade:    { name: 'Celestial Court', emoji: '🐉', color: 0x43a047, blurb: 'Ninjas, samurai and spirits. Chain cards, build Ki, strike from the shadows.' },
};
export const PLAYABLE_FACTIONS = ['chrome', 'avalon', 'abyss', 'jade'];

export const RARITIES = {
  basic:     { name: 'Basic',     emoji: '⚪', maxCopies: 5, dupeGold: 0 },
  common:    { name: 'Common',    emoji: '⚪', maxCopies: 3, dupeGold: 3 },
  uncommon:  { name: 'Uncommon',  emoji: '🟢', maxCopies: 3, dupeGold: 8 },
  rare:      { name: 'Rare',      emoji: '🔵', maxCopies: 2, dupeGold: 20 },
  legendary: { name: 'Legendary', emoji: '🟠', maxCopies: 1, dupeGold: 60 },
  token:     { name: 'Token',     emoji: '▫️', maxCopies: 0, dupeGold: 0 },
  curse:     { name: 'Curse',     emoji: '⚫', maxCopies: 0, dupeGold: 0 },
};

// ---------- effect helpers ----------
const D = (n, o = {}) => ({ op: 'dmg', n, to: 'target', ...o });
const DALL = (n, o = {}) => D(n, { to: 'all', ...o });
const DRND = (n, o = {}) => D(n, { to: 'random', ...o });
const B = (n, o = {}) => ({ op: 'block', n, ...o });
const DRAW = n => ({ op: 'draw', n });
const NRG = n => ({ op: 'energy', n });
const AP = (status, n, to = 'target') => ({ op: 'apply', status, n, to });
const GAIN = (status, n) => ({ op: 'apply', status, n, to: 'self' });
const HEAL = (n, o = {}) => ({ op: 'heal', n, ...o });
const LOSE = n => ({ op: 'lose_hp', n });
const ADD = (card, count = 1, to = 'hand') => ({ op: 'add_card', card, count, to });
const SPEND = (status, n, then, otherwise) => ({ op: 'spend', status, n, then, else: otherwise });
const IF = (from, gte, then) => ({ op: 'if', cond: { from, gte }, then });
const MULT = (status, factor, to = 'target') => ({ op: 'multiply', status, factor, to });
const per = (from, perN = 1, o = {}) => ({ from, per: perN, ...o });
const spendAll = (status, perN) => ({ from: `self.${status}`, per: perN, consume: true });

const defs = [];
function card(faction, id, name, rarity, type, cost, effects, opts = {}) {
  defs.push({ id, name, faction, rarity, type, cost, effects, ...opts });
}

// =====================================================================
// NEUTRAL — Wanderer
// =====================================================================
const N = 'neutral';
card(N, 'strike', 'Strike', 'basic', 'attack', 1, [D(6)]);
card(N, 'defend', 'Defend', 'basic', 'skill', 1, [B(5)]);
card(N, 'jab', 'Jab', 'common', 'attack', 0, [D(3)]);
card(N, 'brace', 'Brace', 'common', 'skill', 1, [B(7)]);
card(N, 'swift_cut', 'Swift Cut', 'common', 'attack', 1, [D(5), DRAW(1)]);
card(N, 'bandage', 'Field Bandage', 'common', 'skill', 1, [HEAL(5)], { exhaust: true });
card(N, 'focus', 'Clear Mind', 'uncommon', 'skill', 1, [DRAW(3)]);
card(N, 'cleave', 'Cleave', 'uncommon', 'attack', 1, [DALL(8)]);
card(N, 'rally_cry', 'Rallying Cry', 'uncommon', 'skill', 1, [B(6), GAIN('might', 1)], { exhaust: true });
card(N, 'adrenaline', 'Adrenaline', 'rare', 'skill', 0, [NRG(1), DRAW(2)], { exhaust: true });
card(N, 'haymaker', 'Haymaker', 'rare', 'attack', 2, [D(16), AP('weak', 2)]);
card(N, 'convergence', 'Planar Convergence', 'legendary', 'power', 3, [GAIN('growth', 1), GAIN('insight', 1)]);

// =====================================================================
// NEON GRID — mechs & cyberpunk. Resource: Charge.
// =====================================================================
const C = 'chrome';
card(C, 'arc_blade', 'Arc Blade', 'common', 'attack', 1, [D(6), GAIN('charge', 1)], { starter: true });
card(C, 'kinetic_shield', 'Kinetic Shield', 'common', 'skill', 1, [B(5), GAIN('charge', 1)], { starter: true });
card(C, 'capacitor_burst', 'Capacitor Burst', 'common', 'attack', 1, [D(4, { bonus: spendAll('charge', 3) })], { starter: true });
card(C, 'hydraulic_fist', 'Hydraulic Fist', 'common', 'attack', 2, [D(12), AP('exposed', 1)]);
card(C, 'target_lock', 'Target Lock', 'common', 'skill', 0, [AP('exposed', 1), GAIN('charge', 1)]);
card(C, 'railshot', 'Railshot', 'common', 'attack', 1, [D(8)]);
card(C, 'scrap_plating', 'Scrap Plating', 'common', 'skill', 1, [B(4), GAIN('charge', 2)]);
card(C, 'deploy_drone', 'Deploy Drones', 'common', 'skill', 1, [ADD('spark', 2)]);
card(C, 'smart_rounds', 'Smart Rounds', 'common', 'attack', 1, [DRND(3, { hits: 3 })]);
card(C, 'coolant_flush', 'Coolant Flush', 'common', 'skill', 1, [DRAW(2), GAIN('charge', 1)]);
card(C, 'ion_volley', 'Ion Volley', 'common', 'attack', 2, [DALL(7), GAIN('charge', 1)]);
card(C, 'reroute', 'Reroute Power', 'common', 'skill', 0, [SPEND('charge', 2, [NRG(1)])]);
card(C, 'plasma_lance', 'Plasma Lance', 'uncommon', 'attack', 2, [D(10, { bonus: spendAll('charge', 4) })]);
card(C, 'aegis_matrix', 'Aegis Matrix', 'uncommon', 'skill', 2, [B(10, { bonus: spendAll('charge', 3) })]);
card(C, 'reactor_core', 'Reactor Core', 'uncommon', 'power', 1, [GAIN('generator', 1)]);
card(C, 'ablative_armor', 'Ablative Armor', 'uncommon', 'power', 1, [GAIN('plating', 3)]);
card(C, 'emp_burst', 'EMP Burst', 'uncommon', 'skill', 1, [AP('weak', 1, 'all'), GAIN('charge', 1)]);
card(C, 'system_breach', 'System Breach', 'uncommon', 'skill', 1, [AP('exposed', 2), DRAW(1)]);
card(C, 'overclock_spike', 'Overvolt', 'uncommon', 'skill', 0, [LOSE(3), NRG(2)], { exhaust: true });
card(C, 'drone_hive', 'Drone Hive', 'uncommon', 'power', 2, [GAIN('hive', 1)]);
card(C, 'chain_lightning', 'Chain Lightning', 'uncommon', 'attack', 'X', [DALL(5, { hits: 'X' })]);
card(C, 'titan_frame', 'Titan Frame', 'rare', 'power', 3, [GAIN('might', 2), GAIN('plating', 4)]);
card(C, 'orbital_strike', 'Orbital Strike', 'rare', 'attack', 3, [DALL(22)]);
card(C, 'overcharge', 'Overcharge', 'rare', 'skill', 1, [MULT('charge', 2, 'self')]);
card(C, 'neural_link', 'Neural Link', 'rare', 'power', 1, [GAIN('insight', 1)]);
card(C, 'ghost_protocol', 'Ghost Protocol', 'rare', 'skill', 1, [GAIN('ward', 1), DRAW(1)], { exhaust: true });
card(C, 'power_siphon', 'Power Siphon', 'rare', 'attack', 1, [D(9, { onKill: [NRG(2), GAIN('charge', 2)] })]);
card(C, 'colossus', 'Colossus Protocol', 'legendary', 'power', 3, [GAIN('overclock', 1), GAIN('generator', 2)]);
card(C, 'zero_day', 'Zero Day', 'legendary', 'skill', 1, [AP('weak', 3, 'all'), AP('exposed', 3, 'all')], { exhaust: true });
card(C, 'omega_cannon', 'Omega Cannon', 'legendary', 'attack', 3, [D(20, { bonus: spendAll('charge', 8) })]);
// tokens
card(C, 'spark', 'Spark', 'token', 'attack', 0, [D(3), GAIN('charge', 1)], { exhaust: true });
card(C, 'glitch', 'Glitch', 'curse', 'curse', null, [], { unplayable: true });

// =====================================================================
// AVALON — knights, giants, fae. Resources: Block, Valor, Thorns.
// =====================================================================
const A = 'avalon';
card(A, 'longsword', 'Longsword Cut', 'common', 'attack', 1, [D(7)], { starter: true });
card(A, 'squires_oath', "Squire's Oath", 'common', 'skill', 1, [B(5), GAIN('valor', 3)], { starter: true });
card(A, 'shield_bash', 'Shield Bash', 'common', 'attack', 1, [D(0, { bonus: per('self.block') })], { starter: true });
card(A, 'lance_charge', 'Lance Charge', 'common', 'attack', 2, [D(17)]);
card(A, 'rally_banners', 'Rally the Banners', 'common', 'skill', 1, [B(5), GAIN('valor', 5)]);
card(A, 'riposte', 'Riposte', 'common', 'attack', 1, [B(5), D(6)]);
card(A, 'fae_glamour', 'Fae Glamour', 'common', 'skill', 1, [AP('weak', 2), DRAW(1)]);
card(A, 'pixie_dust', 'Pixie Dust', 'common', 'skill', 0, [DRAW(1), GAIN('valor', 2)], { ethereal: true });
card(A, 'giants_stomp', "Giant's Stomp", 'common', 'attack', 2, [DALL(10)]);
card(A, 'call_squire', 'Call Squire', 'common', 'skill', 1, [ADD('squires_aid', 2)]);
card(A, 'heraldic_guard', 'Heraldic Guard', 'common', 'skill', 2, [B(13)]);
card(A, 'holy_water', 'Holy Water', 'common', 'skill', 1, [HEAL(6)], { exhaust: true });
card(A, 'code_chivalry', 'Code of Chivalry', 'uncommon', 'power', 1, [GAIN('chivalry', 3)]);
card(A, 'briar_mail', 'Briar Mail', 'uncommon', 'power', 1, [GAIN('thorns', 3)]);
card(A, 'giants_blood', "Giant's Blood", 'uncommon', 'power', 1, [GAIN('might', 2)]);
card(A, 'whirling_strike', 'Whirling Strike', 'uncommon', 'attack', 1, [DALL(7)]);
card(A, 'changeling', 'Changeling Trick', 'uncommon', 'skill', 1, [AP('weak', 1), AP('exposed', 1), DRAW(1)]);
card(A, 'unhorse', 'Unhorse', 'uncommon', 'attack', 2, [D(12), AP('exposed', 2)]);
card(A, 'mirror_shield', 'Mirror Shield', 'uncommon', 'skill', 2, [B(12), GAIN('thorns', 1)]);
card(A, 'battle_hymn', 'Battle Hymn', 'uncommon', 'skill', 1, [MULT('valor', 2, 'self'), DRAW(1)]);
card(A, 'fairy_ring', 'Fairy Ring', 'uncommon', 'skill', 1, [GAIN('ward', 1)], { exhaust: true });
card(A, 'castle_walls', 'Castle Walls', 'rare', 'power', 2, [GAIN('bulwark', 1)]);
card(A, 'earthshaker', 'Earthshaker', 'rare', 'attack', 2, [DALL(0, { bonus: per('self.block') })]);
card(A, 'mabs_bargain', "Mab's Bargain", 'rare', 'skill', 0, [NRG(2), DRAW(2), GAIN('weak', 2)], { exhaust: true });
card(A, 'lady_lake', 'Lady of the Lake', 'rare', 'skill', 2, [HEAL(10), B(8)], { exhaust: true });
card(A, 'grand_joust', 'Grand Joust', 'rare', 'attack', 2, [D(16, { onKill: [NRG(2)] })]);
card(A, 'merlins_foresight', "Merlin's Foresight", 'rare', 'skill', 1, [DRAW(4)], { exhaust: true });
card(A, 'excalibur', 'Excalibur', 'legendary', 'attack', 2, [D(22), GAIN('might', 2)]);
card(A, 'holy_grail', 'The Holy Grail', 'legendary', 'skill', 2, [HEAL(15), GAIN('ward', 2)], { exhaust: true });
card(A, 'pendragon', "Pendragon's Crown", 'legendary', 'power', 3, [GAIN('growth', 1), GAIN('chivalry', 4)]);
// tokens
card(A, 'squires_aid', "Squire's Aid", 'token', 'skill', 0, [B(4)], { exhaust: true });

// =====================================================================
// ABYSSAL ORDER — Cthulhu, the occult, 1900s noir. Resources: Doom, Madness.
// =====================================================================
const O = 'abyss';
card(O, 'eldritch_bolt', 'Eldritch Bolt', 'common', 'attack', 1, [D(5), AP('doom', 3)], { starter: true });
card(O, 'elder_sign', 'Elder Sign', 'common', 'skill', 1, [B(5), AP('doom', 2, 'random')], { starter: true });
card(O, 'tommy_gun', 'Tommy Gun', 'common', 'attack', 1, [D(2, { hits: 4 })], { starter: true });
card(O, 'forbidden_whisper', 'Forbidden Whisper', 'common', 'skill', 0, [AP('doom', 4), GAIN('madness', 1)]);
card(O, 'investigate', 'Investigate', 'common', 'skill', 1, [DRAW(2), AP('exposed', 1)]);
card(O, 'trench_coat', 'Trench Coat', 'common', 'skill', 1, [B(7)]);
card(O, 'ritual_knife', 'Ritual Knife', 'common', 'attack', 0, [LOSE(2), D(6)]);
card(O, 'hex', 'Hex', 'common', 'skill', 1, [AP('doom', 8)]);
card(O, 'snub_revolver', 'Snub Revolver', 'common', 'attack', 1, [D(7), IF('target.doom', 1, [DRAW(1)])]);
card(O, 'cultist_chant', 'Cultist Chant', 'common', 'skill', 1, [AP('doom', 4, 'all')]);
card(O, 'grasping_tendril', 'Grasping Tendril', 'common', 'attack', 1, [D(5), AP('weak', 1)]);
card(O, 'dark_pact', 'Dark Pact', 'common', 'skill', 0, [GAIN('madness', 3), NRG(1)]);
card(O, 'forbidden_tome', 'Forbidden Tome', 'uncommon', 'power', 1, [GAIN('whispers', 2)]);
card(O, 'mind_spike', 'Mind Spike', 'uncommon', 'attack', 1, [D(4, { bonus: per('self.madness', 2) })]);
card(O, 'hard_boiled', 'Hard-Boiled', 'uncommon', 'power', 1, [GAIN('guard', 2)]);
card(O, 'call_deep', 'Call of the Deep', 'uncommon', 'attack', 2, [DALL(9), AP('doom', 3, 'all')]);
card(O, 'sanity_break', 'Sanity Break', 'uncommon', 'skill', 1, [MULT('doom', 2)]);
card(O, 'unblinking_gaze', 'Unblinking Gaze', 'uncommon', 'skill', 1, [AP('exposed', 2), AP('doom', 5)]);
card(O, 'smoke_mirrors', 'Smoke & Mirrors', 'uncommon', 'skill', 1, [B(10), GAIN('madness', 2)]);
card(O, 'occult_rounds', 'Occult Rounds', 'uncommon', 'attack', 1, [D(3, { hits: 3 }), AP('doom', 3)]);
card(O, 'faustian', 'Faustian Bargain', 'uncommon', 'skill', 0, [LOSE(5), DRAW(3), NRG(1)], { exhaust: true });
card(O, 'embrace_madness', 'Embrace Madness', 'rare', 'power', 1, [GAIN('might', 3), GAIN('madness', 6)]);
card(O, 'harvest_souls', 'Harvest of Souls', 'rare', 'attack', 2, [D(0, { bonus: per('target.doom') })]);
card(O, 'pallid_mask', 'The Pallid Mask', 'rare', 'skill', 1, [GAIN('ward', 1), GAIN('madness', 3)]);
card(O, 'drum_magazine', 'Drum Magazine', 'rare', 'attack', 2, [DRND(3, { hits: 6 })]);
card(O, 'case_files', 'The Case Files', 'rare', 'skill', 1, [DRAW(2), AP('exposed', 2, 'all')]);
card(O, 'banishing_rite', 'Banishing Rite', 'rare', 'skill', 1, [HEAL(2, { bonus: spendAll('madness', 2) })], { exhaust: true });
card(O, 'old_one', 'Awakening of the Old One', 'legendary', 'power', 3, [GAIN('whispers', 6)]);
card(O, 'cthulhu_stirs', 'Cthulhu Stirs', 'legendary', 'attack', 3, [DALL(20), AP('doom', 10, 'all'), GAIN('madness', 5)]);
card(O, 'yellow_sign', 'The Yellow Sign', 'legendary', 'skill', 1, [MULT('doom', 3, 'all')], { exhaust: true });
// curse
card(O, 'dread', 'Dread', 'curse', 'curse', null, [], { unplayable: true, ethereal: true });

// =====================================================================
// CELESTIAL COURT — East Asian myth, ninjas, samurai. Resources: Ki, Stealth, combos.
// =====================================================================
const J = 'jade';
card(J, 'katana_slash', 'Katana Slash', 'common', 'attack', 1, [D(6), GAIN('ki', 1)], { starter: true });
card(J, 'shadow_step', 'Shadow Step', 'common', 'skill', 1, [B(5), GAIN('ki', 1)], { starter: true });
card(J, 'iaido', 'Iaido Strike', 'common', 'attack', 1, [SPEND('ki', 3, [D(15)], [D(5)])], { starter: true });
card(J, 'kunai_toss', 'Kunai Toss', 'common', 'skill', 1, [ADD('kunai', 2), GAIN('ki', 1)]);
card(J, 'shuriken', 'Shuriken', 'common', 'attack', 0, [D(4)]);
card(J, 'venom_blade', 'Venom Blade', 'common', 'attack', 1, [D(4), AP('venom', 3)]);
card(J, 'smoke_bomb', 'Smoke Bomb', 'common', 'skill', 1, [B(4), GAIN('stealth', 1)]);
card(J, 'crane_stance', 'Crane Stance', 'common', 'skill', 1, [B(3, { bonus: per('played', 2) })]);
card(J, 'tiger_claw', 'Tiger Claw', 'common', 'attack', 1, [D(3, { bonus: per('played', 2) })]);
card(J, 'breath_ki', 'Breath of Ki', 'common', 'skill', 0, [GAIN('ki', 2)]);
card(J, 'ofuda', 'Ofuda Charm', 'common', 'skill', 1, [B(6), AP('weak', 1)]);
card(J, 'oni_mask', 'Oni Mask', 'common', 'skill', 1, [AP('exposed', 2), GAIN('ki', 1)]);
card(J, 'dragons_tail', "Dragon's Tail", 'uncommon', 'attack', 2, [DALL(8), SPEND('ki', 2, [DALL(8)])]);
card(J, 'thousand_cuts', 'Thousand Cuts', 'uncommon', 'power', 2, [GAIN('flurry', 2)]);
card(J, 'mirror_image', 'Mirror Image', 'uncommon', 'power', 1, [GAIN('afterimage', 1)]);
card(J, 'kitsune_trick', "Kitsune's Trick", 'uncommon', 'skill', 1, [DRAW(2), AP('weak', 1, 'all')]);
card(J, 'zen_garden', 'Zen Garden', 'uncommon', 'power', 1, [GAIN('meditation', 1)]);
card(J, 'serpents_kiss', "Serpent's Kiss", 'uncommon', 'skill', 1, [MULT('venom', 2)]);
card(J, 'flurry_blows', 'Flurry of Blows', 'uncommon', 'attack', 1, [D(3, { hits: 3 }), GAIN('ki', 1)]);
card(J, 'bushido_focus', 'Bushido Focus', 'uncommon', 'skill', 1, [B(5), GAIN('ki', 2)]);
card(J, 'assassinate', 'Assassinate', 'uncommon', 'attack', 2, [SPEND('ki', 2, [AP('exposed', 2)]), D(14)]);
card(J, 'ryujin_tide', "Ryujin's Tide", 'rare', 'attack', 2, [DALL(6, { bonus: spendAll('ki', 3) })]);
card(J, 'shadow_clone', 'Shadow Clone', 'rare', 'skill', 1, [GAIN('echo', 1), DRAW(1)]);
card(J, 'death_lotus', 'Death Lotus', 'rare', 'skill', 1, [AP('venom', 5, 'all')]);
card(J, 'tengu_ambush', 'Tengu Ambush', 'rare', 'attack', 1, [GAIN('stealth', 1), D(7)]);
card(J, 'vanish', 'Vanish', 'rare', 'skill', 1, [GAIN('ward', 1), GAIN('stealth', 1)], { exhaust: true });
card(J, 'hundred_hands', 'Hundred Hands', 'rare', 'attack', 'X', [D(7, { hits: 'X' }), GAIN('ki', 2)]);
card(J, 'ruyi_staff', 'Ruyi Jingu Bang', 'legendary', 'attack', 2, [D(4, { hits: 6 }), GAIN('ki', 3)]);
card(J, 'amaterasu', "Amaterasu's Mirror", 'legendary', 'power', 2, [GAIN('meditation', 2), GAIN('afterimage', 1)]);
card(J, 'kensei', 'Way of the Kensei', 'legendary', 'attack', 1, [D(8, { bonus: spendAll('ki', 6) })]);
// tokens
card(J, 'kunai', 'Kunai', 'token', 'attack', 0, [D(3)], { exhaust: true });

export const CARDS = Object.fromEntries(defs.map(c => [c.id, c]));
export const CARD_LIST = defs;
export const COLLECTIBLE = defs.filter(c => !['token', 'curse', 'basic'].includes(c.rarity));

export function getCard(id) {
  const c = CARDS[id];
  if (!c) throw new Error(`Unknown card: ${id}`);
  return c;
}

export function findCardByName(query) {
  if (!query) return null;
  const q = query.toLowerCase().trim();
  return CARDS[q] || defs.find(c => c.name.toLowerCase() === q) || defs.find(c => c.name.toLowerCase().startsWith(q)) || null;
}

export function starterCollection(faction) {
  const col = { strike: 5, defend: 4 };
  for (const c of defs) if (c.faction === faction && c.starter) col[c.id] = 2;
  return col;
}
export function starterDeck(faction) {
  const deck = [];
  for (const [id, n] of Object.entries(starterCollection(faction))) for (let i = 0; i < n; i++) deck.push(id);
  return deck;
}
