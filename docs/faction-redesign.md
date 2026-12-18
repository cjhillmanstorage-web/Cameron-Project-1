# The Dragon Tower: faction redesign

This proposal reimagines all five factions, their 15 rulers and their card pools. It is built around the "Fitting each faction" section of the mechanics research and follows the decisions recorded there. It is a design document for review: nothing here is in the game yet.

**Scope.** Each faction has:
- 3 rulers, each with a passive, a deck rule and a signature spell.
- 11 rares.
- 50 uncommons.
- 20 commons.

That makes 405 cards in total.

**What changed from the current set:**
- **Card names.** Many cards keep their name and role, sometimes with new text. Many more are new.
- **Rulers.**
  - Each keeps their identity and passive theme.
  - Each gains a **deck rule**, which works only within a run (section 1.2 of the research).
  - Each has a signature spell. Where a ruler has more than one "charge", it comes as **several copies** with a "play only once per round" clause (section 1.1).
- **Faction identity.** Each faction is given 4–6 mechanics from the research, alongside the keywords it already has.

## Shared rules

These rules appear in more than one faction or need engine support. Existing keywords (Guard, Lurk, Sneak, Nimble, Overrun, Retaliate, Charge, Immobile, Swift, Teleport, Ethereal, Escalate, Grow, Wither, Underdog, Undying, Transform, Purity, Company, Risen, Mobile N) keep their current meaning.

**Activated abilities**
- **Order (cost): effect.** An ability a unit on the Board can use once per round, through the same command as Transform. "Order:" with no cost is free.
  - Using an Order doesn't use up the unit's Mobilise.
  - A unit can't use an Order in the round it enters unless it has Charge.
- **Cooldown N.** After the Order is used, it can't be used again for N rounds. The unit shows a countdown badge.

**Position (templated text, not keywords).** Each gives its bonus only while the condition holds.
- **Flank:** while this is in a shared lane.
- **Vanguard:** while no friendly unit is to its left.
- **Alone:** while neither lane beside it has a friendly unit.
- **Opposed:** while an enemy unit is directly opposite.
- **Bonded:** while a friendly unit that shares its tribe is beside it.

**Triggers**
- **Slay:** whenever this destroys a unit with an attack.
- **Last Words:** when this is destroyed. A unit with Undying makes its Husk *after* its Last Words.
- **Combo:** applies if you've already played another card this round.
- **Bloodied:** applies while this unit is damaged.

**Resources and costs**
- **Spell Power N.** Your spells that deal damage deal N more.
- **Overload N.** At the start of next round, you have N less mana.
- **Insight** (Archaviosa):
  - A counter shown by your mana, from 0 to 10. It starts each battle at 0 and is kept between rounds.
  - Cards with **Study** gain you 1 Insight whenever you cast a spell.
  - Text "Spend N Insight: …" uses it.

**Cards and the Graveyard**
- **Discover (pool).** Choose 1 of 3 random cards from the pool and add it to your hand. Discovered cards are Ethereal and last only for this battle.
- **Adventure (cost): spell text.**
  - You can cast the card as its Adventure spell. It then goes on an Adventure: it sits by your piles, and you can play it as its unit later this battle.
  - When the unit is played, its Adventure is "completed": some cards reward that.
- **Flashback (cost).** You can cast this spell from your Graveyard for its Flashback cost. It's then removed from the battle.
- **Curse.** A Curse card is added to a deck by an effect, and only for this battle:
  - **Rot:** unplayable. When drawn, a friendly unit takes 1 damage.
  - **Blood Debt:** costs 1 to discard; otherwise, at the end of the round, your life loses 2.
  - **Gnawing Hunger:** unplayable; your hand size is 1 smaller.
  - Cards that **Cleanse** remove Curses from your hand.

**Statuses**
- **Inspire / Inspired** (Drakengarde):
  - To Inspire a unit is to give it +1/+1 for the battle; it becomes **Inspired**.
  - Inspiring an Inspired unit adds another +1/+1.
  - Cards can check "Inspired units".
- **Lock** (Lómen):
  - A Locked unit loses its abilities and keywords until the end of next round.
  - A Locked intent doesn't resolve this round; it's revealed again next round.

**Lómen's board and intent tools**
- **Reveal:**
  - Turn a hidden boss intent face up.
  - If there's no hidden intent, look at the top card of a foe's deck.
- **Shift (an enemy unit).** Move it 1 lane to the left or right, into an empty space; you choose which.
- **Ambush:**
  - You play the unit face down into an empty space, paying its cost.
  - Face down, it can't be targeted or attacked, and it doesn't block.
  - It flips face up when an enemy unit enters the space opposite it or attacks into its lane. Then its Ambush text resolves.
- **Day / Night:**
  - Each battle starts in Day.
  - At the end of a round in which you cast no spells, it becomes Night.
  - At the end of a round in which you cast 2 or more spells, it becomes Day.
  - Cards with **Day:** or **Night:** text apply only at that time. *Dayform / Nightform* units flip between two faces.

**Other**
- **Edict.**
  - A Sanctioned enchant that sits in the Edict slots beside your ruler for the whole battle.
  - You can have 2 Edicts; playing a third replaces your oldest.
- **The Monarch** (Idavale, co-op):
  - One player at a time can be the Monarch.
  - At the start of each round, the Monarch draws an extra card.
  - When an enemy attack damages the party's life from the Monarch's lanes, the Monarch passes to another player. In single-player, it's simply lost.
- **Devour.** "On play: you may destroy a friendly unit beside this. If you do, this gets its Atk and Def." Devouring a unit with Last Words or Undying triggers them.

## Keyword budget

The redesign adds only these as new **keywords**: **Slay, Last Words, Combo, Bloodied, Ambush, Lock, Study, Spell Power, Overload, Flashback**, and the **Edict** card type.

Everything else uses templated text that explains itself on the card. That covers Order, Cooldown, the positional words, Inspire, Discover, Adventure, Shift, Reveal, Day/Night, Devour, the Monarch and Curses.

## Reading the tables

**Card types**
- Units list Atk/Def.
- Spells and enchants list their school (Sanctioned, Folk or Forbidden) in place of a tribe.
- Edicts are always Sanctioned.

**Rarity copy limits** stay at 3 for commons, 2 for uncommons and 1 for rares, except where a ruler's deck rule says otherwise.


---

## Drakengarde

The Crown's Royal Guard and the dragon-blooded houses of Pyrulia. Knights hold the line with Guard and issue Orders; heralds Inspire their comrades; the Crown rules through Edicts; and the dragon-blooded Transform into Dragons that grow stronger with every kill (Slay).

**Mechanics:** Guard · Orders on Royal Guard units · Inspire / Inspired · Edicts (Sanctioned decrees) · Transform into Dragons · Slay · Purity

**Card count:** 11 rares, 50 uncommons, 20 commons (81 cards, 52 units), plus 3 rulers and 3 signature spells.

### Rulers

#### Lord Minsabre, *Commander of the Royal Guard*

- **Passive:** Your units with Guard get +1 Atk. The first Order you use each round costs 1 less.
- **Deck rule:** Your deck may contain 4 copies of each common Soldier and Knight.
- **Signature spell: Rescue Mission** (3 mana, Sanctioned; 1 copy): Summon a 1/3 Royal Guard with Guard into each empty space beside a friendly unit. That unit gets Shielded 2.

#### King Luthric II, *the Gentle, remembered*

- **Passive:** At the end of each round, remove 2 damage from each friendly unit. Purity: your Edicts cost 1 less.
- **Deck rule:** Your deck can't contain Forbidden cards. It may include up to 4 Folk spells from Idavale.
- **Signature spell: The Gentle King's Peace** (0 mana, Sanctioned; 2 copies · play only once per round): Cancel an enemy intent with threat cost 2 or less. Purity: your life gains 2.

#### Sir Aldric Pyrulia, *the Ember Lord*

- **Passive:** Transform costs 1 less. Your Dragons have "Slay: gets +1/+1."
- **Deck rule:** Your deck is 25 cards and must contain at least 8 Drakmetamorphs.
- **Signature spell: Wings of the Dragonlord** (1 mana, Sanctioned; 2 copies · play only once per round): A friendly Drakmetamorph Transforms. If it's already a Dragon, it gets +1 Atk and Charge this round instead.

### Rares (11)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 2 | **Dragon Tower Pilgrim** | Unit · Priest | 1/3 | Purity: whenever you play an Edict, draw a card. |
| 3 | **Lady Ambrel, Voice of Dromok** | Unit · Priest | 2/4 | Whenever an Inspired friendly unit is destroyed, Inspire each friendly unit beside where it stood twice. |
| 4 | **Knight-Commander Varen** | Unit · Knight | 3/4 | Charge. Order (Cooldown 1): Inspire each friendly Knight. |
| 5 | **Pyrulia Matriarch** | Unit · Drakmetamorph | 4/6 | Your Transforms cost 1 less. Transform (4): becomes an 8/8 Elder Flame Dragon with Overrun and "Slay: another friendly Drakmetamorph Transforms for free." |
| 5 | **Royal Guard Phalanx** | Unit · Knight | 4/7 | Guard. Friendly units with Guard beside this have Retaliate. Order (Cooldown 2): summon a 1/3 Royal Guard into an empty space beside this. |
| 5 | **Wyrmguard Champion** | Unit · Drakmetamorph Knight | 4/5 | Guard. Transform (3): becomes a 7/7 Wyrmguard Dragon with Guard and "Slay: friendly units get Shielded 2." |
| 7 | **Scion of Dromok** | Unit · Dragon | 6/6 | Overrun, Nimble. Slay: can Mobilise again this round (once per round). |
| 3 | **The Last Charge** | Spell · Sanctioned |  | Friendly units get +2 Atk and Charge this round. Inspired units also get Nimble. |
| 4 | **Dragonlord's Mandate** | Spell · Sanctioned |  | Each friendly Drakmetamorph Transforms for free. They get Charge this round. |
| 3 | **Edict of the Crown Treasury** | Edict · Sanctioned |  | Edict. At the start of each round, if you control 3 or more Inspired units, you have 1 more mana this round and draw a card. |
| 4 | **The Great Charter** | Edict · Sanctioned |  | Edict. You can have 3 Edicts instead of 2. Whenever you play an Edict, Inspire each friendly unit. |

