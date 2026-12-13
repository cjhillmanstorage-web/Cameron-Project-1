# Mechanics worth borrowing for The Dragon Tower

This document looks at Gwent (mainly its faction leaders), Slay the Spire, Hearthstone, Mythgard and MTG Arena. For each it lists the card, faction and game mechanics that would fit The Dragon Tower, and explains how each one would work in your game. The ideas are adapted, not copied: each is rewritten to suit your board, which has lanes on two sides, a Queue, enemy intents and Threat, Mobilise, rulers with a passive and a signature card, a co-op party life, and a roguelike run with packs and rest sites.

Each idea has a fit rating:

- ★★★ strong fit: it uses systems you already have.
- ★★ good fit: it needs a small new rule.
- ★ an interesting stretch.

---

## 1. Gwent: faction leaders

In Gwent each leader has one **leader ability** with a fixed number of charges, and it can be used at any point in the round. Your rulers currently have an always-on passive plus a signature card. Taking Gwent's leader design adds a second layer: a deliberate, limited active ability that you choose when to use.

### 1.1 Ruler actives with charges ★★★
**Gwent:** the leader is a card you play once, or 2–4 times with charges. It is the deck's identity and a moment the player times.

**For you:** give every ruler a small active ability, for example "Command (2 charges per battle)", that you use from the ruler pentagon in the middle row. It would cost no mana and go through the Queue like an ability. The passive stays as the ruler's steady effect, and the active becomes their *moment*. The pentagon is already a button-sized element, and the charges could show as pips around it.

Examples in each faction's voice:
- **Lord Minsabre (D):** *Raise Shields* (1 charge): friendly Guard units get Shielded 2.
- **King Luthric II (D):** *Royal Pardon* (2 charges): remove all damage from one friendly unit. Purity: it also gets +1 Def this battle.
- **An Archaviosa ruler:** *Recall the Lesson* (1 charge): return the last spell you cast this round from the Graveyard to your hand. It costs 1 more.
- **An Idavale ruler:** *Rally* (2 charges): each friendly unit with Company 2 or more gets Empowered 1.
- **A Lómen ruler:** *Foresight* (1 charge): look at the next 2 enemy intents that will be revealed and push one to the bottom of the foe's deck.
- **A West Reaches ruler:** *Harvest* (charges = units destroyed this battle ÷ 3): raise a Risen 1/1 Husk.

### 1.2 Leaders that bend the economy ★★
Several Gwent leaders do not affect the board at all. They change the resources instead: extra mulligans, extra provisions (deckbuilding budget), or redrawing a card. In a roguelike that is very strong design:
- A ruler who gives **+1 card choice at rest sites**, or an extra card in packs.
- A ruler whose deck limit is 25 instead of 30. A small deck means you draw your best cards more often.
- A ruler who **starts each battle with 1 extra mana crystal but 1 fewer card**.

These make choosing a ruler a strategic decision for the whole run, not only a matter of battle tactics.

### 1.3 Provisions (deckbuilding budget) ★★
In Gwent every card has a provision cost, and your leader sets the deck's total budget. Your deckbuilder already has copy limits by rarity (3/2/1). A provision cap, where each ruler sets the budget, would let a "go-wide" ruler (Idavale) run many cheap cards while a "big Dragon" ruler runs fewer, stronger cards. This works especially well for constructed play from the new main-menu deckbuilder.

### 1.4 Row and position effects ★★★
Gwent's board is all about rows and adjacency, with keywords such as **"adjacent units"**, **Formation** and **Order (zeal)**. You already have Company, which counts the lanes beside a unit, so you can push this further:
- **Flank X:** a bonus when the unit is in an end lane (lane 1 or 7). It gives the edges of the board a purpose.
- **Vanguard:** if no friendly unit is to its left, it gets the bonus. Your board already reads left to right, as in "the leftmost empty space (←)".
- **Bonded:** two copies of a unit in adjacent lanes both get +1/+1. Gwent's Bond suits Idavale's "small, brave, together" theme.

### 1.5 Order and Cooldown ★★★
Gwent's **Order** is an ability a unit can use once it is on the board, and **Cooldown** means it can be used again after N turns. You already have unit abilities (Transform) and an `abil` command. A general format such as `Order (cooldown 2): deal 1 damage to the opposite unit` would give boards more decisions each round without adding cards. Showing the cooldown as a number on the unit costs very little.

