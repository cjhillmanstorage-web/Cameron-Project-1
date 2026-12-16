const { chromium } = require('playwright');
// usage: node drv.js step1 step2 ... ; step = a:<data-a>[:<n>] | w:<ms> | s:<name> | e:<js>
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.VW||1440), height: +(process.env.VH||900) }, deviceScaleFactor: +(process.env.DSF||1) });
  await p.addInitScript(() => { window.DT_LOCAL = true; });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text().slice(0,200)); });
  await p.goto('http://localhost:' + (process.env.PORT || 8765) + '/');
  await p.waitForTimeout(2500);
  for (const s of process.argv.slice(2)) {
    const [k, ...r] = s.split(':'); const v = r.join(':');
    if (k === 'a') { const [a, n] = v.split('@'); await p.evaluate(([a, n]) => { const els = [...document.querySelectorAll(`[data-a="${a}"]`)]; const e = els[+(n||0)]; if (!e) return 'no ' + a; e.click(); }, [a, n]); await p.waitForTimeout(600); }
    else if (k === 'h') { const [x,y]=v.split(',').map(Number); await p.mouse.move(x,y); await p.waitForTimeout(900); }
    else if (k === 'c') { const [x,y,w,hh,n]=v.split(','); await p.screenshot({ path: 'shots/'+n+'.png', clip:{x:+x,y:+y,width:+w,height:+hh} }); }
    else if (k === 'J') { const sel = await p.evaluate(v); const pt = await p.evaluate(sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; }, sel); if (pt) { await p.mouse.move(pt[0], pt[1]); await p.waitForTimeout(1200); } else console.log('nohover', sel); }
    else if (k === 'H') { const pt = await p.evaluate(sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; }, v); if (pt) { await p.mouse.move(pt[0], pt[1]); await p.waitForTimeout(1200); } else console.log('nohover', v); }
    else if (k === 'W') { const [x,y,dy]=v.split(',').map(Number); await p.mouse.move(x,y); for (let i=0;i<5;i++){ await p.mouse.wheel(0,dy); await p.waitForTimeout(120);} await p.waitForTimeout(1500); }
    else if (k === 'D') { const [x,y,dx]=v.split(',').map(Number); await p.mouse.move(x,y); await p.mouse.down(); for (let i=1;i<=20;i++){ await p.mouse.move(x+dx*i/20,y); await p.waitForTimeout(16);} await p.mouse.up(); await p.waitForTimeout(2000); }
    else if (k === 'w') await p.waitForTimeout(+v);
    else if (k === 's') await p.screenshot({ path: 'shots/' + v + '.png' });
    else if (k === 'e') console.log(await p.evaluate(v));
    else if (k === 'f') console.log(await p.evaluate(require('fs').readFileSync(v, 'utf8')));
    else if (k === 'l') console.log(await p.evaluate(() => [...document.querySelectorAll('[data-a]')].filter(e=>e.offsetParent).map(e => e.dataset.a + (e.dataset.v ? '='+e.dataset.v : '') + ':' + e.textContent.trim().replace(/\s+/g,' ').slice(0,40)).join('\n')));
  }
  await b.close();
})();
