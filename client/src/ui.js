// DOM helpers, card frames, board units and tooltips.
import { CARDS, FACTIONS, RARITIES } from '../../shared/cards.js';
import { cardText, levelText, keywordsOf, KEYWORDS, STATUSES } from '../../shared/describe.js';
import { cardArt } from './art.js';

export function h(tag, attrs = {}, ...kids) {
  const [head, ...cls] = tag.split('.');
  const [name, id] = head.split('#');
  const el = document.createElement(name || 'div');
  if (id) el.id = id;
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className += ' ' + v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) sk.startsWith('--') ? el.style.setProperty(sk, sv) : (el.style[sk] = sv); }
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'data') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return el;
}
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const sleep = ms => new Promise(r => setTimeout(r, ms));

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Rules text with keyword names emphasised. */
export function richText(text) {
  let out = esc(text);
  for (const k of Object.values(KEYWORDS)) out = out.replace(new RegExp(`\\b${k.name}\\b`, 'g'), `<b class="kw">${k.name}</b>`);
  for (const s of Object.values(STATUSES)) out = out.replace(new RegExp(`\\b${s.name}\\b`, 'g'), `<b class="kw">${s.name}</b>`);
  out = out.replace(/\b(Deploy|Last Words|Round Start|Round End|Strike|Ally Death|When you cast a spell)\b:?/g, m => `<b class="trig">${m}</b>`);
  return out;
}

/** Full card frame. size: 'lg' | 'md' | 'sm'. */
export function cardEl(id, { size = 'md', count = null, dim = false, playable = false, isNew = false, onClick = null, uid = null } = {}) {
  const d = CARDS[id];
  if (!d) return h('div.card.' + size, {}, '?');
  const f = FACTIONS[d.faction];
  const el = h(`div.card.${size}.${d.type}.r-${d.rarity}`, {
    style: { '--fc': f.color, '--fd': f.dark, '--rc': RARITIES[d.rarity].color },
    class: [dim && 'dim', playable && 'playable', d.champ && 'champ'].filter(Boolean).join(' '),
    data: { id, ...(uid != null ? { uid } : {}) },
    onClick,
  },
  h('div.art-wrap', { html: cardArt(id) }),
  h('div.cost', {}, d.cost),
  h('div.name', {}, d.name),
  h('div.type', {}, `${d.champ ? 'Champion' : d.type === 'unit' ? 'Unit' : 'Spell'} · ${f.short}`),
  h('div.text', { html: richText(cardText(d)) || '' }),
  d.type === 'unit' ? [h('div.atk', {}, d.atk), h('div.hp', {}, d.hp)] : null,
  h('div.gem'),
  count != null ? h('div.count', {}, `×${count}`) : null,
  isNew ? h('div.new', {}, 'NEW') : null,
  );
  attachTip(el, () => tipFor(d));
  return el;
}

export function cardBack(cls = '') { return h('div.card-back' + (cls ? '.' + cls : ''), { html: '<div class="sigil"></div>' }); }

function tipFor(d, unit = null) {
  const lines = [];
  for (const k of keywordsOf(d)) lines.push(h('div.tip-kw', {}, h('b', {}, KEYWORDS[k].name), ' ', KEYWORDS[k].desc));
  if (unit) for (const [s, n] of Object.entries(unit.st || {})) if (STATUSES[s] && n) lines.push(h('div.tip-kw', {}, h('b', {}, `${STATUSES[s].name}${s === 'stun' ? '' : ' ' + n}`), ' ', STATUSES[s].desc));
  if (unit?.st?.shield) lines.push(h('div.tip-kw', {}, h('b', {}, 'Shield'), ' ', KEYWORDS.shield.desc));
  const lvl = levelText(d);
  if (lvl) lines.push(h('div.tip-lvl', { html: richText(lvl) }));
  return h('div.tip-body', {}, cardEl(d.id, { size: 'lg' }), lines.length ? h('div.tip-notes', {}, lines) : null);
}

