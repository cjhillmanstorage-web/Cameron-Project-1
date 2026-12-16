// Four players at the Ascension 6 boss (floor 30) in the Chunky and Fine picture modes, with a rough frame count.
const { browser, page, shot } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b, { asc: 6 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=sn][data-v="4"] >> visible=true'); await p.waitForTimeout(300);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(300);
  await p.click('[data-a=sasc][data-v="6"] >> visible=true'); await p.waitForTimeout(300);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=tools] >> visible=true'); await p.waitForTimeout(400);
  await p.evaluate(() => { document.querySelector('#tfloor').value = '30'; document.querySelector('[data-a=t-floor]').click(); }); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800);
  if (await p.$('#tfloor')) await p.click('[data-a=tools] >> visible=true');
  await p.mouse.move(1430, 640);
  for (const m of ['chunky', 'crisp']) {
    await p.selectOption('#pix-models', m); await p.selectOption('#pix-scenery', m); await p.mouse.move(1430, 640); await p.waitForTimeout(5000);
    const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); }; requestAnimationFrame(f); }));
    console.log(m, 'fps (software GL)', fps.toFixed(1), await p.evaluate(() => JSON.stringify({ asc: DEMO.S.run.ascension, floor: World3D.out.sc.floor, n: DEMO.S.G.players.length })));
    await shot(p, 'check_4p_' + m, 300);
  }
  console.log(p.errs);
  await b.close();
})();
