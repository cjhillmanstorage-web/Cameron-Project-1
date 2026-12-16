const { browser, page } = require('../ascension/harness/h');
(async () => {
  const b = await browser(); const p = await page(b, { asc: 1 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  console.log('locked', await p.evaluate(() => [...document.querySelectorAll('[data-a=sfac]')].map(b => b.dataset.i + b.dataset.v + (b.disabled ? 'X' : '')).join(' ')));
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(300);
  await p.click(`[data-a=sfac][data-i="1"][data-v="W"] >> visible=true`); await p.waitForTimeout(300);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => { DEMO.UI.pi = 1; DEMO.render(); return JSON.stringify({ fac: DEMO.S.G.players.map(x => x.ruler), hand: [...document.querySelectorAll('.hand .card')].length, pi: DEMO.UI.pi, h1: document.querySelector('.hand .card .nm, .hand .card b') && document.querySelector('.hand .card').textContent.slice(0, 40) }); }));
  await p.click('[data-a=tools] >> visible=true'); await p.waitForTimeout(600);
  console.log('tools', !!(await p.$('[data-a=t-win]')));
  await p.evaluate(() => document.querySelector('[data-a=t-win]').click()); await p.waitForTimeout(3000);
  console.log(await p.evaluate(() => JSON.stringify({ phase: DEMO.S.G.phase, elife: DEMO.S.G.elife, next: !!document.querySelector('[data-a=next]'), screen: DEMO.S.screen })));
  await b.close();
})();
