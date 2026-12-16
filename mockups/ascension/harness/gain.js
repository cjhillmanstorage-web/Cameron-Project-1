// The event "Cards gained" overlay, built from the game's own markup, to check card sizes.
const { browser, page, shot } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b, { dsf: 2 });
  const ids = await p.evaluate(() => { const f = n => Object.values(CARDS).find(d => d.name && d.name.startsWith(n)); return [f('Wyrmguard Cham'), f('Echoing Lecture'), f('Rally')].filter(Boolean).map(d => d.id); });
  console.log(ids);
  await p.evaluate(ids => {
    const cf = DEMO.ref.cardFace, D = id => CARDS[id];
    const cards = ids.map((id, k) => `<div class="egc" style="--dl:${400 + k * 450}ms"><div class="pk open just r-${D(id).rar || 'U'}"><div class="pkin"><span class="pkback r-${D(id).rar || 'U'}"><i class="pksig"></i><b>The Dragon Tower</b></span><div class="pkfront"><div class="card r-${D(id).rar}" tabindex="0">${cf(D(id))}</div></div></div></div><span class="egwho" style="--pc:#4a8cff"><b>P${k + 1}</b> · Test</span></div>`).join('');
    window.__ov = `<div class="ov evgain" id="gtest"><div class="dlg wide"><h2>Cards gained</h2><p class="muted">They join each player's collection.</p><div class="egrid">${cards}</div></div></div>`;
    document.getElementById('app').insertAdjacentHTML('beforeend', __ov);
    setInterval(() => { if (!document.getElementById('gtest')) document.getElementById('app').insertAdjacentHTML('beforeend', __ov); }, 200);
  }, ids);
  await p.waitForTimeout(3500);
  console.log(await p.evaluate(() => [...document.querySelectorAll('#gtest .pkfront .card')].map(c => { const r = c.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height) + (c.querySelector('.tx.more') ? ' more' : ''); })));
  await shot(p, 'gain_after', 500);
  // hover the long card to see its text roll
  const c = await p.$('#gtest .pkfront .card'); if (c) { await c.hover(); await shot(p, 'gain_hover', 2500); }
  await b.close();
})();
