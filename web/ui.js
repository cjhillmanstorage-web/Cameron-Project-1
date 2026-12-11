// Browser client: plays Riftwalkers with the same engine as the Discord bot,
// rendered as the bot's messages in a Discord-style channel.
import { CARDS, CARD_LIST, COLLECTIBLE, FACTIONS, PLAYABLE_FACTIONS, RARITIES } from '../src/data/cards.js';
import { STATUSES } from '../src/data/statuses.js';
import { REGIONS } from '../src/data/enemies.js';
import { cardText, costLabel, tokenRefs } from '../src/engine/describe.js';
import { canPlay, describeIntent, living, playCard, endTurn, BASE_ENERGY } from '../src/engine/combat.js';
import * as P from '../src/engine/progression.js';
import * as X from '../src/engine/expedition.js';

const KEY = 'riftwalkers.save.v1';
const TYPE_EMOJI = { attack: '🗡️', skill: '🛡️', power: '✴️', curse: '⚫' };
const RANK = ['common', 'uncommon', 'rare', 'legendary'];
let profile = null;
let feed = [];
let mid = 0;
const ui = {}; // per-message UI state (filters, tier picks)
const $feed = document.getElementById('feed');
const hex = n => '#' + n.toString(16).padStart(6, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/~~(.+?)~~/g, '<s>$1</s>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\n/g, '<br>');
const bar = (hp, max, fill) => { const f = Math.max(0, Math.min(10, Math.round(hp / max * 10))); return fill.repeat(f) + '⬛'.repeat(10 - f); };
const statusLine = st => Object.entries(st).filter(([, v]) => v).map(([k, v]) => `${STATUSES[k]?.emoji ?? ''}${STATUSES[k]?.name ?? k} ${v}`).join(' · ');
const runActive = () => profile?.run && !X.isFinished(profile.run);
const cardLine = (d, n) => `${n ? `\`${n}×\` ` : ''}${RARITIES[d.rarity].emoji}${FACTIONS[d.faction].emoji} **${d.name}** \`${costLabel(d)}\` ${TYPE_EMOJI[d.type] ?? ''} — ${cardText(d)}`;
const dropLine = d => { const c = CARDS[d.id]; return `${RARITIES[c.rarity].emoji}${FACTIONS[c.faction].emoji} **${c.name}** — ${RARITIES[c.rarity].name}${d.isNew ? ' ✨ **NEW!**' : d.gold ? ` *(duplicate → ${d.gold} gold)*` : ''}`; };

// ------------------------------------------------------------------ region art
function banner(region) {
  let s = 7;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  const W = 640, H = 120;
  const svg = inner => `<svg class="ban" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${inner}</svg>`;
  if (region === 'chrome') {
    let b = '';
    for (let x = 0; x < W; x += 26 + rnd() * 20) {
      const w = 22 + rnd() * 26, h = 40 + rnd() * 70;
      b += `<rect x="${x}" y="${H - h}" width="${w}" height="${h}" fill="#140c2a"/>`;
      for (let y = H - h + 8; y < H - 6; y += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7) if (rnd() > .62) b += `<rect x="${wx}" y="${y}" width="3" height="4" fill="${rnd() > .5 ? '#00e5ff' : '#ff3d9a'}" opacity=".85"/>`;
    }
    return svg(`<defs><linearGradient id="gc" x2="0" y2="1"><stop offset="0" stop-color="#2a0f4f"/><stop offset="1" stop-color="#ff3d9a"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#gc)"/><circle cx="470" cy="62" r="34" fill="#ffd1f0" opacity=".25"/>${b}<rect y="${H - 3}" width="${W}" height="3" fill="#00e5ff"/>`);
  }
  if (region === 'avalon') {
    const tower = (x, h) => `<rect x="${x}" y="${H - h}" width="22" height="${h}" fill="#3b3a2f"/><path d="M${x - 3} ${H - h}h28l-14-22z" fill="#5b2a2a"/><rect x="${x + 8}" y="${H - h + 14}" width="6" height="9" fill="#ffd54f"/>`;
    return svg(`<defs><linearGradient id="ga" x2="0" y2="1"><stop offset="0" stop-color="#8fb9a8"/><stop offset="1" stop-color="#f3e2a9"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#ga)"/><path d="M0 ${H}Q120 60 260 90T640 70V${H}z" fill="#6f9a7c"/><rect x="330" y="${H - 48}" width="110" height="48" fill="#4a483b"/>${tower(316, 78)}${tower(430, 70)}${tower(372, 98)}<path d="M0 ${H}Q200 95 380 112T640 100V${H}z" fill="#3f6b4f"/><ellipse cx="160" cy="80" rx="140" ry="10" fill="#fff" opacity=".35"/>`);
  }
  if (region === 'abyss') {
    let t = '';
    for (const [x, h, k] of [[120, 90, 1], [190, 70, -1], [520, 95, -1], [580, 60, 1]]) t += `<path d="M${x} ${H}C${x + 30 * k} ${H - h / 2} ${x - 30 * k} ${H - h} ${x + 10 * k} ${H - h - 10}" stroke="#2b1650" stroke-width="12" fill="none" stroke-linecap="round"/>`;
    return svg(`<defs><linearGradient id="go" x2="0" y2="1"><stop offset="0" stop-color="#0c0a1f"/><stop offset="1" stop-color="#3a2a6b"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#go)"/><circle cx="360" cy="40" r="22" fill="#d7ffe9" opacity=".8"/><circle cx="368" cy="36" r="20" fill="#0c0a1f"/>${t}<path d="M0 98Q40 90 80 98T160 98T240 98T320 98T400 98T480 98T560 98T640 98V${H}H0z" fill="#1a1338"/><rect x="250" y="70" width="70" height="30" fill="#14102a"/><rect x="262" y="78" width="8" height="8" fill="#ffd54f" opacity=".8"/>`);
  }
  return svg(`<defs><linearGradient id="gj" x2="0" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset="1" stop-color="#fbe7c6"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#gj)"/><circle cx="470" cy="50" r="26" fill="#e8483b"/><path d="M0 ${H}L90 40L170 100L260 30L380 ${H}z" fill="#8aa88a" opacity=".7"/><path d="M200 ${H}L330 50L450 105L560 45L640 80V${H}z" fill="#4f7d5c"/><g fill="#c62828"><rect x="96" y="58" width="80" height="7"/><rect x="104" y="70" width="64" height="5"/><rect x="110" y="58" width="7" height="${H - 58}"/><rect x="155" y="58" width="7" height="${H - 58}"/></g><path d="M0 ${H}Q160 100 320 112T640 108V${H}z" fill="#2f5a3d"/>`);
}

