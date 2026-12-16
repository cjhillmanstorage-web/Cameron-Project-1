const { browser, page, shot } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b);
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(4000);
  console.log(await p.evaluate(() => { const O = World3D.out, T = O.T; const cam = World3D.state; return JSON.stringify({ on: O.on, sc: O.sc, L: !!cam.layout, mode: cam.mode, s: O.s, disp: O.disp, fy: T.floorY(O.disp), ok: !!T.setAir }); }));
  console.log(p.errs.slice(0, 5));
  await b.close();
})();
