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

## Numbers

Everything is numbered as the screen shows it: players **P1–P4 are 1–4**, lanes are **1 to N**. A unit or space is named by side and lane: **a3** is the friendly lane 3, **e3** the enemy lane 3. Targets for playing a card or attacking use the same names, plus **l3** (lane 3, empty), **i2** (the 2nd intent), **life** (the players), **a3+a4** (two targets) and **e3>4** (a Shift to lane 4). Leave a target out to take the first legal one.

## In the game

These tools appear only on the page that runs the game: playing offline, or hosting an online table.

The **Dev tools** button (top bar, in battle) opens a floating panel. It sits over the screen and moves nothing on the table, so the layout is the one players see. You can move it to the other side or fold it. Pick the player it acts for at the top. **Undo** takes back each change, and a change that fails is taken back whole and says why.

| Tab | What it does |
|---|---|
| Battle | Pause or step the Queue, resolve it. Skip to the next Main Phase, the Enemy Phase or the end of the round. Set the round, party life and enemy life (and their maximums). Heal, win, lose. AI plays every seat (yours too). Peek at foe decks. New random seed. |
| Cards | Any card to the hand, top or bottom of the deck, shuffled in, Graveyard, Ruler Zone, as an Edict, or as a Curse, any number of times. Empty the hand, deck, Graveyard or Edicts. Set mana, max mana, Insight and Overload. Make Monarch. List the card's legal targets, then play it there (free if you like), or burn it. |
| Units | A unit on any friendly or enemy space, with damage, +Atk/+Def, keywords (this battle or this round), Shield, Empower, Weaken, Expose, Stunned, Locked, entered this round, face down, its on-play run or not. Enchants and traps on spaces. Change, move, damage, destroy (Last Words run) or remove (silently) a unit on the board. Ready it, Mobilise it (attack or move), use its Order. Clear either side. |
| Foes | Set Threat. Reveal any enemy card as an intent now, placed and aimed by the normal rules (or in a lane you give; hidden if you like). Put cards on top of the foe's deck for the next reveal. Clear or reveal intents. |
| Scenario | Build a whole situation from a scenario (below): apply it to this battle, or start a new battle from it. Copy the current battle as a scenario, and copy or load the full battle state. |
| Run | Start any encounter, or a Full run at any Ascension. Jump to a floor, an event, or the packs after N battles won. Set the run's life. |

**Browser console: `DEV`** (it is `undefined` for anyone else):

```js
DEV.start({ enc: 'wolves', rulers: ['r_minsabre', 'r_ktessa'], tools: true, speed: 'fast' }) // skips the mulligan unless mulligan: true
DEV.start({ mode: 'run', asc: 3 })
DEV.scenario({ enc: 'wolves', enemy: [{ id: 'e_direwolf', lane: 3 }] })  // a new battle from a scenario
DEV.apply({ players: [{ hand: ['d_tracker'] }] })                       // a scenario onto the battle on now
DEV.do('unit', 'e', 'e_wolf', 3, { dmg: 1 })   // any DEVKIT operation (list below), with undo
DEV.do('play', 1, 'd_tracker', 'e3'); DEV.do('resolve')
DEV.give('d_tracker'); DEV.unit('e_direwolf', 3, true); DEV.life(5); DEV.mana(); DEV.reveal(); DEV.clear()
DEV.ai(true); DEV.win(); DEV.lose(); DEV.floor(12); DEV.speed('instant')
DEV.state(); DEV.load(saved); DEV.asScenario()  // DEV.G, DEV.E, DEV.CARDS: the live state, the engine and the cards
```

## Scenarios

A scenario is one JSON object that describes a situation. The panel, `DEV.scenario`, `scripts/dev.js battle --scenario` and `scripts/dev-browser.js --scenario` all read it, and `public/devkit.js` builds it. Every key is optional. `scripts/scenarios/example.json` uses all of them.

