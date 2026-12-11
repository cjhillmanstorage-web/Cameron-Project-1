// Interaction handlers. Kept free of the Client so they can be smoke-tested with
// fake interactions (see test/bot.test.js).
import { EmbedBuilder, MessageFlags } from 'discord.js';
import { CARDS, CARD_LIST, COLLECTIBLE, FACTIONS, PLAYABLE_FACTIONS, RARITIES, findCardByName } from '../data/cards.js';
import { STATUSES } from '../data/statuses.js';
import { REGIONS } from '../data/enemies.js';
import { playCard, endTurn } from '../engine/combat.js';
import {
  newProfile, openPack, claimDaily, addToDeck, removeFromDeck, validateDeck, autoBuildDeck,
  PACK_COST, FACTION_PACK_COST, DECK_MIN, DECK_MAX, levelOf, rarityWeights,
} from '../engine/progression.js';
import { startExpedition, settleCombat, campChoice, abandon, isFinished, STAGES, NORMAL_DROP_CHANCE } from '../engine/expedition.js';
import {
  GAME_NAME, runView, pilesEmbed, campResultLine, profileEmbed, deckEmbed, cardEmbed, cardLine, validTarget,
} from './render.js';

const EPHEMERAL = { flags: MessageFlags.Ephemeral };
const PAGE_SIZE = 12;

// Serialise work per user so rapid clicks can't interleave.
const locks = new Map();
function withLock(key, fn) {
  const prev = locks.get(key) || Promise.resolve();
  const next = prev.then(fn, fn);
  locks.set(key, next.catch(() => {}));
  return next;
}

function needProfile(store, interaction) {
  const p = store.getUser(interaction.user.id);
  if (p) {
    const name = interaction.user.globalName || interaction.user.username;
    if (name && p.name !== name) p.name = name;
  }
  return p;
}
const NO_PROFILE = { content: `You haven't started yet! Use \`/start\` to choose your faction and begin ${GAME_NAME}.`, ...EPHEMERAL };
const runActive = p => p.run && !isFinished(p.run);

// ====================================================================== slash commands

export async function handleCommand(interaction, store) {
  return withLock(interaction.user.id, () => dispatchCommand(interaction, store));
}

async function dispatchCommand(interaction, store) {
  const name = interaction.commandName;
  if (name === 'help') return interaction.reply({ embeds: [helpEmbed(interaction.options.getString('topic') || 'start')], ...EPHEMERAL });
  if (name === 'card') return cmdCard(interaction);
  if (name === 'leaderboard') return cmdLeaderboard(interaction, store);
  if (name === 'start') return cmdStart(interaction, store);
  if (name === 'profile') {
    const user = interaction.options.getUser('user') || interaction.user;
    const p = store.getUser(user.id);
    if (!p) return interaction.reply({ content: user.id === interaction.user.id ? NO_PROFILE.content : `${user.username} hasn't started playing yet.`, ...EPHEMERAL });
    if (user.id === interaction.user.id) needProfile(store, interaction);
    return interaction.reply({ embeds: [profileEmbed(p, user)] });
  }

  const profile = needProfile(store, interaction);
  if (!profile) return interaction.reply(NO_PROFILE);

  switch (name) {
    case 'daily': return cmdDaily(interaction, store, profile);
    case 'expedition': return cmdExpedition(interaction, store, profile);
    case 'pack': return cmdPack(interaction, store, profile);
    case 'collection': return cmdCollection(interaction, profile);
    case 'deck': return cmdDeck(interaction, store, profile);
    default: return interaction.reply({ content: 'Unknown command.', ...EPHEMERAL });
  }
}

