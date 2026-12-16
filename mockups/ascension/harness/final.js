// The screenshots for the write-up, at deviceScaleFactor 2: A1 floor 1 at dawn, the A6 boss (floor 30) at dusk,
// and floors 48 and 100 through the Testing tools' floor box.
const { browser, page, shot } = require('./h');
const away = p => p.mouse.move(1430, 640);
(async () => {
  const b = await browser(); const p = await page(b, { asc: 6, dsf: 2 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=sasc][data-v="1"] >> visible=true').catch(() => {});
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await away(p);
  if (!process.env.SKIP1) await shot(p, 'A1_floor1_dawn', 9000);
  // Testing tools: type the floor and press Jump to floor (clicked from the page, as a re-render can swallow a synthetic mouse click)
  const jump = async f => {
    if (!(await p.$('#tfloor'))) await p.click('[data-a=tools] >> visible=true');
    await p.evaluate(f => { document.querySelector('#tfloor').value = String(f); document.querySelector('[data-a=t-floor]').click(); }, f);
    await p.waitForTimeout(2500);
    await p.click('[data-a=mullgo] >> visible=true', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(800);
    if (await p.$('#tfloor')) await p.click('[data-a=tools] >> visible=true');
    await away(p);
  };
  await jump(30);
  console.log(await p.evaluate(() => JSON.stringify({ asc: DEMO.S.run.ascension, stop: DEMO.S.run.stop, enc: DEMO.S.G.enc, time: World3D.out.time })));
  await shot(p, 'A6_floor30_boss_dusk', 9000);
  await jump(48); await shot(p, 'floor48_testing_tools', 9000);
  await jump(100); await shot(p, 'floor100_testing_tools', 9000);
  console.log(p.errs);
  await b.close();
})();
