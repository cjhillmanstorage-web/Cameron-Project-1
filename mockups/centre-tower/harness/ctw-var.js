const H = require('./ctw.js'), { chromium } = require('playwright');
const lower = p => H.set(p, () => { const f = World3D._st.foe.fr; f.scale.setScalar(.8); f.position.y = -.45; });
(async () => {
  const P = await H.patched(), b = await chromium.launch();
  for (const n of [2, 4]) {
    const p = await H.page(b, P);
    await H.battle(p, n);
    await H.set(p, () => { DEMO.S.run.stop = 3; DEMO.render(); });
    await lower(p); await H.shot(p, `varB-b${n}`, 1500);
    await H.set(p, () => { World3D._st.zoomT = 1.6; }); await H.shot(p, `varB-b${n}-zoomout`, 1500);
    console.log('errors', p.errs);
  }
  await b.close();
})();
