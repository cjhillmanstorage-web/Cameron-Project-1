// Status effects shared by players and enemies.
// `power` text is used when a card grants the status to the player (power cards),
// `desc` is the glossary entry.
export const STATUSES = {
  // --- core ---
  might:     { name: 'Might',     emoji: '💪', desc: 'Attacks deal +1 damage per stack.' },
  guard:     { name: 'Guard',     emoji: '🔰', desc: 'Block from cards is increased by 1 per stack.' },
  weak:      { name: 'Weak',      emoji: '🥀', debuff: true, decays: true, desc: 'Deal 25% less attack damage. Decreases each turn.' },
  exposed:   { name: 'Exposed',   emoji: '🎯', debuff: true, decays: true, desc: 'Take 50% more attack damage. Decreases each turn.' },
  frail:     { name: 'Frail',     emoji: '🩹', debuff: true, decays: true, desc: 'Gain 25% less Block from cards. Decreases each turn.' },
  venom:     { name: 'Venom',     emoji: '🐍', debuff: true, desc: 'Lose HP equal to Venom at the start of turn, then reduce it by 1.' },
  thorns:    { name: 'Thorns',    emoji: '🌹', desc: 'When attacked, deal damage back to the attacker.' },
  ward:      { name: 'Ward',      emoji: '✨', desc: 'Prevent the next instance of HP loss from damage.' },
  // --- faction resources ---
  charge:    { name: 'Charge',    emoji: '⚡', desc: '[Neon Grid] Stored power. Many cards spend all Charge for huge bonuses.' },
  valor:     { name: 'Valor',     emoji: '🦁', desc: '[Avalon] Your next Attack deals +1 damage per stack on every hit, then Valor is spent.' },
  doom:      { name: 'Doom',      emoji: '🌑', debuff: true, desc: '[Abyssal Order] When Doom is equal to or greater than current HP, the creature dies.' },
  madness:   { name: 'Madness',   emoji: '🌀', debuff: true, desc: '[Abyssal Order] At the end of your turn lose HP equal to half your Madness, then reduce it by 1. Some cards grow stronger with it.' },
  ki:        { name: 'Ki',        emoji: '☯️', desc: '[Celestial Court] Inner energy that persists between turns. Spent by finishers.' },
  stealth:   { name: 'Stealth',   emoji: '🌫️', desc: '[Celestial Court] Your next Attack deals double damage.' },
  // --- powers (persistent) ---
  plating:   { name: 'Plating',   emoji: '⚙️', desc: 'At the end of turn, gain Block equal to Plating.', power: n => `At the end of your turn, gain ${n} Block.` },
  growth:    { name: 'Growth',    emoji: '📈', desc: 'At the start of turn, gain Might equal to Growth.', power: n => `At the start of your turn, gain ${n} Might.` },
  regen:     { name: 'Regen',     emoji: '💚', desc: 'At the start of turn, heal HP equal to Regen, then reduce it by 1.' },
  bulwark:   { name: 'Bulwark',   emoji: '🏰', desc: 'Block is no longer removed at the start of turn.', power: () => 'Block is no longer removed at the start of your turn.' },
  generator: { name: 'Generator', emoji: '🔋', desc: 'At the start of your turn, gain Charge.', power: n => `At the start of your turn, gain ${n} Charge.` },
  meditation:{ name: 'Meditation',emoji: '🧘', desc: 'At the start of your turn, gain Ki.', power: n => `At the start of your turn, gain ${n} Ki.` },
  chivalry:  { name: 'Chivalry',  emoji: '🛡️', desc: 'At the start of your turn, gain Valor.', power: n => `At the start of your turn, gain ${n} Valor.` },
  whispers:  { name: 'Whispers',  emoji: '👁️', desc: 'At the end of your turn, apply Doom to ALL enemies.', power: n => `At the end of your turn, apply ${n} Doom to ALL enemies.` },
  afterimage:{ name: 'Afterimage',emoji: '👤', desc: 'Whenever you play a card, gain Block.', power: n => `Whenever you play a card, gain ${n} Block.` },
  flurry:    { name: 'Flurry',    emoji: '🌪️', desc: 'Whenever you play an Attack, deal damage to a random enemy.', power: n => `Whenever you play an Attack, deal ${n} damage to a random enemy.` },
  overclock: { name: 'Overclock', emoji: '🔥', desc: 'Gain extra Energy at the start of each turn.', power: n => `At the start of your turn, gain ${n} extra Energy.` },
  insight:   { name: 'Insight',   emoji: '📖', desc: 'Draw extra cards at the start of each turn.', power: n => `At the start of your turn, draw ${n} extra card${n > 1 ? 's' : ''}.` },
  hive:      { name: 'Hive',      emoji: '🐝', desc: 'At the start of your turn, add Sparks to your hand.', power: n => `At the start of your turn, add ${n} Spark${n > 1 ? 's' : ''} to your hand.` },
  echo:      { name: 'Echo',      emoji: '🔁', desc: 'Your next Attack is played twice.', power: () => 'Your next Attack is played twice.' },
};

export function statusLabel(key) {
  const s = STATUSES[key];
  return s ? s.name : key;
}
