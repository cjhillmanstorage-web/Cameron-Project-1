// Turns game state into Discord embeds and components.
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } from 'discord.js';
import { CARDS, FACTIONS, RARITIES } from '../data/cards.js';
import { STATUSES } from '../data/statuses.js';
import { REGIONS } from '../data/enemies.js';
import { cardText, costLabel, tokenRefs } from '../engine/describe.js';
import { canPlay, describeIntent, living, BASE_ENERGY } from '../engine/combat.js';
import { STAGES, SCAVENGE_CARD_CHANCE } from '../engine/expedition.js';
import { levelOf, maxHpOf, xpForLevel, deckCounts, DECK_MIN, DECK_MAX, MAX_LEVEL } from '../engine/progression.js';

export const GAME_NAME = 'Riftwalkers';
const TYPE_EMOJI = { attack: '🗡️', skill: '🛡️', power: '✴️', curse: '⚫' };
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
export const cid = (userId, ...parts) => ['g', userId, ...parts].join(':');

export function hpBar(hp, max, len = 10, fill = '🟥') {
  const filled = Math.max(0, Math.min(len, Math.round((hp / max) * len)));
  return fill.repeat(filled) + '⬛'.repeat(len - filled);
}

export function statusLine(statuses) {
  const parts = Object.entries(statuses).filter(([, v]) => v).map(([k, v]) => `${STATUSES[k]?.emoji ?? ''}${STATUSES[k]?.name ?? k} ${v}`);
  return parts.length ? parts.join(' · ') : '';
}

export function cardLine(def, { count, showFaction = true } = {}) {
  const f = FACTIONS[def.faction];
  return `${count ? `\`${count}×\` ` : ''}${RARITIES[def.rarity].emoji}${showFaction ? f.emoji : ''} **${def.name}** \`${costLabel(def)}\` ${TYPE_EMOJI[def.type] ?? ''} — ${cardText(def)}`;
}

export function cardEmbed(def) {
  const f = FACTIONS[def.faction];
  const e = new EmbedBuilder()
    .setColor(f.color)
    .setTitle(`${TYPE_EMOJI[def.type] ?? ''} ${def.name}`)
    .setDescription(`**Cost:** ${costLabel(def)}  ·  **Type:** ${def.type[0].toUpperCase() + def.type.slice(1)}\n\n${cardText(def)}`)
    .setFooter({ text: `${f.name} · ${RARITIES[def.rarity].name}` });
  const tokens = tokenRefs(def);
  if (tokens.length) e.addFields({ name: 'Creates', value: tokens.map(t => cardLine(t, { showFaction: false })).join('\n') });
  const keywords = keywordsIn(def);
  if (keywords.length) e.addFields({ name: 'Keywords', value: keywords.map(k => `${STATUSES[k].emoji} **${STATUSES[k].name}** — ${STATUSES[k].desc}`).join('\n').slice(0, 1024) });
  return e;
}

function keywordsIn(def) {
  const out = new Set();
  const walk = effs => effs?.forEach(e => {
    if (e.status) out.add(e.status);
    const from = e.bonus?.from || e.cond?.from;
    if (from?.includes('.')) { const k = from.split('.')[1]; if (STATUSES[k]) out.add(k); }
    walk(e.then); walk(e.else); walk(e.onKill);
  });
  walk(def.effects);
  return [...out].filter(k => STATUSES[k]);
}

// ---------------------------------------------------------------- combat

