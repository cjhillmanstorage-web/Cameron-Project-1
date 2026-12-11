// Balance simulation: the AI plays the player's side through the real API.
// usage: node scripts/simulate.js [players=4] [expeditions=20]
import { handle } from '../shared/api.js';
import { chooseAction } from '../shared/ai.js';
import { PLAYABLE_FACTIONS } from '../shared/cards.js';
import { PACK_COST } from '../shared/progression.js';

const PLAYERS = Number(process.argv[2] || 4), EXPS = Number(process.argv[3] || 20);

export function playExpedition(profile, region) {
  const call = (m, a) => { const r = handle(profile, m, a, { userId: 'sim', name: 'Sim' }); if (r.error) throw new Error(`${m}: ${r.error}`); return r; };
  call('startRun', { tier: profile.maxTier, region });
  for (let g = 0; g < 3000; g++) {
    const run = profile.run;
    if (run.phase === 'map') call('node', { i: run.map[run.step].findIndex(n => n.type === 'rest' && run.resolve < 3) >= 0 ? run.map[run.step].findIndex(n => n.type === 'rest') : 0 });
    else if (run.phase === 'shrine') call('shrine', { id: 'insight' });
    else if (run.phase === 'reward') call('pick', { id: run.reward.choices[0] });
    else if (run.phase === 'battle') {
      const b = run.battle;
      if (b.phase === 'mulligan') call('mulligan', { uids: [] });
      else { const a = chooseAction(b, 'player'); if (a) call('play', a); else call('pass'); }
    } else return run.phase;
  }
  return 'timeout';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = [];
  for (const f of PLAYABLE_FACTIONS) {
    let wins = 0, tiers = 0, battles = 0, won = 0;
    for (let p = 0; p < PLAYERS; p++) {
      let { profile } = handle(null, 'create', { faction: f }, { userId: 'sim', name: 'Sim' });
      for (let e = 0; e < EXPS; e++) {
        const res = playExpedition(profile, f);
        if (res === 'complete') wins++;
        handle(profile, 'closeRun');
        for (let k = 0; k < 6 && profile.gold >= PACK_COST; k++) handle(profile, 'pack', {});
        handle(profile, 'autoDeck', {});
      }
      tiers += profile.maxTier; battles += profile.stats.battles; won += profile.stats.battlesWon;
    }
    rows.push({ faction: f, expeditionWin: `${Math.round(100 * wins / (PLAYERS * EXPS))}%`, battleWin: `${Math.round(100 * won / battles)}%`, [`tier after ${EXPS}`]: (tiers / PLAYERS).toFixed(1) });
  }
  console.table(rows);
}
