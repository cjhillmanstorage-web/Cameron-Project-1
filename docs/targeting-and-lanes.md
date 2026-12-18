# Targeting, lanes and ownership

How card words map to the board, and what changed on 2026-12-18 so every card does what its text says.

## The words

| Word | Means | Code |
|---|---|---|
| **Your lane** / **in your lanes** | A lane you control: one you could play units to, including your shared lanes. | `E.lanesOf(G, pi)` |
| **Your unit** / **you control** | A unit you control, even if a teammate owns it. In a shared lane the owner controls it; in a lane with one owner, that player does. | `E.ctl(G, uid) === pi`, `K.myUnits` |
| **Friendly unit** | A unit controlled by any friendly player. | `K.friends`, the `friendlyUnit` target |
| **Friendly space** | Any space on the friendly side, anyone's. | enchant `space: 'ally'` |
| **Beside** | The spaces next to it, whoever's lanes they are. | `E.adj`, `K.beside`, `K.emptyBeside` |
| **Enemy unit** (a chosen target) | Any enemy unit. | the `enemyUnit` target |

The rule: **a card is only restricted where its text says so.** "Beside", "friendly" and "this space" don't mean "in your lanes".

A unit summoned into a teammate's own lane is owned by you and controlled by them, like any unit there. "Your" effects follow control, not ownership.

## Engine and helpers

- `E.summon(..., o)` takes `{ exact: true }`: the unit goes into the named space whoever's lane it is, or isn't created if the space is taken. Without it, summons still go into the summoner's lanes (nearest empty), as before. `K.summonAt` and `K.emptyBeside` wrap this. `K.summonBeside` now uses any empty space beside.
- `E.raise(..., o)` takes the same `{ exact: true }`.
- **Undying** summons its Husk into the unit's own space, whoever's lane it is; if the space is taken there's no Husk. Before, it could be redirected into the controller's other lanes.
- "Whenever a friendly unit becomes Inspired" and "Whenever a friendly unit Devours" now trigger for every player's cards (`E.fireAll`). Before, only the Inspired unit's controller heard them.
- Edicts and rulers with a Slay passive now trigger when any friendly unit slays. Sir Aldric's passive still only grows his own Dragons ("Your Dragons").
- `K.allies(test, L)`: an aura on other friendly units, anyone's. `K.others` stays for "your other units".
- Heartwood Ancient's "Your other units with Grow grow twice" now only affects its controller's units (before: every friendly unit).
- Chitterfolk Magic Paladin's "friendly Chitterfolk lose Wither" now covers every player's Chitterfolk.

## Cards: function changed to match the text

