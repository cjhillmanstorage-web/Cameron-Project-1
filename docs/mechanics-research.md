# Mechanics worth borrowing for The Dragon Tower

This document looks at Gwent (mainly its faction leaders), Slay the Spire, Hearthstone, Mythgard and MTG Arena. For each it lists the card, faction and game mechanics that would fit The Dragon Tower, and explains how each one would work in your game. The ideas are adapted, not copied: each is rewritten to suit your board, which has lanes on two sides, a Queue, enemy intents and Threat, Mobilise, rulers with a passive and a signature card, a co-op party life, and a roguelike run with packs and rest sites.

Each idea has a fit rating:

- ★★★ strong fit: it uses systems you already have.
- ★★ good fit: it needs a small new rule.
- ★ an interesting stretch.

Each idea you've reviewed is marked **Approved**, **Approved with changes** or **Not for now**, with your decision written into the section. The priority table in section 6 lists only the ideas still open, plus the approved ones.

### Decisions so far

| Idea | Section | Decision |
|---|---|---|
| Ruler actives with charges | 1.1 | Not for now: signature spells fill this role |
| Rulers that bend the economy | 1.2 | Approved with changes: only within a run, never outside it |
| Provisions (deck budget) | 1.3 | Not for now |
| Position effects | 1.4 | Approved: positional effects only, no rows |
| Order and Cooldown | 1.5 | Approved: to implement |
| Intent changes / hidden intents | 2.1 | Approved with changes: changes shown on the card; hidden intents for bosses only |
| Card upgrades | 2.2 | Not for now; replaced by single-run modifiers from events |
| Relics | 2.3 | Approved: offered at the start of a run or at events |
| Exhaust, Retain, Innate | 2.5 | Not for now |

---

## 1. Gwent: faction leaders

In Gwent each leader has one **leader ability** with a fixed number of charges, which can be used at any point in the round. Your rulers already have an equivalent: an always-on passive plus a **signature spell**, which can be free or cost mana. The ideas below build on that, not on a separate ruler button.

### 1.1 Ruler actives with charges: Not for now
**Gwent:** the leader is a card you play once, or 2–4 times with charges. It is the deck's identity and a moment the player times.

**Decision:** no separate ruler active. **The signature spell is the ruler's active.** Where a ruler should have more than one "charge", the ruler provides **several copies of their signature spell**, with a limit such as *"Play only once per round"* so the copies can't all be used together. The cost lever is the same: a signature spell can be free (a pure charge) or cost mana (a repeatable power).

Examples of how charges are expressed through signature spells:
- **King Luthric II (D):** starts with 2 copies of *Royal Pardon* (0 mana; play only once per round): remove all damage from one friendly unit. Purity: it also gets +1 Def this battle.
- **An Idavale ruler:** 3 copies of *Rally* (1 mana; play only once per round): each friendly unit with Company 2 or more gets Empowered 1.
- **A Lómen ruler:** 1 copy of *Foresight* (0 mana): look at the next 2 enemy intents that will be revealed and push one to the bottom of the foe's deck.

Needed in the engine: a *copies* count on the ruler's signature, and a **"once per round"** clause that cards check (it could also be used on ordinary cards).

### 1.2 Rulers that bend the economy: Approved with changes
Several Gwent leaders don't affect the board at all. They change the resources instead: extra mulligans, a bigger deckbuilding budget, or redrawing a card.

**Decision:** a ruler may change the economy **only within a run or a battle**. It must never change rewards that last beyond the run, such as extra pack cards, extra unlocks or more collection progress. What a ruler *can* do:

- **Change deckbuilding requirements.** Examples:
  - A deck size of 25 instead of 30, so you draw your best cards more often.
  - Allowing 4 copies of commons.
  - Requiring that every unit is a Knight.
- **Grant access to a specific package or to cards outside any faction.** Examples:
  - *The Barbitos' Licence:* this ruler's deck may include Sanctioned spells from Archaviosa.
  - A ruler who can include a small neutral "Mercenary" package that no faction owns.