// ------------------------------------------------------------------ views
function combatView() {
  const run = profile.run, s = run.combat, reg = REGIONS[run.region], p = s.player;
  const kind = run.encounters[run.stage].kind;
  const alive = s.enemies.map((e, i) => ({ e, i })).filter(x => x.e.alive);
  if (!s.enemies[run.targetIdx]?.alive) run.targetIdx = alive[0]?.i ?? 0;
  const fields = s.enemies.map((e, i) => e.alive ? {
    inline: true, name: `${alive.length > 1 && i === run.targetIdx ? '🎯 ' : ''}${e.name}`,
    value: [`❤️ **${e.hp}**/${e.maxHp}${e.block ? `  🛡️ **${e.block}**` : ''}`, bar(e.hp, e.maxHp, '🟥'), `**Intent:** ${describeIntent(s, e)}`, statusLine(e.statuses)].filter(Boolean).join('\n'),
  } : { inline: true, name: `~~${e.name}~~`, value: '💀 Defeated' });
  fields.push({ name: '🧍 You', value: [`❤️ **${p.hp}**/${p.maxHp}  🛡️ **${p.block}**  🔋 **${p.energy}**/${BASE_ENERGY + (p.statuses.overclock || 0)} energy`, bar(p.hp, p.maxHp, '🟩'), statusLine(p.statuses), `📚 Draw ${p.draw.length} · Discard ${p.discard.length} · Exhaust ${p.exhaust.length}`].filter(Boolean).join('\n') });
  fields.push({ name: `🃏 Hand (${p.hand.length})`, value: p.hand.map((c, i) => { const d = CARDS[c.id]; return `**${i + 1}.** ${TYPE_EMOJI[d.type] ?? ''} **${d.name}** \`${costLabel(d)}\` — ${cardText(d)}`; }).join('\n') || '*Empty*' });
  const rows = [];
  const btns = p.hand.map((c, i) => { const d = CARDS[c.id]; return { label: `${i + 1}. ${d.name} (${costLabel(d)})`, style: d.type === 'attack' ? 'd' : d.type === 'power' ? 'g' : d.type === 'curse' ? 's' : 'p', a: `play:${i}:${c.uid}`, off: !canPlay(s, i) }; });
  for (let i = 0; i < btns.length; i += 5) rows.push(btns.slice(i, i + 5));
  if (alive.length > 1) rows.push([{ select: true, a: 'tgt', options: alive.map(({ e, i }) => ({ v: i, l: `🎯 ${e.name} — ${e.hp}/${e.maxHp} HP`, sel: i === run.targetIdx })) }]);
  rows.push([{ label: '⏭️ End Turn', style: 'g', a: 'end' }, { label: '📚 Piles', style: 's', a: 'piles' }, { label: '🏳️ Abandon', style: 's', a: 'abandon' }]);
  return { embeds: [{ color: FACTIONS[run.region].color, banner: run.region, title: `${reg.emoji} ${reg.name} — Battle ${run.stage + 1}/${X.STAGES.length}${kind !== 'normal' ? ` (${kind === 'boss' ? '👑 Boss' : '💀 Elite'})` : ''} · Tier ${run.tier}`, desc: s.log.length ? s.log.join('\n') : '*Your move.*', fields, footer: `Turn ${s.turn}` }], rows };
}

