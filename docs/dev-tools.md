# Developer tools

Tools for testing the game quickly. Only **developer accounts** can use them. Ordinary players never see them, and the server's developer API answers them "Not found".

## Who is a developer

- **Tower-Dev** is always a developer. The server creates it, and it can't lose the role.
- Any other account becomes a developer when someone with access grants it: `node scripts/dev.js grant NAME`. `revoke NAME` makes it a player again.
- The server's **`DEV_KEY`** secret opens the developer API without an account. That is how the scripts below sign in.
  - Live game: run `npx wrangler secret put DEV_KEY` once, and use a long random value (at least 24 characters). Keep it private. Anyone who has it is a developer.
  - Local server: `node scripts/dev.js keygen` writes a random key to `.dev.vars`, which is not committed. Then restart `npm run dev`.
  - After 8 wrong keys in 5 minutes, the server refuses every key for 5 minutes. Developer accounts' sign-ins keep working.

A developer account owns every card and ruler, and can pick any built Ascension. The tools are for Claude's playtesting; they don't need to look good.

## Use (for Claude: the fastest route first)

1. **A rules or card question → a test scenario, headless.** Write it in `scripts/scenarios/*.json` with `expect`, then run `node scripts/dev.js test [FILE] [--only TEXT]`. It needs no server and takes milliseconds.
2. **"How does this situation play out?"** Run `node scripts/dev.js battle --scenario FILE --json [--rounds N]` for the state as JSON, or drop `--json` for the log and the board in text.
3. **Odds.** Give a scenario `"seeds": N` and `"pass": ">= 0.7"`, or run `dev.js test FILE --seeds 50`.
4. **Something only the page does** (screen, online, UI flow): run `node scripts/dev-browser.js --scenario FILE --eval "..." --json --shot FILE`. It needs `npm run dev` and a DEV_KEY.

## Naming things

- Players are P1–P4 (1–4). Lanes are 1–N, or **`P1:3`**, P1's 3rd lane from their left. Seats are shuffled by the seed, so tests use relative lanes.
- Units and spaces are `a3` / `e3` (friendly or enemy, lane 3) or `P1:a3` / `P1:e3`.
- Targets use the same names, plus:
  - `l3` or `P1:l3`: an empty lane.
  - `i2`: the 2nd intent.
  - `life`: the players.
  - `a3+a4`: two targets.
  - `e3>4`: a Shift to lane 4.
  - Leave the target out to take the first legal one. `targets(p, card)` lists the legal ones.

## Scenarios

A scenario is one JSON object, or a file holding a list of them. `public/devkit.js` builds it. Every key is optional, and `scripts/scenarios/example.json` uses most of them.

| Key | What it sets |
|---|---|
| `name` | A label for test output. |
| `enc`, `rulers`, `seed`, `decks` | The battle. `decks` is a list of card-id lists, one per player. |
| `mulligan` | `true` to stop at the mulligan. Otherwise everyone keeps their hand. |
| `skipTo` | Where to start: a round number, `"enemy"` or `"end"`. The default is the first Main Phase. |
| `life`, `lifeMax`, `elife`, `emax`, `round` | Battle numbers. |
| `players[i]` | `clearHand`, `clearDeck`, `clearGrave`, then `hand`, `top`, `bottom`, `shuffle`, `grave`, `curses`, `edicts` (id lists), `mana`, `max`, `insight`, `overload`, `monarch`. |
| `ally`, `enemy` | Units: `{ id, lane, p, dmg, atk, def, kw, until, status: { shield, emp, weak, exp, stun }, lock, fresh, hidden, rooted, inspired, triggers, replace }`. Units are ready to act unless `fresh`. On-play effects don't run unless `triggers`. |
| `spaces` | `{ id, lane, side: "a" or "e", hidden }`. |
| `foes` | `{ p, threat, top: [ids] }` for the foe facing P(p). |
| `intents` | `[{ p, id, hidden, lane, speed }]`, revealed now after clearing the unresolved ones. `[]` clears them all. |
| `ops` | Operations, in order: `[["play", 1, "d_tracker", "P1:a5"], ["resolve"], ["skip", "end"]]`. |
| `play` | After the ops, AI teammates play every seat: `"round"`, a round number, or `"end"`. |
| `expect` | Checks on the summary: `{ "P1:e3.dmg": 1, "phase": "won", "life": ">= 20", "P1.hand": "has d_tracker", "log": "has Ambush", "e5": null }`. Operators: `>=`, `<=`, `>`, `<`, `!=`, `=`, `has`, `!has`. Engine errors fail a test unless `expect` names `errs`. |
| `seeds`, `pass` | Run with seeds 1..N, and set the share of runs that must pass (default: all). |