- **Give in-battle benefits with drawbacks.** Examples:
  - Start each battle with 1 extra mana crystal but 1 fewer card.
  - A mulligan of up to 2 extra cards, but your first draw is skipped.
  - +1 card choice when picking cards at a rest site. This is allowed because it only shapes the run's deck.

These make choosing a ruler a strategic decision for the whole run without affecting long-term progress.

### 1.3 Provisions (deckbuilding budget): Not for now
Gwent's per-card provision budget was considered and rejected. The copy limits by rarity (3/2/1) remain the only deckbuilding budget.

### 1.4 Position effects: Approved (no rows)
**Decision:** **no rows**; they add too much complexity, certainly for now. The board stays one line of lanes on each side. **Positional effects** within that line are approved. You already have Company, which counts the lanes beside a unit; new effects in the same spirit:
- **Flank:** a bonus while the unit is in an end lane (lane 1 or 7). It gives the edges of the board a purpose.
- **Vanguard:** a bonus while no friendly unit is to its left. Your board already reads left to right, as in "the leftmost empty space (←)".
- **Bonded:** two copies of a unit in adjacent lanes both get +1/+1. Gwent's Bond suits Idavale's "small, brave, together" theme.
- **Alone:** a bonus while neither adjacent lane has a friendly unit. It's the opposite of Company, for West Reaches monsters or Lómen hermits.
- **Opposed:** a bonus while an enemy unit is directly opposite. It rewards Mobilising into position.

The keyword budget still applies (see the cautions in section 6). Prefer templated text such as *"Flank: +2 Atk"* over a separate keyword per bonus.

### 1.5 Order and Cooldown: Approved, to implement
Gwent's **Order** is an ability a unit can use once it is on the Board, and **Cooldown** means it can be used again after N rounds.

**Decision:** both will be added. Proposed rules for The Dragon Tower:
- **Order (cost): effect.** An activated ability on a unit, used through the same `abil` command as Transform. It may cost mana or be free. A unit can use each Order **once per round**. Using an Order does *not* use up the unit's Mobilise.
- **Cooldown N.** After an Order is used, it can't be used again for N rounds. The unit shows a small countdown badge (for example, ⟳2), which ticks down at the start of each round. An Order without a cooldown is limited only by the once-per-round rule.
- **Charge interaction.** Units can't use an Order in the round they enter unless they have Charge, the same rule as attacking. This keeps "play and immediately activate" from becoming too strong.
- **Queue.** Orders follow the new fast path: they resolve immediately unless something is already resolving, in which case they go into the Queue like any ability.
- **Enemies.** Enemy units can have Orders as intents ("Order: …"), so the shared wording teaches both sides.

Example cards:
- **Royal Bannerman (D)**, 2-mana 1/3: *Order (Cooldown 2): a friendly unit in an adjacent lane gets Shielded 2.*
- **Spire Lecturer (A)**, 3-mana 2/3: *Order (1): the next spell you cast this round costs 2 less.*
- **Burrow Scout (I)**, 1-mana 1/1: *Order: move this to an adjacent empty space.* (once per round, no cooldown)
- **Oracle of the Fen (L)**, 3-mana 1/4: *Order (Cooldown 3): cancel the revealed enemy intent with the lowest threat cost.*
- **Gravecaller (W)**, 4-mana 2/4: *Order (2, Cooldown 1): raise a Risen 1/1 Husk into an adjacent empty space.*