### Uncommons (50)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Courier of the Capital** | Unit · Soldier | 1/1 | Swift. On play: draw a card. |
| 1 | **Pyrulia Whelp-Keeper** | Unit · Priest | 1/2 | On play: the next Transform you use this round costs 2 less. |
| 2 | **Coronation Guard** | Unit · Knight | 2/3 | Guard. Purity: this gets +1/+1. |
| 2 | **Drakmetamorph Initiate** | Unit · Drakmetamorph | 2/3 | Transform (2): becomes a 3/4 Smoulder Drake (Dragon) with Retaliate. |
| 2 | **Herald of the Crown** | Unit · Soldier | 1/2 | Whenever you play an Edict, Inspire this and a unit beside it. |
| 2 | **Oathsworn Shieldbearer** | Unit · Soldier | 1/4 | Guard. Whenever a friendly unit becomes Inspired, this gets Shielded 1. |
| 2 | **Royal Bannerman** | Unit · Soldier | 1/3 | Order (Cooldown 2): a friendly unit beside this gets Shielded 2. |
| 2 | **Squire of the Lance** | Unit · Soldier | 2/2 | Flank: +2 Atk. |
| 2 | **Temple Acolyte** | Unit · Priest | 1/3 | Purity: at the end of each round, your life gains 1. |
| 2 | **Young Firebrand** | Unit · Drakmetamorph | 2/1 | Charge. Transform (2): becomes a 3/3 Firebrand Drake (Dragon) with Charge. |
| 3 | **Captain of the Gate** | Unit · Knight | 2/5 | Guard. Order: a friendly unit with Guard gets Empowered 2. |
| 3 | **Crown Halberdier** | Unit · Soldier | 3/3 | Opposed: Retaliate. |
| 3 | **Crownsguard Herald** | Unit · Soldier | 2/3 | Order (1, Cooldown 1): Inspire a friendly unit. |
| 3 | **Ember Sentry** | Unit · Drakmetamorph | 1/4 | Guard. Transform (3): becomes a 4/5 Ember Warden (Dragon) with Guard and Retaliate. |
| 3 | **Emberscale Hunter** | Unit · Dragon | 3/3 | Slay: gets +1/+1 and can Mobilise again this round. |
| 3 | **Field Surgeon of Dromok** | Unit · Priest | 1/4 | Order (Cooldown 1): remove 3 damage from a friendly unit. |
| 3 | **Inspiring Marshal** | Unit · Knight | 2/3 | On play: Inspire each friendly unit beside this. |
| 3 | **Pyrulia Duelist** | Unit · Drakmetamorph | 3/2 | Nimble. Transform (3): becomes a 5/4 Duelist Drake (Dragon) with Nimble, Swift and "Slay: Inspire this." |
| 3 | **Royal Guard Veteran** | Unit · Knight | 3/4 | Guard, Retaliate. |
| 3 | **Scale-Sworn Templar** | Unit · Drakmetamorph Knight | 2/4 | Guard. Purity: Transform (2): becomes a 4/6 Templar Drake (Dragon) with Guard and Retaliate. |
| 3 | **Tower Watch Captain** | Unit · Knight | 2/4 | Guard. Friendly units with Guard beside this get +1 Atk. |
| 3 | **Wyvern Rider** | Unit · Knight | 3/2 | Mobile 2. Slay: draw a card. |
| 4 | **Banner Knight of Pyrulia** | Unit · Knight | 3/4 | Inspired friendly units beside this have Retaliate. |
| 4 | **Dragon Knight** | Unit · Drakmetamorph Knight | 3/5 | Guard. Transform (3): becomes a 6/6 Crimson Dragon with Overrun and "Slay: Inspire each friendly unit beside this." |
| 4 | **Knight of the Long Watch** | Unit · Knight | 3/5 | Guard. Order (Cooldown 2): swap places with a friendly unit beside this. Both get Shielded 1. |
| 4 | **Lancer Captain** | Unit · Knight | 4/3 | Charge. Flank: Nimble. |
| 4 | **Siege Ballista** | Unit · Siege | 3/4 | Immobile. Order (Cooldown 1): deal 2 damage to the enemy unit opposite this or opposite a lane beside it. |
| 5 | **Ashwing Drake** | Unit · Dragon | 4/4 | Mobile 2. Slay: deal 2 damage to the enemy's life. |
| 5 | **Paladin of Dromok** | Unit · Knight | 4/5 | Guard. On play: Purity: Inspire each other friendly Knight. |
| 5 | **Royal Guard Sentinel** | Unit · Knight | 3/7 | Guard. Order (Cooldown 2): friendly units with Guard get Shielded 2. |
| 6 | **Elder Wyrm of the Tower** | Unit · Dragon | 5/6 | Overrun. Slay: Inspire each friendly unit. |
| 1 | **Awaken the Blood** | Spell · Sanctioned |  | The next Transform you use this round costs 2 less. Draw a card. |
| 1 | **Hold the Line** | Spell · Sanctioned |  | Friendly units with Guard get Shielded 2 and Retaliate this round. |
| 1 | **Rallying Horn** | Spell · Sanctioned |  | Inspire your leftmost and rightmost units. |
| 1 | **Steady the Shields** | Spell · Sanctioned |  | A friendly unit gets Shielded 2. Its Order is ready again (its cooldown ends). |
| 2 | **Call to Muster** | Spell · Sanctioned |  | Summon a 1/3 Royal Guard into each of your empty shared lanes. |
| 2 | **Dragon's Due** | Spell · Sanctioned |  | A friendly Dragon gets +2/+2. If it destroys a unit this round, draw a card. |
| 2 | **Knighting Ceremony** | Spell · Sanctioned |  | Inspire a friendly unit twice. It gains Guard. |
| 2 | **Royal Decree** | Spell · Sanctioned |  | Cancel an enemy intent with threat cost 2 or less. Purity: Inspire a friendly unit. |
| 2 | **Scales of the Dragonlord** | Spell · Sanctioned |  | A friendly Drakmetamorph Transforms for free. |
| 3 | **Charge of the Crown** | Spell · Sanctioned |  | Inspired friendly units get Empowered 2 and Charge this round. |
| 3 | **Wyrmfire Breath** | Spell · Sanctioned |  | Deal 3 damage to an enemy unit and 1 damage to each enemy unit beside it. If you control a Dragon, deal 2 to those instead. |
| 2 | **Crystal Battlements** | Enchant · Sanctioned |  | Enchant a friendly space: the unit here has Guard and +0/+2. |
| 2 | **Dragon's Roost** | Enchant · Sanctioned |  | Enchant one of your shared lanes: a Dragon here has +2 Atk. |
| 2 | **Edict of Sanctuary** | Edict · Sanctioned |  | Edict. Purity: at the end of each round, remove 1 damage from each friendly unit and your life gains 1. |
| 2 | **Edict of the Dragonlord** | Edict · Sanctioned |  | Edict. Your Transforms cost 1 less. |
| 3 | **Edict of Readiness** | Edict · Sanctioned |  | Edict. Your Orders' cooldowns are 1 shorter (minimum 1). |
| 3 | **Edict of the Crown** | Edict · Sanctioned |  | Edict. Your units with Guard get +1/+1. |
| 3 | **Edict of Valour** | Edict · Sanctioned |  | Edict. Whenever a friendly unit becomes Inspired, it also gets Shielded 1. |
| 4 | **Edict of the Hunt** | Edict · Sanctioned |  | Edict. Whenever a friendly Dragon destroys a unit, deal 1 damage to each enemy unit beside where it stood. |

### Commons (20)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Royal Herald** | Unit · Soldier | 1/1 | On play: Inspire a friendly unit. |
| 1 | **Royal Recruit** | Unit · Soldier | 1/3 | Guard. |
| 1 | **Smoulderscale Page** | Unit · Drakmetamorph | 1/2 | Transform (2): becomes a 2/3 Smoulder Whelp (Dragon) with Swift. |
| 2 | **Ash-Scale Hatchling** | Unit · Dragon | 2/1 | Slay: gets +1/+1. |
| 2 | **Castle Gatehouse** | Unit · Fortification | 0/6 | Guard, Immobile, Can't attack. Flank: +0/+2. |
| 2 | **Chaplain of Dromok** | Unit · Priest | 1/3 | At the end of each round, remove 1 damage from each friendly unit beside this. |
| 2 | **Crossbow Marksman** | Unit · Soldier | 2/2 | On play: deal 1 damage to the enemy unit with the lowest remaining Def in your lanes. |
| 2 | **Ember-Blooded Squire** | Unit · Drakmetamorph | 2/2 | Transform (3): becomes a 4/4 Ember Drake (Dragon) with Overrun. |
| 2 | **Gate Warden** | Unit · Soldier | 1/4 | Guard. Order (Cooldown 2): this gets Shielded 2. |
| 2 | **Pike Sergeant** | Unit · Soldier | 2/3 | Retaliate. |
| 3 | **Cavalry Lancer** | Unit · Knight | 3/3 | Charge. While Inspired, also Nimble. |
| 3 | **Drillmaster** | Unit · Knight | 2/4 | Order (1): Inspire a friendly Soldier. |
| 3 | **Royal Escort** | Unit · Knight | 2/4 | Guard. Opposed: +1 Atk. |
| 3 | **Shieldwall Knight** | Unit · Knight | 2/5 | Guard. Friendly units beside this get +0/+1. |
| 1 | **Decree of Valour** | Spell · Sanctioned |  | Inspire a friendly unit. Purity: Inspire it again. |
| 1 | **Shield Drill** | Spell · Sanctioned |  | A friendly unit with Guard gets Shielded 3. |
| 2 | **Dragonfire Volley** | Spell · Sanctioned |  | Deal 2 damage to an enemy unit. If you control a Dragon, deal 3 instead. |
| 2 | **Rally the Guard** | Spell · Sanctioned |  | Summon a 1/3 Royal Guard with Guard into an empty space in your lanes. |
| 1 | **Banner of House Pyrulia** | Enchant · Sanctioned |  | Enchant a friendly space: the unit here has +1 Atk. A Drakmetamorph here Transforms for 1 less. |
| 2 | **Edict of Muster** | Edict · Sanctioned |  | Edict. At the start of each round, Inspire your leftmost unit. |

