# Riftwalkers

A PvE deckbuilder card game you play inside Discord. You collect cards from four worlds that have crashed into each other, build a deck and push into harder and harder rifts. Progression is permanent. Rare cards are hard to find, so every player ends up with a different collection and plays differently.

## The four factions

| Faction | Setting | Playstyle |
|---|---|---|
| 🤖 **Neon Grid** | Mechs, netrunners, cyberpunk | Build up **Charge**, then spend all of it on one huge Plasma Lance or Omega Cannon. Drones, plating, X-cost cards. |
| 🏰 **Avalon** | Arthurian knights, giants, the fae | Stack **Block** and **Valor**, hit back with Thorns and Shield Bash. Giants hit hard and fae tricks weaken enemies. |
| 🐙 **Abyssal Order** | Cthulhu, the occult, 1920s noir | Pile **Doom** on enemies; when Doom reaches their HP they die. Take on **Madness** for power. Tommy guns and detectives. |
| 🐉 **Celestial Court** | East Asian myth, ninjas, samurai | Chain cheap cards for combos and build **Ki** for finishers. Stealth doubles your next strike. Venom, kunai, spirits. |

There are also 🧭 **Wanderer** (neutral) cards. A deck can mix cards from any faction.

**Card pool:** 130 collectible cards. Each faction has 30 (12 Common, 9 Uncommon, 6 Rare, 3 Legendary) and there are 10 neutral cards. Tokens and curses are extra. **Enemies:** 28, spread over 4 regions, each with its own elites and a boss.

## How it plays

* `/start` – choose your home faction. This only sets your starter cards.
* `/expedition start [tier] [region]` – 5 battles: battle, battle, **elite**, battle, **boss**. HP carries over between battles. After each win you camp and choose **Rest** (heal) or **Scavenge** (gold plus a chance at a card).
* Combat works like other turn-based deckbuilders. You get 3 energy and draw 5 cards each turn, and enemies show their **intent** ahead of time. You play cards by clicking buttons and choose targets from a dropdown.
* **Beat the boss at your highest tier to unlock the next one** (up to tier 20). Each tier gives enemies more HP, damage and buffs, and also raises your loot odds.
* Loot: normal battles have a 35% chance to drop a card, elites always drop one (Uncommon or better) and bosses drop three. **80% of drops come from the region's faction**, so you can farm the region whose cards you want.
* `/pack [faction]` – spend gold on 5-card packs. Pack odds use your highest unlocked tier.
* Copy limits: 3 of each Common or Uncommon, 2 of each Rare, 1 of each Legendary. Extra copies turn into gold.
* XP raises your level, and each level adds +2 max HP.
* Other commands: `/deck view|add|remove|auto`, `/collection`, `/card`, `/daily`, `/profile [@user]`, `/leaderboard`, `/help`.

## Running the bot

Requires Node.js 18.17 or newer.

1. Create an application at https://discord.com/developers/applications, add a **Bot**, and copy its token. The bot needs no privileged intents.
2. Invite it with the `bot` and `applications.commands` scopes. It needs the *Send Messages* and *Embed Links* permissions.
3. Configure and run:

```bash
npm install
```

```bash
cp .env.example .env
```

Then fill in `DISCORD_TOKEN` and `CLIENT_ID`. Set `GUILD_ID` too while testing, so commands appear instantly.

```bash
npm run deploy-commands
```

```bash
npm start
```

Player data lives in `data/db.json` (set `DATA_FILE` to change it). Each write replaces the whole file in one step, so a crash can't leave it half-written. Expeditions survive a bot restart: use `/expedition resume`.

## Development

```bash
npm test
```

```bash
npm run simulate
```

```bash
node scripts/journey.js 4 60
```

* `npm test` runs the engine unit tests and a bot smoke test. The smoke test plays a full expedition through the real button handlers using fake interactions, and checks every message against Discord's size limits.
* `npm run simulate` reports autopilot win rates per faction and tier.
* `node scripts/journey.js` simulates long-term progression: expeditions, then packs, then an auto-built deck, then climbing tiers.

### Layout

```
src/data/cards.js       card pool (pure data; rules text is generated from effects)
src/data/enemies.js     enemies, move patterns, regions
src/data/statuses.js    keywords / status effects
src/engine/combat.js    combat interpreter (JSON-serialisable state, seeded RNG)
src/engine/describe.js  effects -> rules text
src/engine/progression.js  profiles, packs, loot odds, deck rules, auto-build
src/engine/expedition.js   5-battle runs, rewards, camp, tier unlocks
src/engine/ai.js        greedy autopilot used by simulations and tests
src/bot/                discord.js commands, handlers and rendering
```

### Adding a card

Add one line to `src/data/cards.js`:

```js
card(J, 'paper_crane', 'Paper Crane', 'uncommon', 'skill', 1, [B(6), DRAW(1), GAIN('ki', 1)]);
```

The card text, packs, loot tables, autocomplete and `/card` pick it up automatically. Effect ops are `dmg`, `block`, `draw`, `energy`, `heal`, `lose_hp`, `apply`, `add_card`, `spend`, `if` and `multiply`. Damage and block can scale with a `bonus` such as `{ from: 'self.charge', per: 3, consume: true }`.

### Balance notes

With the autopilot playing at its highest unlocked tier every time, a typical player reaches about tier 2–3 after 10 expeditions, 4–6 after 30, and 5–8 after 60. Starter decks usually get to the tier-1 boss but rarely beat it. The first few cards you find are what tip that fight. A human player should do noticeably better than the autopilot. Tuning for real players needs playtesting.