### 1.6 Leader-specific Gwent ideas that suit your factions
- **Northern Realms / Royal Inspiration → Drakengarde:** the leader **boosts** a unit, and "boosted" units have their own payoffs. Your Purity and Guard themes could use an "Inspired" status that other Drakengarde cards check.
- **Nilfgaard / Imperial Formation → Lómen:** Nilfgaard **Locks** and **Reveals**. Lómen already cancels intents, so add **Lock**: a unit or intent loses its text this round. It is a cleaner and more controllable way to say "cancel".
- **Skellige / Blood Scent and Patricidal Fury → West Reaches:** discarding and damaging *your own* units for value. Use **Bloodied**: a bonus while the unit is damaged. It goes well with Wither and with your death-as-a-resource theme.
- **Scoia'tael / Deadeye Ambush → Idavale or Lómen:** **Ambush** units are played face down and flip when something triggers them. This suits your face-down Lómen traps and could be a keyword: *Ambush: enters hidden; it is revealed the first time an enemy attacks into its lane.*
- **Monsters / Arachas Venom and Overwhelming Hunger → West Reaches:** **Consume**: destroy one of your own units to give another its power. *Devour (a friendly unit): gets its Atk and Def.* This is a sacrifice outlet for Undying and Husks.
- **Syndicate / Coins → Archaviosa:** a **side resource** earned and spent alongside mana. Archaviosa could earn **Insight** by casting spells and spend it on units (*Spend 2 Insight: ...*). That shows "chains spells to power units" without using the Queue.

---

## 2. Slay the Spire: run structure and card design

### 2.1 Intents: Approved with changes
Spire's best-known idea, enemies showing their next action, is already the heart of your game. Further twists from Spire:
- **Intent changes when you act:** some Spire enemies switch intent if you block, or when their HP drops past a threshold. **Decision:** approved, but **every change must be stated clearly on the enemy card**, so the player can always see what will trigger it and what it changes to. Example: *Enrage: when damaged, its next intent becomes "Attack the lane opposite for 4".* No hidden switching.
- **Unknown intents ("?"):** an intent is hidden until it resolves. **Decision:** **bosses only**. That keeps the normal enemies fully readable, and makes boss fights feel different. Lómen's oracles become the counter: *reveal a hidden intent*. Only bosses have hidden intents, so this is a narrow but satisfying counter.

### 2.2 Card upgrades: Not for now. Use single-run modifiers from events
Spire's rest sites let you upgrade a card to a `+` version. **Decision:** there will be **no upgraded versions of cards**. Instead, **events** can apply **single-run modifiers** to individual cards in your deck. A modifier lasts until the run ends and is never saved to the collection. Examples:
- *Blessed by the Spire:* this card costs 1 less this run.
- *Battle-scarred:* this unit has +1 Atk and Wither this run.
- *Etched Rune:* this spell also gives Shielded 1 to a friendly unit.
- *Cursed Edge:* +2 Atk, but your life loses 1 when you play it (a West Reaches style trade).

Modifiers should show on the card as a small tag (the card faces already support a tag line). Events can offer them as choices, sometimes with a cost: "lose 3 party life to give a card *Blessed*".

### 2.3 Relics: Approved
Relics are permanent passives you collect during a run. You could reuse the ruler passive system: **Relics are mini-passives**, such as *Signet of the Spire: your first spell each battle costs 0* or *Mouse-Skull Charm: Undying units return as 1/2*.

**Decision:** relics are offered at two points:
- **At the start of a run:** choose 1 of 3 starting relics. This works alongside choosing a ruler: the ruler sets the deck's identity and the relic adds a twist.
- **At events:** as a reward, or as a trade (for example, "take the *Lich's Phylactery* and lose 5 party life").

Relics last for the run only. They are never added to the collection, so they follow the same rule as section 1.2.

### 2.4 Status and curse cards ★★
Spire enemies shuffle **Wounds, Burns and Dazed** into your deck. Your enemies could do the same: *Shackle: when drawn, costs 1 to discard; unplayable.* The West Reaches could deliberately use curses ("Forbidden" cards with a drawback) for power.

### 2.5 Exhaust, Retain and Innate: Not for now
Not needed at this time. Ethereal already covers Exhaust.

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
This is the same idea as Gwent leader abilities, but **repeatable for mana**: *2 mana, once per round: …*. Per the decision in section 1.1, this is covered by the signature spell: a ruler with several copies of a mana-costing signature that you can "play only once per round" works like a Hero Power without a separate button.

### 3.7 Dormant and Forge ★
- **Dormant:** a unit wakes after N rounds. It fits Lómen's forest.
- **Forge:** spend mana while the card is in hand to improve it for this battle. It is compatible with the "no upgraded versions" decision in section 2.2 because it lasts for one battle only.