async function cmdStart(interaction, store) {
  if (store.getUser(interaction.user.id)) return interaction.reply({ content: 'You have already started! See `/profile`.', ...EPHEMERAL });
  const faction = interaction.options.getString('faction');
  const p = newProfile(interaction.user.id, interaction.user.globalName || interaction.user.username, faction);
  store.setUser(p);
  const f = FACTIONS[faction];
  const embed = new EmbedBuilder()
    .setColor(f.color)
    .setTitle(`${f.emoji} Welcome to ${GAME_NAME}, ${p.name}!`)
    .setDescription([
      `The rifts have torn the worlds open: neon megacities, misty Avalon, drowned Innsmouth and the Jade Peaks now bleed into one another. You walk with **${f.name}** — ${f.blurb}`,
      '',
      `You start with a ${p.deck.length}-card deck and **${p.gold} gold**.`,
      '',
      '**Next steps**',
      '• `/expedition start` — fight through 5 battles and a boss',
      '• `/pack` — spend gold on new cards',
      '• `/deck view` · `/collection` · `/daily`',
      '• `/help` — rules and keywords',
    ].join('\n'))
    .addFields({ name: 'Starting deck', value: Object.entries(p.collection).map(([id, n]) => cardLine(CARDS[id], { count: n })).join('\n').slice(0, 1024) });
  return interaction.reply({ embeds: [embed] });
}

async function cmdDaily(interaction, store, profile) {
  const r = claimDaily(profile);
  if (!r.ok) return interaction.reply({ content: r.error, ...EPHEMERAL });
  store.setUser(profile);
  const def = CARDS[r.card.id];
  return interaction.reply({ content: `📦 **Daily supply drop!** +${r.gold} gold and ${cardLine(def)}${r.card.isNew ? ' ✨ **NEW!**' : r.card.gold ? ` *(duplicate → ${r.card.gold} gold)*` : ''}` });
}

async function cmdExpedition(interaction, store, profile) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'start') {
    const r = startExpedition(profile, { tier: interaction.options.getInteger('tier') || profile.maxTier, region: interaction.options.getString('region') });
    if (!r.ok) return interaction.reply({ content: r.error, ...EPHEMERAL });
    store.setUser(profile);
    return interaction.reply(runView(profile));
  }
  if (sub === 'resume') {
    if (!runActive(profile)) return interaction.reply({ content: 'You have no expedition in progress. Start one with `/expedition start`.', ...EPHEMERAL });
    return interaction.reply(runView(profile));
  }
  if (sub === 'abandon') {
    const r = abandon(profile);
    if (!r.ok) return interaction.reply({ content: r.error, ...EPHEMERAL });
    store.setUser(profile);
    return interaction.reply(runView(profile));
  }
}

async function cmdPack(interaction, store, profile) {
  const faction = interaction.options.getString('faction');
  const r = openPack(profile, faction);
  if (!r.ok) return interaction.reply({ content: `${r.error}\nPacks cost **${PACK_COST}** gold (faction packs **${FACTION_PACK_COST}**). Earn gold on expeditions and with \`/daily\`.`, ...EPHEMERAL });
  store.setUser(profile);
  const lines = r.results.map(res => {
    const def = CARDS[res.id];
    return `${cardLine(def)}${res.isNew ? ' ✨ **NEW!**' : res.gold ? ` *(dupe → ${res.gold}g)*` : ''}`;
  });
  const best = r.results.map(x => CARDS[x.id]).sort((a, b) => rarityRank(b) - rarityRank(a))[0];
  const embed = new EmbedBuilder()
    .setColor(FACTIONS[best.faction].color)
    .setTitle(`🎴 ${profile.name} opens a ${faction ? FACTIONS[faction].name + ' ' : ''}pack!`)
    .setDescription(lines.join('\n\n').slice(0, 4000))
    .setFooter({ text: `-${r.cost} gold · ${profile.gold} gold left` });
  return interaction.reply({ embeds: [embed] });
}
const rarityRank = d => ['common', 'uncommon', 'rare', 'legendary'].indexOf(d.rarity);

