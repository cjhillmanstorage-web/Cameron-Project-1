// Enemy AI: for each legal play (card × lane × target) it simulates the play
// plus the coming clash on a copy of the state and keeps the best-scoring
// option; passes when nothing beats passing.
import { CARDS } from './cards.js';
import { playCard, pass, clash, legalTargets, affordable, LANES, OTHER } from './battle.js';

const KW_VALUE = { swift: 1.5, shield: 2, overwhelm: 1.5, ranged: 1.5, doublestrike: 2.5, deadly: 2.5, drain: 1, regen: 2, stealth: 1 };

function unitValue(u) {
  if (!u || u.hp <= 0) return 0;
  let v = u.atk * 1.2 + u.hp + (u.st.armor || 0) * 1.5 + (u.st.shield ? 2 : 0);
  for (const k of u.kw) v += KW_VALUE[k] || 0;
  if (u.st.doom) v -= Math.min(u.hp, u.st.doom) * 0.8;
  if (u.leveled) v += 4;
  return v;
}

export function score(state, key) {
  if (state.result) return state.result === (key === 'player' ? 'win' : 'loss') ? 1e5 : -1e5;
  const me = state.sides[key], foe = state.sides[OTHER[key]];
  let v = (me.hero.hp - foe.hero.hp) * 2.2 + me.hero.hp * 0.3;
  v += me.board.reduce((s, u) => s + unitValue(u), 0) - foe.board.reduce((s, u) => s + unitValue(u), 0);
  v += me.hand.length * 0.6 - foe.hand.length * 0.3 + me.res.charge * 0.6 + me.res.ki * 0.6 + me.spellMana * 0.2;
  return v;
}

function lookahead(state, key) {
  const c = structuredClone(state);
  c.events = null;
  if (!c.result) clash(c);
  return score(c, key);
}

export function options(state, key) {
  const s = state.sides[key];
  const out = [];
  const seen = new Set();
  for (const card of s.hand) {
    if (seen.has(card.id) || !affordable(state, key, card)) continue;
    seen.add(card.id);
    const d = CARDS[card.id];
    const targets = d.target && d.target !== 'none' ? legalTargets(state, key, d.target).map(u => u.uid) : [null];
    if (d.type === 'spell' && d.target && d.target !== 'none' && targets.length === 0) continue;
    const tlist = targets.length ? targets.slice(0, 8) : [null];
    if (d.type === 'unit') {
      for (let lane = 0; lane < LANES; lane++) if (!s.board[lane]) for (const t of tlist) out.push({ uid: card.uid, lane, target: t });
    } else for (const t of tlist) out.push({ uid: card.uid, lane: null, target: t });
  }
  return out;
}

export function chooseAction(state, key = 'enemy') {
  const base = lookahead(state, key);
  let best = null;
  for (const o of options(state, key)) {
    const c = structuredClone(state);
    c.events = null;
    if (!playCard(c, key, o.uid, o).ok) continue;
    const v = lookahead(c, key) - 0.1; // tiny bias towards holding cards when equal
    if (!best || v > best.v) best = { ...o, v };
  }
  return best && best.v > base ? best : null;
}

/** Let `key` take one action (play or pass). */
export function act(state, key = 'enemy') {
  const a = chooseAction(state, key);
  if (a) return playCard(state, key, a.uid, a);
  return pass(state, key);
}
