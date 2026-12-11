// Battle screen: five lanes, heroes, hand, targeting and event animation.
import { CARDS, FACTIONS } from '../../shared/cards.js';
import { KEYWORDS, STATUSES } from '../../shared/describe.js';
import { h, $, $$, cardEl, cardBack, unitEl, updateUnit, toast, modal, hideTip, sleep, showTip } from './ui.js';
import { portraitSvg } from './art.js';
import { S, call, route, showDeck } from './main.js';
import * as sfx from './sfx.js';

const LANES = 5;
let B = null; // screen state

export function renderBattle(root) {
  const view = S.profile.run.battle;
  B = { root, v: view, sel: null, busy: false, units: new Map(), handEls: new Map(), speed: +(localStorage.getItem('riftwalkers.speed') || 1), log: [] };
  document.getElementById('stage').classList.add('in-battle');
  const node = S.profile.run.map[S.profile.run.step]?.find(n => n.enemy && n.enemy.name === view.foe.name) || null;

  root.append(h('div.battle', {},
    h('div.bf-left', {}, heroPanel('foe'), h('div.bf-mid-info'), heroPanel('me')),
    h('div.bf-center', {},
      h('div.foe-hand'),
      h('div.board', { onClick: e => { if (e.target.closest('.unit,.slot.lane-ok,.cast-zone')) return; cancelSel(); } },
        h('div.lane-row.foe-row', {}, Array.from({ length: LANES }, (_, i) => h('div.slot', { data: { side: 'foe', lane: i } }))),
        h('div.clash-line', {}, h('span')),
        h('div.lane-row.me-row', {}, Array.from({ length: LANES }, (_, i) => h('div.slot', { data: { side: 'me', lane: i }, onClick: () => clickLane(i) }))),
        h('div.cast-zone', { onClick: () => castSelected() }, h('div', {}, 'Click to cast')),
      ),
      h('div.hand'),
    ),
    h('div.bf-right', {},
      h('div.round-box', {}, h('div.round-n'), h('div.init')),
      h('div.turn-box'),
      h('button.pass-btn', { onClick: doPass }, 'Pass'),
      h('div.log'),
      h('div.bf-tools', {},
        h('button.btn.small', { title: 'Animation speed', onClick: e => { B.speed = B.speed === 1 ? 2 : B.speed === 2 ? 4 : 1; localStorage.setItem('riftwalkers.speed', B.speed); e.target.textContent = `${B.speed}×`; } }, `${B.speed}×`),
        h('button.btn.small', { onClick: () => showDeck(S.profile.run.deck, 'Your expedition deck') }, 'Deck'),
        h('button.btn.small.danger', { onClick: concede }, 'Concede')),
    ),
    h('div.fx-layer'),
  ));
  addEventListener('keydown', onKey);
  apply(view, true);
  if (view.phase === 'mulligan') showMulligan();
  else nextPrompt();
  if (node?.type === 'boss' && view.round === 0) banner(`${view.foe.name}`, 'boss');
}

function onKey(e) {
  if (!document.querySelector('.battle')) { removeEventListener('keydown', onKey); document.getElementById('stage').classList.remove('in-battle'); return; }
  if (e.key === 'Escape') cancelSel();
  if ((e.key === ' ' || e.key === 'Enter') && !B.sel && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); doPass(); }
}