function campView() {
  const run = profile.run, r = run.lastRewards, next = run.encounters[run.stage + 1];
  const l = [`💰 **+${r.gold} gold**  ·  ⭐ **+${r.xp} XP**`];
  if (r.levelUp) l.push(`🎉 **Level up!** You are now level ${r.levelUp} (+max HP from your next expedition).`);
  if (r.drops.length) l.push('', '**Loot:**', ...r.drops.map(dropLine));
  l.push('', `❤️ **${run.hp}/${run.maxHp} HP**  ·  Next: **${next.kind === 'boss' ? '👑 Boss' : next.kind === 'elite' ? '💀 Elite' : 'Battle'}** (${run.stage + 2}/${X.STAGES.length})`, '', `Make camp: **Rest** to heal ${Math.round(run.maxHp * X.REST_HEAL)} HP, or **Scavenge** for gold and a ${Math.round(X.SCAVENGE_CARD_CHANCE * 100)}% chance at a card.`);
  return { embeds: [{ color: 0x2e7d32, title: '🏕️ Victory! You make camp.', desc: l.join('\n') }], rows: [[{ label: '🔥 Rest', style: 'g', a: 'camp:rest' }, { label: '🔎 Scavenge', style: 'p', a: 'camp:scavenge' }]] };
}

function finishView() {
  const run = profile.run, won = run.phase === 'complete', reg = REGIONS[run.region], l = [];
  let title;
  if (won) {
    const r = run.lastRewards;
    title = `👑 ${reg.name} conquered! (Tier ${run.tier})`;
    l.push(`Boss rewards: 💰 **+${r.gold} gold** · ⭐ **+${r.xp} XP**`);
    if (r.levelUp) l.push(`🎉 **Level up!** You are now level ${r.levelUp}.`);
    if (r.unlocked) l.push(`🔓 **Tier ${r.unlocked} unlocked!** Enemies hit harder, but loot is richer.`);
    l.push('', '**Boss loot:**', ...r.drops.map(dropLine));
  } else {
    title = run.abandoned ? `🏳️ Expedition abandoned — ${reg.name}` : `☠️ Defeated in ${reg.name} (battle ${run.stage + 1}/${X.STAGES.length})`;
    l.push('Everything you earned along the way is yours to keep.');
  }
  l.push('', `**Expedition total:** 💰 ${run.earned.gold + run.earned.dupeGold} gold · ⭐ ${run.earned.xp} XP · 🃏 ${run.earned.cards.length} card${run.earned.cards.length === 1 ? '' : 's'}`, `You now have **${profile.gold} gold**. Open a pack with \`/pack\` or tune your deck with \`/deck\`.`);
  const nextTier = Math.min(profile.maxTier, run.tier + (won ? 1 : 0));
  return { embeds: [{ color: won ? 0xffd600 : 0xb71c1c, banner: run.region, title, desc: l.join('\n') }], rows: [[{ label: `🧭 Same region, tier ${nextTier}`, style: 'p', a: 'again' }, { label: '🎴 Open a pack', style: 's', a: 'cmd:pack' }, { label: '🃏 Edit deck', style: 's', a: 'cmd:deck' }]] };
}

const runView = () => profile.run.phase === 'combat' ? combatView() : profile.run.phase === 'camp' ? campView() : finishView();

function startView() {
  return {
    content: '**Welcome, riftwalker.** Pick a home faction to get your starter deck. You can mix cards from every faction later.',
    embeds: PLAYABLE_FACTIONS.map(f => ({ color: FACTIONS[f].color, banner: f, title: `${FACTIONS[f].emoji} ${FACTIONS[f].name}`, desc: `${FACTIONS[f].blurb}\n\n**Starter cards:** ${CARD_LIST.filter(c => c.faction === f && c.starter).map(c => `**${c.name}** — ${cardText(c)}`).join('\n')}` })),
    rows: [PLAYABLE_FACTIONS.map(f => ({ label: `${FACTIONS[f].emoji} ${FACTIONS[f].name}`, style: 'p', a: `start:${f}` }))],
  };
}

