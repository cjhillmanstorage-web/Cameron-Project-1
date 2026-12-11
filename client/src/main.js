import './style.css';
import { CARDS, COLLECTIBLE, FACTIONS, PLAYABLE_FACTIONS, RARITIES } from '../../shared/cards.js';
import { REGIONS } from '../../shared/world.js';
import { NODE_INFO, MAX_RESOLVE } from '../../shared/run.js';
import { PACK_COST, FACTION_PACK_COST, DECK_MIN, DECK_MAX, RARITY_ORDER, deckCounts } from '../../shared/progression.js';
import { KEYWORDS, STATUSES, RESOURCES } from '../../shared/describe.js';
import { h, $, cardEl, toast, modal, hideTip, sleep, richText } from './ui.js';
import { portraitSvg, factionIcon, artSvg } from './art.js';
import { HttpBackend, LocalBackend } from './backend.js';
import { inDiscord, connectDiscord } from './discord.js';
import { renderBattle } from './battle.js';
import * as sfx from './sfx.js';

// ---------------------------------------------------------------- stage scaling
const stage = document.getElementById('stage');
function fit() {
  const portrait = innerWidth / innerHeight < 0.8;
  const ar = innerWidth / innerHeight;
  const W = portrait ? 720 : Math.round(Math.min(1600, Math.max(1180, 720 * ar)));
  const H = portrait ? Math.round(Math.min(1560, Math.max(1100, 720 / ar))) : 720;
  stage.classList.toggle('portrait', portrait);
  stage.style.width = W + 'px'; stage.style.height = H + 'px';
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(${(innerWidth - W * s) / 2}px, ${(innerHeight - H * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit); fit();

// ---------------------------------------------------------------- app state
export const S = { backend: null, profile: null, screen: null, busy: false };
const view = () => $('#view');

export async function call(method, args = {}, { quiet = false } = {}) {
  const r = await S.backend.call(method, args);
  if (r.error) { if (!quiet) toast(r.error, 'error'); return null; }
  if (r.profile) S.profile = r.profile;
  updateTopbar();
  return r;
}

function show(screen, ...args) {
  hideTip();
  S.screen = screen;
  stage.classList.toggle('in-battle', screen === SCREENS.battle);
  const v = view();
  v.className = 'screen-' + screen.name;
  v.replaceChildren();
  screen(v, ...args);
}
export const go = (name, ...args) => show(SCREENS[name], ...args);

/** Route to wherever the profile currently is (mid-run → map/battle etc.). */
export function route() {
  const p = S.profile;
  if (!p) return go('create');
  const run = p.run;
  if (run) {
    if (run.phase === 'battle') return go('battle');
    if (run.phase === 'map') return go('map');
    if (run.phase === 'reward') return go('reward');
    if (run.phase === 'shrine') return go('shrine');
    if (run.phase === 'complete' || run.phase === 'failed') return go('runEnd');
  }
  go('hub');
}

// ---------------------------------------------------------------- chrome
function topbar() {
  return h('div#topbar', {},
    h('div.brand', { onClick: () => { if (!S.profile?.run || ['complete', 'failed'].includes(S.profile.run.phase)) go('hub'); } }, h('span.logo', {}, '◈'), ' RIFTWALKERS'),
    h('div.tb-stats'),
  );
}
function updateTopbar() {
  const el = $('.tb-stats'); const p = S.profile;
  if (!el) return;
  if (!p) return el.replaceChildren();
  const pct = Math.round(100 * (p.xp - p.levelXp) / Math.max(1, p.nextLevelXp - p.levelXp));
  el.replaceChildren(
    h('div.tb-name', { style: { '--fc': FACTIONS[p.faction].color } }, h('span.ficon', { html: factionIcon(p.faction) }), p.name),
    h('div.tb-level', { title: `${p.xp} XP` }, `Lv ${p.level}`, h('div.xpbar', {}, h('div', { style: { width: pct + '%' } }))),
    h('div.tb-tier', { title: 'Highest unlocked tier' }, `Tier ${p.maxTier}`),
    h('div.tb-gold', {}, h('span.coin'), p.gold),
    h('button.icon-btn', { title: 'Sound', onClick: e => { sfx.toggle(); e.target.textContent = sfx.enabled() ? '🔊' : '🔈'; } }, sfx.enabled() ? '🔊' : '🔈'),
  );
}

// ---------------------------------------------------------------- screens
const SCREENS = {
  create(v) {
    v.append(h('div.title-block', {}, h('h1', {}, 'Choose your banner'), h('p.sub', {}, 'The Rift has torn open between worlds. Pick the faction you start with. You can collect every faction\'s cards later.')));
    const row = h('div.faction-row');
    for (const f of PLAYABLE_FACTIONS) {
      const F = FACTIONS[f];
      row.append(h('div.faction-card', { style: { '--fc': F.color, '--fd': F.dark }, onClick: async () => {
        const name = S.user?.name || 'Riftwalker';
        if (await call('create', { faction: f, name })) { sfx.play('reward'); go('hub'); }
      } }, h('div.fc-art', { html: portraitSvg('hero_' + f) }), h('h3', {}, F.name), h('p', {}, F.blurb), h('div.fc-go', {}, 'Begin')));
    }
    v.append(row);
  },

  hub(v) {
    const p = S.profile;
    const inRun = p.run && !['complete', 'failed'].includes(p.run.phase);
    const today = new Date(); const key = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    const tile = (cls, title, sub, art, onClick, extra) => h('div.tile.' + cls, { onClick }, h('div.tile-art', { html: art }), h('div.tile-txt', {}, h('h3', {}, title), h('p', {}, sub)), extra);
    v.append(h('div.hub-grid', {},
      tile('big', inRun ? 'Continue Expedition' : 'Expedition', inRun ? `${REGIONS[p.run.region].name} · Tier ${p.run.tier}` : 'Venture into a rift region. Beat its boss to unlock the next tier.', artSvg('rift', p.faction), () => inRun ? route() : go('setup')),
      tile('', 'Collection & Deck', `${Object.keys(p.collection).length}/${COLLECTIBLE.length} cards found · deck ${p.deck.length}`, artSvg('tome', 'neutral'), () => go('deck')),
      tile('', 'Card Packs', `${PACK_COST} gold · faction packs ${FACTION_PACK_COST}`, artSvg('chip', 'chrome'), () => go('packs')),
      tile('', 'Daily Cache', p.lastDaily === key ? 'Claimed. Come back tomorrow.' : 'Free gold and a card, once a day.', artSvg('grail', 'avalon'), async () => {
        const r = await call('daily');
        if (r) { sfx.play('reward'); await modal('Daily Cache', h('div.center', {}, h('p', {}, `+${r.result.gold} gold`), cardEl(r.result.card.id, { isNew: r.result.card.isNew })), [{ label: 'Nice' }]); go('hub'); }
      }),
      tile('', 'Leaderboard', 'Highest tiers conquered.', artSvg('banner', 'avalon'), () => go('leaderboard')),
      tile('slim', 'How to Play', 'Lanes, clashes, keywords and progression.', artSvg('eye', 'abyss'), () => go('help')),
    ));
    v.append(h('div.hub-foot', {}, `Expeditions ${p.stats.runs} · Bosses slain ${p.stats.bosses} · Battles won ${p.stats.battlesWon}/${p.stats.battles}`,
      S.backend.mode === 'local' ? h('span.muted', {}, ' · Offline preview: progress is saved in this browser') : null));
  },

  setup(v) {
    const p = S.profile;
    let region = p.faction, tier = p.maxTier;
    const regionRow = h('div.region-row'), tierRow = h('div.tier-row');
    const draw = () => {
      regionRow.replaceChildren(...PLAYABLE_FACTIONS.map(r => {
        const R = REGIONS[r], F = FACTIONS[R.faction];
        return h('div.region' + (r === region ? '.sel' : ''), { style: { '--fc': F.color, '--fd': F.dark }, onClick: () => { region = r; sfx.play('click'); draw(); } },
          h('div.region-art', { html: portraitSvg('boss_' + r) }), h('h3', {}, R.name), h('p', {}, `Boss: ${R.boss.name}`), h('p.muted', {}, R.boss.power.desc));
      }));
      tierRow.replaceChildren(h('span', {}, 'Tier'), ...Array.from({ length: p.maxTier }, (_, i) => i + 1).slice(-8).map(t => h('button.tier' + (t === tier ? '.sel' : ''), { onClick: () => { tier = t; draw(); } }, t)),
        h('span.muted', {}, tier > 1 ? `Enemies have +${Math.floor((tier - 1) / 3)}/+${Math.floor((tier - 1) / 3)} and more health; rewards are richer.` : 'The gentlest tier.'));
    };
    draw();
    v.append(h('div.title-block', {}, h('h1', {}, 'New Expedition'), h('p.sub', {}, `Your deck: ${p.deck.length} cards. You have ${MAX_RESOLVE} Resolve; each lost battle costs 1.`)),
      regionRow, tierRow,
      h('div.actions', {}, h('button.btn', { onClick: () => go('hub') }, 'Back'), h('button.btn.primary', { onClick: async () => { if (await call('startRun', { region, tier })) { sfx.play('reward'); route(); } } }, 'Set out')));
  },

  map(v) {
    const run = S.profile.run, R = REGIONS[run.region];
    const map = h('div.map', { style: { '--fc': FACTIONS[R.faction].color } });
    run.map.forEach((col, step) => {
      const c = h('div.map-col' + (step === run.step ? '.now' : step < run.step ? '.past' : ''));
      col.forEach((node, i) => {
        const info = NODE_INFO[node.type];
        const icon = { battle: 'sword', elite: 'helm', treasure: 'grail', rest: 'sun', shrine: 'torii', boss: 'eye' }[node.type];
        const el = h(`div.node.n-${node.type}`, {
          onClick: async () => {
            if (step !== run.step) return;
            sfx.play('click');
            const r = await call('node', { i });
            if (!r) return;
            if (r.result.message) toast(r.result.message, 'good');
            route();
          },
        }, h('div.node-icon', { html: node.enemy ? portraitSvg(node.enemy.portrait) : artSvg(icon, R.faction, { scene: false }) }), h('div.node-label', {}, node.enemy?.name || info.name));
        el.title = node.enemy ? `${info.name}: ${node.enemy.name} (${node.enemy.hp} HP)${node.enemy.power ? `\n${node.enemy.power.name}: ${node.enemy.power.desc}` : ''}` : info.desc;
        c.append(el);
      });
      map.append(c);
    });
    v.append(
      h('div.map-head', {}, h('h2', {}, R.name, h('span.muted', {}, ` · Tier ${run.tier}`)),
        h('div.resolve', {}, 'Resolve ', ...Array.from({ length: MAX_RESOLVE }, (_, i) => h('span.pip' + (i < run.resolve ? '.on' : '')))),
        run.heroBonus ? h('div.muted', {}, `Hero +${run.heroBonus} HP`) : null,
        h('div.muted', {}, `Deck ${run.deck.length}`),
        h('div.spacer'),
        h('button.btn.small', { onClick: () => showDeck(run.deck, 'Expedition deck') }, 'View deck'),
        h('button.btn.small.danger', { onClick: async () => { if (await modal('Abandon expedition?', 'You keep the cards and gold earned so far.', [{ label: 'Stay', value: false }, { label: 'Abandon', value: true, kind: 'danger' }])) { await call('abandonRun'); route(); } } }, 'Abandon')),
      map,
      h('p.hint', {}, 'Pick a node in the highlighted column. Hover a node for details.'));
  },

  shrine(v) {
    const run = S.profile.run;
    v.append(h('div.title-block', {}, h('h1', {}, 'A Quiet Shrine'), h('p.sub', {}, 'Choose one blessing.')),
      h('div.choice-row', {}, run.shrine.map(c => h('div.choice', { onClick: async () => { const r = await call('shrine', { id: c.id }); if (r) { if (r.result.message) toast(r.result.message, 'good'); sfx.play('reward'); route(); } } },
        h('div.choice-art', { html: artSvg({ vigor: 'potion', gold: 'grail', insight: 'tome' }[c.id], 'neutral') }), h('h3', {}, c.name), h('p', {}, c.desc)))));
  },

  reward(v) {
    const rw = S.profile.run.reward;
    const title = { battle: 'Victory!', elite: 'Elite defeated!', boss: 'Boss defeated!', treasure: 'Treasure!', shrine: 'Rift Insight' }[rw.kind];
    v.append(h('div.title-block', {}, h('h1.glow', {}, title),
      h('p.sub', {}, [rw.gold && `+${rw.gold} gold`, rw.xp && `+${rw.xp} XP`, rw.levelUp && `Level up! You are now level ${rw.levelUp}`, rw.unlocked && `Tier ${rw.unlocked} unlocked!`].filter(Boolean).join(' · '))));
    if (rw.bonus) v.append(h('div.bonus', {}, h('span', {}, 'Boss spoils:'), rw.bonus.map(b => cardEl(b.id, { size: 'sm', isNew: b.isNew }))));
    v.append(h('p.sub', {}, 'Choose a card. It joins your collection, and your expedition deck if there is room.'),
      h('div.reward-row', {}, rw.choices.map((id, i) => {
        const owned = S.profile.collection[id] || 0;
        const el = cardEl(id, { size: 'lg', isNew: !owned });
        el.style.animationDelay = `${i * 120}ms`;
        el.classList.add('deal-in');
        el.addEventListener('click', async () => { if (await call('pick', { id })) { sfx.play('reward'); route(); } });
        return h('div.reward-slot', {}, el, h('div.muted', {}, owned ? `Owned ×${owned}` : 'New!'));
      })),
      h('div.actions', {}, h('button.btn', { onClick: async () => { if (await call('pick', {})) route(); } }, 'Skip')));
    sfx.play('win');
  },

  runEnd(v) {
    const run = S.profile.run;
    const won = run.phase === 'complete';
    v.append(h('div.title-block', {}, h('h1' + (won ? '.glow' : ''), {}, won ? 'Expedition Complete' : run.abandoned ? 'Expedition Abandoned' : 'Expedition Failed'),
      h('p.sub', {}, `${REGIONS[run.region].name} · Tier ${run.tier}`)),
      h('div.summary', {}, h('div', {}, h('b', {}, run.earned.gold), ' gold'), h('div', {}, h('b', {}, run.earned.xp), ' XP'), h('div', {}, h('b', {}, run.earned.cards.length), ' cards')),
      h('div.reward-row.small', {}, run.earned.cards.slice(-10).map(id => cardEl(id, { size: 'sm' }))),
      h('div.actions', {}, h('button.btn.primary', { onClick: async () => { await call('closeRun'); go('hub'); } }, 'Return to camp')));
  },

  packs(v, opened = null) {
    const p = S.profile;
    const buy = async faction => {
      const r = await call('pack', { faction });
      if (!r) return;
      sfx.play('pack');
      go('packs', r.result.cards);
    };
    if (opened) {
      const row = h('div.pack-open');
      opened.forEach((c, i) => {
        const flip = h('div.flip', { style: { animationDelay: `${i * 90}ms` } }, h('div.flip-inner', {}, h('div.flip-back', {}, h('div.card-back.lg', { html: '<div class="sigil"></div>' })), h('div.flip-front', {}, cardEl(c.id, { size: 'lg', isNew: c.isNew }), c.gold ? h('div.dupe', {}, `Duplicate → +${c.gold} gold`) : null)));
        flip.addEventListener('click', () => { if (!flip.classList.contains('open')) { flip.classList.add('open'); sfx.play(RARITY_ORDER.indexOf(CARDS[c.id].rarity) >= 2 ? 'rare' : 'flip'); } });
        row.append(flip);
      });
      v.append(h('div.title-block', {}, h('h1', {}, 'Pack opened'), h('p.sub', {}, 'Click the cards to reveal them.')), row,
        h('div.actions', {}, h('button.btn', { onClick: () => row.querySelectorAll('.flip:not(.open)').forEach(f => f.click()) }, 'Reveal all'), h('button.btn.primary', { onClick: () => go('packs') }, 'Done')));
      return;
    }
    const pack = (f, cost) => h('div.pack' + (p.gold < cost ? '.poor' : ''), { style: { '--fc': (FACTIONS[f] || FACTIONS.neutral).color, '--fd': (FACTIONS[f] || FACTIONS.neutral).dark }, onClick: () => buy(f) },
      h('div.pack-art', { html: f ? factionIcon(f) : artSvg('rift', 'neutral', { scene: false }) }), h('h3', {}, f ? `${FACTIONS[f].name} Pack` : 'Rift Pack'), h('p', {}, f ? 'All cards from this faction.' : 'Cards from any faction.'), h('div.price', {}, h('span.coin'), cost));
    v.append(h('div.title-block', {}, h('h1', {}, 'Card Packs'), h('p.sub', {}, `5 cards per pack, the last one Uncommon or better. Higher tiers raise your odds of Rares and Legendaries. Duplicates past the copy limit turn into gold.`)),
      h('div.pack-row', {}, pack(null, PACK_COST), PLAYABLE_FACTIONS.map(f => pack(f, FACTION_PACK_COST))),
      h('div.actions', {}, h('button.btn', { onClick: () => go('hub') }, 'Back')));
  },

  deck(v) { deckBuilder(v); },

  async leaderboard(v) {
    v.append(h('div.title-block', {}, h('h1', {}, 'Leaderboard')));
    const rows = await S.backend.leaderboard();
    v.append(h('table.lb', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Name'), h('th', {}, 'Faction'), h('th', {}, 'Tier'), h('th', {}, 'Level'), h('th', {}, 'Bosses')),
      rows.map((r, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, r.name), h('td', { style: { color: FACTIONS[r.faction]?.color } }, FACTIONS[r.faction]?.name), h('td', {}, r.maxTier), h('td', {}, r.level), h('td', {}, r.wins)))),
      h('div.actions', {}, h('button.btn', { onClick: () => go('hub') }, 'Back')));
  },

  help(v) {
    const sec = (t, ...body) => h('section', {}, h('h3', {}, t), ...body);
    v.append(h('div.help', {},
      h('h1', {}, 'How to Play'),
      sec('The battlefield', h('p', {}, 'Each side has five lanes. Every unit holds a lane, facing whatever stands across from it. Reduce the enemy hero to 0 health to win.')),
      sec('Taking turns', h('p', {}, 'Each round you both gain a mana crystal (up to 10) and draw a card. Players alternate single actions: play one card or pass. The side with the ', h('b', {}, 'initiative'), ' acts first, and initiative swaps every round. When both players pass in a row, the ', h('b', {}, 'Clash'), ' begins.')),
      sec('The Clash', h('p', {}, 'Lanes resolve left to right. Each unit strikes the unit across from it. If no unit stands across, it strikes the enemy hero. Swift and Double Strike units hit first.')),
      sec('Spell mana', h('p', {}, 'Mana you don\'t spend in a round is banked as spell mana (up to 3). Spell mana can only pay for spells.')),
      sec('Champions', h('p', {}, 'Champions level up when you reach their goal, such as playing 10 cards. Leveled champions grow stronger and gain new abilities.')),
      sec('Factions', h('div.help-grid', {}, PLAYABLE_FACTIONS.map(f => h('div', { style: { color: FACTIONS[f].color } }, h('b', {}, FACTIONS[f].name), h('p.muted', {}, FACTIONS[f].blurb))))),
      sec('Keywords', h('div.help-grid', {}, [...Object.values(KEYWORDS), ...Object.values(STATUSES), ...Object.values(RESOURCES)].map(k => h('div', {}, h('b', {}, k.name), ' ', h('span.muted', {}, k.desc))))),
      sec('Progression', h('p', {}, 'Expeditions are paths of battles, elites, treasures, shrines and campfires that end in a boss. Win battles for gold, XP and a pick of new cards. Beat a boss at your highest tier to unlock the next tier, where enemies are tougher and rewards are rarer. Spend gold on packs and build decks of 20–30 cards in the Collection.')),
      h('div.actions', {}, h('button.btn', { onClick: () => go('hub') }, 'Back'))));
  },

  battle(v) { renderBattle(v); },
};

function showDeck(deck, title) {
  const counts = deckCounts(deck);
  const ids = Object.keys(counts).sort((a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name));
  modal(title, h('div.deck-grid', {}, ids.map(id => cardEl(id, { size: 'sm', count: counts[id] }))), [{ label: 'Close' }]);
}
export { showDeck };

// ---------------------------------------------------------------- deck builder
function deckBuilder(v) {
  const p = S.profile;
  const locked = p.run && !['complete', 'failed'].includes(p.run.phase);
  let deck = [...p.deck];
  const filt = { faction: 'all', type: 'all', cost: 'all', owned: true, q: '' };
  const grid = h('div.coll-grid'), list = h('div.deck-list'), head = h('div.deck-head');
  const counts = () => deckCounts(deck);
  const add = id => {
    if (locked) return toast('You can\'t edit your deck during an expedition.', 'error');
    const n = counts()[id] || 0, d = CARDS[id];
    if (n >= (p.collection[id] || 0)) return toast('You don\'t own another copy.', 'error');
    if (n >= RARITIES[d.rarity].maxCopies) return toast(`At most ${RARITIES[d.rarity].maxCopies} copies of a ${d.rarity} card.`, 'error');
    if (deck.length >= DECK_MAX) return toast(`At most ${DECK_MAX} cards.`, 'error');
    deck.push(id); sfx.play('click'); draw();
  };
  const remove = id => { if (locked) return; const i = deck.indexOf(id); if (i >= 0) deck.splice(i, 1); draw(); };
  const draw = () => {
    const c = counts();
    const pool = COLLECTIBLE.filter(d => (!filt.owned || p.collection[d.id]) && (filt.faction === 'all' || d.faction === filt.faction) && (filt.type === 'all' || d.type === filt.type)
      && (filt.cost === 'all' || (filt.cost === '7' ? d.cost >= 7 : d.cost === +filt.cost)) && (!filt.q || d.name.toLowerCase().includes(filt.q)))
      .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
    grid.replaceChildren(...pool.map(d => {
      const own = p.collection[d.id] || 0;
      const el = cardEl(d.id, { size: 'sm', dim: !own, onClick: () => own && add(d.id) });
      return h('div.coll-slot', {}, el, h('div.own', {}, own ? `${c[d.id] || 0}/${Math.min(own, RARITIES[d.rarity].maxCopies)}` : 'Locked'));
    }));
    if (!pool.length) grid.append(h('p.muted', {}, 'No cards match.'));
    const ids = Object.keys(c).sort((a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name));
    list.replaceChildren(...ids.map(id => {
      const d = CARDS[id];
      return h('div.deck-row', { style: { '--fc': FACTIONS[d.faction].color, '--rc': RARITIES[d.rarity].color }, onClick: () => remove(id), title: 'Click to remove' },
        h('span.dr-cost', {}, d.cost), h('span.dr-name', {}, d.name), h('span.dr-n', {}, `×${c[id]}`));
    }));
    const curve = Array(8).fill(0); deck.forEach(id => curve[Math.min(7, CARDS[id].cost)]++);
    const max = Math.max(1, ...curve);
    head.replaceChildren(h('h3', {}, `Deck ${deck.length}/${DECK_MAX}`, deck.length < DECK_MIN ? h('span.bad', {}, ` (min ${DECK_MIN})`) : null),
      h('div.curve', {}, curve.map((n, i) => h('div.bar', { title: `${n} card(s) costing ${i}${i === 7 ? '+' : ''}` }, h('div', { style: { height: `${(n / max) * 100}%` } }), h('span', {}, i === 7 ? '7+' : i)))),
      h('div.muted', {}, `${deck.filter(id => CARDS[id].type === 'unit').length} units · ${deck.filter(id => CARDS[id].type === 'spell').length} spells`));
  };
  const sel = (key, opts) => h('div.seg', {}, opts.map(([val, label]) => h('button' + (filt[key] === val ? '.sel' : ''), { onClick: e => { filt[key] = val; e.target.parentNode.querySelectorAll('button').forEach(b => b.classList.remove('sel')); e.target.classList.add('sel'); draw(); } }, label)));
  v.append(
    h('div.deck-left', {},
      h('div.filters', {},
        sel('faction', [['all', 'All'], ...['neutral', ...PLAYABLE_FACTIONS].map(f => [f, FACTIONS[f].short])]),
        sel('type', [['all', 'Any'], ['unit', 'Units'], ['spell', 'Spells']]),
        sel('cost', [['all', '★'], ...[1, 2, 3, 4, 5, 6].map(n => [String(n), n]), ['7', '7+']]),
        h('input.search', { placeholder: 'Search…', onInput: e => { filt.q = e.target.value.toLowerCase(); draw(); } }),
        h('label.chk', {}, h('input', { type: 'checkbox', checked: true, onChange: e => { filt.owned = e.target.checked; draw(); } }), ' Owned only')),
      grid),
    h('div.deck-right', {}, head, list,
      h('div.deck-btns', {},
        locked ? h('p.bad', {}, 'Deck locked during an expedition.') : null,
        h('button.btn.small', { disabled: locked, onClick: async () => { if (await call('autoDeck', { faction: p.faction })) { deck = [...S.profile.deck]; draw(); toast('Deck auto-built.', 'good'); } } }, 'Auto-build'),
        h('button.btn.small', { disabled: locked, onClick: () => { deck = []; draw(); } }, 'Clear'),
        h('button.btn.small.primary', { disabled: locked, onClick: async () => { if (deck.length < DECK_MIN) return toast(`A deck needs at least ${DECK_MIN} cards.`, 'error'); if (await call('setDeck', { deck })) toast('Deck saved.', 'good'); } }, 'Save'),
        h('button.btn.small', { onClick: () => { if (!locked && deck.join() !== S.profile.deck.join()) { modal('Unsaved changes', 'Save your deck before leaving?', [{ label: 'Discard', value: false }, { label: 'Save', value: true, kind: 'primary' }]).then(async s => { if (s && !(await call('setDeck', { deck }))) return; go('hub'); }); } else go('hub'); } }, 'Back'))));
  draw();
}

// ---------------------------------------------------------------- boot
async function boot() {
  stage.append(topbar(), h('div#view'));
  const v = view();
  const status = h('p.sub', {}, 'Opening the rift…');
  v.append(h('div.loading', {}, h('div.spinner'), status));
  try {
    if (inDiscord()) {
      const { token, user } = await connectDiscord(s => (status.textContent = s));
      S.user = { id: user.id, name: user.global_name || user.username };
      S.backend = new HttpBackend(token);
    } else {
      S.backend = new LocalBackend();
      S.user = { name: 'Riftwalker' };
    }
    const r = await S.backend.call('get');
    if (r.error && r.error !== 'No profile yet.') throw new Error(r.error);
    S.profile = r.profile || null;
    updateTopbar();
    route();
  } catch (e) {
    console.error(e);
    v.replaceChildren(h('div.loading', {}, h('h2', {}, 'Could not open the rift'), h('p.sub', {}, String(e.message || e)), h('button.btn', { onClick: () => location.reload() }, 'Retry')));
  }
}
boot();