### 1.6 Leader-specific Gwent ideas that suit your factions
- **Northern Realms / Royal Inspiration → Drakengarde:** the leader **boosts** a unit, and "boosted" units have their own payoffs. Your Purity and Guard themes could use an "Inspired" status that other Drakengarde cards check.
- **Nilfgaard / Imperial Formation → Lómen:** Nilfgaard **Locks** and **Reveals**. Lómen already cancels intents, so add **Lock**: a unit or intent loses its text this round. It is a cleaner and more controllable way to say "cancel".
- **Skellige / Blood Scent and Patricidal Fury → West Reaches:** discarding and damaging *your own* units for value. Use **Bloodied**: a bonus while the unit is damaged. It goes well with Wither and with your death-as-a-resource theme.
- **Scoia'tael / Deadeye Ambush → Idavale or Lómen:** **Ambush** units are played face down and flip when something triggers them. This suits your face-down Lómen traps and could be a keyword: *Ambush: enters hidden; it is revealed the first time an enemy attacks into its lane.*
- **Monsters / Arachas Venom and Overwhelming Hunger → West Reaches:** **Consume**: destroy one of your own units to give another its power. *Devour (a friendly unit): gets its Atk and Def.* This is a sacrifice outlet for Undying and Husks.
- **Syndicate / Coins → Archaviosa:** a **side resource** earned and spent alongside mana. Archaviosa could earn **Insight** by casting spells and spend it on units (*Spend 2 Insight: ...*). That shows "chains spells to power units" without using the Queue.

---

## 2. Slay the Spire: run structure and card design

### 2.1 Intents ★★★ (already yours, and you can push it further)
Spire's best-known idea, enemies showing their next action, is already the heart of your game. Some further twists from Spire:
- **Intent changes when you act:** some Spire enemies switch intent if you block, or when their HP drops past a threshold. An enemy unit could have *Enrage: when damaged, its next intent becomes an attack.*
- **Unknown intents ("?")**: a few elite cards show an intent as hidden until they resolve. Lómen's oracles become the counter: *reveal hidden intents.*

### 2.2 Upgrades at rest sites ★★★
Spire's rest sites offer a choice: **rest (heal) or smith (upgrade a card)**. Your rest sites already have deck editing. Add **upgrading**: each card has a `+` version (cost −1, +1 Atk, or one more keyword). It is a cheap way to deepen the run, and it gives each rest site a real dilemma between upgrading, healing the party's life, and adding or removing cards.

### 2.3 Relics ★★★
Relics are permanent passives you collect during a run. You could reuse the ruler passive system: **Relics are mini-passives**, such as *Signet of the Spire: your first spell each battle costs 0* or *Mouse-Skull Charm: Undying units return as 1/2*. They come from elites and bosses. Relics are the main reason each Spire run feels different, so this is probably the most valuable single idea in this document.

### 2.4 Status and curse cards ★★
Spire enemies shuffle **Wounds, Burns and Dazed** into your deck. Your enemies could do the same: *Shackle: when drawn, costs 1 to discard; unplayable.* The West Reaches could deliberately use curses ("Forbidden" cards with a drawback) for power.

### 2.5 Exhaust, Retain and Innate ★★★
- **Exhaust** is close to your Ethereal.
- **Retain:** a card stays in hand at the end of the round, if hands are discarded. Otherwise use *Linger: costs 1 less for each round it stays in your hand.*
- **Innate:** the card always starts in your opening hand. This is great for signature cards and for making a deck feel consistent.

### 2.6 Strength scaling and powers ★★
Spire "Powers" are cards that set a permanent effect for the battle. Your enchants cover lane-based effects, so add **Edicts**: global enchants that last the whole battle, sitting in the middle row next to the ruler. Drakengarde's Sanctioned decrees fit them naturally.

### 2.7 Map choice and elite risk ★★★
Your run bar already shows BATTLE / EVENT / ELITE / BOSS. Spire's lesson is **branching paths**, where the player chooses risk (elites give relics) against safety. If the map is currently linear, branching is a high-value change.

---

## 3. Hearthstone: keyword vocabulary and tempo

### 3.1 Battlecry, Deathrattle and Combo ★★★
Your "On play:" and Undying correspond to Battlecry and Deathrattle. What is missing:
- **Last Words** (a general Deathrattle): *when this is destroyed, …*. Right now only Undying is a keyword for death triggers. A general death trigger opens up West Reaches design.
- **Combo:** a bonus if you have already played a card this round. It suits Archaviosa's spell chaining: *Combo: deal 2 more.*