async function cmdCollection(interaction, profile) {
  const faction = interaction.options.getString('faction');
  const rarity = interaction.options.getString('rarity');
  const missing = interaction.options.getBoolean('missing') || false;
  const page = interaction.options.getInteger('page') || 1;
  const pool = CARD_LIST.filter(c => !['token', 'curse'].includes(c.rarity))
    .filter(c => (!faction || c.faction === faction) && (!rarity || c.rarity === rarity))
    .filter(c => (missing ? !profile.collection[c.id] : profile.collection[c.id]))
    .sort((a, b) => a.faction.localeCompare(b.faction) || rarityRank(b) - rarityRank(a) || a.name.localeCompare(b.name));
  const pages = Math.max(1, Math.ceil(pool.length / PAGE_SIZE));
  const pg = Math.min(page, pages);
  const slice = pool.slice((pg - 1) * PAGE_SIZE, pg * PAGE_SIZE);
  const total = COLLECTIBLE.length;
  const ownedCollectible = COLLECTIBLE.filter(c => profile.collection[c.id]).length;
  const embed = new EmbedBuilder()
    .setColor(faction ? FACTIONS[faction].color : 0x546e7a)
    .setTitle(`${missing ? '🔍 Not yet found' : '🗃️ Collection'}${faction ? ` — ${FACTIONS[faction].name}` : ''}${rarity ? ` — ${RARITIES[rarity].name}` : ''}`)
    .setDescription(slice.length
      ? slice.map(c => missing ? `${RARITIES[c.rarity].emoji}${FACTIONS[c.faction].emoji} **${c.name}**` : cardLine(c, { count: profile.collection[c.id] })).join('\n').slice(0, 4000)
      : (missing ? 'You have found every card matching this filter! 🎉' : 'No cards match.'))
    .setFooter({ text: `Page ${pg}/${pages} · ${ownedCollectible}/${total} collectible cards found` });
  return interaction.reply({ embeds: [embed], ...EPHEMERAL });
}

async function cmdDeck(interaction, store, profile) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'view') return interaction.reply({ embeds: [deckEmbed(profile, validateDeck(profile))], ...EPHEMERAL });
  if (runActive(profile)) return interaction.reply({ content: 'You can\'t change your deck during an expedition. Finish or `/expedition abandon` it first.', ...EPHEMERAL });

  if (sub === 'auto') {
    const faction = interaction.options.getString('faction') || profile.faction;
    autoBuildDeck(profile, faction);
    store.setUser(profile);
    return interaction.reply({ content: `🤖 Auto-built a ${profile.deck.length}-card deck around **${FACTIONS[faction].name}**. Tweak it with \`/deck add\` and \`/deck remove\`.`, embeds: [deckEmbed(profile, validateDeck(profile))], ...EPHEMERAL });
  }
  const def = findCardByName(interaction.options.getString('card'));
  if (!def) return interaction.reply({ content: 'No card by that name.', ...EPHEMERAL });
  const count = interaction.options.getInteger('count') || 1;
  const r = sub === 'add' ? addToDeck(profile, def.id, count) : removeFromDeck(profile, def.id, count);
  if (!r.ok) return interaction.reply({ content: r.error, ...EPHEMERAL });
  store.setUser(profile);
  const verb = sub === 'add' ? `Added ${r.added}×` : `Removed ${r.removed}×`;
  const errors = validateDeck(profile);
  return interaction.reply({ content: `${verb} **${def.name}**. Deck: ${profile.deck.length} cards (${DECK_MIN}–${DECK_MAX}).${errors.length ? `\n⚠️ ${errors.join(' ')}` : ''}`, ...EPHEMERAL });
}

async function cmdCard(interaction) {
  const def = findCardByName(interaction.options.getString('name'));
  if (!def) return interaction.reply({ content: 'No card by that name.', ...EPHEMERAL });
  return interaction.reply({ embeds: [cardEmbed(def)], ...EPHEMERAL });
}

async function cmdLeaderboard(interaction, store) {
  const top = store.allUsers()
    .sort((a, b) => b.maxTier - a.maxTier || b.stats.bosses - a.stats.bosses || b.xp - a.xp)
    .slice(0, 10);
  const medals = ['🥇', '🥈', '🥉'];
  const lines = top.map((p, i) => `${medals[i] || `**${i + 1}.**`} ${FACTIONS[p.faction].emoji} **${p.name}** — Tier ${p.maxTier} · Lv ${levelOf(p.xp)} · ${p.stats.bosses} bosses · ${Object.keys(p.collection).length} cards`);
  return interaction.reply({ embeds: [new EmbedBuilder().setColor(0xffd600).setTitle(`🏆 ${GAME_NAME} leaderboard`).setDescription(lines.join('\n') || 'Nobody yet — be the first with `/start`!')] });
}

// ====================================================================== autocomplete

