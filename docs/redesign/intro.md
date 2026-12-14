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
- **Flank:** while this is in a shared lane (with one player, the 7th lane counts as shared).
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
