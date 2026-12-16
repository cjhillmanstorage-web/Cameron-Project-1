// The online lobby with a mixed table: the host has unlocked Ascension 4, one guest 2 and another 6.
const { browser, page, shot } = require('./h');
(async () => {
  const b = await browser();
  const host = await page(b, { asc: 4, dsf: 2 });
  await host.click('[data-a=goonline] >> visible=true'); await host.waitForTimeout(800);
  await host.click('[data-a=n-host] >> visible=true'); await host.waitForTimeout(3000);
  const code = await host.evaluate(() => DEMO.ON.code); console.log('table', code);
  await host.click('[data-a=sn][data-v="3"] >> visible=true').catch(e => console.log('sn', e.message));
  await host.click('[data-a=smode][data-v=run] >> visible=true').catch(e => console.log('smode', e.message)); await host.waitForTimeout(500);
  const g1 = await page(b, { asc: 2 });
  await g1.goto(`http://127.0.0.1:8787/#table-${code}-p2`); await g1.waitForTimeout(5000);
  const g2 = await page(b, { asc: 6 });
  console.log('host n', await host.evaluate(() => DEMO.S.setup.n));
  await g2.goto(`http://127.0.0.1:8787/#table-${code}-p3`);
  for (let i = 0; i < 30 && !(await host.evaluate(() => !!DEMO.ON.seats[2])); i++) { await g2.waitForTimeout(2000); if (i === 8) await g2.evaluate(() => window.dispatchEvent(new HashChangeEvent('hashchange'))); }
  console.log('g2 sees', await g2.evaluate(() => JSON.stringify({ m: DEMO.ON.mode, seats: DEMO.S.M && DEMO.S.M.seats, n: DEMO.S.setup && DEMO.S.setup.n })));
  if (!(await host.evaluate(() => !!DEMO.ON.seats[2]))) {
    await g2.click('[data-a=goonline] >> visible=true').catch(() => {}); await g2.waitForTimeout(1000);
    await g2.click('[data-a=n-seat][data-i="2"] >> visible=true').catch(e => console.log('seat', e.message.slice(0, 80))); await g2.waitForTimeout(5000);
  }
  console.log('host seats', await host.evaluate(() => JSON.stringify(DEMO.ON.seats.map(x => x && { n: x.name, a: x.asc }))));
  await host.evaluate(() => DEMO.render()); await host.mouse.move(5, 5);
  await host.evaluate(() => { const e = document.querySelector('.ascpick'); if (e) e.scrollIntoView({ block: 'center' }); });
  await shot(host, 'lobby_mixed_table', 1500);
  console.log(await host.evaluate(() => (document.querySelector('.ascind') || {}).textContent));
  console.log(host.errs, g1.errs.slice(0, 3), g2.errs.slice(0, 3));
  await b.close();
})();
