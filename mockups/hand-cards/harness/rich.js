const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', e => console.log('ERR', e.message));
await p.addInitScript(() => { window.DT_LOCAL = true; });
await p.goto('http://localhost:8771/'); await p.waitForTimeout(2500);
console.log(await p.evaluate(() => { const R = window.DEMO.ref, C = window.CARDS; const out = []; let bad = 0;
 for (const id in C) { const d = C[id]; if (d.type === 'ruler') continue; const div = document.createElement('div'); div.innerHTML = R.cardFace(d);
  const tx = div.querySelector('.tx'); if (!tx) continue; const h = tx.innerHTML; if (/[\u0001\u0002]|&amp;#|<i class="tgi[^>]*><b|<b[^>]*><i/.test(h)) { bad++; out.push('BAD ' + id + ' ' + h.slice(0, 300)); }
  if (['d_smoulder','d_towerkeeper','d_skyherald','s_longsword','s_rescue'].some(x => id.startsWith(x)) || /deal|mana/.test(tx.textContent) && out.length < 40)
   out.push(id + ': ' + [...tx.children].slice(1).map(s => s.innerHTML.replace(/<svg.*?<\/svg>/g, '').replace(/<i class="dmg"[^>]*><\/i>/g, '[BOW]').replace(/<i class="mn">(\w+)<\/i>/g, '[M$1]').replace(/<i class="tgi (\w+)">([^<]*)<\/i>/g, '[$1:$2]').replace(/<b class="kwb">([^<]*)<\/b>/g, '*$1*').replace(/<span class="tok">([^<]*)<\/span>/g, '$1')).join(' | '));
 }
 return 'bad=' + bad + '\n' + out.join('\n'); }));
await b.close(); })();
