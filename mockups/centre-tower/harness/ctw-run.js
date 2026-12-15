const H = require('./ctw.js'), { chromium } = require('playwright');
const noUI = p => H.set(p, () => { for (const s of ['#app', '#top', '#toast', '#fx']) { const e = document.querySelector(s); if (e) e.style.visibility = 'hidden'; } });
const UI = p => H.set(p, () => { for (const s of ['#app', '#top', '#fx']) { const e = document.querySelector(s); if (e) e.style.visibility = ''; } });
// a camera beside the tower, past the edge of the foe's banner
const side = (p, k = 1) => H.set(p, k => { const st = World3D._st, v = st.ctw.g.getWorldPosition(new st.ctw.g.position.constructor());
  World3D._cam = k === 'front' ? { p: [v.x + 2.2, 4.6, v.z + 7.4], t: [v.x, 2.1, v.z], fov: 40 } : { p: [v.x + 7.2, 3.1, v.z + .9], t: [v.x, 2.05, v.z], fov: 38 }; }, k);
const battleCam = p => H.set(p, () => { World3D._cam = null; });
const run = (p, stop, extra = {}) => H.set(p, ([stop, extra]) => { const S = DEMO.S; S.run.stop = stop; window.MOCK = extra; DEMO.render(); }, [stop, extra]);
(async () => {
  const which = (process.argv[2] || 'all').split(',');
  const P = await H.patched(), b = await chromium.launch();
  const want = k => which.includes('all') || which.includes(k);
  if (want('two')) {
    const p = await H.page(b, P);
    await H.shot(p, 'menu-ui'); await noUI(p); await H.shot(p, 'menu-camera', 300);
    await H.set(p, () => { World3D._cam = { p: [0, 4.6, 8.2], t: [0, 2.3, 0], fov: 38 }; }); await H.shot(p, 'menu-close');
    await H.set(p, () => { World3D._cam = null; }); await UI(p);
    await H.battle(p, 2);
    await H.shot(p, 'b2-battlecam');
    await noUI(p); await run(p, 0); await side(p, 'front'); await H.shot(p, 'front-floor1'); await side(p); await H.shot(p, 'run-floor1');
    await run(p, 3); await H.shot(p, 'run-floor4');
    await run(p, 5, { boss: true }); await H.shot(p, 'run-boss');
    await H.set(p, () => { DEMO.S.G.elife = Math.round(DEMO.S.G.emax * .3); DEMO.render(); }); await H.shot(p, 'run-boss-life30', 1500);
    await H.set(p, () => World3D.events([{ k: 'phase' }])); await H.shot(p, 'run-boss-phase', 350);
    await H.set(p, () => { DEMO.S.G.elife = 0; DEMO.S.G.phase = 'won'; DEMO.render(); }); await H.shot(p, 'won-1', 700); await H.shot(p, 'won-2', 1300);
    await H.set(p, () => { DEMO.S.G.elife = 9; DEMO.S.G.phase = 'lost'; DEMO.render(); }); await H.shot(p, 'lost', 1300);
    console.log('errors', p.errs);
  }
  for (const n of [3, 4, 1]) if (want('n' + n)) {
    const p = await H.page(b, P, { solo: n === 1 });
    await H.battle(p, n);
    await run(p, 1); await H.shot(p, `b${n}-battlecam`, 1500);
    if (n === 4 || n === 1) for (const m of ['chunky', 'crisp']) { await H.set(p, m => World3D.setPixel(m), m); await H.shot(p, `b${n}-battlecam-${m}`); }
    await H.set(p, () => World3D.setPixel('pixel'));
    await noUI(p); await side(p); await H.shot(p, `b${n}-side`);
    console.log('errors', n, p.errs);
  }
  await b.close();
})();
