const { browser, page } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b);
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=start] >> visible=true');
  for (let i = 0; i < 5; i++) { await p.waitForTimeout(1500); console.log(await p.evaluate(() => JSON.stringify({ t: World3D.state.t, s: World3D.out.s, disp: World3D.out.disp, gs: World3D.out.grp && World3D.out.grp.scale.x }))); }
  console.log(p.errs.slice(0, 5));
  await b.close();
})();