export function combatView(profile) {
  const run = profile.run;
  const s = run.combat;
  const reg = REGIONS[run.region];
  const kind = run.encounters[run.stage].kind;
  const p = s.player;
  const targetIdx = validTarget(s, run.targetIdx);

  const embed = new EmbedBuilder()
    .setColor(FACTIONS[run.region].color)
    .setTitle(`${reg.emoji} ${reg.name} — Battle ${run.stage + 1}/${STAGES.length}${kind !== 'normal' ? ` (${kind === 'boss' ? '👑 Boss' : '💀 Elite'})` : ''} · Tier ${run.tier}`)
    .setFooter({ text: `${profile.name} · Turn ${s.turn}` });

  for (const [i, e] of s.enemies.entries()) {
    if (!e.alive) { embed.addFields({ name: `~~${e.name}~~`, value: '💀 Defeated', inline: true }); continue; }
    const marker = living(s).length > 1 && i === targetIdx ? '🎯 ' : '';
    const lines = [
      `❤️ **${e.hp}**/${e.maxHp}${e.block ? `  🛡️ **${e.block}**` : ''}`,
      hpBar(e.hp, e.maxHp),
      `**Intent:** ${describeIntent(s, e)}`,
    ];
    const sl = statusLine(e.statuses);
    if (sl) lines.push(sl);
    embed.addFields({ name: `${marker}${e.name}`, value: lines.join('\n'), inline: true });
  }

  const youLines = [
    `❤️ **${p.hp}**/${p.maxHp}  🛡️ **${p.block}**  🔋 **${p.energy}**/${BASE_ENERGY + (p.statuses.overclock || 0)} energy`,
    hpBar(p.hp, p.maxHp, 10, '🟩'),
  ];
  const sl = statusLine(p.statuses);
  if (sl) youLines.push(sl);
  youLines.push(`📚 Draw ${p.draw.length} · Discard ${p.discard.length} · Exhaust ${p.exhaust.length}`);
  embed.addFields({ name: '🧍 You', value: youLines.join('\n') });

  embed.setDescription(s.log.length ? clip(s.log.join('\n'), 2000) : '*Your move.*');

  // Hand goes last so it sits right above the card buttons. Split across fields
  // to respect the 1024-char field limit.
  const hand = p.hand.map((c, i) => {
    const def = CARDS[c.id];
    return clip(`**${i + 1}.** ${TYPE_EMOJI[def.type] ?? ''} **${def.name}** \`${costLabel(def)}\` — ${cardText(def)}`, 300);
  });
  if (!hand.length) embed.addFields({ name: '🃏 Hand', value: '*Empty*' });
  let chunk = [];
  let first = true;
  const flush = () => { embed.addFields({ name: first ? `🃏 Hand (${hand.length})` : '\u200b', value: chunk.join('\n') }); chunk = []; first = false; };
  for (const line of hand) {
    if ([...chunk, line].join('\n').length > 1024) flush();
    chunk.push(line);
  }
  if (chunk.length) flush();

  return { embeds: [embed], components: combatComponents(profile, targetIdx) };
}

export function validTarget(s, idx) {
  if (idx !== undefined && s.enemies[idx]?.alive) return idx;
  return s.enemies.findIndex(e => e.alive);
}

function combatComponents(profile, targetIdx) {
  const s = profile.run.combat;
  const uid = profile.id;
  const rows = [];
  const buttons = s.player.hand.map((c, i) => {
    const def = CARDS[c.id];
    const style = def.type === 'attack' ? ButtonStyle.Danger : def.type === 'power' ? ButtonStyle.Success : def.type === 'curse' ? ButtonStyle.Secondary : ButtonStyle.Primary;
    return new ButtonBuilder()
      .setCustomId(cid(uid, 'play', i, c.uid))
      .setLabel(clip(`${i + 1}. ${def.name} (${costLabel(def)})`, 80))
      .setStyle(style)
      .setDisabled(!canPlay(s, i));
  });
  for (let i = 0; i < buttons.length; i += 5) rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));

  const alive = s.enemies.map((e, i) => ({ e, i })).filter(x => x.e.alive);
  if (alive.length > 1) {
    rows.push(new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(cid(uid, 'target'))
        .setPlaceholder('Choose a target')
        .addOptions(alive.map(({ e, i }) => ({
          label: clip(`${e.name} — ${e.hp}/${e.maxHp} HP`, 100), value: String(i), default: i === targetIdx, emoji: '🎯',
        }))),
    ));
  }
  rows.push(new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(cid(uid, 'end')).setLabel('End Turn').setEmoji('⏭️').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(cid(uid, 'piles')).setLabel('Piles').setEmoji('📚').setStyle(ButtonStyle.Secondary),
  ));
  return rows;
}