### 3.2 Discover ★★★
*Discover a card:* choose 1 of 3 random cards from a pool. This is ideal for a roguelike with packs. Example: *Apprentice's Notebook: Discover a Sanctioned spell.* Your pack-opening UI already shows card choices.

### 3.3 Divine Shield, Taunt, Stealth and Rush ★★★
You already have their equivalents: Shielded, Guard, Lurk and Charge. Hearthstone's lesson is to **keep the keyword set small and very readable**, which your 20 or so keywords mostly achieve.

### 3.4 Spell Damage and Overload ★★
- **Spell Power +1** on Archaviosa units: your spells deal 1 more damage.
- **Overload (N):** next round you have N less mana. It gives high-tempo cards a cost and suits the Forbidden school.

### 3.5 Quests and Questlines ★★
A card that sets a goal (*cast 6 spells*) with a big reward. It suits a roguelike if quests carry over between battles: *Questline: destroy 10 units across the run; reward: a Rare.*

### 3.6 Hero Powers ★★★
This is the same idea as Gwent leader abilities (see section 1.1), but **repeatable for mana**: *2 mana, once per round: …*. One possible model: the ruler pentagon has an active ability with charges from Gwent, *or* a repeatable 2-mana power from Hearthstone. Choose one, and test which suits your mana curve better.

### 3.7 Dormant and Forge ★
- **Dormant:** a unit wakes after N rounds. It fits Lómen's forest.
- **Forge:** spend mana while the card is in hand to upgrade it. This is an in-battle version of Spire upgrades.

---

## 4. Mythgard: lanes, enchanting, colours and paths

Mythgard is the closest match to your board. It has **lanes**, **lane enchantments**, and units that move between lanes.

### 4.1 Lane enchantments ★★★ (already yours)
Mythgard's lane enchantments are basically your space enchants. Mythgard also has **enchanting units** (an enchantment that attaches to a unit and moves with it), as opposed to enchanting *lanes*. Adding unit enchants as well as lane enchants gives more variety.

### 4.2 Gem resources: colours and burning ★★★
In Mythgard you **burn** cards to generate mana or gems of a colour. You already have `E.burn`. Your **schools of magic** (Sanctioned, Folk, Forbidden) could become a colour layer: *requires Forbidden* means you must have burned a Forbidden card. That gives burning a real decision about *which* card to burn.

### 4.3 Paths and Powers ★★★
Before a Mythgard game you choose a **Path** (a passive rule, like a mini relic) and a **Power** (a repeatable active ability). That works like your ruler plus an active. A strong option for your **main-menu deckbuilder**: choose a *ruler* and also a **Path**, such as:
- *Path of the Vigil:* +3 party life per battle.
- *Path of the Hoard:* +1 pack card after each elite.
- *Path of Ash:* your Risen units get +1 Atk.

### 4.4 Movement keywords ★★★
Mythgard has **Breakthrough** (your Overrun), **Rush**, **Frontline** and lane-switching units. Your Mobilise, Mobile N, Swift and Teleport already go further than Mythgard. One addition is **Pull** and **Push**: an effect that moves an *enemy* unit one lane. It is powerful in a lane game, it combines with Guard and empty-lane attacks, and it fits Lómen.

### 4.5 Brand-style faction mechanics ★★
Each Mythgard faction has one signature mechanic, such as Norden's *Valkyrie*, Dreni's *Slay*, Parsa's *Wishes* and Oberos's *Unblockable*. **Slay**, a reward when this unit destroys a unit, is a clean "aggressive" trigger that Drakengarde's Dragons could use: *Slay: get +1/+1.*

---

## 5. MTG Arena: deep mechanics with lane-friendly variations

### 5.1 Adventure ★★★
An Adventure card has a spell half. You cast the spell first, the card goes into exile, and later you cast the creature. Your version: *Adventure (2): ...spell... then it can be played as a unit from exile.* It is a two-for-one that suits Idavale's storytelling beastfolk.

### 5.2 Kicker, Flashback and Escape ★★★
- **Kicker:** pay N more for a bigger effect. It fits mana curves.
- **Flashback:** cast the card again from the Graveyard (it is then removed). It suits West Reaches and their Graveyard.
- **Escape:** recast from the Graveyard by exiling other cards. Your Ethereal and Risen already support this.