### Tokens and transformed forms

| Name | Tribe | Stats | Text |
|---|---|---|---|
| Royal Guard | Soldier | 1/3 | Guard. |
| Smoulder Whelp, Smoulder Drake, Firebrand Drake, Ember Drake, Ember Warden, Duelist Drake, Templar Drake, Crimson Dragon, Wyrmguard Dragon, Elder Flame Dragon | Dragon | — | Transformed forms; stats on the base card. |


---

## Archaviosa

The Barbitos mages of the Spires and their Chitterfolk magic knights. Barbitos mages chain spells for Combo bonuses, build Spell Power, and store Insight through Study to spend on big turns. Discover pulls from the Barbitos' Sanctioned canon. Chitterfolk hit hard but Wither unless their barriers (Shielded) hold.

**Mechanics:** Combo · Spell Power · Insight (Study) · Discover Sanctioned spells · Chitterfolk with Wither and barriers

**Card count:** 11 rares, 50 uncommons, 20 commons (81 cards, 43 units), plus 3 rulers and 3 signature spells.

### Rulers

#### Duchess Aridella Pyrulia, *Leader of the Barbitos*

- **Passive:** The first spell you cast each round costs 1 less. Once you've cast 2 spells in a round, you have Spell Power 1 for the rest of it.
- **Deck rule:** Your deck must contain at least 15 spells. It may include up to 4 Sanctioned spells from Drakengarde.
- **Signature spell: Pyrulia Sorcery** (2 mana, Sanctioned; 2 copies · play only once per round): Deal 2 damage to an enemy unit and draw a card. Combo: deal 3 instead.

#### Master Ktessa, *Chitterfolk sage of the Spires*

- **Passive:** Your Chitterfolk get +1/+1. Whenever you cast a spell, your Chitterfolk get Shielded 1.
- **Deck rule:** Your deck may contain 3 copies of each uncommon Chitterfolk.
- **Signature spell: Arcane Barrier** (1 mana, Sanctioned; 3 copies · play only once per round): A friendly unit gets Shielded 2. If it's Chitterfolk, it also gets Empowered 1.

#### Magister Corwin Hale, *Barbitos Invigilator*

- **Passive:** Whenever you cast your first spell each round, summon a 1/1 Apprentice with Study into the leftmost empty space in your lanes (←).
- **Deck rule:** Confiscated texts: your deck may include up to 3 Folk or Forbidden spells from any faction.
- **Signature spell: Invigilation** (1 mana, Sanctioned; 2 copies · play only once per round): Discover a Sanctioned spell. It costs 1 less this round.

### Rares (11)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 2 | **Prodigy of the Spires** | Unit · Barbitos | 1/2 | Study, Spell Power 1. Order (spend 4 Insight): the next spell you cast this round is cast twice. |
| 3 | **Archmage of the Lens** | Unit · Barbitos | 2/4 | Spell Power 2. Your spells that deal damage cost 1 more. |
| 4 | **Headmistress Ilvane** | Unit · Barbitos | 3/4 | Study. When you Discover, you choose from 4 cards instead of 3, and gain 1 Insight. |
| 5 | **Chitterfolk Magic Paladin** | Unit · Chitterfolk | 6/6 | Wither. Whenever you cast a spell, this gets Shielded 2. Combo: on play, friendly Chitterfolk lose Wither for this battle. |
| 8 | **Spellbound Colossus** | Unit · Construct | 6/8 | Costs 1 less for each spell you've cast this battle (up to 6 less). |
| 1 | **Arcane Recall** | Spell · Sanctioned |  | Return up to 2 spells from your Graveyard to your hand. |
| 3 | **Dromok's Lens** | Spell · Sanctioned |  | Spend all your Insight. Discover a Sanctioned spell for every 2 Insight spent. They cost 1 less this round. |
| 3 | **The Spires' Barrier** | Spell · Sanctioned |  | Friendly units get Shielded 3. Gain 2 Insight. |
| 5 | **Archmage's Storm** | Spell · Sanctioned |  | Deal 3 damage to each enemy unit in your lanes. Combo: deal 4 instead. |
| 2 | **Lectern of the Spires** | Enchant · Sanctioned |  | Enchant a friendly space: the unit here has Study. At the start of each round, if you have 6 or more Insight, draw a card. |
| 4 | **Edict of the Grand Library** | Edict · Sanctioned |  | Edict. At the start of each round, Discover a Sanctioned spell. It costs 1 less this round. |

### Uncommons (50)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Errand Familiar** | Unit · Construct | 1/1 | Swift. On play: gain 1 Insight. |
| 1 | **Prodigy Pupil** | Unit · Barbitos | 1/2 | Study. Combo: on play, draw a card. |
| 2 | **Apprentice Tutor** | Unit · Barbitos | 1/3 | Your Apprentices get +1/+1. |
| 2 | **Archive Clerk** | Unit · Barbitos | 1/3 | On play: Discover a Sanctioned spell that costs 2 or less. |
| 2 | **Chitterfolk Duelist** | Unit · Chitterfolk | 3/2 | Wither, Nimble. Combo: on play, this gets Shielded 2. |
| 2 | **Glyphwright** | Unit · Chitterfolk | 1/3 | Study. Your enchants cost 1 less. |
| 2 | **Runescribe** | Unit · Chitterfolk | 2/3 | Study, Wither. |
| 2 | **Sparkcaller** | Unit · Barbitos | 2/2 | Order (Cooldown 1): deal 1 damage to the enemy unit opposite this. Spell Power adds to it. |
| 3 | **Archaviosan Sorcerer** | Unit · Barbitos | 2/3 | Study. Spell Power 1. |
| 3 | **Barrier Knight** | Unit · Chitterfolk | 2/5 | Guard, Wither. While Shielded, this has +2 Atk. |
| 3 | **Crystal Familiar** | Unit · Construct | 2/2 | Lurk. Whenever you cast a spell, this gets +1 Atk this round. |
| 3 | **Insight Seeker** | Unit · Barbitos | 1/4 | Study. Order (spend 3 Insight): draw 2 cards. |
| 3 | **Invigilator Captain** | Unit · Barbitos | 3/3 | Combo: on play, cancel an enemy intent with threat cost 1. |
| 3 | **Lecturer of the Spires** | Unit · Barbitos | 2/3 | Order (1): the next spell you cast this round costs 2 less. |
| 3 | **Scholar of the Stacks** | Unit · Barbitos | 2/3 | Order (spend 1 Insight): look at the top 2 cards of your deck. Put one on the bottom. |
| 3 | **Spellblade Adept** | Unit · Chitterfolk | 3/3 | Wither. Whenever you cast a spell, this gets Empowered 1 and Shielded 1. |
| 3 | **Wandering Examiner** | Unit · Barbitos | 2/3 | Mobile 2. Combo: on play, Discover a Sanctioned spell. |
| 4 | **Archivist Golem** | Unit · Construct | 2/6 | Guard, Immobile. Order (spend 2 Insight): return a spell from your Graveyard to your hand. |
| 4 | **Chitterfolk Lancer-Mage** | Unit · Chitterfolk | 4/3 | Charge, Wither. Spell Power 1. |
| 4 | **Chitterfolk Spellguard** | Unit · Chitterfolk | 3/5 | Wither. Order (spend 2 Insight): friendly Chitterfolk get Shielded 2. |
| 4 | **Magic Knight Captain** | Unit · Chitterfolk | 5/5 | Wither. Whenever you cast a spell, friendly Chitterfolk beside this get Shielded 1. |
| 4 | **Mirror Adept** | Unit · Barbitos | 2/3 | On play: the next spell you cast this round is cast a second time (same targets where possible). |
| 4 | **Stormcaller** | Unit · Barbitos | 3/4 | Spell Power 2. |
| 5 | **Chitterfolk Champion** | Unit · Chitterfolk | 5/5 | Wither. Combo: on play, this gets Shielded 3 and Charge. |
| 5 | **Runeforged Sentinel** | Unit · Construct | 3/7 | Guard, Immobile. Whenever you cast a spell, deal 1 damage to the enemy unit opposite this. |
| 5 | **Spire Battlemage** | Unit · Barbitos | 4/5 | Spell Power 1. Combo: on play, deal 3 damage to the enemy unit with the lowest remaining Def in your lanes. |
| 6 | **Animated Library** | Unit · Construct | 4/8 | Immobile. At the start of each round, Discover a Sanctioned spell. |
| 0 | **Aether Siphon** | Spell · Sanctioned |  | Gain 1 Insight. Combo: also draw a card. |
| 1 | **Disrupting Glyph** | Spell · Sanctioned |  | An enemy unit gets Weakened 2. Combo: draw a card. |
| 1 | **Echo of the Lecture** | Spell · Sanctioned |  | Return the last other spell you cast this battle from your Graveyard to your hand. It costs 1 more. |
| 1 | **Focused Study** | Spell · Sanctioned |  | Gain 2 Insight. |
| 1 | **Spellblade** | Spell · Sanctioned |  | A friendly Chitterfolk gets +2 Atk this round and Shielded 1. |
| 2 | **Arc Barrier** | Spell · Sanctioned |  | Friendly Chitterfolk get Shielded 2 and Empowered 1. |
| 2 | **Echoing Lecture** | Spell · Sanctioned |  | Discover a Sanctioned spell. Combo: it costs 1 less. |
| 2 | **Invigilator's Writ** | Spell · Sanctioned |  | Cancel an enemy intent with threat cost 2 or less. Gain 1 Insight. |
| 2 | **Mana Surge** | Spell · Sanctioned |  | The next 2 spells you cast this round cost 1 less. |
| 2 | **Phantasmal Knight** | Spell · Sanctioned |  | Summon a 3/1 Phantasm with Charge and Ethereal into an empty space in your lanes. |
| 2 | **Rune of Warding** | Spell · Sanctioned |  | Friendly units get Shielded 1. Combo: Shielded 2 instead. |
| 2 | **Twin Bolts** | Spell · Sanctioned |  | Deal 1 damage to two enemy units. Combo: 2 damage each. |
| 3 | **Arcane Torrent** | Spell · Sanctioned |  | Deal 1 damage to each enemy unit in your lanes. Combo: deal 2 instead. |
| 3 | **Chain Lightning** | Spell · Sanctioned |  | Deal 3 damage to an enemy unit, then 2 to an enemy unit beside it, then 1 to the next unit along. |
| 3 | **Recite the Canon** | Spell · Sanctioned |  | Discover two Sanctioned spells. |
| 3 | **Thesis Defence** | Spell · Sanctioned |  | Draw 2 cards. You may spend 3 Insight to draw a third. |
| 4 | **Fireball of the Spires** | Spell · Sanctioned |  | Deal 5 damage to an enemy unit. You may spend Insight as you cast it: it costs 1 less for each 2 Insight spent (up to 3 less). |
| 2 | **Crystal Spire** | Enchant · Sanctioned |  | Enchant a friendly space: the unit here has Spell Power 1. |
| 2 | **Lecture Circle** | Enchant · Sanctioned |  | Enchant a friendly space: the unit here has Study. |
| 3 | **Barrier Lattice** | Enchant · Sanctioned |  | Enchant a friendly space: whenever you cast a spell, the unit here gets Shielded 1. |
| 2 | **Edict of Study** | Edict · Sanctioned |  | Edict. Whenever you cast your second spell each round, gain 1 Insight. |
| 3 | **Edict of the Spires** | Edict · Sanctioned |  | Edict. While you have 5 or more Insight, your spells cost 1 less. |
| 4 | **Edict of the Barbitos** | Edict · Sanctioned |  | Edict. You have Spell Power 1. |

