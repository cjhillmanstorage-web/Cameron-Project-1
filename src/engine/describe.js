import { CARDS } from '../data/cards.js';
import { STATUSES, statusLabel } from '../data/statuses.js';

const SOURCE_LABELS = {
  'self.block': 'your Block',
  played: 'card played this turn',
  hand: 'card in your hand',
};
function sourceLabel(from) {
  if (SOURCE_LABELS[from]) return SOURCE_LABELS[from];
  const [who, key] = from.split('.');
  return who === 'self' ? statusLabel(key) : `${statusLabel(key)} on the target`;
}
function bonusText(b) {
  const unit = (b.every || 1) > 1 ? `${b.every} ` : '';
  return ` +${b.per} per ${unit}${sourceLabel(b.from)}`;
}
function consumeText(b) {
  if (!b?.consume) return '';
  const [, key] = b.from.split('.');
  return ` Spend all ${statusLabel(key)}.`;
}
const lc = s => (s ? s[0].toLowerCase() + s.slice(1) : s);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function toText(to) {
  return to === 'all' ? ' to ALL enemies' : to === 'random' ? ' to a random enemy' : '';
}

function joinClauses(effects) {
  const parts = effects.map(describeOp).filter(Boolean).map(t => lc(t.replace(/\.$/, '')));
  return parts.join(' and ') + '.';
}

export function describeEffects(effects) {
  return effects.map(describeOp).filter(Boolean).join(' ');
}

function describeOp(op) {
  switch (op.op) {
    case 'dmg': {
      const hits = op.hits === 'X' ? ' X times' : op.hits > 1 ? ` ${op.hits} times` : '';
      let s;
      if (op.n === 0 && op.bonus && op.bonus.per === 1 && !(op.bonus.every > 1)) {
        s = `Deal damage equal to ${sourceLabel(op.bonus.from)}${hits}${toText(op.to)}.`;
      } else {
        s = `Deal ${op.n} damage${hits}${toText(op.to)}${op.bonus ? ` (${bonusText(op.bonus).trim()})` : ''}.`;
      }
      s += consumeText(op.bonus);
      if (op.onKill) s += ` If this kills, ${joinClauses(op.onKill)}`;
      return s;
    }
    case 'block':
      return `Gain ${op.n} Block${op.bonus ? ` (${bonusText(op.bonus).trim()})` : ''}.${consumeText(op.bonus)}`;
    case 'draw': return `Draw ${plural(op.n, 'card')}.`;
    case 'energy': return `Gain ${op.n} Energy.`;
    case 'heal': return `Heal ${op.n} HP${op.bonus ? ` (${bonusText(op.bonus).trim()})` : ''}.${consumeText(op.bonus)}`;
    case 'lose_hp': return `Lose ${op.n} HP.`;
    case 'apply': {
      const s = STATUSES[op.status];
      if (op.to === 'self') return s?.power ? s.power(op.n) : `Gain ${op.n} ${s.name}.`;
      return `Apply ${op.n} ${s.name}${toText(op.to)}.`;
    }
    case 'add_card': {
      const c = CARDS[op.card];
      const where = op.to === 'hand' ? 'your hand' : op.to === 'draw' ? 'your draw pile' : 'your discard pile';
      return `Add ${op.count > 1 ? op.count + '× ' : 'a '}${c.name} to ${where}.`;
    }
    case 'spend': {
      let s = `Spend ${op.n} ${statusLabel(op.status)}: ${lc(describeEffects(op.then))}`;
      if (op.else?.length) s += ` Otherwise, ${lc(describeEffects(op.else))}`;
      return s;
    }
    case 'if': {
      const what = op.cond.from === 'target.doom' && op.cond.gte === 1 ? 'the target has Doom'
        : `${sourceLabel(op.cond.from)} is at least ${op.cond.gte}`;
      return `If ${what}, ${lc(describeEffects(op.then))}`;
    }
    case 'multiply': {
      const word = op.factor === 2 ? 'Double' : op.factor === 3 ? 'Triple' : `Multiply by ${op.factor}`;
      const whose = op.to === 'self' ? 'your' : op.to === 'all' ? "ALL enemies'" : "the target's";
      return `${word} ${whose} ${statusLabel(op.status)}.`;
    }
    default: return '';
  }
}

export function cardText(card) {
  if (card.text) return card.text;
  const parts = [];
  if (card.unplayable) parts.push('Unplayable.');
  const body = describeEffects(card.effects);
  if (body) parts.push(body);
  if (card.ethereal) parts.push('Ethereal.');
  if (card.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function tokenRefs(card) {
  const out = [];
  const walk = effs => effs?.forEach(e => {
    if (e.op === 'add_card' && !out.includes(e.card)) out.push(e.card);
    walk(e.then); walk(e.else); walk(e.onKill);
  });
  walk(card.effects);
  return out.map(id => CARDS[id]);
}

export const costLabel = c => (c.cost === null || c.cost === undefined ? '–' : String(c.cost));
