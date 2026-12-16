// Incoming-unit variants: one battle against an encounter whose units have keywords; the same moment shot in each variant.
const { browser, page, shot } = require('./h');
const TAG = process.env.TAG || '', ENC = process.env.ENC || 'bats', VARS = (process.env.VARS || 'cur,face,banner,callout,all').split(',');
const want = w => { const G = DEMO.S.G; return G.intents.findIndex(I => (!w || G.c[I.uid].id === w) && !I.done && !I.hidden && CARDS[G.c[I.uid].id].type === 'unit' && (CARDS[G.c[I.uid].id].kw || []).length >= +(window.MINKW || 1)); };
(async () => {
  const b = process.env.FLAT ? await require('playwright').chromium.launch({ args: ['--disable-3d-apis'] }) : await browser();
  for (let tries = 0; tries < 8; tries++) {
    const p = await page(b, { asc: 1, dsf: 2 });
    await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
    await p.click('[data-a=smode][data-v=battle] >> visible=true'); await p.waitForTimeout(300);
    await p.selectOption('#enc', ENC).catch(e => console.log('enc', e.message)); await p.waitForTimeout(300);
    await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
    await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.mouse.move(1430, 640);
    let i = -1;
    for (let k = 0; k < 5 && (i = await p.evaluate(want, process.env.WANT || '')) < 0; k++) {
      const r0 = await p.evaluate(() => DEMO.S.G.round);
      await p.keyboard.press('e');
      for (let w = 0; w < 80; w++) { await p.waitForTimeout(500); if (await p.evaluate(r => DEMO.S.G.round > r && DEMO.S.G.phase === 'main', r0)) break; }
    }
    if (i < 0) { console.log('no keyword unit incoming; retry'); await p.context().close(); continue; }
    console.log(await p.evaluate(i => { const G = DEMO.S.G, I = G.intents[i]; const sp = window.World3D && World3D.ok && document.querySelector(".ghost") && document.querySelector(".ghost").closest(".sp"); if (sp && sp.dataset.lane != null) World3D.face(+sp.dataset.lane); else if (window.World3D && World3D.ok) World3D.focus(E.lanesOf(G, I.for), true); return G.intents.map(I => G.c[I.uid].id).join(' ') + ' -> ' + G.c[I.uid].id + ' for P' + (I.for + 1); }, i));
    await p.waitForTimeout(3000);
    for (const v of VARS) {
      await p.evaluate(v => { DEMO.render(); }, v);
      await p.mouse.move(1430, 640); await shot(p, 'inc_' + v + TAG, 5000);
    }
    await p.context().close(); break;
  }
  await b.close();
})();