function expeditionView(id) {
  const st = ui[id] ||= { tier: profile.maxTier };
  st.tier = Math.min(st.tier, profile.maxTier);
  return {
    embeds: [{ color: 0x5865f2, title: '🧭 Choose an expedition', desc: `Five battles: battle, battle, **elite**, battle, **boss**. HP carries over between them.\n80% of card drops come from the region's faction, so pick where you want to farm.\nBeat the boss at tier ${profile.maxTier} to unlock tier ${profile.maxTier + 1}.`, fields: PLAYABLE_FACTIONS.map(f => ({ inline: true, name: `${REGIONS[f].emoji} ${REGIONS[f].name}`, value: `${FACTIONS[f].emoji} ${FACTIONS[f].name} cards` })) }],
    rows: [[{ select: true, a: 'tier', options: Array.from({ length: profile.maxTier }, (_, i) => ({ v: i + 1, l: `Tier ${i + 1}${i + 1 === profile.maxTier ? ' (highest)' : ''}`, sel: i + 1 === st.tier })) }],
      [...PLAYABLE_FACTIONS.map(f => ({ label: `${REGIONS[f].emoji} ${REGIONS[f].name}`, style: 'p', a: `go:${f}` })), { label: '🎲 Random', style: 's', a: 'go:random' }]],
  };
}

function packShopView() {
  return {
    embeds: [{ color: 0xffc107, title: '🎴 Card packs', desc: `Every pack has 5 cards, and the last is Uncommon or better. Your odds improve with your highest tier (now **${profile.maxTier}**).\nMixed pack: **${P.PACK_COST} gold** · Faction pack: **${P.FACTION_PACK_COST} gold**\n\nYou have **💰 ${profile.gold} gold**.` }],
    rows: [[{ label: `Mixed (${P.PACK_COST})`, style: 'p', a: 'buy:mixed', off: profile.gold < P.PACK_COST }, ...Object.keys(FACTIONS).slice(0, 4).map(f => ({ label: `${FACTIONS[f].emoji} ${FACTIONS[f].name}`, style: 's', a: `buy:${f}`, off: profile.gold < P.FACTION_PACK_COST }))], [{ label: `${FACTIONS.jade.emoji} ${FACTIONS.jade.name}`, style: 's', a: 'buy:jade', off: profile.gold < P.FACTION_PACK_COST }]],
  };
}

function deckView(id) {
  const st = ui[id] ||= { f: '', r: '', m: 'owned', page: 0 };
  const errs = P.validateDeck(profile);
  const counts = P.deckCounts(profile.deck);
  const order = (a, b) => ((a.cost === 'X' ? 9 : a.cost) - (b.cost === 'X' ? 9 : b.cost)) || a.name.localeCompare(b.name);
  const locked = runActive();
  const deckRows = Object.entries(counts).map(([cid, n]) => CARDS[cid]).sort(order).map(d =>
    `<div class="dr"><span class="n">${counts[d.id]}×</span><button class="nm" data-a="card:${d.id}">${RARITIES[d.rarity].emoji}${FACTIONS[d.faction].emoji} ${esc(d.name)}</button><code>${esc(costLabel(d))}</code><button class="mini" data-a="rm:${d.id}" ${locked ? 'disabled' : ''} aria-label="Remove one ${esc(d.name)}">−</button></div>`).join('');
  let pool = CARD_LIST.filter(c => !['token', 'curse'].includes(c.rarity) && (!st.f || c.faction === st.f) && (!st.r || c.rarity === st.r));
  pool = pool.filter(c => st.m === 'owned' ? profile.collection[c.id] : !profile.collection[c.id]).sort((a, b) => a.faction.localeCompare(b.faction) || RANK.indexOf(b.rarity) - RANK.indexOf(a.rarity) || a.name.localeCompare(b.name));
  const PER = 12, pages = Math.max(1, Math.ceil(pool.length / PER));
  st.page = Math.min(st.page, pages - 1);
  const colRows = pool.slice(st.page * PER, st.page * PER + PER).map(d => {
    const own = profile.collection[d.id] || 0, inDeck = counts[d.id] || 0;
    return st.m === 'owned'
      ? `<div class="cr"><div>${md(cardLine(d, own))}${inDeck ? ` <span class="in">${inDeck} in deck</span>` : ''}</div><button class="mini" data-a="add:${d.id}" ${locked || inDeck >= own || profile.deck.length >= P.DECK_MAX ? 'disabled' : ''} aria-label="Add ${esc(d.name)}">+</button></div>`
      : `<div class="cr"><div>${md(`${RARITIES[d.rarity].emoji}${FACTIONS[d.faction].emoji} **${d.name}** — ${RARITIES[d.rarity].name}`)}</div><button class="mini" data-a="card:${d.id}" aria-label="Look at ${esc(d.name)}">?</button></div>`;
  }).join('') || `<p class="muted">${st.m === 'owned' ? 'No cards match.' : 'You have found every card matching this filter!'}</p>`;
  const found = COLLECTIBLE.filter(c => profile.collection[c.id]).length;
  const types = { attack: 0, skill: 0, power: 0 };
  for (const c of profile.deck) types[CARDS[c].type]++;
  return {
    embeds: [{ color: FACTIONS[profile.faction].color, title: `🃏 Deck ${profile.deck.length}/${P.DECK_MAX} · Collection ${found}/${COLLECTIBLE.length}`,
      desc: `${locked ? '🔒 **Deck is locked during an expedition.**\n' : ''}🗡️ ${types.attack} attacks · 🛡️ ${types.skill} skills · ✴️ ${types.power} powers · ${P.DECK_MIN}–${P.DECK_MAX} cards${errs.length ? `\n⚠️ ${errs.join(' ')}` : ''}`,
      fields: [{ name: 'Your deck', html: deckRows || '<p class="muted">Empty</p>', inline: true, wide: false }, { name: `${st.m === 'owned' ? 'Owned cards' : 'Not found yet'} · page ${st.page + 1}/${pages}`, html: colRows, inline: true, wide: true }] }],
    rows: [[{ select: true, a: 'ff', options: [{ v: '', l: 'All factions', sel: !st.f }, ...Object.keys(FACTIONS).map(f => ({ v: f, l: `${FACTIONS[f].emoji} ${FACTIONS[f].name}`, sel: st.f === f }))] }],
      [{ select: true, a: 'fr', options: [{ v: '', l: 'All rarities', sel: !st.r }, ...RANK.map(r => ({ v: r, l: `${RARITIES[r].emoji} ${RARITIES[r].name}`, sel: st.r === r }))] }],
      [{ label: st.m === 'owned' ? '🔍 Show missing' : '🗃️ Show owned', style: 's', a: 'mode' }, { label: '◀', style: 's', a: 'pg:-1', off: st.page === 0 }, { label: '▶', style: 's', a: 'pg:1', off: st.page >= pages - 1 }, { label: '🤖 Auto-build', style: 'p', a: 'auto', off: locked }]],
  };
}

