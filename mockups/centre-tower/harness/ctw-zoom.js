const H = require('./ctw.js'), { chromium } = require('playwright');
const fill = p => H.set(p, () => { const S = DEMO.S, G = S.G, id = Object.keys(window.CARDS).find(k => /^e_/.test(k) && CARDS[k].atk != null && CARDS[k].def != null);
  for (let l = 0; l < G.N; l++) if (!G.enemy[l]) { const u = E.mk(G, id, 'f0'); E.enter(G, u, 'e', l); } DEMO.render(); });
(async () => {
  const P = await H.patched(), b = await chromium.launch();
  for (const n of (process.argv[2] || '2,4,1').split(',').map(Number)) {
    const p = await H.page(b, P, { solo: n === 1 });
    await H.battle(p, n);
    await H.set(p, () => { const S = DEMO.S; S.run.stop = 3; DEMO.render(); World3D._st.zoomT = 1.6; });
    await H.shot(p, `b${n}-zoomout`, 1500);
    if (n !== 1) {
      await fill(p); await H.shot(p, `b${n}-zoomout-cards-fade`, 1500);
      await H.set(p, () => { const c = World3D._st.ctw, f = c.setFade; c.setFade = () => f(1); }); await H.shot(p, `b${n}-zoomout-cards-nofade`, 1200);
    }
    console.log('errors', n, p.errs);
  }
  await b.close();
})();