export function pilesEmbed(profile) {
  const p = profile.run.combat.player;
  const fmt = pile => {
    const counts = {};
    for (const c of pile) counts[c.id] = (counts[c.id] || 0) + 1;
    const lines = Object.entries(counts).sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name)).map(([id, n]) => `${n}× ${CARDS[id].name}`);
    return clip(lines.join('\n') || '—', 1024);
  };
  return new EmbedBuilder().setTitle('📚 Your piles').setColor(0x546e7a).addFields(
    { name: `Draw pile (${p.draw.length}) — unordered`, value: fmt(p.draw), inline: true },
    { name: `Discard (${p.discard.length})`, value: fmt(p.discard), inline: true },
    { name: `Exhausted (${p.exhaust.length})`, value: fmt(p.exhaust), inline: true },
  );
}

// ---------------------------------------------------------------- between battles

function dropLines(drops) {
  return drops.map(d => {
    const def = CARDS[d.id];
    const tag = d.isNew ? ' ✨ **NEW!**' : d.gold ? ` *(duplicate → ${d.gold} gold)*` : '';
    return `${RARITIES[def.rarity].emoji}${FACTIONS[def.faction].emoji} **${def.name}** — ${RARITIES[def.rarity].name}${tag}`;
  });
}

export function campView(profile) {
  const run = profile.run;
  const r = run.lastRewards;
  const next = run.encounters[run.stage + 1];
  const lines = [`💰 **+${r.gold} gold**  ·  ⭐ **+${r.xp} XP**`];
  if (r.levelUp) lines.push(`🎉 **Level up!** You are now level ${r.levelUp} (+max HP from your next expedition).`);
  if (r.drops.length) lines.push('', '**Loot:**', ...dropLines(r.drops));
  lines.push('', `❤️ **${run.hp}/${run.maxHp} HP**  ·  Next: **${next.kind === 'boss' ? '👑 Boss' : next.kind === 'elite' ? '💀 Elite' : 'Battle'}** (${run.stage + 2}/${STAGES.length})`);
  lines.push('', `Make camp: **Rest** to heal ${Math.round(run.maxHp * 0.3)} HP, or **Scavenge** for gold and a ${Math.round(SCAVENGE_CARD_CHANCE * 100)}% chance at a card.`);
  const embed = new EmbedBuilder().setColor(0x2e7d32).setTitle('🏕️ Victory! You make camp.').setDescription(lines.join('\n'));
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(cid(profile.id, 'camp', 'rest')).setLabel('Rest').setEmoji('🔥').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(cid(profile.id, 'camp', 'scavenge')).setLabel('Scavenge').setEmoji('🔎').setStyle(ButtonStyle.Primary),
  );
  return { embeds: [embed], components: [row] };
}

export function campResultLine(run) {
  let s = run.campSummary || '';
  if (run.lastScavenge) s += '\n' + dropLines([run.lastScavenge]).join('');
  return s;
}