function cardDetail(d) {
  const toks = tokenRefs(d);
  const kws = new Set();
  const walk = effs => effs?.forEach(e => { if (e.status) kws.add(e.status); const fr = e.bonus?.from || e.cond?.from; if (fr?.includes('.')) kws.add(fr.split('.')[1]); walk(e.then); walk(e.else); walk(e.onKill); });
  walk(d.effects);
  const fields = [];
  if (toks.length) fields.push({ name: 'Creates', value: toks.map(t => cardLine(t)).join('\n') });
  const kw = [...kws].filter(k => STATUSES[k]);
  if (kw.length) fields.push({ name: 'Keywords', value: kw.map(k => `${STATUSES[k].emoji} **${STATUSES[k].name}** — ${STATUSES[k].desc}`).join('\n') });
  return { eph: true, embeds: [{ color: FACTIONS[d.faction].color, title: `${TYPE_EMOJI[d.type] ?? ''} ${d.name}`, desc: `**Cost:** ${costLabel(d)}  ·  **Type:** ${d.type}\n\n${cardText(d)}${profile ? `\n\n*You own ${profile.collection[d.id] || 0}.*` : ''}`, fields, footer: `${FACTIONS[d.faction].name} · ${RARITIES[d.rarity].name}` }] };
}

function profileView() {
  const f = FACTIONS[profile.faction], lvl = P.levelOf(profile.xp);
  return { embeds: [{ color: f.color, title: `${f.emoji} Your profile — ${f.name}`, fields: [
    { inline: true, name: 'Level', value: `**${lvl}**${lvl < P.MAX_LEVEL ? ` (${profile.xp}/${P.xpForLevel(lvl + 1)} XP)` : ' (max)'}` },
    { inline: true, name: 'Max HP', value: String(P.maxHpOf(profile)) }, { inline: true, name: 'Gold', value: `💰 ${profile.gold}` },
    { inline: true, name: 'Highest tier', value: `🗻 ${profile.maxTier}` }, { inline: true, name: 'Collection', value: `🃏 ${COLLECTIBLE.filter(c => profile.collection[c.id]).length}/${COLLECTIBLE.length}` },
    { inline: true, name: 'Deck', value: `${profile.deck.length} cards` },
    { name: 'Record', value: `${profile.stats.runs} expeditions · ${profile.stats.bosses} bosses slain · ${profile.stats.losses} defeats` }] }],
    rows: [[{ label: '🗑️ Reset progress', style: 'd', a: 'reset' }]] };
}