### 5.3 Landfall-style triggers ★★
*Whenever a unit enters the space opposite this…* or *whenever you Mobilise…*. **Mobilise triggers** would give the movement system payoffs: *Skirmisher: whenever this moves, deal 1 damage to the opposite unit.*

### 5.4 Ward, Hexproof and Protection ★★
- **Ward (N):** a spell that targets this costs N more. It suits enemy elites and gives the Queue a cost to weigh.
- **Protection from Forbidden:** it can't be targeted by Forbidden spells.

### 5.5 Modal spells ("choose one") ★★★
*Choose one: deal 2 damage; or give Shielded 2.* These make a deck flexible, they read well, and the hand UI can handle them with a quick choice popup.

### 5.6 Day/Night and Monarch ★★
- **Day/Night** flips with your activity. In your game, *Day* could become *Night* if you cast no spells in a round. Lómen's forest could have Day/Night forms (a double-faced Transform).
- **The Monarch:** a token that draws a card each round and passes to whoever damages its holder. It is good for co-op, as a shared "crown" that goes to the player who dealt the most damage.

### 5.7 Sagas ★★
A Saga enchantment unfolds a chapter each round (I, II, III). It fits a lane enchant: *The Siege of Pyrulia: I: summon a 1/1. II: your units get +1 Atk. III: deal 3 damage to the enemy in this lane.* It has a strong story feel for a game with this much lore.

---

## 6. Cross-game patterns: what to prioritise

| Priority | Mechanic | Source | Why it fits |
|---|---|---|---|
| 1 | Relics (run-wide passives) | Slay the Spire | Builds on the ruler passive system; the biggest boost to replayability |
| 2 | Ruler actives (charges) | Gwent leaders | The pentagon already exists; gives each ruler a timed moment |
| 3 | Card upgrades at rest sites | Slay the Spire | Deepens the rest site and the deckbuilder you just built |
| 4 | Discover | Hearthstone | Fits the packs and choice UI; makes decks flexible |
| 5 | Last Words / Slay / Combo | HS / Mythgard | Fills the trigger vocabulary: death, kill, chaining |
| 6 | Push/Pull enemy units | Mythgard / Gwent | Makes lanes a tactical puzzle; a Lómen identity |
| 7 | Paths (choose at deckbuild) | Mythgard | A strategic choice for the whole run in the main menu |
| 8 | Flashback / Adventure | MTGA | Graveyard value for the West Reaches; a two-for-one for Idavale |
| 9 | Order + Cooldown | Gwent | Repeatable unit decisions without more cards |
| 10 | Sagas / Edicts | MTGA / Spire Powers | Story-rich enchants with a timer |

### Fitting each faction

- **Drakengarde:**
  - Inspired/boost synergy (Gwent NR).
  - Slay on Dragons (Mythgard).
  - Edicts as Sanctioned decrees (Spire Powers).
  - Ruler active: *Raise Shields*.
- **Archaviosa:**
  - Combo (HS).
  - Spell Power (HS).
  - Insight side-resource (Gwent Syndicate coins).
  - Discover Sanctioned spells (HS).
- **Idavale:**
  - Bonded and Vanguard (Gwent).
  - Adventure (MTGA).
  - Monarch in co-op (MTGA).
- **Lómen:**
  - Lock and Reveal (Gwent NG).
  - Ambush (Gwent ST).
  - Push/Pull (Mythgard).
  - Hidden intents to counter (Spire).
  - Day/Night forms (MTGA).
- **The West Reaches:**
  - Last Words (HS).
  - Devour/Consume (Gwent Monsters).
  - Bloodied (Gwent Skellige).
  - Flashback (MTGA).
  - Curses for power (Spire).
  - Overload as a Forbidden drawback (HS).

### Design cautions

- **Keyword budget.** You already have about 20 keywords. Prefer *templated text* ("Last Words: …") over a new keyword each time. Add a keyword only when at least 6 cards will use it.
- **The Queue.** Abilities with charges and Orders should go through the Queue only when something is already resolving, which matches the new fast path. Otherwise active abilities will feel slow.
- **Co-op.** Ruler actives and Relics should state clearly whether they affect "you" or "the party". Monarch-style shared tokens are a good way to make co-op feel connected.
- **Readability.** Mythgard and MTGA sometimes overload cards with text. Your card faces fit about 2–3 lines, so mechanics like Modal or Sagas need a compact template.