export function finishView(profile) {
  const run = profile.run;
  const won = run.phase === 'complete';
  const reg = REGIONS[run.region];
  const embed = new EmbedBuilder().setColor(won ? 0xffd600 : 0xb71c1c);
  const lines = [];
  if (won) {
    const r = run.lastRewards;
    embed.setTitle(`👑 ${reg.name} conquered! (Tier ${run.tier})`);
    lines.push(`Boss rewards: 💰 **+${r.gold} gold** · ⭐ **+${r.xp} XP**`);
    if (r.levelUp) lines.push(`🎉 **Level up!** You are now level ${r.levelUp}.`);
    if (r.unlocked) lines.push(`🔓 **Tier ${r.unlocked} unlocked!** Enemies hit harder, but loot is richer.`);
    lines.push('', '**Boss loot:**', ...dropLines(r.drops));
  } else {
    embed.setTitle(run.abandoned ? `🏳️ Expedition abandoned — ${reg.name}` : `☠️ Defeated in ${reg.name} (battle ${run.stage + 1}/${STAGES.length})`);
    lines.push('Everything you earned along the way is yours to keep.');
  }
  lines.push('', `**Expedition total:** 💰 ${run.earned.gold + run.earned.dupeGold} gold · ⭐ ${run.earned.xp} XP · 🃏 ${run.earned.cards.length} card${run.earned.cards.length === 1 ? '' : 's'}`);
  lines.push(`You now have **${profile.gold} gold**. Try \`/pack\` to spend it, or \`/deck\` to tune your deck.`);
  embed.setDescription(lines.join('\n'));
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(cid(profile.id, 'again')).setLabel(`New expedition (tier ${Math.min(profile.maxTier, run.tier + (won ? 1 : 0))})`).setEmoji('🧭').setStyle(ButtonStyle.Primary),
  );
  return { embeds: [embed], components: [row] };
}

export function runView(profile) {
  const run = profile.run;
  if (run.phase === 'combat') return combatView(profile);
  if (run.phase === 'camp') return campView(profile);
  return finishView(profile);
}

// ---------------------------------------------------------------- profile / collection / deck

export function profileEmbed(profile, discordUser) {
  const f = FACTIONS[profile.faction];
  const lvl = levelOf(profile.xp);
  const owned = Object.values(profile.collection).length;
  const embed = new EmbedBuilder()
    .setColor(f.color)
    .setTitle(`${f.emoji} ${profile.name} — ${f.name}`)
    .addFields(
      { name: 'Level', value: `**${lvl}**${lvl < MAX_LEVEL ? ` (${profile.xp}/${xpForLevel(lvl + 1)} XP)` : ' (max)'}`, inline: true },
      { name: 'Max HP', value: `${maxHpOf(profile)}`, inline: true },
      { name: 'Gold', value: `💰 ${profile.gold}`, inline: true },
      { name: 'Highest tier', value: `🗻 ${profile.maxTier}`, inline: true },
      { name: 'Collection', value: `🃏 ${owned} unique`, inline: true },
      { name: 'Deck', value: `${profile.deck.length} cards`, inline: true },
      { name: 'Record', value: `${profile.stats.runs} expeditions · ${profile.stats.bosses} bosses slain · ${profile.stats.losses} defeats` },
    );
  if (discordUser) embed.setThumbnail(discordUser.displayAvatarURL());
  if (profile.run && profile.run.phase !== 'complete' && profile.run.phase !== 'defeat') embed.setFooter({ text: 'Expedition in progress — /expedition resume' });
  return embed;
}

export function deckEmbed(profile, errors) {
  const counts = deckCounts(profile.deck);
  const entries = Object.entries(counts).map(([id, n]) => ({ def: CARDS[id], n }))
    .sort((a, b) => (a.def.cost === 'X' ? 9 : a.def.cost) - (b.def.cost === 'X' ? 9 : b.def.cost) || a.def.name.localeCompare(b.def.name));
  const types = { attack: 0, skill: 0, power: 0 };
  for (const { def, n } of entries) types[def.type] = (types[def.type] || 0) + n;
  const lines = entries.map(({ def, n }) => `\`${n}×\` ${RARITIES[def.rarity].emoji}${FACTIONS[def.faction].emoji} **${def.name}** \`${costLabel(def)}\``);
  const embed = new EmbedBuilder()
    .setColor(FACTIONS[profile.faction].color)
    .setTitle(`🃏 ${profile.name}'s deck — ${profile.deck.length}/${DECK_MAX}`)
    .setDescription(clip(lines.join('\n') || '*Empty*', 4000))
    .setFooter({ text: `🗡️ ${types.attack} attacks · 🛡️ ${types.skill} skills · ✴️ ${types.power} powers · min ${DECK_MIN} cards` });
  if (errors?.length) embed.addFields({ name: '⚠️ Not legal yet', value: clip(errors.join('\n'), 1024) });
  return embed;
}