function helpView(id) {
  const st = ui[id] ||= { t: 'start' };
  const T = {
    start: ['🌀 How to play', `A PvE deckbuilder. Collect cards from four clashing worlds, build a deck, and push into harder rifts.\n\n**1.** \`/expedition\`: fight 5 battles ending in a boss\n**2.** Earn gold, XP and cards; open a \`/pack\`; claim your \`/daily\`\n**3.** Improve your deck in \`/deck\`\n**4.** Beat the boss at your highest tier to unlock the next tier and better loot\n\nRare cards are hard to find, so every player's collection is different.\n*This page runs the same game engine as the Discord bot. Your progress is saved for you.*`],
    combat: ['⚔️ Combat', 'Each turn you get **3 energy** and draw **5 cards**. Click a card to play it; its cost is in brackets. **X** cards spend all your energy.\n\n**Attacks** 🗡️ deal damage, **Skills** 🛡️ do everything else, **Powers** ✴️ last the whole fight.\n**Block** absorbs damage and clears at the start of your next turn.\nEnemies show their **Intent**: ⚔️ attack, 🛡️ block, ✨ buff, ☠️ debuff.\nWith several enemies, pick a target from the 🎯 menu first.\n**Exhaust** cards leave for the fight; **Ethereal** cards exhaust if still in hand at end of turn.'],
    factions: ['🌌 Factions', Object.entries(FACTIONS).map(([k, f]) => `${f.emoji} **${f.name}**${k === 'neutral' ? '' : ` — region: ${REGIONS[k].emoji} ${REGIONS[k].name}`}\n${f.blurb}`).join('\n\n')],
    keywords: ['📖 Keywords', Object.values(STATUSES).map(s => `${s.emoji} **${s.name}** — ${s.desc}`).join('\n')],
    loot: ['📈 Progression & loot', (() => { const pct = w => { const t = Object.values(w).reduce((a, b) => a + b, 0); return Object.entries(w).map(([r, v]) => `${RARITIES[r].emoji} ${(100 * v / t).toFixed(1)}%`).join(' '); }; return `Normal battles drop a card ${Math.round(X.NORMAL_DROP_CHANCE * 100)}% of the time, elites always drop an Uncommon+, bosses drop three. 80% come from the region's faction.\nPacks: ${P.PACK_COST} gold (faction ${P.FACTION_PACK_COST}). Odds use your highest tier.\nTier 1 odds: ${pct(P.rarityWeights(1))}\nTier 10 odds: ${pct(P.rarityWeights(10))}\n\nCopies: 3 per Common/Uncommon, 2 per Rare, 1 per Legendary; extras become gold.\nLevels add +2 max HP each.`; })()],
  };
  return { embeds: [{ color: 0x5865f2, title: T[st.t][0], desc: T[st.t][1] }], rows: [Object.keys(T).map(k => ({ label: T[k][0], style: k === st.t ? 'p' : 's', a: `topic:${k}` }))] };
}

