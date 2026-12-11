// Balance simulator: autopilot expeditions with given decks.
// usage: node scripts/simulate.js [runs=40]
import { newProfile, openPack } from '../src/engine/progression.js';
import { startExpedition, settleCombat, campChoice } from '../src/engine/expedition.js';
import { autoPlayTurn } from '../src/engine/ai.js';
import { PLAYABLE_FACTIONS, CARDS, COLLECTIBLE } from '../src/data/cards.js';

const RUNS = Number(process.argv[2] || 40);

function runExpedition(profile, tier, region) {
  const r = startExpedition(profile, { tier, region });
  if (!r.ok) throw new Error(r.error);
  const run = profile.run;
  let turns = 0;
  while (true) {
    if (run.phase === 'combat') {
      autoPlayTurn(run.combat); turns++;
      if (turns > 400) return { stage: run.stage, result: 'timeout' };
      settleCombat(profile);
    } else if (run.phase === 'camp') {
      campChoice(profile, run.hp < run.maxHp * 0.7 ? 'rest' : 'scavenge');
    } else return { stage: run.stage, result: run.phase, hp: run.hp };
  }
}

// "Strong" deck: best-of collection for a faction (all uncommons/rares, no legendaries)
function strongDeck(profile, faction) {
  const pool = COLLECTIBLE.filter(c => c.faction === faction && ['uncommon', 'rare'].includes(c.rarity));
  profile.deck = [];
  for (const c of pool) { profile.collection[c.id] = 2; profile.deck.push(c.id); }
  for (const c of pool) { if (profile.deck.length >= 22) break; if (c.type !== 'power') profile.deck.push(c.id); }
  profile.deck = profile.deck.slice(0, 22);
}

const table = [];
for (const faction of PLAYABLE_FACTIONS) {
  for (const [label, tier, prep] of [['starter', 1, null], ['starter', 2, null], ['strong', 3, strongDeck], ['strong', 6, strongDeck], ['strong', 10, strongDeck]]) {
    let wins = 0, stageSum = 0;
    for (let i = 0; i < RUNS; i++) {
      const p = newProfile('sim', 'sim', faction);
      p.maxTier = 20;
      if (prep) prep(p, faction);
      const res = runExpedition(p, tier, faction);
      if (res.result === 'complete') wins++;
      stageSum += res.result === 'complete' ? 5 : res.stage;
    }
    table.push({ faction, deck: label, tier, winRate: `${Math.round(100 * wins / RUNS)}%`, avgStagesCleared: (stageSum / RUNS).toFixed(2) });
  }
}
console.table(table);
