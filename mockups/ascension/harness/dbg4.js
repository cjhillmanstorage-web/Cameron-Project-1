const { browser, page } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b, { asc: 6 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {});
  await p.click('[data-a=tools] >> visible=true'); await p.waitForTimeout(500);
  console.log(await p.evaluate(() => { const C = CAMPAIGN; document.querySelector('#tfloor').value = '30'; document.querySelector('[data-a=t-floor]').click();
    return JSON.stringify({ r6: C.ready(6), a: DEMO.S.run.ascension, st: DEMO.S.run.stop, plan: DEMO.S.run.plan.map(x => x.floor + x.k) }); }));
  await b.close();
})();