export async function handleAutocomplete(interaction, store) {
  const focused = String(interaction.options.getFocused() || '').toLowerCase();
  const profile = store.getUser(interaction.user.id);
  let pool = CARD_LIST.filter(c => !['token', 'curse'].includes(c.rarity) || interaction.commandName === 'card');
  if (interaction.commandName === 'deck' && profile) {
    const sub = interaction.options.getSubcommand(false);
    if (sub === 'add') pool = pool.filter(c => profile.collection[c.id]);
    if (sub === 'remove') pool = pool.filter(c => profile.deck.includes(c.id));
  }
  const matches = pool.filter(c => c.name.toLowerCase().includes(focused)).slice(0, 25);
  return interaction.respond(matches.map(c => ({
    name: `${c.name} (${FACTIONS[c.faction].name}, ${RARITIES[c.rarity].name})${profile?.collection[c.id] ? ` — own ${profile.collection[c.id]}` : ''}`.slice(0, 100),
    value: c.id,
  })));
}

// ====================================================================== buttons & menus

export async function handleComponent(interaction, store) {
  const [prefix, ownerId, action, ...args] = interaction.customId.split(':');
  if (prefix !== 'g') return;
  if (interaction.user.id !== ownerId) {
    return interaction.reply({ content: 'This isn\'t your expedition! Start your own with `/expedition start`.', ...EPHEMERAL });
  }
  return withLock(ownerId, () => dispatchComponent(interaction, store, action, args));
}

async function dispatchComponent(interaction, store, action, args) {
  const profile = needProfile(store, interaction);
  if (!profile) return interaction.reply(NO_PROFILE);
  const run = profile.run;

  if (action === 'again') {
    const lastTier = run?.tier || profile.maxTier;
    const tier = Math.min(profile.maxTier, run?.phase === 'complete' ? lastTier + 1 : lastTier);
    const r = startExpedition(profile, { tier });
    if (!r.ok) return interaction.reply({ content: r.error, ...EPHEMERAL });
    store.setUser(profile);
    await interaction.update({ components: [] }).catch(() => {});
    return interaction.followUp(runView(profile));
  }

  if (!run || isFinished(run)) {
    return interaction.update({ components: [] }).then(() => interaction.followUp({ content: 'That expedition is over.', ...EPHEMERAL }));
  }

  if (action === 'piles') {
    if (run.phase !== 'combat') return interaction.reply({ content: 'Not in combat.', ...EPHEMERAL });
    return interaction.reply({ embeds: [pilesEmbed(profile)], ...EPHEMERAL });
  }

  if (action === 'camp') {
    const r = campChoice(profile, args[0]);
    if (!r.ok) return interaction.reply({ content: r.error, ...EPHEMERAL });
    store.setUser(profile);
    const view = runView(profile);
    view.content = campResultLine(run);
    return interaction.update(view);
  }

  if (run.phase !== 'combat') return interaction.update(runView(profile));
  const combat = run.combat;

  if (action === 'target') {
    run.targetIdx = Number(interaction.values[0]);
    store.setUser(profile);
    return interaction.update({ ...runView(profile), content: null });
  }

  if (action === 'play') {
    const idx = Number(args[0]);
    const uid = Number(args[1]);
    // Guard against stale buttons: the card must still be at that position.
    if (combat.player.hand[idx]?.uid !== uid) return interaction.update({ ...runView(profile), content: '⚠️ That card has moved — here is your current hand.' });
    if (combat.turn !== run.logTurn) { combat.log = []; run.logTurn = combat.turn; }
    const r = playCard(combat, idx, validTarget(combat, run.targetIdx));
    if (!r.ok) return interaction.reply({ content: r.error, ...EPHEMERAL });
  } else if (action === 'end') {
    endTurn(combat);
    run.logTurn = combat.turn;
  } else {
    return interaction.reply({ content: 'Unknown action.', ...EPHEMERAL });
  }

  settleCombat(profile);
  store.setUser(profile);
  return interaction.update({ ...runView(profile), content: null });
}

// ====================================================================== help

