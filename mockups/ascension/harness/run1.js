const { browser, page, shot } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b);
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(600);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(600);
  await shot(p, 't_lobby');
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(3000);
  await shot(p, 't_mull');
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(2500);
  await shot(p, 't_a1f1', 2500);
  console.log(await p.evaluate(() => JSON.stringify({ run: DEMO.S.run && { asc: DEMO.S.run.ascension, plan: DEMO.S.run.plan }, out: World3D.outdoors() })));
  await b.close();
})();