// ---------------------------------------------------------------- hero panels
function heroPanel(side) {
  return h(`div.hero-panel.${side}`, { data: { side } },
    h('div.portrait', {}, h('div.p-art'), h('div.p-hp'), h('div.p-name')),
    h('div.p-power'),
    h('div.p-res'),
    h('div.p-mana', {}, h('div.gems'), h('div.spell-gems'), h('div.mana-txt')),
    h('div.p-deck'),
  );
}
function updateHero(side, s) {
  const p = $(`.hero-panel.${side}`, B.root);
  const art = $('.p-art', p);
  if (art.dataset.key !== s.portrait) { art.innerHTML = portraitSvg(s.portrait); art.dataset.key = s.portrait; }
  const hp = $('.p-hp', p);
  hp.textContent = Math.max(0, s.hp);
  hp.classList.toggle('low', s.hp <= s.maxHp * 0.3);
  $('.p-name', p).textContent = s.name;
  const pw = $('.p-power', p);
  if (s.power) { if (!pw.dataset.set) { pw.replaceChildren(h('b', {}, '✦ ' + s.power.name), h('span', {}, s.power.desc)); pw.dataset.set = 1; } } else pw.hidden = true;
  const res = [];
  if (s.res.charge) res.push(h('span.res.charge', { title: 'Charge' }, `⚡${s.res.charge}`));
  if (s.res.ki) res.push(h('span.res.ki', { title: 'Ki' }, `☯${s.res.ki}`));
  $('.p-res', p).replaceChildren(...res);
  $('.gems', p).replaceChildren(...Array.from({ length: Math.max(s.maxMana, 1) }, (_, i) => h('span.gem' + (i < s.mana ? '.full' : ''))));
  $('.spell-gems', p).replaceChildren(...Array.from({ length: 3 }, (_, i) => h('span.sgem' + (i < s.spellMana ? '.full' : ''), { title: 'Spell mana' })));
  $('.mana-txt', p).textContent = `${s.mana}/${s.maxMana}` + (s.spellMana ? ` +${s.spellMana}` : '');
  $('.p-deck', p).textContent = `Deck ${s.deck}` + (side === 'foe' ? ` · Hand ${s.hand}` : '');
}

// ---------------------------------------------------------------- reconcile view → DOM
function apply(v, instant = false) {
  B.v = v;
  updateHero('foe', v.foe); updateHero('me', v.me);
  $('.round-n', B.root).textContent = v.round ? `Round ${v.round}` : 'Mulligan';
  const init = $('.init', B.root);
  init.textContent = v.initiative === 'player' ? 'You have the initiative' : 'Enemy has the initiative';
  init.className = 'init ' + (v.initiative === 'player' ? 'mine' : 'theirs');
  // units
  const seen = new Set();
  for (const [side, s] of [['foe', v.foe], ['me', v.me]]) {
    s.board.forEach((u, lane) => {
      if (!u) return;
      seen.add(u.uid);
      let el = B.units.get(u.uid);
      const slot = $(`.slot[data-side="${side}"][data-lane="${lane}"]`, B.root);
      if (!el) {
        el = unitEl(u);
        el.addEventListener('click', e => { e.stopPropagation(); clickUnit(u.uid); });
        B.units.set(u.uid, el);
        if (!instant) el.classList.add('enter');
      } else updateUnit(el, u);
      if (el.parentNode !== slot) slot.append(el);
    });
  }
  for (const [uid, el] of B.units) if (!seen.has(uid)) { B.units.delete(uid); el.classList.add('dying'); setTimeout(() => el.remove(), 450); }
  // foe hand
  const fh = $('.foe-hand', B.root);
  while (fh.children.length < v.foe.hand) fh.append(cardBack('sm'));
  while (fh.children.length > v.foe.hand) fh.lastChild.remove();
  // my hand
  const hand = $('.hand', B.root);
  const ids = new Set(v.me.hand.map(c => c.uid));
  for (const [uid, el] of B.handEls) if (!ids.has(uid)) { B.handEls.delete(uid); el.remove(); }
  v.me.hand.forEach((c, i) => {
    let el = B.handEls.get(c.uid);
    if (!el) {
      el = cardEl(c.id, { size: 'md', uid: c.uid });
      el.classList.add('in-hand');
      if (!instant) el.classList.add('drawn');
      bindHandCard(el, c);
      B.handEls.set(c.uid, el);
    }
    if (hand.children[i] !== el) hand.insertBefore(el, hand.children[i] || null);
  });
  layoutHand();
  refreshPlayable();
}

function layoutHand() {
  const els = [...$('.hand', B.root).children];
  const n = els.length, portrait = document.getElementById('stage').classList.contains('portrait');
  const width = portrait ? 680 : 820, cw = 150;
  const step = n > 1 ? Math.min(cw + 6, (width - cw) / (n - 1)) : 0;
  const total = cw + step * (n - 1);
  els.forEach((el, i) => {
    const off = i - (n - 1) / 2;
    el.style.setProperty('--x', `${(width - total) / 2 + i * step}px`);
    el.style.setProperty('--r', `${off * 2.2}deg`);
    el.style.setProperty('--y', `${Math.abs(off) * Math.abs(off) * 2.2}px`);
    el.style.zIndex = 10 + i;
  });
}