| Key | What it sets |
|---|---|
| `enc`, `rulers`, `seed`, `decks` | The battle (new battles only). `decks` is a list of card-id lists, one per player. |
| `mulligan` | `true` to stop at the mulligan. Otherwise everyone keeps their hand. |
| `skipTo` | Where to start: a round number, `"enemy"` or `"end"`. The default is the first Main Phase. |
| `life`, `lifeMax`, `elife`, `emax`, `round` | Battle numbers. |
| `players[i]` | P(i+1): `clearHand`, `clearDeck`, `clearGrave`, then `hand`, `top`, `bottom`, `shuffle`, `grave`, `curses`, `edicts` (card-id lists), `mana`, `max`, `insight`, `overload`, `monarch`. |
| `ally`, `enemy` | Units: `{ id, lane, p, dmg, atk, def, kw, until, status: { shield, emp, weak, exp, stun }, lock, fresh, hidden, rooted, inspired, triggers, replace }`. Units are ready to act unless `fresh`. |
| `spaces` | Enchants and traps: `{ id, lane, side: "a" or "e", hidden }`. |
| `foes` | `{ p, threat, top: [ids] }` for the foe facing P(p). |
| `intents` | `[{ p, id, hidden, lane, speed }]`, revealed now. Unresolved intents are cleared first. |
| `ops` | Any operations, in order: `[["play", 1, "d_tracker", "e3"], ["resolve"], ["skip", "enemy"]]`. |

**Operations** (`public/devkit.js`; the first argument, the battle, is left out in `ops` and `DEV.do`):

| Operations | What they do |
|---|---|
| `add(p, id, where)`, `empty(p, zone)`, `player(p, {...})`, `crown(p)` | Cards in zones and player numbers. |
| `unit(side, id, lane, o)`, `set(ref, o)`, `move(ref, lane)`, `hurt(ref, n)`, `kill(ref)`, `remove(ref)`, `clear(side)`, `space(side, id, lane)` | The board. |
| `threat(p, n)`, `foeTop(p, ids)`, `intent(p, id, o)`, `clearIntents(p)`, `revealAll()` | The foes. |
| `battle({...})`, `skip(to)`, `resolve()` | The battle and its flow. |
| `targets(p, card)`, `play(p, card, target, {free})`, `burn(p, card)`, `abil(p, ref, target)`, `mob(p, ref, "atk" or "move", target)`, `pass(p)` | Act as a player. |

## From the command line

`scripts/dev.js` has two kinds of command.

Commands that need no server use the same engine, cards and ring table as the browser:

```bash
node scripts/dev.js card ember            # find cards by name or id
node scripts/dev.js enc wolves            # an encounter's foe deck (no id: list them all)
node scripts/dev.js battle --scenario scripts/scenarios/example.json --show   # build it and print the board
node scripts/dev.js battle --scenario my.json --rounds 3   # then AI teammates play it out, with the log
node scripts/dev.js battle --enc wolves --rulers r_minsabre,r_ktessa --seed 3 --hand d_tracker --board e_direwolf@3
node scripts/dev.js battle --state bug.json   # continue a battle saved with Copy state (add --scenario to change it first)
```

`battle` exits with code 2 if the engine reported errors, and prints those errors.

Accounts commands work on a running server (`--base URL` for the live game; the key comes from `DEV_KEY`):

```bash
node scripts/dev.js accounts | show NAME | make NAME [--dev] [--pass P] | grant NAME | revoke NAME
node scripts/dev.js token NAME | unlock NAME | reset NAME
```

`scripts/dev-browser.js` opens the game in headless Chromium, signed in as an account. By default that is **Claude-Dev**, a developer account the script makes if it's missing. It then starts a battle or scenario, runs your steps and saves a screenshot. It also prints any errors from the page. The Dev tools button is hidden unless you pass `--tools`, so the screenshot is exactly a player's screen.

```bash
node scripts/dev-browser.js --scenario scripts/scenarios/example.json --shot shot.png
node scripts/dev-browser.js --enc wolves --tools --tab units --eval "DEV.do('unit', 'e', 'e_wolf', 2)" --shot shot.png
node scripts/dev-browser.js --enc scrappers --ai --wait 20000 --shot later.png   # AI plays every seat
node scripts/dev-browser.js --as Some-Player --shot menu.png                     # as an ordinary player
```

## How close a test is to real play

- The panel floats over the screen and moves nothing. Screenshots from `dev-browser.js` without `--tools` don't even show its button.
- Set-up operations change the state directly. Mana isn't spent and on-play effects don't run unless you ask (`triggers`, `free: false`). Use `play`, `mob` and `abil` to test what players do, because they go through the same rules as clicking.
- `DEV.start` skips the mulligan and the title intro. Starter decks are used unless a scenario gives `decks`.
- `scripts/sim.js` plays on the ring table like the game. `FLAT=1` gives the old straight board.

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