### Commons (20)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Barbitos Apprentice** | Unit · Barbitos | 1/3 | Study. |
| 1 | **Spire Page** | Unit · Barbitos | 1/1 | On play: gain 1 Insight. Combo: draw a card. |
| 2 | **Barbitos Invigilator** | Unit · Barbitos | 2/2 | Combo: on play, deal 2 damage to the enemy unit opposite this. |
| 2 | **Chitterfolk Magic Knight** | Unit · Chitterfolk | 3/3 | Wither. Combo: on play, this gets Shielded 2. |
| 2 | **Chitterfolk Scribe** | Unit · Chitterfolk | 1/4 | Study. |
| 2 | **Chitterfolk Squire** | Unit · Chitterfolk | 2/3 | Wither. Order (spend 1 Insight): this gets Shielded 2. |
| 2 | **Mana Weaver** | Unit · Barbitos | 1/3 | Order (Cooldown 2): the next spell you cast this round costs 1 less. |
| 2 | **Spire Warden** | Unit · Barbitos | 1/4 | Guard. Whenever you cast a spell, this gets Shielded 1. |
| 3 | **Battle Mage** | Unit · Barbitos | 3/3 | Spell Power 1. |
| 3 | **Chitterfolk Lancer** | Unit · Chitterfolk | 4/4 | Wither. Whenever you cast a spell, this gets Empowered 1. |
| 3 | **Lecture Hall Golem** | Unit · Construct | 2/5 | Immobile. Whenever you cast a spell, this gets +1 Atk this round. |
| 0 | **Spark** | Spell · Sanctioned |  | Deal 1 damage to an enemy unit. Combo: deal 2 instead. |
| 1 | **Arcane Bolt** | Spell · Sanctioned |  | Deal 2 damage to an enemy unit. |
| 1 | **Evening Study** | Spell · Sanctioned |  | Draw a card. Gain 1 Insight. |
| 1 | **Prismatic Barrier** | Spell · Sanctioned |  | A friendly unit gets Shielded 2. Combo: Shielded 3 instead. |
| 2 | **Call the Apprentices** | Spell · Sanctioned |  | Summon two 1/1 Apprentices with Study into empty spaces in your lanes. |
| 2 | **Frost Lance** | Spell · Sanctioned |  | Deal 2 damage to an enemy unit and Stun it. |
| 2 | **Lesson in Force** | Spell · Sanctioned |  | A friendly unit gets Empowered 2. If it's Chitterfolk, draw a card. |
| 1 | **Ward Glyph** | Enchant · Sanctioned |  | Enchant a friendly space: the unit here gets Shielded 1 at the start of each round. |
| 2 | **Scorched Sigil** | Enchant · Sanctioned |  | Enchant an enemy space: whenever you cast a spell, deal 1 damage to the unit here. |

### Tokens and transformed forms

| Name | Tribe | Stats | Text |
|---|---|---|---|
| Apprentice | Barbitos | 1/1 | Study. |
| Phantasm | Spirit | 3/1 | Charge, Ethereal. |


---

## Idavale

Small, brave beastfolk of the Vale who go wide and fight side by side. Kin Bond with their own tribe, the leftmost unit leads as the Vanguard, and the smallest hit hardest (Underdog). Adventures double as a spell and a unit, and in co-op the party passes the Monarch's crown.

**Mechanics:** Bonded · Vanguard · Adventure · The Monarch (co-op) · Company · Underdog · going wide

**Card count:** 11 rares, 50 uncommons, 20 commons (81 cards, 50 units), plus 3 rulers and 3 signature spells.

### Rulers

#### Lady Bramble Thistledown, *Steward of the Vale*

- **Passive:** Your units with a friendly unit beside them get +1 Atk.
- **Deck rule:** Your deck may contain 4 copies of each common Mouse.
- **Signature spell: Longsword and Bow** (2 mana, Folk; 1 copy): Summon a 2/2 Mouse Knight with Guard and a 1/2 Mouse Archer with "Order: deal 1 damage to the enemy unit opposite this" into two empty spaces beside each other in your lanes.

#### Old Hob Barrowmere, *Badger Warden of the Hedgerows*

- **Passive:** Your leftmost unit has Guard. Whenever a friendly unit is destroyed, the friendly units beside where it stood get Shielded 2.
- **Deck rule:** The Hedgerow Accord: your deck may include up to 4 units with Guard from Drakengarde.
- **Signature spell: Hold the Hedgerow** (0 mana, Folk; 2 copies · play only once per round): Your leftmost unit gets Shielded 3. If it has Guard, it also gets Retaliate this round.

#### Wren Quickfeather, *Herald of the Vale*

- **Passive:** At the start of each round, if you control no units, summon a 1/1 Field Mouse into the leftmost empty space in your lanes (←). Whenever you complete an Adventure, draw a card.
- **Deck rule:** Your deck must contain at least 8 Adventure cards, and may contain 3 copies of each uncommon Adventure card.
- **Signature spell: Rally the Vale** (1 mana, Folk; 2 copies · play only once per round): You become the Monarch. If you already are, summon a 1/1 Hare into an empty space in your lanes.

### Rares (11)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 2 | **Hero of the Hedgerows** | Unit · Mouse | 2/2 | Underdog. Whenever this attacks a unit with higher Atk and survives, it gets +1/+1. |
| 3 | **Mother Hare** | Unit · Hare | 2/3 | At the end of each round, summon a 1/1 Hare into an empty space beside this. |
| 3 | **Standard-Bearer of the Vale** | Unit · Mouse | 1/3 | Friendly units beside this count as Bonded with each other, whatever their tribe. |
| 4 | **Sir Pip of the Quest** | Unit · Mouse | 3/3 | Adventure (2), The Grand Quest: friendly units get +1/+1. When this Adventure is completed, this enters with +2/+2 and Charge. |
| 4 | **Wise Old Owl** | Unit · Bird | 2/4 | On play: if you're the Monarch, draw 2 cards. Adventure (2), Riddle: look at the top 3 cards of your deck and put one in your hand. |
| 5 | **Great Stag of the Vale** | Unit · Stag | 4/5 | Vanguard: other friendly units get +1/+1. |
| 6 | **Grizzled Bear Champion** | Unit · Bear | 5/7 | Guard, Underdog. Bonded: Retaliate. |
| 3 | **Crown of the Vale** | Spell · Folk |  | You become the Monarch. For the rest of this battle, the Monarch draws 2 extra cards each round instead of 1. |
| 4 | **Feast of Edaghat** | Spell · Folk |  | Remove all damage from friendly units. They get +1/+1 this battle. Your life gains 3. |
| 5 | **The Vale's Last Light** | Spell · Folk |  | Summon a 1/1 Field Mouse into each empty space in your lanes. Then each friendly unit gets +1 Atk this round for each friendly unit beside it. |
| 2 | **The Old Oak Inn** | Enchant · Folk |  | Enchant a friendly space: whenever you complete an Adventure, draw a card and summon a 1/1 Field Mouse into an empty space beside this. |