**Operations** (`public/devkit.js`). The battle `G` is the first argument; leave it out in `ops` and `DEV.do`.

| Operations | What they do |
|---|---|
| `add(p, id, where)`, `empty(p, zone)`, `player(p, {...})`, `crown(p)` | Zones (`hand`, `top`, `bottom`, `shuffle`, `grave`, `sig`, `edict`, `curse`) and player numbers. |
| `unit(side, id, lane, o)`, `set(ref, o)`, `move(ref, lane)`, `hurt(ref, n)`, `kill(ref)`, `remove(ref)`, `clear(side)`, `space(side, id, lane)` | The board. `kill` runs Last Words; `remove` is silent. |
| `threat(p, n)`, `foeTop(p, ids)`, `intent(p, id, o)`, `clearIntents(p)`, `revealAll()` | The foes. |
| `battle({...})`, `skip(to)`, `resolve()`, `auto(to)` | Flow: `skip` has everyone pass; `auto` has the AI play. |
| `targets(p, card)`, `play(p, card, target, {free})`, `burn(p, card)`, `abil(p, ref, target)`, `mob(p, ref, "atk" or "move", target)`, `pass(p)` | Act as a player, through the normal rules. Plays wait in the Queue until `resolve`. |
| `summary()`, `check(expect)`, `toScenario()` | Read the state. |

The **summary** is `round`, `phase`, `life`, `lifeMax`, `elife`, `emax`, `monarch`, `queue`, `allies` and `enemies` (counts), plus:
- one key per occupied space: `a3` and `e3` hold `{ id, atk, def, rem, dmg, kw, st, hidden, locked, fresh, owner }`; `sa3` and `se3` hold the enchant or trap on that space;
- `P1`…: `{ mana, max, insight, overload, passed, lanes, hand, deck, top, grave, edicts }`;
- `foes`, `intents`, `errs`, and `log` (the last 80 lines).

## Command line

```bash
node scripts/dev.js test [FILES|DIRS] [--seeds N] [--only TEXT] [--json]   # exit 1 if any fail
node scripts/dev.js battle --scenario FILE [--only NAME] [--show | --rounds N] [--json] [--quiet] [--save state.json]
node scripts/dev.js battle --state state.json [--scenario FILE]               # continue a saved state
node scripts/dev.js card QUERY | enc [ID]
node scripts/dev.js keygen | accounts | show NAME | make NAME [--dev] | grant NAME | revoke NAME | token NAME | unlock NAME | reset NAME
node scripts/dev-browser.js [--scenario FILE | --enc ID --rulers A,B | --run ASC] [--eval JS]... [--ai] [--json] [--wait MS] [--shot FILE] [--as NAME]
```

## In the page: `DEV` (developer accounts only, on the page that runs the game)

There is no panel: the screen is exactly a player's. From the console or `--eval` you have:
- `DEV.start({ enc, rulers, mode, asc, speed, mulligan })` and `DEV.scenario(sc)`
- `DEV.apply(sc)` and `DEV.do(op, ...args)`: any operation, with undo.
- `DEV.summary()` and `DEV.check(expect)`
- `DEV.ai(on)`, `DEV.pause(on)`, `DEV.step()`, `DEV.speed(v)`
- `DEV.win()`, `DEV.lose()`, `DEV.floor(n)`, `DEV.event(id)`, `DEV.packs(n)`
- `DEV.state()`, `DEV.load(s)`, `DEV.asScenario()`
- `DEV.G`, `DEV.E`, `DEV.CARDS`

In the page, the game resolves the Queue on its own ticks. Call `DEV.do('resolve')` before a check that depends on a play.

## How close a test is to real play

- Set-up operations change the state directly: no mana is spent and no triggers run unless asked. `play`, `mob` and `abil` go through the same rules as clicking.
- Starter decks are used unless `decks` is given. The mulligan is skipped unless `mulligan` is set.
- `dev.js` and `sim.js` use the ring table like the game (`FLAT=1` gives the old board for `sim.js`).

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
