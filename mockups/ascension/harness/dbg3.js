const { browser, page, shot } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b, { asc: 6 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {});
  const info = () => p.evaluate(() => { const O = World3D.out, T = O.T; const fl = O.sc.rings.map(r => r.floor); const y0 = T.floorY(fl[0]), y4 = T.floorY(fl[4]);
    return JSON.stringify({ floor: O.sc.floor, s: O.s, y0, y4, rad: T.radiusAt(y0 - .75 / O.s, y4 + .6 / O.s), time: O.time, sct: O.sc.time }); });
  await p.waitForTimeout(3000); console.log(await info());
  for (const f of [30, 48]) {
    await p.evaluate(f => { DEMO.S.run.testFloor = null; }, f);
    if (!(await p.$('#tfloor'))) await p.click('[data-a=tools] >> visible=true');
    await p.evaluate(f => { document.querySelector('#tfloor').value = String(f); document.querySelector('[data-a=t-floor]').click(); }, f); await p.waitForTimeout(2000); console.log(await p.evaluate(() => JSON.stringify({ a: DEMO.S.run.ascension, st: DEMO.S.run.stop, tf: DEMO.S.run.testFloor, scr: DEMO.S.screen, ph: DEMO.S.G && DEMO.S.G.phase })));
    await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.click('[data-a=tools] >> visible=true'); await p.mouse.move(1430, 640);
    await p.waitForTimeout(3000); console.log(await info()); await shot(p, 'dbg_f' + f, 500);
  }
  await b.close();
})();