### Uncommons (50)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Mouse Errand-Runner** | Unit · Mouse | 1/1 | Swift. Adventure (1), Fetch Water: your life gains 2. |
| 1 | **Thimble Knight** | Unit · Mouse | 1/2 | Underdog. Vanguard: Guard. |
| 2 | **Fox Trickster** | Unit · Fox | 2/2 | Sneak. Adventure (1), Misdirection: an enemy unit gets Weakened 2. |
| 2 | **Hawk Scout** | Unit · Bird | 2/1 | Mobile 3. On play: if you're the Monarch, draw a card. |
| 2 | **Hedgehog Sentry** | Unit · Hedgehog | 1/3 | Retaliate. Bonded: +1 Atk. |
| 2 | **Minstrel Mouse** | Unit · Mouse | 1/2 | Whenever you complete an Adventure, a friendly unit gets Shielded 1. |
| 2 | **Mouse Shieldbearer** | Unit · Mouse | 1/4 | Guard. Bonded: Retaliate. |
| 2 | **Rabbit Forager** | Unit · Rabbit | 1/3 | Adventure (1), Forage: draw a card. This costs 1 less to play from its Adventure. |
| 2 | **Twin Hares** | Unit · Hare | 2/2 | On play: summon a 1/1 Hare into an empty space beside this. |
| 2 | **Wandering Bard** | Unit · Fox | 1/3 | Whenever you complete an Adventure, this gets +1/+1. Adventure (2), Ballad of the Vale: friendly units get Empowered 1. |
| 3 | **Badger Sappers** | Unit · Badger | 3/3 | Order (Cooldown 2): deal 2 damage to the enemy unit opposite this. |
| 3 | **Bramble Knight** | Unit · Hedgehog | 2/4 | Guard, Retaliate. Bonded: +1 Atk. |
| 3 | **Courtly Hare** | Unit · Hare | 2/3 | While you're the Monarch, this has +2 Atk. |
| 3 | **Crown-Bearer of the Vale** | Unit · Mouse | 1/3 | On play: you become the Monarch. While you're the Monarch, friendly units beside this get +1 Atk. |
| 3 | **Fox Duelist** | Unit · Fox | 3/2 | Underdog, Nimble. |
| 3 | **Mole Digger** | Unit · Mole | 2/3 | Lurk. Adventure (1), Tunnel: move a friendly unit to an empty space beside it. |
| 3 | **Mouse Captain** | Unit · Mouse | 2/3 | Other friendly Mice get +1 Atk. |
| 3 | **Otter Ferryman** | Unit · Otter | 2/3 | Adventure (2), River Crossing: move a friendly unit to any empty space in your lanes and draw a card. |
| 3 | **Shrew Tinkerer** | Unit · Shrew | 2/2 | Order (1): a friendly unit gets Shielded 2. |
| 3 | **Stag Herald** | Unit · Stag | 2/4 | Vanguard: other friendly units get +1 Atk. |
| 3 | **Steward's Knight** | Unit · Mouse | 2/3 | Guard. Bonded: +1/+1. |
| 3 | **Vanguard Hare** | Unit · Hare | 3/2 | Vanguard: +1 Atk and Charge. |
| 4 | **Badger Elder** | Unit · Badger | 2/6 | Guard. At the end of each round, remove 2 damage from each friendly unit beside this. |
| 4 | **Bear Guardian** | Unit · Bear | 3/5 | Guard. Vanguard: +2 Atk. |
| 4 | **Fox Captain** | Unit · Fox | 3/4 | Underdog. Friendly Foxes have Sneak. |
| 4 | **Hare Cavalry** | Unit · Hare | 3/3 | Charge, Swift. Bonded: +1/+1. |
| 4 | **Owl Lorekeeper** | Unit · Bird | 2/4 | Whenever you become the Monarch, draw 2 cards. |
| 4 | **Wayfaring Knight** | Unit · Mouse | 3/4 | Adventure (2), Errant Quest: a friendly unit gets +2/+2. When this Adventure is completed, this enters with +1/+1. |
| 5 | **Boar Champion** | Unit · Boar | 4/4 | Charge, Underdog. Vanguard: Overrun. |
| 5 | **Great Bear of the Barrow** | Unit · Bear | 5/6 | Guard. Bonded: friendly units beside this get +1/+1. |
| 1 | **Bandage and Biscuits** | Spell · Folk |  | Remove 3 damage from a friendly unit. If it's Bonded, draw a card. |
| 1 | **Into the Fray** | Spell · Folk |  | Your leftmost unit gets Empowered 2 and Charge. |
| 1 | **Small but Mighty** | Spell · Folk |  | A friendly unit with lower Atk than the enemy unit opposite it gets Empowered 3. |
| 1 | **Stand Together** | Spell · Folk |  | Friendly units with a friendly unit beside them get +1/+1 this round. |
| 2 | **Bonds of Kinship** | Spell · Folk |  | Move a friendly unit into an empty space beside another friendly unit of its tribe. Both get +1/+1. |
| 2 | **Campfire Tales** | Spell · Folk |  | Your next Adventure this round costs 0. |
| 2 | **Claim the Crown** | Spell · Folk |  | You become the Monarch. Draw a card. |
| 2 | **Edaghat's Blessing** | Spell · Folk |  | A friendly unit gets +2/+2. If it's your leftmost unit, it also gets Guard. |
| 2 | **Oath of the Vale** | Spell · Folk |  | A friendly unit and each friendly unit beside it get Shielded 2. |
| 2 | **Pincer** | Spell · Folk |  | Deal 2 damage to an enemy unit for each friendly unit in the lanes beside it. |
| 3 | **Defend the Warren** | Spell · Folk |  | Friendly units get Shielded 2. Bonded units get Shielded 3 instead. |
| 3 | **Muster the Vale** | Spell · Folk |  | Summon a 1/1 Field Mouse into each empty space in your lanes that's beside a friendly unit. |
| 3 | **The Long Road** | Spell · Folk |  | Draw a card for each of your cards on an Adventure. Playing those units costs 1 less this round. |
| 4 | **The Great Muster** | Spell · Folk |  | Summon a 1/1 Field Mouse into each empty space in your lanes. |
| 1 | **Muddy Lane** | Enchant · Folk |  | Enchant an enemy space: the unit here has −1 Atk while a friendly unit is opposite it. |
| 2 | **Rabbit Warren** | Enchant · Folk |  | Enchant a friendly space: when the unit here is destroyed, summon two 1/1 Hares into empty spaces beside it. |
| 2 | **Village Green** | Enchant · Folk |  | Enchant a friendly space: friendly units beside this space get +1 Atk. |
| 2 | **Watchtower of the Vale** | Enchant · Folk |  | Enchant your leftmost space: the unit here has +1/+1 and Guard. |
| 3 | **Hearth of the Vale** | Enchant · Folk |  | Enchant a friendly space: at the end of each round, remove 1 damage from the units in and beside this space. |
| 3 | **Monarch's Hall** | Enchant · Folk |  | Enchant a friendly space: at the start of each round, if you're the Monarch, the unit here gets +1/+1. |

### Commons (20)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Field Scout** | Unit · Mouse | 1/1 | Vanguard: +1 Atk and Nimble. |
| 1 | **Hare Courier** | Unit · Hare | 1/1 | Swift. Adventure (1), Errand: draw a card. |
| 1 | **Mouse Squire** | Unit · Mouse | 1/2 | Bonded: +1/+1. |
| 2 | **Fox Skirmisher** | Unit · Fox | 2/2 | Underdog, Mobile 2. |
| 2 | **Hedge Hare** | Unit · Hare | 2/1 | Charge. Bonded: +1 Atk. |
| 2 | **Mouse Longbow** | Unit · Mouse | 1/2 | Order (Cooldown 1): deal 1 damage to the enemy unit opposite this. |
| 2 | **Owl Sentinel** | Unit · Bird | 2/2 | Lurk. On play: look at the top card of your deck. You may put it on the bottom. |
| 2 | **Shield-Mice** | Unit · Mouse | 1/3 | Guard. Bonded: +0/+2. |
| 2 | **Village Healer** | Unit · Rabbit | 1/3 | Adventure (1), Poultice: remove 3 damage from a friendly unit. |
| 3 | **Badger Warden** | Unit · Badger | 1/5 | Guard. Vanguard: Retaliate. |
| 3 | **Boar Rider** | Unit · Boar | 3/2 | Charge, Underdog. |
| 3 | **Fox Wayfarer** | Unit · Fox | 2/3 | Adventure (2), Shortcut: a friendly unit can Mobilise again this round. |
| 3 | **Stag Knight** | Unit · Stag | 2/3 | Company: +1 Atk for each friendly unit beside this. |
| 1 | **Chivalrous Charge** | Spell · Folk |  | A friendly unit gets Empowered 2. If its Atk is lower than the enemy unit opposite it, it also gets Shielded 1. |
| 1 | **Shoulder to Shoulder** | Spell · Folk |  | Friendly units with a friendly unit beside them get Shielded 1. |
| 2 | **Call the Kin** | Spell · Folk |  | Summon two 1/1 Field Mice into empty spaces beside each other in your lanes. |
| 2 | **Harvest Feast** | Spell · Folk |  | Remove 2 damage from each friendly unit. Your life gains 2. |
| 2 | **Tall Tale** | Spell · Folk |  | Draw 2 cards. If you completed an Adventure this round, draw 3 instead. |
| 1 | **Hedgerow** | Enchant · Folk |  | Enchant a friendly space: the unit here has +0/+2. If it's Bonded, it also has +1 Atk. |
| 2 | **Burrow** | Enchant · Folk |  | Enchant a friendly space: the unit here has Lurk. |

