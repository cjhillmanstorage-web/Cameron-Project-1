# Developer tools

Tools for testing the game quickly. Only **developer accounts** can use them. Ordinary players never see them, and the server's developer API answers them "Not found".

## Who is a developer

- **Tower-Dev** is always a developer. The server creates it, and it can't lose the role.
- Any other account becomes a developer when someone with access grants it: `node scripts/dev.js grant NAME`. `revoke NAME` makes it a player again.
- The server's **`DEV_KEY`** secret opens the developer API without an account. That is how the scripts below sign in.
  - Live game: run `npx wrangler secret put DEV_KEY` once, and use a long random value (at least 24 characters). Keep it private. Anyone who has it is a developer.
  - Local server: `node scripts/dev.js keygen` writes a random key to `.dev.vars`, which is not committed. Then restart `npm run dev`.
  - After 8 wrong keys in 5 minutes, the server refuses every key for 5 minutes. Developer accounts' sign-ins keep working.

A developer account owns every card and ruler, and can pick any built Ascension.

## In the game

These tools appear only on the page that runs the game: playing offline, or hosting an online table.

**Dev tools** button (top bar, in battle). It acts for the selected player.
- Queue: pause, step once.
- Mana: +1 mana, +1 max mana, Mana 10.
- Cards and life: draw a card, heal, enemy life −5, set party life, win or lose the battle.
- Information: peek at foe decks, reveal intents.
- Floors: jump to any floor in a Full run.
- **Card** box (any card, by name or id), then:
  - **Add to hand**.
  - **Friendly unit** or **Enemy unit**. The unit goes in the lane you give, or in the first free one.
- **Clear enemy units**.
- **Copy state** and **Load state**: the whole battle as JSON, so you can save a bug report and bring it back.

**Browser console: `DEV`** (it is `undefined` for anyone else):

```js
DEV.start({ enc: 'wolves', rulers: ['r_minsabre', 'r_ktessa'], tools: true, speed: 'fast' }) // skips the mulligan unless mulligan: true
DEV.start({ mode: 'run', asc: 3 })
DEV.give('d_tracker')            // to the selected player's hand; DEV.give(id, playerIndex)
DEV.unit('e_direwolf', 3, true)  // an enemy unit in lane 3 (false or nothing: a friendly unit)
DEV.life(5); DEV.mana(); DEV.reveal(); DEV.clear(); DEV.win(); DEV.lose(); DEV.floor(12); DEV.speed('instant')
DEV.state(); DEV.load(saved)     // DEV.G, DEV.E, DEV.CARDS: the live state, the engine and the cards
```

## From the command line

`scripts/dev.js` has two kinds of command.

Commands that need no server use the same engine and cards as the browser:

```bash
node scripts/dev.js card ember            # find cards by name or id
node scripts/dev.js enc wolves            # an encounter's foe deck (no id: list them all)
node scripts/dev.js battle --enc wolves --rulers r_minsabre,r_ktessa --seed 3 --rounds 4 \
  --hand d_tracker --board e_direwolf@3   # AI teammates play it out: the log and the board each round
node scripts/dev.js battle --state bug.json   # continue a battle saved with Copy state
```

`battle` exits with code 2 if the engine reported errors, and prints those errors.

Accounts commands work on a running server (`--base URL` for the live game; the key comes from `DEV_KEY`):

```bash
node scripts/dev.js accounts | show NAME | make NAME [--dev] [--pass P] | grant NAME | revoke NAME
node scripts/dev.js token NAME | unlock NAME | reset NAME
```

`scripts/dev-browser.js` opens the game in headless Chromium, signed in as an account. By default that is **Claude-Dev**, a developer account the script makes if it's missing. It then starts a battle, runs your steps and saves a screenshot. It also prints any errors from the page.

```bash
node scripts/dev-browser.js --enc wolves --tools --eval "DEV.give('d_tracker')" --shot shot.png
node scripts/dev-browser.js --as Some-Player --shot menu.png   # as an ordinary player
```

## Server API

Every route is under `/api/dev/`. Each needs either the header `X-Dev-Key: <DEV_KEY>` or a developer account's `Authorization: Bearer <token>`.

| Route | What it does |
|---|---|
| `GET accounts` | Lists every account. |
| `GET account?name=` | Returns one account. |
| `PUT account {name, data}` | Replaces an account's data. |
| `POST create {name, pass, dev}` | Makes an account. |
| `POST role {name, dev}` | Grants or removes the developer role. |
| `POST token {name}` | Returns a sign-in token for that account. |

The game runs on the host's page, so the in-game tools are a convenience, not a lock. What is protected is the server: accounts, roles and collections.