// ------------------------------------------------------------------ rendering
function embedHTML(e) {
  const fields = (e.fields || []).map(f => `<div class="f ${f.inline ? 'il' : ''} ${f.wide ? 'wide' : ''}"><div class="fn">${md(f.name)}</div><div class="fv">${f.html ?? md(f.value)}</div></div>`).join('');
  return `<div class="em" style="--c:${hex(e.color)}">${e.banner ? banner(e.banner) : ''}<div class="eb">${e.title ? `<div class="et">${md(e.title)}</div>` : ''}${e.desc ? `<div class="ed">${md(e.desc)}</div>` : ''}${fields ? `<div class="fs">${fields}</div>` : ''}${e.footer ? `<div class="ef">${md(e.footer)}</div>` : ''}</div></div>`;
}
function rowsHTML(rows, frozen) {
  return (rows || []).map(r => `<div class="row">${r.map(c => c.select
    ? `<select data-a="${c.a}" ${frozen ? 'disabled' : ''} aria-label="Choose">${c.options.map(o => `<option value="${o.v}" ${o.sel ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`
    : `<button class="b ${c.style}" data-a="${c.a}" ${c.off || frozen ? 'disabled' : ''}>${esc(c.label)}</button>`).join('')}</div>`).join('');
}
function msgHTML(m, v, frozen) {
  return `<article class="msg ${v.eph ? 'eph' : ''}" data-m="${m.id}"><div class="av">${v.user ? 'Y' : 'R'}</div><div class="mb"><div class="mh"><b class="${v.user ? 'un' : 'bn'}">${v.user ? 'You' : 'Riftwalkers'}</b>${v.user ? '' : '<span class="bot">APP</span>'}<span class="ts">${m.time}</span></div>${v.content ? `<div class="mc">${md(v.content)}</div>` : ''}${(v.embeds || []).map(embedHTML).join('')}${rowsHTML(v.rows, frozen)}${v.eph ? '<div class="ephn">👁️ Only you can see this · <button class="lnk" data-a="dismiss">Dismiss message</button></div>' : ''}</div></article>`;
}
function render(stick) {
  const near = $feed.scrollHeight - $feed.scrollTop - $feed.clientHeight < 80;
  const top = $feed.scrollTop;
  $feed.innerHTML = feed.map(m => m.fn ? msgHTML(m, m.fn(m.id), false) : m.html).join('');
  if (stick || near) $feed.scrollTop = $feed.scrollHeight; else $feed.scrollTop = top;
  const s = document.getElementById('stats');
  s.innerHTML = profile ? `<span>💰 ${profile.gold}</span><span>Lv ${P.levelOf(profile.xp)}</span><span>Tier ${profile.maxTier}</span>` : '';
  document.querySelectorAll('#cmds button').forEach(b => { b.disabled = !profile; });
}
const now = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
function freeze(m) { if (m.fn) { m.html = msgHTML(m, m.fn(m.id), true); m.fn = null; } }
function post(fn, key, live = true) {
  for (const m of feed) if (key && m.key === key) freeze(m);
  const m = { id: ++mid, key, time: now() };
  if (live) m.fn = fn; else m.html = msgHTML(m, fn(m.id), false);
  feed.push(m);
  if (feed.length > 40) feed.splice(0, feed.length - 40);
  render(true);
  return m;
}
const say = text => post(() => ({ user: true, content: text }), null, false);
const ephemeral = text => post(() => ({ eph: true, content: text }), null, false);

// ------------------------------------------------------------------ save
let db = null, uid = null, saveTimer = null;
function save() {
  if (!profile) return;
  const blob = JSON.stringify(profile);
  try { localStorage.setItem(KEY, blob); } catch { /* storage unavailable */ }
  if (db && uid) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => db.doc(`data/users/${uid}/save`).set({ json: blob, savedAt: Date.now() }).catch(() => {}), 600);
  }
}
window.claude?.hot?.snapshot?.(() => ({ profile }));

// ------------------------------------------------------------------ actions
function command(cmd) {
  if (!profile) return;
  if (cmd === 'expedition') {
    say('/expedition');
    if (runActive()) return post(runView, 'run');
    return post(expeditionView, 'exp');
  }
  if (cmd === 'pack') { say('/pack'); return post(packShopView, 'shop'); }
  if (cmd === 'deck') { say('/deck'); return post(deckView, 'deck'); }
  if (cmd === 'profile') { say('/profile'); return post(profileView, 'profile'); }
  if (cmd === 'help') { say('/help'); return post(helpView, 'help'); }
  if (cmd === 'daily') {
    say('/daily');
    const r = P.claimDaily(profile);
    if (!r.ok) return ephemeral(r.error);
    save();
    const d = CARDS[r.card.id];
    return post(() => ({ content: `📦 **Daily supply drop!** +${r.gold} gold and ${cardLine(d)}${r.card.isNew ? ' ✨ **NEW!**' : r.card.gold ? ` *(duplicate → ${r.card.gold} gold)*` : ''}` }), null, false);
  }
}

function beginRun(opts) {
  const r = X.startExpedition(profile, opts);
  if (!r.ok) return ephemeral(r.error);
  profile.run.targetIdx = 0;
  save();
  for (const m of feed) if (m.key === 'deck' || m.key === 'exp') freeze(m);
  post(runView, 'run');
}

function act(m, a, val) {
  const [k, x, y] = a.split(':');
  if (k === 'dismiss') { feed = feed.filter(f => f !== m); return render(); }
  if (k === 'card') return post(() => cardDetail(CARDS[x]), null, false);
  if (k === 'start') {
    profile = P.newProfile('local', 'You', x);
    freeze(m); save();
    say(`/start faction:${FACTIONS[x].name}`);
    post(() => ({ content: `${FACTIONS[x].emoji} **Welcome to Riftwalkers!** You walk with **${FACTIONS[x].name}**. You start with a ${profile.deck.length}-card deck and **${profile.gold} gold**. Start your first expedition below, or check \`/deck\` first.` }), null, false);
    return post(expeditionView, 'exp');
  }
  if (!profile) return;
  if (k === 'cmd') return command(x);
  if (k === 'tier') { ui[m.id].tier = Number(val); return render(); }
  if (k === 'go') return beginRun({ tier: ui[m.id]?.tier || profile.maxTier, region: x === 'random' ? undefined : x });
  if (k === 'again') { const run = profile.run; const won = run.phase === 'complete'; return beginRun({ tier: Math.min(profile.maxTier, run.tier + (won ? 1 : 0)), region: run.region }); }
  if (k === 'topic') { ui[m.id].t = x; return render(); }
  if (k === 'reset') {
    if (m.armed) { profile = null; try { localStorage.removeItem(KEY); } catch {} if (db && uid) db.doc(`data/users/${uid}/save`).delete().catch(() => {}); feed = []; post(startView, 'start'); return; }
    m.armed = true; return ephemeral('Press **Reset progress** again to wipe your collection and start over.');
  }
  if (k === 'buy') {
    const r = P.openPack(profile, x === 'mixed' ? null : x);
    if (!r.ok) return ephemeral(r.error);
    save();
    const best = r.results.map(z => CARDS[z.id]).sort((a, b) => RANK.indexOf(b.rarity) - RANK.indexOf(a.rarity))[0];
    post(() => ({ embeds: [{ color: FACTIONS[best.faction].color, title: `🎴 You open a ${x === 'mixed' ? '' : FACTIONS[x].name + ' '}pack!`, desc: r.results.map(z => `${cardLine(CARDS[z.id])}${z.isNew ? ' ✨ **NEW!**' : z.gold ? ` *(dupe → ${z.gold}g)*` : ''}`).join('\n\n'), footer: `−${r.cost} gold · ${profile.gold} gold left` }] }), null, false);
    feed.push(feed.splice(feed.indexOf(m), 1)[0]); // keep the shop under the results
    return render(true);
  }
  const st = ui[m.id];
  if (k === 'ff') { st.f = val; st.page = 0; return render(); }
  if (k === 'fr') { st.r = val; st.page = 0; return render(); }
  if (k === 'mode') { st.m = st.m === 'owned' ? 'missing' : 'owned'; st.page = 0; return render(); }
  if (k === 'pg') { st.page += Number(x); return render(); }
  if (k === 'add' || k === 'rm' || k === 'auto') {
    if (runActive()) return ephemeral('You can\'t change your deck during an expedition.');
    const r = k === 'add' ? P.addToDeck(profile, x) : k === 'rm' ? P.removeFromDeck(profile, x) : (P.autoBuildDeck(profile), { ok: true });
    if (!r.ok) return ephemeral(r.error);
    save(); return render();
  }

  const run = profile.run;
  if (!run || X.isFinished(run) && k !== 'again') { freeze(m); return render(); }
  if (k === 'abandon') {
    if (!m.armed) { m.armed = true; return ephemeral('Press **Abandon** again to give up this expedition. You keep everything you earned.'); }
    X.abandon(profile); save(); return render();
  }
  if (k === 'piles') {
    const p = run.combat.player;
    const fmt = pile => { const c = {}; for (const z of pile) c[z.id] = (c[z.id] || 0) + 1; return Object.entries(c).sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name)).map(([i, n]) => `${n}× ${CARDS[i].name}`).join('\n') || '—'; };
    return post(() => ({ eph: true, embeds: [{ color: 0x546e7a, title: '📚 Your piles', fields: [{ inline: true, name: `Draw (${p.draw.length}), unordered`, value: fmt(p.draw) }, { inline: true, name: `Discard (${p.discard.length})`, value: fmt(p.discard) }, { inline: true, name: `Exhausted (${p.exhaust.length})`, value: fmt(p.exhaust) }] }] }), null, false);
  }
  if (k === 'camp') { const r = X.campChoice(profile, x); if (!r.ok) return ephemeral(r.error); run.targetIdx = 0; save(); return render(); }
  if (run.phase !== 'combat') return render();
  const c = run.combat;
  if (k === 'tgt') { run.targetIdx = Number(val); return render(); }
  if (k === 'play') {
    if (c.player.hand[Number(x)]?.uid !== Number(y)) return render();
    if (c.turn !== run.logTurn) { c.log = []; run.logTurn = c.turn; }
    const r = playCard(c, Number(x), run.targetIdx ?? 0);
    if (!r.ok) return ephemeral(r.error);
  } else if (k === 'end') { endTurn(c); run.logTurn = c.turn; }
  X.settleCombat(profile);
  save();
  render();
}

