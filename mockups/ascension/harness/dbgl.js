const { browser, page } = require('./h');
(async () => {
  const b = await browser();
  const host = await page(b, { asc: 4 });
  await host.click('[data-a=goonline] >> visible=true'); await host.waitForTimeout(800);
  await host.click('[data-a=n-host] >> visible=true'); await host.waitForTimeout(3000);
  const code = await host.evaluate(() => DEMO.ON.code);
  const g1 = await page(b, { asc: 2 });
  await g1.goto(`http://127.0.0.1:8787/#table-${code}-p2`); await g1.waitForTimeout(6000);
  console.log(await g1.evaluate(() => JSON.stringify({ peer: DEMO.ON.peer, mode: DEMO.ON.mode, scr: DEMO.S.screen, seats: DEMO.S.M && DEMO.S.M.seats, ls: localStorage.getItem('dragon-tower-ascension') })));
  console.log(await g1.evaluate(() => JSON.stringify({ ready: DEMO.ON.link && DEMO.ON.link.ready, err: DEMO.ON.err, src: String(DEMO.render).length })));
  console.log(await host.evaluate(() => JSON.stringify(DEMO.ON.seats)));
  await b.close();
})();