| Card | Text (unchanged) | Before |
|---|---|---|
| Rescue Mission (Lord Minsabre's signature) | Summon a Royal Guard into each empty space beside a friendly unit. | Skipped spaces outside your lanes, so a unit in a shared lane got only one Guard. |
| Royal Guard Phalanx (Order) | summon a Royal Guard into an empty space beside this. | Only into your lanes. |
| Shieldwall Knight | Friendly units beside this get +0/+1. | Only units you control. |
| Tower Watch Captain | Friendly units with Guard beside this get +1 Atk. | Only units you control. |
| Banner Knight of Pyrulia | Inspired friendly units beside this have Retaliate. | Only units you control. |
| Royal Guard Phalanx (aura) | Friendly units with Guard beside this have Retaliate. | Only units you control. |
| Oathsworn Shieldbearer | Whenever a friendly unit becomes Inspired, this gets Shielded 1. | Only your units. |
| Edict of Valour | Whenever a friendly unit becomes Inspired, it also gets Shielded 2. | Only your units. |
| Edict of the Hunt | Whenever a friendly Dragon destroys a unit, ... | Only your Dragons. |
| The Great Charter | Whenever you play an Edict, Inspire each friendly unit. | Only your units. |
| Chitterfolk Spellguard | friendly Chitterfolk get Shielded 2. | Only your Chitterfolk. |
| Arc Barrier | Friendly Chitterfolk get Shielded 2 and Empowered 1. | Only your Chitterfolk. |
| Rune of Warding | Friendly units get Shielded 1. | Only your units. |
| The Spires' Barrier | Friendly units get Shielded 3. | Only your units. |
| Chitterfolk Magic Paladin | Combo: friendly Chitterfolk lose Wither. | Only your Chitterfolk. |
| Shoulder to Shoulder | Friendly units with a friendly unit beside them get Shielded 1. | Only your units. |
| Stand Together | Friendly units with a friendly unit beside them get +1/+1 this round. | Only your units. |
| Harvest Feast | Remove 2 damage from each friendly unit. | Only your units. |
| Wandering Bard (Adventure) | friendly units get Empowered 1. | Only your units. |
| Minstrel Mouse | a friendly unit gets Shielded 1. | Only your units. |
| Twin Hares | summon a Hare into an empty space beside this. | Only into your lanes. |
| Mother Hare | summon a Hare into an empty space beside this. | Only into your lanes. |
| Mouse Captain | Other friendly Mice get +1 Atk. | Only Mice you control. |
| Crown-Bearer of the Vale | friendly units beside this get +1 Atk. | Only units you control. |
| Stag Herald | Vanguard: other friendly units get +1 Atk. | Only units you control. |
| Great Stag of the Vale | Vanguard: other friendly units get +1/+1. | Only units you control. |
| Great Bear of the Barrow | Bonded: friendly units beside this get +1/+1. | Only units you control. |
| Fox Captain | Friendly Foxes have Sneak. | Only Foxes you control. |
| Mole Digger (Adventure) | move a friendly unit to an empty space beside it. | Only into your lanes. |
| Bonds of Kinship | Move a friendly unit beside another friendly unit of its tribe. | Only your units, only into your lanes. |
| Defend the Warren | Friendly units get Shielded 2. | Only your units. |
| Sir Pip of the Quest (Adventure) | friendly units get +1/+1. | Only your units. |
| Feast of Edaghat | Remove all damage from friendly units. They get +1/+1. | Only your units. |
| The Vale's Last Light | each friendly unit gets +1 Atk this round for each friendly unit beside it. | Only your units. |
| Rabbit Warren | summon two Hares into empty spaces beside it. | Only into your lanes. |
| Village Green | friendly units beside this space get +1 Atk. | Only the enchant owner's units. |
| The Old Oak Inn | summon a Field Mouse into an empty space beside this. | Only into your lanes. |
| Old Hob Barrowmere (passive) | Whenever a friendly unit is destroyed, the friendly units beside where it stood get Shielded 2. | Only your units' deaths. |
| Bloom | Friendly units with Grow get +1/+1. | Only your units. |
| Moonlight Volley | Deal 2 damage to each enemy unit opposite a friendly Elf. | Only your Elves. |
| Stampede | Friendly Beasts get Empowered 2. | Only your Beasts. |
| Spring Equinox | Friendly units with Grow grow twice. (Your units become Rooted.) | Only your units grew. |
| Heart of the Forest (Queen Ithilwen's signature) | Friendly units gain Grow, then grow once. | Only your units. |
| Bone Thrall | Last Words: a friendly Undead gets +1/+1. | Only your Undead. |
| Bone Puppet | Last Words: a friendly unit gets Shielded 1. | Only your units. |
| Toadstool Familiar | Last Words: a friendly Witch gets +2/+2. | Only your Witches. |
| Necrotic Surge | Friendly Undead get Empowered 2. | Only your Undead. |
| Flesh Weaver | Whenever a friendly unit Devours, draw a card. | Only your units. |
| Ghoul Matron | if a friendly unit was destroyed this round, summon a Ghoul beside this. | Counted only your units, summoned only into your lanes. |
| Corpse Colossus | Costs 1 less for each friendly unit destroyed this battle. | Counted only your units. |
| Gravecaller (Order) | summon a Husk into an empty space beside this. | Only into your lanes. |
| Lich's Apprentice | return a unit ... to an empty space beside this. | Only into your lanes. |
| Bone Golem | Last Words: summon a Husk into this space and one beside it. | Only into your lanes (and "this space" could be redirected). |
| Brood-Mother of the Isles | Last Words: summon two Ghouls into this space and a space beside it. | Same as Bone Golem. |
| Open Grave | summon a Ghoul here. | On a teammate's space, the Ghoul went into your lanes instead. |
| Gibbet | summon a Husk into the friendly space opposite. | If that space wasn't yours, the Husk went elsewhere. |
| Vaelthar the Unburied (passive) | The first time each round a friendly unit ... is destroyed, summon a Husk into its space. | Only your units, and only into your lanes. |
| Skarrow (passive) | Whenever a friendly unit is destroyed, your unit with the highest Atk gets +1/+1. | Only your units' deaths. |

## Cards: text changed to match the function

These keep their behaviour: hitting every enemy, or one chosen without a target, is meant to be limited to the enemies in front of you.

| Card | New text | Old text |
|---|---|---|
| Spire Battlemage | Combo: on play, deal 3 damage to the enemy unit with the lowest remaining Def in your lanes. | ... deal 3 damage to an enemy unit. |
| Arcane Torrent | Deal 1 damage to each enemy unit in your lanes. Combo: deal 2 instead. | ... each enemy unit. |
| Archmage's Storm | Deal 3 damage to each enemy unit in your lanes. Combo: deal 4 instead. | ... each enemy unit. |
| Longsword and Bow (Lady Bramble's signature) | ... into two empty spaces beside each other in your lanes. | ... beside each other. |
| Fen Wisp | On play: Lock an enemy unit in your lanes with 2 or less Atk. | ... an enemy unit with 2 or less Atk. |
| Bone Spear | One of your units takes 1 damage. Deal 3 damage to an enemy unit. | A friendly unit takes 1 damage. ... |
| Rot (Curse) | When you draw it, one of your units takes 1 damage. | ... a friendly unit takes 1 damage. |
| Witch of the Barrows | Whenever you draw a Curse, deal 2 damage to the enemy unit with the lowest remaining Def in your lanes. | ... to an enemy unit. |
| Hag Matriarch | ... deal 3 damage to the enemy unit with the lowest remaining Def in your lanes and draw a card. | ... to an enemy unit ... |
| Cleansing Pyre | For each Curse removed, deal 2 damage to the enemy unit with the lowest remaining Def in your lanes. | ... to an enemy unit. |
| Curse of the Drowned | Deal 3 damage to each enemy unit in your lanes. ... | Deal 3 damage to each enemy unit. ... |

`docs/faction-redesign.md` has the new texts. `docs/card-reference.html` and the PDFs predate several redesigns and weren't regenerated.

## Checked and left alone

These already matched their text:
- the "in your lanes" summons (Rally the Guard, Call the Apprentices, Phantasmal Knight, Call the Kin, Muster the Vale, The Great Muster, Feral Call, The Boar Wakes, Ride of Nyphoros, Raise Dead, Rise Again, Mass Grave, Necromantic Tide, Night of the Dead, Army of the Dead, Corwin, Wren);
- every "your units", "your leftmost", "you control" and "your Dragons" effect;
- the chosen-target cards (`friendlyUnit`, `enemyUnit`, `intent`);
- the "beside this" effects that already counted every friendly unit (Chaplain, Marshal, Badger Elder, Elder Treant, Dewdrop Dryad, Company, Bonded);
- Crossbow Marksman and Ember-Eyed Tracker, which already said "in your lanes".

## Tests

`scripts/scenarios/lanes.json`, run by `node scripts/dev.js test`: Rescue Mission in a shared lane, a taken space beside it, Shieldwall Knight on a teammate's unit, Oathsworn hearing a teammate's Inspire, Bone Golem's Husks in a teammate's lane, Vaelthar's Husk for a teammate's unit, Rune of Warding, and Rally the Guard staying in your lanes. Seven of the eight fail on the old code.
