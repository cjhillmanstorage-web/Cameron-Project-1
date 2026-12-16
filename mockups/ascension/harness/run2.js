const { browser, page, shot } = require('./h');
const floors = (process.env.FLOORS || '12,48,75,100').split(',').map(Number);
(async () => {
  const b = await browser(); const p = await page(b, { asc: 6 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(1500);
  for (const f of floors) {
    await p.evaluate(f => { DEMO.S.run.testFloor = f; DEMO.render(); }, f);
    await shot(p, 't_f' + f, 4500);
  }
  await b.close();
})();
