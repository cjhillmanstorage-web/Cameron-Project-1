// Keywords and generated rules text.
import { CARDS } from './cards.js';

export const KEYWORDS = {
  swift:       { name: 'Swift',        desc: 'Strikes first in the clash. If it kills its foe, it takes no damage back.' },
  shield:      { name: 'Shield',       desc: 'Blocks the next instance of damage, then breaks.' },
  overwhelm:   { name: 'Overwhelm',    desc: 'Excess strike damage carries through to the enemy hero.' },
  ranged:      { name: 'Ranged',       desc: 'Strikes the enemy hero directly, ignoring the unit across.' },
  doublestrike:{ name: 'Double Strike',desc: 'Strikes twice in the clash: once with Swift units and once after.' },
  deadly:      { name: 'Deadly',       desc: 'Any damage this deals to a unit destroys it.' },
  drain:       { name: 'Drain',        desc: 'Damage this deals heals your hero.' },
  regen:       { name: 'Regenerate',   desc: 'Heals to full at the end of every round.' },
  stealth:     { name: 'Stealth',      desc: 'Can\'t be chosen as a target by enemy spells and abilities.' },
};
export const STATUSES = {
  armor: { name: 'Armor', desc: 'Reduces all damage taken by this much.' },
  doom:  { name: 'Doom',  desc: 'When Doom is equal to or greater than a unit\'s health, it dies.' },
  stun:  { name: 'Stun',  desc: 'Doesn\'t strike in the next clash.' },
};
export const RESOURCES = {
  charge: { name: 'Charge', desc: 'Neon Grid power, kept between rounds. Some cards spend all of it.' },
  ki:     { name: 'Ki',     desc: 'Celestial Court focus, kept between rounds. Some cards spend it.' },
};
export const STAT_LABELS = {
  played: 'cards played', chargeSpent: 'Charge spent', buffs: 'times you buffed allies', doomKills: 'enemies slain by Doom', spells: 'spells cast',
};

const TARGET_NOUN = { enemyUnit: 'an enemy unit', allyUnit: 'an ally', unit: 'a unit' };
const lc = s => (s ? s[0].toLowerCase() + s.slice(1) : s);

function who(to, card, plural = false) {
  switch (to) {
    case 'target': return TARGET_NOUN[card.target] || 'the target';
    case 'self': return card.type === 'unit' ? 'this' : 'it';
    case 'adjacent': return 'adjacent allies';
    case 'allAllies': return 'all allies';
    case 'allEnemies': return 'all enemy units';
    case 'randomEnemy': return 'a random enemy unit';
    case 'randomAlly': return 'a random ally';
    case 'across': return 'the unit across';
    default: return to;
  }
}

function num(n) {
  if (typeof n === 'number') return String(n);
  return `${n.base ? n.base + ' ' : ''}${n.base ? '+' : ''}${n.k} per ${n.per === 'charge' ? 'Charge' : n.per === 'ki' ? 'Ki' : n.per}`;
}
function spendNote(effects) {
  const res = new Set();
  const walk = e => e?.forEach(op => { for (const v of [op.n, op.atk, op.hp]) if (v && typeof v === 'object' && v.consume) res.add(v.per); walk(op.then); walk(op.else); });
  walk(effects);
  return [...res].map(r => ` Spend all ${r === 'charge' ? 'Charge' : 'Ki'}.`).join('');
}

export function describeOps(effects, card) {
  return effects.map(op => describeOp(op, card)).filter(Boolean).join(' ');
}