### Tokens and transformed forms

| Name | Tribe | Stats | Text |
|---|---|---|---|
| Field Mouse | Mouse | 1/1 | — |
| Hare | Hare | 1/1 | — |
| Mouse Knight | Mouse | 2/2 | Guard. |
| Mouse Archer | Mouse | 1/2 | Order: deal 1 damage to the enemy unit opposite this. |


---

## Lómen

The elven forest-realm of Queen Ithilwen and the Council of Oracles. Oracles Reveal and Lock the enemy's plans, and are the only counter to a boss's hidden intents. Hunters Shift enemies into traps and spring Ambushes. The forest Grows and changes between Day and Night.

**Mechanics:** Lock · Reveal (the counter to hidden boss intents) · Ambush · Shift (push/pull) · Day/Night forms · Grow · traps on enemy spaces

**Card count:** 11 rares, 50 uncommons, 20 commons (81 cards, 44 units), plus 3 rulers and 3 signature spells.

### Rulers

#### Queen Ithilwen, *Monarch of Lómen*

- **Passive:** Your units grow by +2/+2 instead of +1/+1. At Night, your units with Grow also have Lurk.
- **Deck rule:** Your deck may include up to 4 Folk units from Idavale.
- **Signature spell: Heart of the Forest** (2 mana, Folk; 1 copy): Friendly units gain Grow, then grow once. It becomes Night.

#### Oracle Saelith, *Voice of the Council of Oracles*

- **Passive:** At the start of each round, if 4 or more enemy intents are revealed for you, Lock the one with the lowest threat cost.
- **Deck rule:** Your deck is 25 cards, and at least 10 must be spells.
- **Signature spell: Sylmorin's Dream** (1 mana, Folk; 2 copies · play only once per round): Reveal. Then Lock an enemy intent with threat cost 2 or less.

#### Thorn of the Wild Hunt, *Boar-rider of Nyphoros*

- **Passive:** Enchants you put on enemy spaces cost 1 less. Your Ambush units get +1/+1 when they flip.
- **Deck rule:** Your deck may contain 3 copies of each uncommon enchant.
- **Signature spell: Ride of Nyphoros** (3 mana, Folk; 1 copy): Summon a 3/3 Wild Boar with Charge and Overrun into an empty space in your lanes. Shift the enemy unit opposite it.

### Rares (11)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 3 | **Twin-Faced Stag** | Unit · Spirit | 3/3 | Dayform: Guard and Grow. Nightform: becomes 5/2 with Sneak and Overrun. |
| 4 | **Moonsinger of Sylmorin** | Unit · Elf | 2/4 | Whenever it becomes Night, draw a card and friendly units get Empowered 1. Whenever it becomes Day, friendly units get Shielded 1. |
| 4 | **Thornguard Blademaster** | Unit · Elf | 4/4 | Ambush: destroy the triggering unit. This gains Nimble. |
| 5 | **Herald of Nyphoros** | Unit · Beast | 5/5 | Charge, Overrun. On play: Shift up to 2 enemy units. |
| 5 | **The Oracle Council** | Unit · Elf | 2/5 | At the start of each round, Reveal, then Lock the enemy intent with the lowest threat cost. |
| 6 | **Heartwood Ancient** | Unit · Treant | 4/9 | Guard, Grow. Your other units with Grow grow twice. |
| 3 | **Spring Equinox** | Spell · Folk |  | Friendly units with Grow grow twice. It becomes Day. |
| 5 | **Sylmorin's Prophecy** | Spell · Folk |  | Reveal every hidden intent. Lock 2 enemy intents. |
| 5 | **The Boar Wakes** | Spell · Folk |  | Summon a 6/6 Boar of Nyphoros with Charge and Overrun into an empty space in your lanes. Shift each enemy unit opposite the lanes beside it away from it. |
| 2 | **Moonwell** | Enchant · Folk |  | Enchant a friendly space: whenever it becomes Night, draw a card and the unit here grows. |
| 4 | **The Endless Hunt** | Enchant · Folk |  | Enchant an enemy space: whenever a unit enters or is Shifted here, it's Locked and takes 2 damage. |

### Uncommons (50)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Fen Wisp** | Unit · Spirit | 1/1 | Ethereal. On play: Lock an enemy unit in your lanes with 2 or less Atk. |
| 2 | **Acolyte of Sylmorin** | Unit · Elf | 1/3 | Order (Cooldown 2): Reveal. |
| 2 | **Briar Hound** | Unit · Beast | 2/2 | Ambush: deal 1 damage to the triggering unit and Shift it. |
| 2 | **Dewdrop Dryad** | Unit · Dryad | 1/2 | Grow. Day: at the end of each round, remove 1 damage from friendly units beside this. |
| 2 | **Moonshade Huntress** | Unit · Elf | 2/2 | Night: +1 Atk and Sneak. |
| 2 | **Mosshide Toad** | Unit · Beast | 1/3 | Ambush: Stun the triggering unit. |
| 2 | **Sunleaf Dancer** | Unit · Elf | 2/2 | Day: Nimble. Night: Lurk. |
| 3 | **Fae Trickster** | Unit · Spirit | 2/2 | Order (Cooldown 2): swap the enemy unit opposite this with the enemy unit (or empty space) opposite a lane beside it. |
| 3 | **Gloomroot Ambusher** | Unit · Treant | 3/3 | Ambush: Lock the triggering unit. This gains Grow. |
| 3 | **Lantern Moth Swarm** | Unit · Spirit | 2/2 | Night: Lurk. On play: if it's Night, Reveal and draw a card. |
| 3 | **Lómenethril Duelist** | Unit · Elf | 3/3 | Nimble. Opposed: +1 Atk. |
| 3 | **Owl of Sylmorin** | Unit · Spirit | 1/3 | Lurk. At the start of each round, Reveal. |
| 3 | **Rootwarden** | Unit · Treant | 1/5 | Guard, Grow, Immobile. |
| 3 | **Seer's Apprentice** | Unit · Elf | 2/3 | On play: Reveal. If that revealed a hidden boss intent, Lock it. |
| 3 | **Spirit Stag** | Unit · Spirit | 2/3 | Dayform: Mobile 2. Nightform: Teleport and +1 Atk. |
| 3 | **Vine Lasher** | Unit · Treant | 2/4 | Order (Cooldown 1): Shift the enemy unit opposite this. |
| 3 | **Wolf of the Wild Hunt** | Unit · Beast | 3/2 | Charge. Night: Overrun. |
| 4 | **Hidden Blade of Lómen** | Unit · Elf | 4/2 | Ambush: destroy the triggering unit if it has 3 or less Def. |
| 4 | **Hunting Treant** | Unit · Treant | 3/5 | Grow. Order (Cooldown 2): Shift an enemy unit toward this lane, into the space opposite this if it's empty. |
| 4 | **Mistwalker** | Unit · Spirit | 3/3 | Teleport. Night: Lurk. |
| 4 | **Moonblade Sentinel** | Unit · Elf | 3/4 | Dayform: Guard. Nightform: +2 Atk and Sneak. |
| 4 | **Seer of the Council** | Unit · Elf | 2/4 | Whenever an enemy intent is Locked or cancelled, draw a card (once per round). |
| 4 | **Thornback Boar** | Unit · Beast | 4/4 | Overrun. On play: Shift the enemy unit opposite this. |
| 5 | **Elder Treant** | Unit · Treant | 3/7 | Guard, Grow. Order (Cooldown 2): friendly units beside this gain Grow. |
| 5 | **Oracle Guard** | Unit · Elf | 3/5 | Guard. On play: Lock an enemy intent. |
| 5 | **Stormhorn Elk** | Unit · Beast | 5/4 | Charge. On play: Shift the enemy units opposite the lanes beside this away from it. |
| 6 | **Moonwell Guardian** | Unit · Treant | 4/7 | Guard, Grow. Night: Retaliate. |
| 1 | **Dawnbreak** | Spell · Folk |  | It becomes Day. A friendly unit gets Shielded 2. |
| 1 | **Entangle** | Spell · Folk |  | Lock an enemy unit with 3 or less Atk. |
| 1 | **Nightfall** | Spell · Folk |  | It becomes Night. Draw a card. |
| 1 | **Shadowed Path** | Spell · Folk |  | Your next Ambush unit this round costs 2 less. Draw a card. |
| 2 | **Bloom** | Spell · Folk |  | Friendly units with Grow get +1/+1. |
| 2 | **Hunter's Lure** | Spell · Folk |  | Shift an enemy unit into the empty space opposite a friendly unit. That friendly unit gets Empowered 2. |
| 2 | **Overgrowth** | Spell · Folk |  | A friendly unit with Grow grows twice now. |
| 2 | **Read the Stars** | Spell · Folk |  | Look at the top 3 cards of a foe's deck and put them back in any order. Reveal. |
| 2 | **Riptide of Leaves** | Spell · Folk |  | Shift two enemy units. |
| 2 | **Second Sight** | Spell · Folk |  | Reveal twice. Then Lock a revealed enemy intent with threat cost 1. |
| 3 | **Binding Roots** | Spell · Folk |  | Lock an enemy unit and Stun it. |
| 3 | **Feral Call** | Spell · Folk |  | Summon a 3/3 Wild Boar with Charge into an empty space in your lanes. Shift the enemy unit opposite it. |
| 3 | **Moonlight Volley** | Spell · Folk |  | Deal 2 damage to each enemy unit opposite a friendly Elf. Night: 3 damage instead. |
| 3 | **Unweave Fate** | Spell · Folk |  | Cancel a revealed enemy intent. Reveal. |
| 4 | **Stampede** | Spell · Folk |  | Shift each enemy unit. Friendly Beasts get Empowered 2. |
| 1 | **Ferngrowth** | Enchant · Folk |  | Enchant a friendly space: the unit here has Grow. Night: it also has Lurk. |
| 2 | **Snare Line** | Enchant · Folk |  | Enchant an enemy space: the next unit that enters or is Shifted here is Locked. |
| 2 | **Spike Trench** | Enchant · Folk |  | Enchant an enemy space: whenever a unit is Shifted into this space, it takes 3 damage. |
| 2 | **Sylvan Shrine** | Enchant · Folk |  | Enchant a friendly space: at the start of each round, Reveal. |
| 2 | **Will-o'-the-Wisp Lights** | Enchant · Folk |  | Enchant an enemy space: at Night, the unit here has −2 Atk. |
| 3 | **Hollow Log** | Enchant · Folk |  | Enchant a friendly space: Ambush units played here cost 1 less and get +1/+1 when they flip. |
| 3 | **Rootbind** | Enchant · Folk |  | Enchant an enemy space: the unit here is Immobile and can't Mobilise. |
| 3 | **Tanglewood** | Enchant · Folk |  | Enchant an enemy space: the unit here can't Mobilise and takes 1 damage at the end of each round. |