/** Unit on the battlefield. */
export function unitEl(u) {
  const d = CARDS[u.id];
  const f = FACTIONS[d.faction];
  const el = h('div.unit', { style: { '--fc': f.color, '--fd': f.dark }, data: { uid: u.uid } },
    h('div.art-wrap', { html: cardArt(u.id) }),
    h('div.uname', {}, d.name),
    h('div.kws'),
    h('div.sts'),
    h('div.atk'), h('div.hp'),
  );
  updateUnit(el, u);
  attachTip(el, () => tipFor(d, el._u));
  return el;
}
const KW_ICON = { swift: '»', overwhelm: '⇑', ranged: '➶', doublestrike: '⚔', deadly: '☠', drain: '♥', regen: '✚', stealth: '◌' };
export function updateUnit(el, u) {
  el._u = u;
  const d = CARDS[u.id];
  const atk = el.querySelector('.atk'), hp = el.querySelector('.hp');
  atk.textContent = u.atk; hp.textContent = Math.max(0, u.hp);
  atk.classList.toggle('up', u.atk > d.atk); atk.classList.toggle('down', u.atk < d.atk);
  hp.classList.toggle('down', u.hp < u.maxHp); hp.classList.toggle('up', u.hp >= u.maxHp && u.maxHp > d.hp);
  el.classList.toggle('shielded', !!u.st.shield);
  el.classList.toggle('stunned', !!u.st.stun);
  el.classList.toggle('stealth', u.kw.includes('stealth'));
  el.classList.toggle('leveled', !!u.leveled);
  el.classList.toggle('champ', !!d.champ);
  el.querySelector('.kws').replaceChildren(...u.kw.filter(k => KW_ICON[k]).map(k => h('span', { title: KEYWORDS[k].name }, KW_ICON[k])));
  const sts = [];
  if (u.st.armor) sts.push(h('span.st-armor', { title: 'Armor' }, `⛨${u.st.armor}`));
  if (u.st.doom) sts.push(h('span.st-doom', { title: 'Doom' }, `☾${u.st.doom}`));
  if (u.st.stun) sts.push(h('span.st-stun', { title: 'Stunned' }, '✶'));
  el.querySelector('.sts').replaceChildren(...sts);
}

// ---------------------------------------------------------------- tooltip
let tipEl = null, tipTimer = null;
export function attachTip(el, build) {
  el.addEventListener('pointerenter', e => {
    if (e.pointerType === 'touch' || document.body.classList.contains('dragging')) return;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => showTip(el, build()), 380);
  });
  el.addEventListener('pointerleave', hideTip);
  el.addEventListener('pointerdown', hideTip);
  el.addEventListener('contextmenu', e => { e.preventDefault(); showTip(el, build(), true); });
}
export function showTip(anchor, body, sticky = false) {
  hideTip();
  const stage = document.getElementById('stage');
  tipEl = h('div.tip' + (sticky ? '.sticky' : ''), { onClick: hideTip }, body);
  stage.append(tipEl);
  const s = stage.getBoundingClientRect(), a = anchor.getBoundingClientRect(), scale = s.width / stage.offsetWidth;
  const tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
  let x = (a.right - s.left) / scale + 12, y = (a.top - s.top) / scale + a.height / scale / 2 - th / 2;
  if (x + tw > stage.offsetWidth - 8) x = (a.left - s.left) / scale - tw - 12;
  if (x < 8) x = 8;
  y = Math.max(8, Math.min(stage.offsetHeight - th - 8, y));
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
}
export function hideTip() { clearTimeout(tipTimer); tipEl?.remove(); tipEl = null; }

// ---------------------------------------------------------------- toasts / modals
export function toast(msg, kind = 'info') {
  const stage = document.getElementById('stage');
  const t = h('div.toast.' + kind, {}, msg);
  stage.append(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3100);
}
export function modal(title, body, buttons = [{ label: 'OK' }]) {
  return new Promise(resolve => {
    const stage = document.getElementById('stage');
    const close = v => { bg.remove(); resolve(v); };
    const bg = h('div.modal-bg', {},
      h('div.modal', {}, title ? h('h2', {}, title) : null, h('div.modal-body', {}, body),
        h('div.modal-btns', {}, buttons.map(b => h('button.btn' + (b.kind ? '.' + b.kind : ''), { onClick: () => close(b.value ?? b.label) }, b.label)))));
    stage.append(bg);
  });
}
