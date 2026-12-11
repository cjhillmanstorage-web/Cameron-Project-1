// Registers slash commands. With GUILD_ID set, commands appear instantly in that
// server (good for testing); without it they are registered globally (can take up to an hour).
import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { commands } from '../src/bot/commands.js';

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error('Set DISCORD_TOKEN and CLIENT_ID in .env');
  process.exit(1);
}
const rest = new REST().setToken(DISCORD_TOKEN);
const route = GUILD_ID ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID) : Routes.applicationCommands(CLIENT_ID);
const res = await rest.put(route, { body: commands });
console.log(`Registered ${res.length} commands ${GUILD_ID ? `to guild ${GUILD_ID}` : 'globally'}.`);