### Commons (20)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 0 | **Dryad Sapling** | Unit · Dryad | 0/3 | Grow. |
| 1 | **Elven Scout** | Unit · Elf | 1/1 | On play: Reveal. |
| 1 | **Glade Sprite** | Unit · Spirit | 1/1 | Day: Mobile 2. Night: Lurk. |
| 2 | **Grove Keeper** | Unit · Elf | 1/2 | Grow. Order (Cooldown 2): a friendly unit gains Grow. |
| 2 | **Hedge Watcher** | Unit · Elf | 1/3 | Ambush: Lock the enemy unit that triggered this. |
| 2 | **Moonlit Archer** | Unit · Elf | 2/1 | Night: +2 Atk. |
| 2 | **Thicket Boarling** | Unit · Beast | 2/2 | Charge. On play: Shift the enemy unit opposite this. |
| 2 | **Wildwood Ranger** | Unit · Elf | 2/2 | Ambush: deal 2 damage to the enemy unit that triggered this. |
| 3 | **Dusk Elk** | Unit · Beast | 3/3 | Dayform: Charge. Nightform: Lurk and +0/+2. |
| 3 | **Sylvan Warden** | Unit · Elf | 2/3 | Guard, Grow. |
| 3 | **Thornbriar Lurker** | Unit · Treant | 2/4 | Grow. Ambush: this gets Shielded 3. |
| 1 | **Gust of Leaves** | Spell · Folk |  | Shift an enemy unit. It gets Weakened 1. |
| 1 | **Prophetic Dream** | Spell · Folk |  | Reveal. Draw a card. |
| 1 | **Wild Growth** | Spell · Folk |  | A friendly unit gains Grow and gets +1/+1. |
| 2 | **Glimpse of Sylmorin** | Spell · Folk |  | Lock an enemy intent with threat cost 2 or less. |
| 2 | **Nyphoros' Rampage** | Spell · Folk |  | A friendly Beast gets Empowered 2 and Overrun this round. |
| 1 | **Bramble Snare** | Enchant · Folk |  | Enchant an enemy space: the next unit that enters or is Shifted here takes 2 damage. |
| 1 | **Mossy Ground** | Enchant · Folk |  | Enchant a friendly space: the unit here has Grow. |
| 2 | **Moonlit Glade** | Enchant · Folk |  | Enchant a friendly space: at Night, the unit here has +2 Atk. |
| 2 | **Thorn Pit** | Enchant · Folk |  | Enchant an enemy space: the unit here has −1 Atk. A unit Shifted into this space takes 2 damage. |

### Tokens and transformed forms

| Name | Tribe | Stats | Text |
|---|---|---|---|
| Wild Boar | Beast | 3/3 | Charge. |
| Boar of Nyphoros | Beast | 6/6 | Charge, Overrun. |


---

## The West Reaches

Witches, liches and the monsters of the Isles. Death is a resource. Units leave Last Words behind, rise again as Risen or Undying, and are Devoured to feed bigger beasts. Wounded monsters fight harder (Bloodied). Forbidden spells come back through Flashback, and their power is paid for with Overload and with Curses shuffled into your own deck.

**Mechanics:** Last Words · Devour · Bloodied · Flashback · Curses for power · Overload (the Forbidden drawback) · Undying and Risen

**Card count:** 11 rares, 50 uncommons, 20 commons (81 cards, 46 units), plus 3 rulers and 3 signature spells.

### Rulers

#### Vaelthar the Unburied, *Lich-lord of the West Reaches*

- **Passive:** Whenever a friendly unit that isn't a token and doesn't have Undying is destroyed, summon a 1/1 Husk into its space. Your Husks get +0/+1. Your Flashback costs are 1 less.
- **Deck rule:** Your deck may contain 3 copies of each uncommon Undead.
- **Signature spell: Rise Again** (2 mana, Forbidden; 2 copies · play only once per round): Return a unit that isn't rare from your Graveyard to an empty space in your lanes as Risen.

#### Mother Gristle, *Eldest of the Coven*

- **Passive:** Whenever you cast a Forbidden spell, deal 2 damage to the enemy unit with the lowest remaining Def in your lanes, and your life gains 1.
- **Deck rule:** Your deck holds 3 Curses (Rot, Blood Debt and Gnawing Hunger) on top of its 30 cards. In return, you may include 2 copies of each rare.
- **Signature spell: The Coven's Curse** (1 mana, Forbidden; 2 copies · play only once per round): Deal 3 damage to an enemy unit. It gets Weakened 1. Overload 1.

#### Skarrow, *the Beast of the Isles*

- **Passive:** Whenever a friendly unit is destroyed, your unit with the highest Atk gets +1/+1 this battle. Your Bloodied units have +1 Atk.
- **Deck rule:** Your deck may include up to 4 Beasts from Lómen.
- **Signature spell: Feeding Frenzy** (1 mana, Forbidden; 2 copies · play only once per round): A friendly unit Devours a friendly unit beside it.

### Rares (11)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 3 | **The Pale Gravekeeper** | Unit · Necromancer | 2/4 | The first time each round a friendly unit's Last Words trigger, they trigger again. |
| 4 | **Hag Matriarch** | Unit · Witch | 3/5 | Whenever you draw a Curse, deal 3 damage to the enemy unit with the lowest remaining Def in your lanes and draw a card. |
| 5 | **Bone Wyrm** | Unit · Undead | 5/5 | Undying. Last Words: deal 2 damage to the enemy units opposite this lane and the lanes beside it. |
| 5 | **Brood-Mother of the Isles** | Unit · Monster | 4/5 | Whenever a friendly unit Devours, it gets an extra +1/+1. Last Words: summon two 2/2 Ghouls into this space and an empty space beside it. |
| 6 | **Lich of the Drowned Isle** | Unit · Undead | 4/6 | Your Forbidden spells without Flashback have Flashback (their cost + 2). |
| 6 | **Nightmare Beast** | Unit · Monster | 5/4 | Devour. Bloodied: Nimble and Overrun. |
| 8 | **Stitched Abomination** | Unit · Undead | 6/7 | Devour. Costs 1 less for each unit in your Graveyard (up to 6 less). |
| 3 | **Pact of the Hollow Crown** | Spell · Forbidden |  | Add 3 Curses to your deck. For the rest of this battle, your Forbidden spells cost 2 less. |
| 4 | **Necromantic Tide** | Spell · Forbidden |  | Return every unit that costs 3 or less from your Graveyard to empty spaces in your lanes as Risen. Overload 2. |
| 5 | **Army of the Dead** | Spell · Forbidden |  | Summon a 2/2 Ghoul into each empty space in your lanes. Flashback (7). |
| 2 | **Witch-Queen's Cauldron** | Enchant · Forbidden |  | Enchant a friendly space: whenever you draw a Curse, draw a card and you have 1 more mana this round. |