const myTurn = () => B.v.phase === 'action' && B.v.active === 'player' && !B.v.result && !B.busy;
function canAfford(id) { const d = CARDS[id], s = B.v.me; return d.type === 'spell' ? s.mana + s.spellMana >= d.cost : s.mana >= d.cost; }
function targetsFor(spec) {
  const mine = B.v.me.board.filter(Boolean), theirs = B.v.foe.board.filter(u => u && !u.kw.includes('stealth'));
  return spec === 'enemyUnit' ? theirs : spec === 'allyUnit' ? mine : spec === 'unit' ? [...mine, ...theirs] : [];
}
const needsTarget = d => d.target && d.target !== 'none';
function canPlay(id) {
  const d = CARDS[id];
  if (!myTurn() || !canAfford(id)) return false;
  if (d.type === 'unit') return B.v.me.board.some(u => !u);
  if (needsTarget(d)) return targetsFor(d.target).length > 0;
  return true;
}
function refreshPlayable() {
  for (const [uid, el] of B.handEls) {
    const c = B.v.me.hand.find(x => x.uid === uid);
    el.classList.toggle('playable', !!c && canPlay(c.id));
    el.classList.toggle('selected', B.sel?.uid === uid);
  }
  const btn = $('.pass-btn', B.root);
  const mine = myTurn();
  btn.disabled = !mine;
  btn.textContent = B.v.passes >= 1 ? 'Clash!' : 'Pass';
  btn.classList.toggle('clash', B.v.passes >= 1);
  btn.classList.toggle('ready', mine && ![...B.handEls.values()].some(e => e.classList.contains('playable')));
  const tb = $('.turn-box', B.root);
  tb.textContent = B.v.result ? '' : B.v.phase === 'mulligan' ? 'Choose cards to replace' : B.busy ? (B.v.active === 'enemy' ? 'Enemy is acting…' : '…') : B.v.active === 'player' ? 'Your action' : 'Enemy is acting…';
  tb.className = 'turn-box ' + (B.v.active === 'player' && !B.busy ? 'mine' : 'theirs');
}

