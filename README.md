# Riftwalkers

A PvE lane-battle deckbuilder that runs as a **Discord Activity**: a full graphical game inside a voice channel or DM. Collect cards from four worlds that the Rift has torn together, build a deck, and push through expeditions of rising difficulty.

| Faction | Theme | Plays like |
| --- | --- | --- |
| **Neon Grid** | Mechs, drones, netrunners | Bank Charge, then unload it all at once |
| **Avalon** | Knights, giants, the fae | Armor, rallying buffs, Overwhelm |
| **Abyssal Order** | Cultists, 1920s gumshoes, things from the deep | Doom marks, sacrifice, Last Words |
| **Celestial Court** | Ninjas, samurai, yokai | Swift and Deadly strikes, chaining spells into Ki |

There are 108 collectible cards (common to legendary) plus tokens, with one levelling champion per faction and one neutral champion.

## How it plays

- **Five lanes.** Each unit takes a lane and faces whatever stands across from it.
- **Alternating actions.** Each round both sides gain a mana crystal (up to 10) and draw a card. Players then trade single actions: play one card, or pass. The side with the **initiative** acts first, and initiative swaps every round.
- **The Clash.** When both players pass in a row, lanes resolve from left to right. Every unit strikes the unit across from it, or the enemy hero if its lane is empty. Swift and Double Strike units hit first.
- **Spell mana.** Mana you don't spend is banked as spell mana (up to 3), which only spells can use.
- **Champions** level up when you reach a goal, such as playing 10 cards or killing 3 enemies with Doom.
- **Keywords:**
  - Swift, Shield, Overwhelm, Ranged, Double Strike, Deadly, Drain, Regenerate, Stealth.
  - Statuses: Armor, Doom, Stun.
  - Resources: Charge and Ki.

### Progression

- **Expeditions.** Each expedition is a branching path through a region: battles, elites, treasure, shrines and campfires, ending in that region's boss. You have 3 Resolve, and each lost battle costs 1.
- **Card rewards.** Each win offers a pick of 1 of 3 cards. The card joins your permanent collection, and your expedition deck if there is room.
- **Tiers.** Beating a boss at your highest tier unlocks the next one, up to tier 20. Higher tiers bring stronger enemies and better odds of rare cards.
- **Gold** comes from wins, daily caches and duplicate cards. Spend it on packs: 5 cards each, faction packs available.
- **Rare unlocks.** Rare and legendary cards are rarely found, so every player's collection, and therefore their options, ends up different.

## Project layout

```
shared/   pure game engine, used by both the server and the client
  cards.js      card pool (data only)
  describe.js   keyword glossary and generated rules text
  battle.js     lane battle engine (emits animation events)
  ai.js         enemy AI (greedy one-ply lookahead)
  world.js      regions, enemy commanders, bosses
  run.js        expedition maps, rewards, tier unlocks
  progression.js profiles, packs, decks, daily cache
  api.js        one dispatcher for every action + public (redacted) views
server/   Express: OAuth token exchange, authoritative game API, static client
client/   Vite app: the Activity UI (vanilla JS, procedural SVG art, WebAudio sfx)
test/     node:test suites for the engine, API and server
scripts/simulate.js  AI-vs-AI balance runs
```

The server is authoritative. The client sends intents such as `play {uid, lane, target}` and receives the redacted state plus a list of animation events. The enemy's hand, deck and RNG state never leave the server.

Opened outside Discord, the client runs the same engine in the browser and saves to `localStorage`. This is handy for development and previews.

## Running it locally (offline mode)

```bash
npm install
```

```bash
npm run dev:client
```

Open http://localhost:5173. Without Discord the game runs in offline preview mode.

## Running it as a Discord Activity

1. **Create the app.** In the [Discord Developer Portal](https://discord.com/developers/applications), create an application.
2. **OAuth2.** Copy the **Client ID** and **Client Secret**, then add a redirect URI. `https://127.0.0.1` is fine, because the Embedded App SDK doesn't use it.
3. **Activities → Settings.** Enable Activities, and add the supported platforms you want (desktop, mobile).
4. **Configure `.env`.** Copy `.env.example` to `.env` and fill in `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` and `VITE_DISCORD_CLIENT_ID`.
5. **Start the server and the client:**
   ```bash
   npm run dev:server
   ```
   ```bash
   npm run dev:client
   ```
6. **Tunnel.** Expose the Vite dev server over HTTPS:
   ```bash
   cloudflared tunnel --url http://localhost:5173
   ```
7. **URL mapping.** Under **Activities → URL Mappings**, map `/` to the tunnel host, without `https://`.
8. **Launch.** Join a voice channel, open the Activities (rocket) menu and launch your app. While the app is unverified, only you and members of your app's test guilds or team can see it.

### Production

```bash
npm run build
```

```bash
npm start
```

`npm start` serves `client/dist` and the API from one Express process, on `PORT` (default 3001). Host it behind HTTPS, and point the `/` URL mapping at that host.

Player profiles are stored in a JSON file (`DATA_FILE`, default `data/profiles.json`) with atomic writes. `server/store.js` is a small interface, so you can replace it with a database when you need to.

## Tests and balance

```bash
npm test
```

```bash
npm run simulate -- 3 12
```

`npm run simulate -- 3 12` plays 3 AI-piloted accounts per faction for 12 expeditions each, and reports win rates and tier progress.
