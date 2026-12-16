const { browser, page, shot } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b, { asc: 6 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(1500);
  await p.mouse.move(1380, 560);
  // hover over the tower where the board lies behind it
  await p.mouse.move(720, 200); await shot(p, 't_hover', 1500); await p.mouse.move(1380, 560);
  // win floor 1: the ring turns gold
  await p.click('[data-a=tools] >> visible=true'); await p.waitForTimeout(400);
  await p.click('[data-a=t-win] >> visible=true'); await p.waitForTimeout(1500); await p.mouse.move(1380, 560);
  await shot(p, 't_won', 1200);
  await p.click('[data-a=next] >> visible=true');
  for (let i = 0; i < 6; i++) await shot(p, 't_rise' + i, i ? 650 : 150);
  // the boss of Ascension 6 at dusk, through the testing tools
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(800);
  if (!(await p.$('#tfloor'))) await p.click('[data-a=tools] >> visible=true');
  await p.fill('#tfloor', '30'); await p.click('[data-a=t-floor] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(1500); await p.mouse.move(1380, 560);
  await shot(p, 't_a6f30', 3500);
  console.log(await p.evaluate(() => JSON.stringify({ asc: DEMO.S.run.ascension, stop: DEMO.S.run.stop, enc: DEMO.S.G.enc })));
  await b.close();
})();