// ---------------------------------------------------------------- input
function bindHandCard(el, c) {
  let start = null, ghost = null;
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => {
    if (!start || start.id !== e.pointerId) return;
    if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 14) {
      if (!canPlay(c.id)) { start = null; return; }
      hideTip();
      select(c);
      ghost = el.cloneNode(true);
      ghost.className = el.className + ' ghost';
      document.body.append(ghost);
      document.body.classList.add('dragging');
      el.classList.add('dragged');
    }
    if (ghost) {
      const sc = document.getElementById('stage').getBoundingClientRect().width / document.getElementById('stage').offsetWidth;
      ghost.style.transform = `translate(${e.clientX - 75 * sc}px, ${e.clientY - 100 * sc}px) scale(${sc * 0.85})`;
      dropHover(e.clientX, e.clientY);
    }
  });
  const end = e => {
    if (!start) return;
    const wasDrag = !!ghost;
    start = null;
    if (ghost) {
      ghost.remove(); ghost = null; el.classList.remove('dragged'); document.body.classList.remove('dragging');
      $$('.drop-hover', B.root).forEach(x => x.classList.remove('drop-hover'));
      if (e.type === 'pointerup') drop(e.clientX, e.clientY);
      else cancelSel();
    }
    if (!wasDrag && e.type === 'pointerup') clickCard(c);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
function under(x, y) { return document.elementsFromPoint(x, y); }
function dropHover(x, y) {
  $$('.drop-hover', B.root).forEach(x => x.classList.remove('drop-hover'));
  const t = under(x, y).find(el => el.matches?.('.unit.targetable, .slot.lane-ok, .cast-zone.on'));
  t?.classList.add('drop-hover');
}
function drop(x, y) {
  const els = under(x, y);
  const unit = els.find(el => el.matches?.('.unit.targetable'));
  const slot = els.find(el => el.matches?.('.slot.lane-ok'));
  const zone = els.find(el => el.matches?.('.cast-zone.on, .board'));
  if (!B.sel) return;
  const d = CARDS[B.sel.id];
  if (d.type === 'unit' && slot) return clickLane(+slot.dataset.lane);
  if (d.type === 'unit') { const s2 = els.find(el => el.matches?.('.slot[data-side="me"]')); if (s2 && !s2.querySelector('.unit')) return clickLane(+s2.dataset.lane); }
  if (unit && B.sel.stage === 'target') return clickUnit(+unit.dataset.uid);
  if (d.type === 'spell' && !needsTarget(d) && zone) return castSelected();
  // keep selection so the player can finish by clicking
}

function clickCard(c) {
  if (B.busy) return;
  if (B.sel?.uid === c.uid) { const d = CARDS[c.id]; if (d.type === 'spell' && !needsTarget(d)) return castSelected(); return cancelSel(); }
  if (!myTurn()) { sfx.play('error'); return toast(B.v.phase === 'mulligan' ? 'Finish the mulligan first.' : 'Wait for your turn.', 'error'); }
  if (!canAfford(c.id)) { sfx.play('error'); shake(B.handEls.get(c.uid)); return toast('Not enough mana.', 'error'); }
  if (!canPlay(c.id)) { sfx.play('error'); return toast(CARDS[c.id].type === 'unit' ? 'All your lanes are full.' : 'There is no legal target.', 'error'); }
  sfx.play('click');
  select(c);
}
function select(c) {
  const d = CARDS[c.id];
  B.sel = { uid: c.uid, id: c.id, stage: d.type === 'unit' ? 'lane' : needsTarget(d) ? 'target' : 'cast', lane: null };
  paintSel();
}
function cancelSel() { if (!B.sel) return; B.sel = null; paintSel(); }
function paintSel() {
  $$('.slot', B.root).forEach(s => s.classList.remove('lane-ok'));
  $$('.unit', B.root).forEach(u => u.classList.remove('targetable'));
  $('.cast-zone', B.root).classList.remove('on');
  const hint = $('.bf-mid-info', B.root);
  hint.textContent = '';
  refreshPlayable();
  if (!B.sel) return;
  const d = CARDS[B.sel.id];
  if (B.sel.stage === 'lane') {
    B.v.me.board.forEach((u, i) => { if (!u) $(`.slot[data-side="me"][data-lane="${i}"]`, B.root).classList.add('lane-ok'); });
    hint.textContent = 'Choose a lane';
  } else if (B.sel.stage === 'target') {
    for (const u of targetsFor(d.target)) B.units.get(u.uid)?.classList.add('targetable');
    hint.textContent = d.type === 'unit' ? 'Choose a target for Deploy' : 'Choose a target';
    if (B.sel.lane != null) $(`.slot[data-side="me"][data-lane="${B.sel.lane}"]`, B.root).classList.add('pending');
  } else {
    $('.cast-zone', B.root).classList.add('on');
    hint.textContent = 'Cast it, or press Esc';
  }
}
function clickLane(lane) {
  if (!B.sel || B.sel.stage !== 'lane' || B.v.me.board[lane]) return;
  const d = CARDS[B.sel.id];
  if (needsTarget(d) && targetsFor(d.target).length) { B.sel.stage = 'target'; B.sel.lane = lane; paintSel(); return; }
  send('play', { uid: B.sel.uid, lane });
}
function clickUnit(uid) {
  if (!B.sel || B.sel.stage !== 'target') return;
  const d = CARDS[B.sel.id];
  if (!targetsFor(d.target).some(u => u.uid === uid)) return;
  send('play', { uid: B.sel.uid, lane: B.sel.lane, target: uid });
}
function castSelected() {
  if (!B.sel || B.sel.stage !== 'cast') return;
  send('play', { uid: B.sel.uid });
}
function doPass() {
  if (!myTurn()) return;
  cancelSel();
  sfx.play('pass');
  send('pass', {});
}
async function concede() {
  if (B.busy || B.v.result) return;
  if (await modal('Concede?', 'This counts as a loss and costs 1 Resolve.', [{ label: 'Keep fighting', value: false }, { label: 'Concede', value: true, kind: 'danger' }])) send('concede', {});
}

async function send(method, args) {
  if (B.busy) return;
  B.busy = true;
  $$('.slot.pending', B.root).forEach(s => s.classList.remove('pending'));
  B.sel = null; paintSel();
  const r = await call(method, args);
  if (!r) { B.busy = false; refreshPlayable(); return; }
  await playEvents(r.events);
  B.busy = false;
  if (r.result?.settled) return endBattle(r.result.settled);
  if (S.profile.run?.battle) apply(S.profile.run.battle);
  nextPrompt();
}

function nextPrompt() {
  refreshPlayable();
}

// ---------------------------------------------------------------- mulligan
function showMulligan() {
  const keep = new Set();
  const row = h('div.mull-row', {}, B.v.me.hand.map(c => {
    const el = cardEl(c.id, { size: 'lg' });
    el.addEventListener('click', () => { el.classList.toggle('replace'); el.classList.contains('replace') ? keep.add(c.uid) : keep.delete(c.uid); sfx.play('click'); });
    return el;
  }));
  const ov = h('div.overlay.mulligan', {}, h('h2', {}, 'Starting hand'), h('p.sub', {}, 'Click the cards you want to replace, then confirm.'), row,
    h('button.btn.primary', { onClick: async () => { ov.remove(); await send('mulligan', { uids: [...keep] }); } }, 'Confirm'));
  B.root.querySelector('.battle').append(ov);
}

// ---------------------------------------------------------------- effects
const fx = () => $('.fx-layer', B.root);
function center(el) {
  const st = document.getElementById('stage'), s = st.getBoundingClientRect(), r = el.getBoundingClientRect(), k = s.width / st.offsetWidth;
  return { x: (r.left + r.width / 2 - s.left) / k, y: (r.top + r.height / 2 - s.top) / k };
}
function floatText(el, text, cls) {
  if (!el) return;
  const { x, y } = center(el);
  const f = h('div.float.' + cls, { style: { left: x + 'px', top: y + 'px' } }, text);
  fx().append(f);
  setTimeout(() => f.remove(), 1200);
}
function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
function flash(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 700); }
function banner(text, cls = '') {
  const b = h('div.banner.' + cls, {}, text);
  fx().append(b);
  setTimeout(() => b.remove(), 1500 / B.speed + 300);
}
function heroEl(side) { return $(`.hero-panel.${side === 'player' ? 'me' : 'foe'} .portrait`, B.root); }
function showCard(id, side) {
  const c = cardEl(id, { size: 'lg' });
  const w = h('div.cast-show.' + (side === 'player' ? 'mine' : 'theirs'), {}, c);
  fx().append(w);
  setTimeout(() => w.classList.add('out'), 850 / B.speed);
  setTimeout(() => w.remove(), 1100 / B.speed + 200);
}
function log(text, cls = '') {
  const l = $('.log', B.root);
  l.prepend(h('div.' + (cls || 'n'), {}, text));
  while (l.children.length > 40) l.lastChild.remove();
}
const nameOf = uid => { for (const s of [B.v.me, B.v.foe]) for (const u of s.board) if (u?.uid === uid) return CARDS[u.id].name; return 'a unit'; };
const who = side => side === 'player' ? 'You' : 'Enemy';