---

## 4. Mythgard: lanes, enchanting, colours and paths

Mythgard is the closest match to your board. It has **lanes**, **lane enchantments**, and units that move between lanes.

### 4.1 Lane enchantments ★★★ (already yours)
Mythgard's lane enchantments are basically your space enchants. Mythgard also has **enchanting units** (an enchantment that attaches to a unit and moves with it), as opposed to enchanting *lanes*. Adding unit enchants as well as lane enchants gives more variety.

### 4.2 Gem resources: colours and burning ★★★
In Mythgard you **burn** cards to generate mana or gems of a colour. You already have `E.burn`. Your **schools of magic** (Sanctioned, Folk, Forbidden) could become a colour layer: *requires Forbidden* means you must have burned a Forbidden card. That gives burning a real decision about *which* card to burn.

### 4.3 Paths and Powers ★★★
Before a Mythgard game you choose a **Path** (a passive rule, like a mini relic) and a **Power** (a repeatable active ability). That works like your ruler plus a signature spell, and it overlaps with the starting relic choice in section 2.3. One of the two systems is probably enough. A strong option for your **main-menu deckbuilder**: choose a *ruler* and also a **Path**, such as:
- *Path of the Vigil:* +3 party life per battle.
- *Path of the Hoard:* +1 card choice after each elite (run deck only; nothing added to the collection, per section 1.2).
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

**Approved, to build:**

| Order | Mechanic | Source | Notes |
|---|---|---|---|
| 1 | Order + Cooldown | Gwent | Approved; rules in section 1.5 |
| 2 | Relics (start of run, events) | Slay the Spire | Approved; run-only, section 2.3 |
| 3 | Positional effects (Flank, Vanguard, Bonded, Alone, Opposed) | Gwent | Approved; no rows, section 1.4 |
| 4 | Single-run card modifiers from events | Spire, adapted | Replaces upgrades, section 2.2 |
| 5 | Ruler deckbuilding rules and packages | Gwent leaders | Run-only economy, section 1.2 |
| 6 | Signature spells with copies / once per round | Gwent leaders, adapted | Replaces ruler actives, section 1.1 |
| 7 | Visible intent changes; hidden intents for bosses | Slay the Spire | Section 2.1 |

**Still open, in suggested priority:**

| Priority | Mechanic | Source | Why it fits |
|---|---|---|---|
| 1 | Discover | Hearthstone | Fits the packs and choice UI; makes decks flexible |
| 2 | Last Words / Slay / Combo | HS / Mythgard | Fills the trigger vocabulary: death, kill, chaining |
| 3 | Push/Pull enemy units | Mythgard / Gwent | Makes lanes a tactical puzzle; a Lómen identity |
| 4 | Branching map | Slay the Spire | Risk vs safety; a natural place to offer relics |
| 5 | Flashback / Adventure | MTGA | Graveyard value for the West Reaches; a two-for-one for Idavale |
| 6 | Sagas / Edicts | MTGA / Spire Powers | Story-rich enchants with a timer |
| 7 | Paths (choose at deckbuild) | Mythgard | Overlaps with starting relics; choose one system |

### Fitting each faction

- **Drakengarde:**
  - Inspired/boost synergy (Gwent NR).
  - Slay on Dragons (Mythgard).
  - Edicts as Sanctioned decrees (Spire Powers).
  - Orders on Royal Guard units (e.g. *Royal Bannerman*).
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
- **The Queue.** Orders and signature spells should go through the Queue only when something is already resolving, which matches the new fast path. Otherwise active abilities will feel slow.
- **Co-op.** Signature spells, relics and run modifiers should state clearly whether they affect "you" or "the party". Monarch-style shared tokens are a good way to make co-op feel connected.
- **Readability.** Mythgard and MTGA sometimes overload cards with text. Your card faces fit about 2–3 lines, so mechanics like Modal or Sagas need a compact template. The same goes for enemy intent changes (section 2.1): they must fit on the card.
