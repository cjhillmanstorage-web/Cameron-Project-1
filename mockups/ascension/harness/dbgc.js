const { browser, page } = require('./h');
(async () => {
  const b = await browser(); const p = await page(b, { asc: 1 });
  await p.evaluate(() => localStorage.setItem('dt-incoming', 'callout'));
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=battle] >> visible=true'); await p.waitForTimeout(300);
  await p.selectOption('#enc', 'bats'); await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(2000);
  console.log(await p.evaluate(() => {
    const gs = [...document.querySelectorAll('.ghost')];
    const c0 = document.querySelector('.gcall'); if (c0) { const r = c0.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const anc = []; for (let e = c0; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.overflow !== 'visible' || +cs.opacity < 1 || cs.visibility !== 'visible' || cs.clipPath !== 'none' || cs.transform !== 'none' || cs.zIndex !== 'auto') anc.push(e.className + '|' + cs.overflow + '|' + cs.opacity + '|' + cs.visibility + '|' + cs.zIndex + '|' + cs.clipPath.slice(0,20)); } window.__dbg = { top: top && (top.className || top.tagName), anc }; }
    return JSON.stringify({ dbg: window.__dbg, ghosts: gs.length, gc: document.querySelectorAll('.gcall').length, units: DEMO.S.G.intents.map(I => DEMO.S.G.c[I.uid].id),
      g: gs.map(g => { const sp = g.closest('.sp'), r = sp.getBoundingClientRect(), c = g.querySelector('.gcall'); return { cls: sp.className, r: [r.x, r.y, r.width, r.height].map(Math.round), html: g.innerHTML.slice(0, 80), cs: c && getComputedStyle(c).display, cr: c && JSON.stringify(c.getBoundingClientRect()), ov: getComputedStyle(sp).overflow, gd: getComputedStyle(g).display }; }) });
  }));
  await b.close();
})();
