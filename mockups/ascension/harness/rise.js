// The climb from floor 1 to floor 2: win floor 1 (its ring turns gold), continue, and film the rise.
// The mulligan dialog is hidden for the frames so the board can be seen.
const { browser, page, shot } = require('./h');
const away = p => p.mouse.move(1430, 640);
(async () => {
  const b = await browser(); const p = await page(b, { asc: 1 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await away(p); await p.waitForTimeout(4000);
  await p.click('[data-a=tools] >> visible=true'); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-a=t-win]').click()); await p.waitForTimeout(500);
  await p.click('[data-a=tools] >> visible=true').catch(() => {}); await away(p);
  await p.addStyleTag({ content: '.ov{visibility:hidden!important}' });
  await shot(p, 'rise_0', 4000);
  await p.evaluate(() => document.querySelector('[data-a=next]').click()); await away(p);
  const t0 = Date.now();
  for (let i = 1; i <= 7; i++) { await shot(p, 'rise_' + i, 250); console.log((Date.now() - t0) / 1000, await p.evaluate(() => World3D.out.disp)); }
  await shot(p, 'rise_8', 4000);
  await b.close();
})();