function describeOp(op, card) {
  switch (op.op) {
    case 'dmg': {
      const times = op.times > 1 ? ` ${op.times} times` : '';
      if (op.n && typeof op.n === 'object') return `Deal ${num(op.n)} damage to ${who(op.to, card)}${times}.`;
      return `Deal ${op.n} to ${who(op.to, card)}${times}.`;
    }
    case 'heal': return `Heal ${who(op.to, card)} ${op.n}.`;
    case 'buff': {
      const a = typeof op.atk === 'object' ? `+${num(op.atk)} power` : null;
      const stat = a || `+${op.atk}|+${op.hp}`;
      const target = op.to === 'self' ? (card.type === 'unit' ? 'this' : 'it') : who(op.to, card);
      return `Give ${target} ${stat}.`;
    }
    case 'grant': return `Give ${who(op.to, card)} ${KEYWORDS[op.kw].name}.`;
    case 'status': {
      if (op.s === 'stun') return `Stun ${who(op.to, card)}.`;
      return `Give ${who(op.to, card)} ${op.n} ${STATUSES[op.s].name}.`;
    }
    case 'mult': return `Double the ${STATUSES[op.s].name} on ${who(op.to, card)}.`;
    case 'summon': {
      const c = CARDS[op.card];
      return `Summon ${op.count > 1 ? `${op.count} ` : 'a '}${c.atk}|${c.hp} ${c.name}${op.count > 1 && !c.name.endsWith('s') ? 's' : ''}${op.count > 1 ? ' in empty lanes' : ''}.`;
    }
    case 'draw': return `Draw ${op.n === 1 ? 'a card' : `${op.n} cards`}.`;
    case 'create': return `Create ${op.count > 1 ? `${op.count} ` : 'a '}${CARDS[op.card].name} in hand.`;
    case 'createRandom': {
      const f = op.filter.faction ? `${op.filter.faction === 'jade' ? 'Celestial Court' : op.filter.faction === 'abyss' ? 'Abyssal' : op.filter.faction} ` : '';
      const t = op.filter.type || 'card';
      return `Create ${op.count > 1 ? `${op.count} random` : 'a random'} ${f}${t}${op.count > 1 ? 's' : ''} in hand.`;
    }
    case 'mana': return `Gain ${op.n} mana this round.`;
    case 'res': return `Gain ${op.n} ${op.res === 'charge' ? 'Charge' : 'Ki'}.`;
    case 'destroy': return `Destroy ${who(op.to, card)}.`;
    case 'bounce': return `Return ${who(op.to, card)} to its owner's hand.`;
    case 'clone': return `Summon an exact copy of ${who(op.to, card)} in an empty lane.`;
    case 'heroDmg': return op.side === 'self' ? `Your hero takes ${num(op.n)} damage.` : `Deal ${num(op.n)} damage to the enemy hero.`;
    case 'heroHeal': return `Heal your hero ${op.n}.`;
    case 'spend': {
      let s = `Spend ${op.n} ${op.res === 'charge' ? 'Charge' : 'Ki'}: ${lc(describeOps(op.then, card))}`;
      if (op.else) s += ` Otherwise, ${lc(describeOps(op.else, card))}`;
      return s;
    }
    default: return '';
  }
}

const TRIGGERS = { lastWords: 'Last Words', roundStart: 'Round Start', roundEnd: 'Round End', strike: 'Strike', spell: 'When you cast a spell', allyDeath: 'When an ally dies' };

function triggerText(on, card) {
  return Object.entries(on || {}).map(([k, effs]) => `${TRIGGERS[k]}: ${describeOps(effs, card)}`).join(' ');
}

export function cardText(card) {
  const parts = [];
  if (card.st?.armor) parts.push(`Armor ${card.st.armor}.`);
  if (card.effects?.length) {
    const body = describeOps(card.effects, card) + spendNote(card.effects);
    parts.push(card.type === 'unit' ? `Deploy: ${body}` : body);
  }
  if (card.on) parts.push(triggerText(card.on, card));
  return parts.filter(Boolean).join(' ');
}

export function levelText(card) {
  if (!card.champ) return '';
  const l = card.champ.lvl;
  const kws = (l.kw || []).map(k => KEYWORDS[k].name).join(', ');
  const extras = [l.st?.armor ? `Armor ${l.st.armor}.` : '', triggerText(l.on, card)].filter(Boolean).join(' ');
  return `Level up when you reach ${card.champ.n} ${STAT_LABELS[card.champ.stat]}: becomes ${l.atk}|${l.hp}${kws ? ` with ${kws}` : ''}.${extras ? ' ' + extras : ''}`;
}

export function keywordsOf(card) {
  const set = new Set(card.kw || []);
  const walk = e => e?.forEach(op => { if (op.op === 'grant') set.add(op.kw); walk(op.then); walk(op.else); });
  walk(card.effects);
  Object.values(card.on || {}).forEach(walk);
  if (card.champ) { (card.champ.lvl.kw || []).forEach(k => set.add(k)); Object.values(card.champ.lvl.on || {}).forEach(walk); }
  return [...set].filter(k => KEYWORDS[k]);
}
