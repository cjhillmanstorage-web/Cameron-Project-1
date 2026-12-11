// Simulates a player's long-term progression with the autopilot:
// run expeditions at the highest unlocked tier, spend gold on packs, auto-build.
// usage: node scripts/journey.js [players=6] [expeditions=60]
import { newProfile, openPack, autoBuildDeck, PACK_COST } from '../src/engine/progression.js';
import { startExpedition, settleCombat, campChoice } from '../src/engine/expedition.js';
import { autoPlayTurn } from '../src/engine/ai.js';
import { PLAYABLE_FACTIONS } from '../src/data/cards.js';

const PLAYERS = Number(process.argv[2] || 6), EXPS = Number(process.argv[3] || 60);
const checkpoints = [5, 10, 20, 30, 45, 60, 80, 100].filter(x => x <= EXPS);

function play(profile) {
  const tier = profile.maxTier;
  const r = startExpedition(profile, { tier, region: profile.faction });
  if (!r.ok) throw new Error(r.error);
  const run = profile.run;
  for (let guard = 0; guard < 600; guard++) {
    if (run.phase === 'combat') { autoPlayTurn(run.combat); settleCombat(profile); }
    else if (run.phase === 'camp') campChoice(profile, run.hp < run.maxHp * 0.7 ? 'rest' : 'scavenge');
    else break;
  }
  return run.phase === 'complete';
}

const rows = [];
for (const faction of PLAYABLE_FACTIONS) {
  const tiers = Object.fromEntries(checkpoints.map(c => [c, 0]));
  let wins = 0;
  for (let p = 0; p < PLAYERS; p++) {
    const prof = newProfile('sim', 'sim', faction);
    for (let e = 1; e <= EXPS; e++) {
      if (play(prof)) wins++;
      for (let k = 0; k < 10 && prof.gold >= PACK_COST; k++) openPack(prof);
      autoBuildDeck(prof);
      if (tiers[e] !== undefined) tiers[e] += prof.maxTier / PLAYERS;
    }
  }
  rows.push({ faction, winRate: `${Math.round(100 * wins / (PLAYERS * EXPS))}%`, ...Object.fromEntries(checkpoints.map(c => [`tier@${c}`, tiers[c].toFixed(1)])) });
}
console.table(rows);
