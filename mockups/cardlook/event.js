// Card-look survey: the run's first event. The Train card offer, Cards gained, and the deck editor.
const { browser, page } = require('../ascension/harness/h');
const path = require('path');
const FAC2 = process.env.FAC2 || 'L', OUT = path.join(__dirname, 'raw');
const shot = (p, n, o = {}) => p.screenshot({ path: path.join(OUT, `ev_${n}.png`), ...o });
const scr = p => p.evaluate(() => DEMO.S.screen + (DEMO.S.evt ? ':' + (DEMO.S.evt.id || '') + (DEMO.S.evt.result ? ':done' : '') : ''));
(async () => {
  const b = await browser(); const p = await page(b, { asc: 1, dsf: 2 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(300);
  await p.click(`[data-a=sfac][data-i="1"][data-v="${FAC2}"] >> visible=true`).catch(e => console.log('fac1', e.message)); await p.waitForTimeout(300);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(800);
  // win battles (Testing tools) until the run reaches its first event
  for (let k = 0; k < 30; k++) {
    const s = await scr(p); if (s.startsWith('event')) break;
    const st = await p.evaluate(() => ({ ph: DEMO.S.G && DEMO.S.G.phase, mull: !!document.querySelector('[data-a=mullgo]') }));
    if (st.mull) { await p.evaluate(() => document.querySelector('[data-a=mullgo]').click()); await p.waitForTimeout(1500); continue; }
    if (st.ph === 'won') { await p.evaluate(() => { const b = document.querySelector('[data-a=next]'); if (b) b.click(); }); await p.waitForTimeout(3000); continue; }
    if (!(await p.$('[data-a=t-win]'))) await p.evaluate(() => { const b = document.querySelector('[data-a=tools]'); if (b) b.click(); });
    await p.waitForTimeout(800); await p.evaluate(() => { const b = document.querySelector('[data-a=t-win]'); if (b) b.click(); }); await p.waitForTimeout(2500);
    console.log('step', k, s, st.ph);
  }
  await p.waitForTimeout(2500); await shot(p, 'choices');
  console.log(await p.evaluate(() => JSON.stringify({ id: DEMO.S.evt.id, opts: [...document.querySelectorAll('[data-a=echoose]')].map(b => b.dataset.i + ':' + b.dataset.v) })));
  // choose Train where there is one, otherwise the first option, for each player
  for (const i of [0, 1]) {
    const v = await p.evaluate(i => { const bs = [...document.querySelectorAll(`[data-a=echoose][data-i="${i}"]`)]; const b = bs.find(b => b.dataset.v === 'train') || bs[0]; if (b && !b.disabled) { b.click(); return b.dataset.v; } return null; }, i);
    console.log('p', i, 'chose', v); await p.waitForTimeout(1500);
  }
  if (await p.$('[data-a=epick]')) { await shot(p, 'offer'); const o = await p.$('.offer'); if (o) await o.screenshot({ path: path.join(OUT, 'ev_offer_crop.png') });
    for (const i of [0, 1]) await p.evaluate(i => { const b = document.querySelector(`[data-a=epick][data-i="${i}"]`); if (b) b.click(); }, i);
    await p.waitForTimeout(1200); }
  await p.evaluate(() => { const b = document.querySelector('[data-a=eapply]'); if (b) b.click(); }); await p.waitForTimeout(5000);
  console.log('after apply', await scr(p));
  const eg = await p.$('.evgain'); if (eg) { await p.waitForTimeout(2500); await shot(p, 'gained'); const d = await p.$('.evgain .dlg'); if (d) await d.screenshot({ path: path.join(OUT, 'ev_gained_crop.png') });
    await p.evaluate(() => document.querySelector('[data-a=egainok]').click()); await p.waitForTimeout(2000); }
  await p.mouse.move(5, 5); await p.evaluate(() => { const t = document.querySelector('#tip'); if (t) t.hidden = true; }); await p.waitForTimeout(600);
  await shot(p, 'deck');
  const pool = await p.$('.dbpool'); if (pool) await pool.screenshot({ path: path.join(OUT, 'ev_deck_pool.png') });
  // the same pool filtered to other factions
  for (const f of ['D', 'W']) { const ok = await p.evaluate(f => { const b = document.querySelector(`[data-a=dbfac][data-v="${f}"]`); if (b) { b.click(); return true; } return false; }, f);
    if (ok) { await p.mouse.move(5, 5); await p.waitForTimeout(1500); await p.evaluate(() => { const t = document.querySelector('#tip'); if (t) t.hidden = true; }); const pl = await p.$('.dbpool'); if (pl) await pl.screenshot({ path: path.join(OUT, `ev_deck_pool_${f}.png`) }); } else console.log('no dbfac', f); }
  const grid = await p.$('.dbgrid'); if (grid) { const bb = await grid.boundingBox(); console.log('grid', bb); }
  console.log('errors', p.errs.slice(-3));
  await b.close();
})();