$feed.addEventListener('click', e => {
  const b = e.target.closest('button[data-a]');
  if (!b || b.disabled) return;
  const m = feed.find(f => f.id === Number(b.closest('[data-m]').dataset.m));
  if (m) act(m, b.dataset.a);
});
$feed.addEventListener('change', e => {
  const s = e.target.closest('select[data-a]');
  if (!s) return;
  const m = feed.find(f => f.id === Number(s.closest('[data-m]').dataset.m));
  if (m) act(m, s.dataset.a, s.value);
});
document.getElementById('cmds').addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (b) command(b.dataset.c); });

// ------------------------------------------------------------------ boot
function load(p) {
  profile = p;
  feed = [];
  if (!profile) return post(startView, 'start');
  post(() => ({ content: `Welcome back! **💰 ${profile.gold} gold** · tier ${profile.maxTier} · ${COLLECTIBLE.filter(c => profile.collection[c.id]).length} cards found.` }), null, false);
  if (runActive()) post(runView, 'run'); else post(expeditionView, 'exp');
}
function start(hot) {
  let saved = hot?.profile || null;
  if (!saved) { try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; } }
  load(saved);
  (async () => {
    try {
      const [d, u] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]);
      if (!d || !u) return;
      const id = await u.id();
      db = d; uid = id;
      const snap = await db.doc(`data/users/${uid}/save`).get();
      if (snap.exists && !snap.metadata?.fromCache) {
        const remote = JSON.parse(snap.data().json);
        const localRuns = profile?.stats?.runs ?? -1, localXp = profile?.xp ?? -1;
        if (!profile || remote.xp > localXp || (remote.xp === localXp && remote.stats.runs > localRuns)) load(remote);
      }
    } catch { /* offline: local save only */ }
  })();
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
