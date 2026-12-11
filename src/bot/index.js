import 'dotenv/config';
import path from 'node:path';
import { Client, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { Store } from '../store.js';
import { handleCommand, handleComponent, handleAutocomplete } from './handlers.js';
import { GAME_NAME } from './render.js';

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('DISCORD_TOKEN is not set. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const store = new Store(process.env.DATA_FILE || path.resolve('data/db.json'));
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, c => {
  console.log(`${GAME_NAME} online as ${c.user.tag} — ${store.allUsers().length} players loaded.`);
});

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.isAutocomplete()) return await handleAutocomplete(interaction, store);
    if (interaction.isChatInputCommand()) return await handleCommand(interaction, store);
    if (interaction.isButton() || interaction.isStringSelectMenu()) return await handleComponent(interaction, store);
  } catch (err) {
    console.error('Interaction failed:', err);
    const msg = { content: '💥 Something went wrong. Your progress is saved — try `/expedition resume`.', flags: MessageFlags.Ephemeral };
    try {
      if (interaction.isRepliable()) {
        if (interaction.replied || interaction.deferred) await interaction.followUp(msg);
        else await interaction.reply(msg);
      }
    } catch { /* interaction expired */ }
  }
});

const shutdown = () => { store.close(); client.destroy(); process.exit(0); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

client.login(token);