### Uncommons (50)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Blood Imp** | Unit · Monster | 2/1 | Charge. Overload 1. |
| 1 | **Bone Puppet** | Unit · Undead | 1/1 | Undying. Last Words: a friendly unit gets Shielded 1. |
| 1 | **Plague Rats** | Unit · Monster | 1/1 | Last Words: the enemy unit opposite this gets Wither. |
| 2 | **Bloodletter Witch** | Unit · Witch | 1/3 | Order: this takes 1 damage, and a friendly unit gets Empowered 2. |
| 2 | **Carrion Crow** | Unit · Monster | 2/1 | Mobile 2. Whenever a unit is destroyed, this gets +1 Atk this round. |
| 2 | **Crypt Keeper** | Unit · Necromancer | 1/3 | Order (Cooldown 2): your next Flashback this round costs 2 less. |
| 2 | **Curse Eater** | Unit · Witch | 2/2 | On play: Cleanse your hand. This gets +1/+1 for each Curse removed. |
| 2 | **Cursed Squire** | Unit · Undead | 3/3 | On play: add a Rot to your deck. |
| 2 | **Shadow Hound** | Unit · Monster | 2/2 | Sneak. Bloodied: +2 Atk. |
| 3 | **Death Knight** | Unit · Undead | 3/3 | Undying. Bloodied: Overrun. |
| 3 | **Drowned Witch** | Unit · Witch | 2/4 | Last Words: return a Forbidden spell from your Graveyard to your hand. |
| 3 | **Gnasher** | Unit · Monster | 2/2 | Devour. Bloodied: +2 Atk. |
| 3 | **Gravecaller** | Unit · Necromancer | 2/4 | Order (2, Cooldown 1): summon a 1/1 Husk as Risen into an empty space beside this. |
| 3 | **Hexed Champion** | Unit · Undead | 4/4 | On play: add a Gnawing Hunger to your deck. |
| 3 | **Mire Leech** | Unit · Monster | 2/3 | Bloodied: Retaliate. At the end of each round, remove 1 damage from this. |
| 3 | **Toadstool Familiar** | Unit · Monster | 1/3 | Last Words: a friendly Witch gets +2/+2. |
| 3 | **Wailing Spirit** | Unit · Undead | 2/2 | Lurk. Last Words: enemy units get Weakened 1. |
| 3 | **Witch of the Barrows** | Unit · Witch | 2/3 | Whenever you draw a Curse, deal 2 damage to the enemy unit with the lowest remaining Def in your lanes. |
| 4 | **Blood Ogre** | Unit · Monster | 5/4 | Bloodied: +2 Atk and Overrun. |
| 4 | **Bone Golem** | Unit · Undead | 4/5 | Last Words: summon a 1/1 Husk into this space and one into an empty space beside it. |
| 4 | **Coven Elder** | Unit · Witch | 3/4 | Your Forbidden spells cost 1 less, and each has Overload 1. |
| 4 | **Flesh Weaver** | Unit · Necromancer | 2/5 | Whenever a friendly unit Devours, draw a card. |
| 4 | **Ghast Lord** | Unit · Undead | 3/4 | Your other Undead have "Last Words: deal 1 damage to the enemy unit opposite this." |
| 4 | **Manticore** | Unit · Monster | 4/4 | Devour. Nimble. |
| 5 | **Barrow Wight** | Unit · Undead | 4/4 | Undying. Last Words: return a Forbidden spell from your Graveyard to your hand. |
| 5 | **Chimera of the Isles** | Unit · Monster | 5/5 | Devour. If it Devours, it also gains the Devoured unit's keywords. |
| 5 | **Ghoul Matron** | Unit · Undead | 3/5 | At the end of each round, if a friendly unit was destroyed this round, summon a 2/2 Ghoul into an empty space beside this. |
| 6 | **Corpse Colossus** | Unit · Undead | 5/7 | Guard. Costs 1 less for each friendly unit destroyed this battle (up to 3 less). |
| 1 | **Bleed** | Spell · Forbidden |  | A friendly unit takes 1 damage and gets Empowered 3. |
| 1 | **Death Whisper** | Spell · Forbidden |  | A friendly unit gets +1 Atk and gains "Last Words: draw a card." |
| 1 | **Exhume** | Spell · Forbidden |  | Return a unit from your Graveyard to your hand. Flashback (2). |
| 1 | **Feast of Flesh** | Spell · Forbidden |  | A friendly unit Devours a friendly unit beside it. |
| 2 | **Blood Price** | Spell · Forbidden |  | Your life loses 3. Draw 2 cards. You have 1 more mana this round. |
| 2 | **Cleansing Pyre** | Spell · Folk |  | Cleanse your hand. For each Curse removed, deal 2 damage to the enemy unit with the lowest remaining Def in your lanes. |
| 2 | **Corpse Explosion** | Spell · Forbidden |  | Destroy a friendly unit. Deal 2 damage to the enemy units opposite its lane and the lanes beside it. |
| 2 | **Grave Rot** | Spell · Forbidden |  | An enemy unit gets Wither and Weakened 1. Flashback (2). |
| 2 | **Harvest Ritual** | Spell · Forbidden |  | Destroy a friendly unit. You have mana equal to its cost more this round. Overload 1. |
| 2 | **Necrotic Surge** | Spell · Forbidden |  | Friendly Undead get Empowered 2. Flashback (3). |
| 2 | **Soul Harvest** | Spell · Forbidden |  | Destroy a friendly unit. Deal damage equal to its Atk to an enemy unit. Flashback (4). |
| 3 | **Curse of the Drowned** | Spell · Forbidden |  | Deal 3 damage to each enemy unit in your lanes. Add a Rot and a Blood Debt to your deck. |
| 3 | **Hex of Unmaking** | Spell · Forbidden |  | Deal 5 damage to an enemy unit. Overload 2. |
| 3 | **Unholy Pact** | Spell · Forbidden |  | Draw 3 cards. Overload 2. |
| 4 | **Mass Grave** | Spell · Forbidden |  | Return up to 3 units that cost 2 or less from your Graveyard to empty spaces in your lanes as Risen. |
| 4 | **Night of the Dead** | Spell · Forbidden |  | Summon a 1/1 Husk into each empty space in your lanes. Add a Rot to your deck. |
| 1 | **Coven Circle** | Enchant · Forbidden |  | Enchant a friendly space: whenever you cast a Forbidden spell, the unit here gets +1/+1. |
| 2 | **Blood Altar** | Enchant · Forbidden |  | Enchant a friendly space: the unit here has +2 Atk and Wither. |
| 2 | **Bone Pit** | Enchant · Forbidden |  | Enchant a friendly space: when the unit here is destroyed, its Last Words trigger twice. |
| 2 | **Curse of Rot** | Enchant · Forbidden |  | Enchant an enemy space: the unit here takes 1 damage at the end of each round. |
| 2 | **Hex Lantern** | Enchant · Forbidden |  | Enchant a friendly space: whenever you draw a Curse, the unit here gets +2/+2. |
| 3 | **Gibbet** | Enchant · Forbidden |  | Enchant an enemy space: when the unit here is destroyed, summon a 1/1 Husk into the friendly space opposite. |

### Commons (20)

| Cost | Name | Type | Stats | Text |
|---|---|---|---|---|
| 1 | **Grave Rat** | Unit · Monster | 1/1 | Last Words: deal 1 damage to the enemy unit opposite this. |
| 1 | **Shambling Corpse** | Unit · Undead | 1/2 | Undying. |
| 2 | **Bat Swarm** | Unit · Monster | 2/2 | Mobile 2. Bloodied: Nimble. |
| 2 | **Bone Thrall** | Unit · Undead | 2/2 | Last Words: a friendly Undead gets +1/+1. |
| 2 | **Coven Hag** | Unit · Witch | 1/3 | Whenever you cast a Forbidden spell, this gets +1 Atk this battle. |
| 2 | **Ghoul** | Unit · Undead | 2/2 | Bloodied: +2 Atk. |
| 2 | **Gravedigger** | Unit · Necromancer | 2/3 | Last Words: draw a card. |
| 2 | **Marsh Ogre** | Unit · Monster | 4/3 | On play: add a Rot to your deck. |
| 3 | **Corpse Feeder** | Unit · Monster | 3/3 | Devour. |
| 3 | **Lich's Apprentice** | Unit · Necromancer | 2/3 | On play: return a unit that costs 2 or less from your Graveyard to an empty space beside this as Risen. |
| 3 | **Plague Bearer** | Unit · Undead | 2/3 | Last Words: deal 1 damage to the enemy units opposite this lane and the lanes beside it. |
| 0 | **Blood Offering** | Spell · Forbidden |  | A friendly unit takes 2 damage. You have 2 more mana this round. Overload 1. |
| 1 | **Grave Pact** | Spell · Forbidden |  | Destroy a friendly unit. Draw 2 cards. |
| 1 | **Hex of Frailty** | Spell · Forbidden |  | An enemy unit gets Weakened 2 and Exposed 1. |
| 1 | **Necrotic Bolt** | Spell · Forbidden |  | Deal 2 damage to an enemy unit. Flashback (3). |
| 2 | **Bone Spear** | Spell · Forbidden |  | One of your units takes 1 damage. Deal 3 damage to an enemy unit. |
| 2 | **Dark Bargain** | Spell · Forbidden |  | Draw 3 cards. Add a Blood Debt to your deck. |
| 2 | **Raise Dead** | Spell · Forbidden |  | Return a unit that costs 3 or less from your Graveyard to an empty space in your lanes as Risen. |
| 1 | **Withering Curse** | Enchant · Forbidden |  | Enchant an enemy space: the unit here has Wither. |
| 2 | **Open Grave** | Enchant · Forbidden |  | Enchant a friendly space: when a unit here that isn't a token is destroyed, summon a 2/2 Ghoul here. |

### Tokens and transformed forms

| Name | Tribe | Stats | Text |
|---|---|---|---|
| Husk | Undead | 1/1 | — |
| Ghoul | Undead | 2/2 | Bloodied: +2 Atk. |
| Rot (Curse) | — | — | Unplayable. When you draw it, one of your units takes 1 damage. |
| Blood Debt (Curse) | — | — | Costs 1 to discard. If it's still in your hand at the end of the round, your life loses 2. |
| Gnawing Hunger (Curse) | — | — | Unplayable. While it's in your hand, your hand size is 1 smaller. |


---

## Totals

| Faction | Rares | Uncommons | Commons | Cards | Units |
|---|---|---|---|---|---|
| Drakengarde | 11 | 50 | 20 | 81 | 52 |
| Archaviosa | 11 | 50 | 20 | 81 | 43 |
| Idavale | 11 | 50 | 20 | 81 | 50 |
| Lómen | 11 | 50 | 20 | 81 | 44 |
| The West Reaches | 11 | 50 | 20 | 81 | 46 |
| **All** | **55** | **250** | **100** | **405** | **235** |

Plus 15 rulers and 15 signature spells.
