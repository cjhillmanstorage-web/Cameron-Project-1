const { browser, page, shot } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b, { asc: 1 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=battle] >> visible=true'); await p.waitForTimeout(300);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.mouse.move(1430, 640);
  await shot(p, 'tiers_indoor', 6000); console.log(p.errs);
  await b.close();
})();