const DELAY = { play: 450, cast: 950, summon: 300, hit: 260, heroHit: 380, strike: 300, death: 300, destroy: 300, clash: 800, round: 900, levelUp: 900, lane: 120, buff: 220, heal: 200, heroHeal: 260, grant: 220, status: 220, shield: 220, draw: 120, create: 250, bounce: 350, pass: 350, fatigue: 500, burn: 500, res: 160, mana: 160, mulligan: 200, end: 300 };

async function playEvents(events) {
  for (const e of events) {
    pre(e);
    apply(e.v);
    post(e);
    const d = DELAY[e.type];
    if (d) await sleep(d / B.speed);
  }
}
function pre(e) {
  if (e.type === 'death' || e.type === 'destroy') { const el = B.units.get(e.uid); if (el) { log(`${nameOf(e.uid)} ${e.doom ? 'succumbs to Doom' : 'dies'}`); sfx.play('death'); } }
  if (e.type === 'bounce') { const el = B.units.get(e.uid); if (el) { el.classList.add('bounced'); log(`${nameOf(e.uid)} returns to hand`); } }
}
function post(e) {
  const U = uid => B.units.get(uid);
  switch (e.type) {
    case 'draw': if (e.side === 'player') sfx.play('draw'); break;
    case 'play': {
      sfx.play('play');
      const d = CARDS[e.id];
      log(`${who(e.side)} played ${d.name}`, e.side === 'player' ? 'me' : 'foe');
      if (e.side === 'enemy') showCard(e.id, e.side);
      flash(U(e.uid), 'glow');
      break;
    }
    case 'cast': {
      sfx.play('cast');
      log(`${who(e.side)} cast ${CARDS[e.id].name}`, e.side === 'player' ? 'me' : 'foe');
      showCard(e.id, e.side);
      if (e.target) flash(U(e.target), 'targeted');
      break;
    }
    case 'summon': flash(U(e.uid), 'glow'); break;
    case 'hit': sfx.play('hit'); floatText(U(e.uid), `-${e.n}`, 'dmg'); shake(U(e.uid)); break;
    case 'heroHit': sfx.play('hero'); floatText(heroEl(e.side), `-${e.n}`, 'dmg big'); shake(heroEl(e.side)); if (e.side === 'player') flash(fx(), 'hurt'); break;
    case 'heal': if (e.n) { sfx.play('heal'); floatText(U(e.uid), `+${e.n}`, 'heal'); } else flash(U(e.uid), 'regen'); break;
    case 'heroHeal': sfx.play('heal'); floatText(heroEl(e.side), `+${e.n}`, 'heal big'); break;
    case 'buff': sfx.play('buff'); floatText(U(e.uid), `${e.atk >= 0 ? '+' : ''}${e.atk}|${e.hp >= 0 ? '+' : ''}${e.hp}`, 'buff'); flash(U(e.uid), 'buffed'); break;
    case 'grant': sfx.play('buff'); floatText(U(e.uid), KEYWORDS[e.kw]?.name || e.kw, 'kw'); break;
    case 'status': floatText(U(e.uid), `${STATUSES[e.s]?.name || e.s}${e.s === 'stun' ? '' : ' ' + e.n}`, 'st-' + e.s); break;
    case 'shield': sfx.play('shield'); floatText(U(e.uid), 'Blocked', 'kw'); flash(U(e.uid), 'shield-break'); break;
    case 'levelUp': sfx.play('level'); flash(U(e.uid), 'level-up'); floatText(U(e.uid), 'LEVEL UP!', 'level'); log(`${nameOf(e.uid)} levels up!`, 'gold'); break;
    case 'strike': {
      const el = U(e.uid);
      if (el) { const up = el.closest('.slot')?.dataset.side === 'me'; el.style.setProperty('--lunge', up ? '-46px' : '46px'); flash(el, 'lunge'); }
      break;
    }
    case 'lane': $$('.slot', B.root).forEach(s => s.classList.toggle('lane-active', +s.dataset.lane === e.lane)); break;
    case 'clash': sfx.play('clash'); banner('CLASH!', 'clash'); log('— Clash —', 'sys'); break;
    case 'round': sfx.play('round'); $$('.slot', B.root).forEach(s => s.classList.remove('lane-active')); banner(`Round ${e.round}`, e.initiative === 'player' ? 'mine' : 'theirs'); log(`Round ${e.round}: ${e.initiative === 'player' ? 'you have' : 'enemy has'} initiative`, 'sys'); break;
    case 'pass': { const p = $(`.hero-panel.${e.side === 'player' ? 'me' : 'foe'}`, B.root); floatText(p.querySelector('.portrait'), 'Pass', 'pass'); log(`${who(e.side)} passed`); break; }
    case 'create': if (e.side === 'player') { sfx.play('draw'); log(`You created ${CARDS[e.id]?.name || 'a card'}`, 'me'); } break;
    case 'res': floatText($(`.hero-panel.${e.side === 'player' ? 'me' : 'foe'} .p-res`, B.root), `+${e.n} ${e.res === 'ki' ? 'Ki' : 'Charge'}`, 'kw'); break;
    case 'mana': floatText($(`.hero-panel.${e.side === 'player' ? 'me' : 'foe'} .p-mana`, B.root), `+${e.n} mana`, 'kw'); break;
    case 'fatigue': floatText(heroEl(e.side), `Fatigue -${e.n}`, 'dmg big'); log(`${who(e.side)} took ${e.n} fatigue damage`); break;
    case 'burn': if (e.side === 'player') toast(`Hand full: ${CARDS[e.id].name} was burned.`, 'error'); break;
  }
}

async function endBattle(settled) {
  const won = settled.result === 'win';
  sfx.play(won ? 'win' : 'lose');
  const run = S.profile.run;
  const ov = h('div.overlay.result.' + (won ? 'win' : 'loss'), {},
    h('h1', {}, won ? 'Victory' : 'Defeat'),
    h('p.sub', {}, won ? 'The enemy commander falls.' : settled.failed ? 'Your Resolve is broken. The expedition is over.' : `You lose 1 Resolve (${run.resolve} left).`),
    h('button.btn.primary', { onClick: () => { document.getElementById('stage').classList.remove('in-battle'); route(); } }, 'Continue'));
  B.root.querySelector('.battle').append(ov);
}