function helpEmbed(topic) {
  const e = new EmbedBuilder().setColor(0x5865f2);
  switch (topic) {
    case 'combat':
      return e.setTitle('⚔️ Combat').setDescription([
        'Each turn you get **3 energy** and draw **5 cards**. Click a card to play it; its cost is in brackets. Cards marked **X** spend all your energy.',
        '',
        '**Attacks** 🗡️ deal damage, **Skills** 🛡️ do everything else, **Powers** ✴️ stay active for the rest of the fight.',
        '**Block** absorbs damage and is cleared at the start of your next turn.',
        'Enemies telegraph their **Intent** — ⚔️ attack, 🛡️ block, ✨ buff, ☠️ debuff. Plan around it!',
        'With several enemies, pick a target from the 🎯 menu before playing a targeted card.',
        'Press **End Turn** when you are done. Unplayed cards are discarded; your discard pile is reshuffled when your draw pile runs out.',
        '**Exhaust** cards are removed for the rest of the fight; **Ethereal** cards exhaust if still in hand at end of turn.',
      ].join('\n'));
    case 'factions':
      return e.setTitle('🌌 Factions').setDescription(Object.entries(FACTIONS).map(([k, f]) =>
        `${f.emoji} **${f.name}**${k === 'neutral' ? '' : ` — region: ${REGIONS[k].emoji} ${REGIONS[k].name}`}\n${f.blurb}`).join('\n\n') +
        '\n\nYour home faction only sets your starter cards. Decks can mix cards from any faction.');
    case 'keywords':
      return e.setTitle('📖 Keywords').setDescription(Object.values(STATUSES).map(s => `${s.emoji} **${s.name}** — ${s.desc}`).join('\n').slice(0, 4000));
    case 'progression': {
      const w1 = rarityWeights(1), w10 = rarityWeights(10);
      const pct = w => { const t = Object.values(w).reduce((a, b) => a + b, 0); return Object.entries(w).map(([r, v]) => `${RARITIES[r].emoji} ${(100 * v / t).toFixed(1)}%`).join(' '); };
      return e.setTitle('📈 Progression & loot').setDescription([
        `An **expedition** is ${STAGES.length} battles in one region: battle, battle, **elite**, battle, **boss**. HP carries over; between battles you **Rest** or **Scavenge**.`,
        'Beat the boss at your highest tier to **unlock the next tier**. Higher tiers have tougher enemies — and better loot.',
        '',
        `**Loot:** normal battles have a ${Math.round(NORMAL_DROP_CHANCE * 100)}% card drop, elites drop an Uncommon+, bosses drop three cards. 80% of drops come from the region's faction, so choose a region to farm the cards you want.`,
        `**Packs:** \`/pack\` costs ${PACK_COST} gold for 5 cards (last one Uncommon+), or ${FACTION_PACK_COST} for a single-faction pack. Pack odds use your highest tier.`,
        `Card odds at tier 1: ${pct(w1)}`,
        `Card odds at tier 10: ${pct(w10)}`,
        '',
        '**Copies:** up to 3 of a Common/Uncommon, 2 of a Rare, 1 of a Legendary. Extra copies turn into gold.',
        `**Decks:** ${DECK_MIN}–${DECK_MAX} cards, from any factions. \`/deck auto\` builds one for you.`,
        '**Levels:** XP from battles raises your level; each level adds +2 max HP.',
      ].join('\n'));
    }
    default:
      return e.setTitle(`🌀 ${GAME_NAME} — how to play`).setDescription([
        'A PvE **deckbuilder** you play right here in Discord. Collect cards from four clashing worlds, build a deck, and push into ever harder rifts.',
        '',
        '**1.** `/start` — pick a home faction',
        '**2.** `/expedition start` — fight 5 battles ending in a boss',
        '**3.** Earn gold, XP and rare cards; open `/pack`s; claim your `/daily`',
        '**4.** Improve your deck with `/deck add`, `/deck remove` or `/deck auto`',
        '**5.** Beat the boss to unlock the next tier — and better loot',
        '',
        'Because rare cards are hard to find, **every player\'s collection is different**. Compare with `/profile @friend` and climb the `/leaderboard`.',
        '',
        'More: `/help topic:Combat` · `Factions` · `Keywords` · `Progression & loot`',
      ].join('\n'));
  }
}

export { helpEmbed, PLAYABLE_FACTIONS };
