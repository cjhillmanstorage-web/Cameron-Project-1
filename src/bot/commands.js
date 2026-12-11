// Slash-command definitions (registered by scripts/deploy-commands.js).
import { SlashCommandBuilder } from 'discord.js';
import { FACTIONS, PLAYABLE_FACTIONS, RARITIES } from '../data/cards.js';
import { REGIONS } from '../data/enemies.js';
import { MAX_TIER } from '../engine/progression.js';

const factionChoices = PLAYABLE_FACTIONS.map(f => ({ name: `${FACTIONS[f].name} (${FACTIONS[f].blurb.split('.')[0]})`.slice(0, 100), value: f }));
const regionChoices = PLAYABLE_FACTIONS.map(f => ({ name: `${REGIONS[f].name} — ${FACTIONS[f].name} cards`, value: f }));
const allFactionChoices = Object.entries(FACTIONS).map(([k, f]) => ({ name: f.name, value: k }));
const rarityChoices = ['common', 'uncommon', 'rare', 'legendary'].map(r => ({ name: RARITIES[r].name, value: r }));

export const commands = [
  new SlashCommandBuilder().setName('start').setDescription('Begin your journey: choose your home faction')
    .addStringOption(o => o.setName('faction').setDescription('Your starting faction').setRequired(true).addChoices(...factionChoices)),

  new SlashCommandBuilder().setName('profile').setDescription('Show a player profile')
    .addUserOption(o => o.setName('user').setDescription('Whose profile (default: you)')),

  new SlashCommandBuilder().setName('daily').setDescription('Claim your daily supply drop (gold + a card)'),

  new SlashCommandBuilder().setName('expedition').setDescription('Venture into the rifts')
    .addSubcommand(s => s.setName('start').setDescription('Start a 5-battle expedition')
      .addIntegerOption(o => o.setName('tier').setDescription('Difficulty tier (default: your highest)').setMinValue(1).setMaxValue(MAX_TIER))
      .addStringOption(o => o.setName('region').setDescription('Where to go — loot favours that faction (default: random)').addChoices(...regionChoices)))
    .addSubcommand(s => s.setName('resume').setDescription('Re-open your current expedition'))
    .addSubcommand(s => s.setName('abandon').setDescription('Give up your current expedition (you keep what you earned)')),

  new SlashCommandBuilder().setName('pack').setDescription('Buy and open a card pack (5 cards, last one Uncommon or better)')
    .addStringOption(o => o.setName('faction').setDescription('Faction pack (costs more, all cards from that faction)').addChoices(...allFactionChoices)),

  new SlashCommandBuilder().setName('collection').setDescription('Browse the cards you own')
    .addStringOption(o => o.setName('faction').setDescription('Filter by faction').addChoices(...allFactionChoices))
    .addStringOption(o => o.setName('rarity').setDescription('Filter by rarity').addChoices(...rarityChoices))
    .addBooleanOption(o => o.setName('missing').setDescription('Show cards you have NOT found yet instead'))
    .addIntegerOption(o => o.setName('page').setDescription('Page number').setMinValue(1)),

  new SlashCommandBuilder().setName('card').setDescription('Look up any card')
    .addStringOption(o => o.setName('name').setDescription('Card name').setRequired(true).setAutocomplete(true)),

  new SlashCommandBuilder().setName('deck').setDescription('View and edit your deck')
    .addSubcommand(s => s.setName('view').setDescription('Show your deck'))
    .addSubcommand(s => s.setName('add').setDescription('Add a card you own to your deck')
      .addStringOption(o => o.setName('card').setDescription('Card name').setRequired(true).setAutocomplete(true))
      .addIntegerOption(o => o.setName('count').setDescription('How many copies').setMinValue(1).setMaxValue(5)))
    .addSubcommand(s => s.setName('remove').setDescription('Remove a card from your deck')
      .addStringOption(o => o.setName('card').setDescription('Card name').setRequired(true).setAutocomplete(true))
      .addIntegerOption(o => o.setName('count').setDescription('How many copies').setMinValue(1).setMaxValue(5)))
    .addSubcommand(s => s.setName('auto').setDescription('Auto-build a 20-card deck from your best cards')
      .addStringOption(o => o.setName('faction').setDescription('Faction to focus (default: your home faction)').addChoices(...factionChoices))),

  new SlashCommandBuilder().setName('leaderboard').setDescription('Top riftwalkers on this bot'),

  new SlashCommandBuilder().setName('help').setDescription('How to play')
    .addStringOption(o => o.setName('topic').setDescription('Topic').addChoices(
      { name: 'Getting started', value: 'start' },
      { name: 'Combat', value: 'combat' },
      { name: 'Factions', value: 'factions' },
      { name: 'Keywords', value: 'keywords' },
      { name: 'Progression & loot', value: 'progression' },
    )),
].map(c => c.toJSON());
