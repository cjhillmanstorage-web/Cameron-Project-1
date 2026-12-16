// Card-look survey: one battle per faction. Shots of the hand, the board with ally and enemy units in several states,
// the incoming cards, hover cards and the Alt zoom; plus the 3D card faces themselves, saved flat from their canvases.
const { browser, page } = require('../ascension/harness/h');
const fs = require('fs'), path = require('path');
const FAC = process.env.FAC || 'D', ENC = process.env.ENC || 'bats', OUT = path.join(__dirname, 'raw');
const shot = (p, n, o = {}) => p.screenshot({ path: path.join(OUT, `${FAC}_${n}.png`), ...o });
(async () => {
  const b = await browser(); const p = await page(b, { asc: 1, dsf: 2 });
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=battle] >> visible=true'); await p.waitForTimeout(300);
  // the faction under test goes to the AI seat (P2), which no account lock applies to; we look through P2's eyes
  await p.click(`[data-a=sfac][data-i="1"][data-v="${FAC}"] >> visible=true`).catch(e => console.log('fac1', e.message)); await p.waitForTimeout(300);
  await p.selectOption('#enc', ENC).catch(e => console.log('enc', e.message)); await p.waitForTimeout(300);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.mouse.move(1430, 640);
  await p.evaluate(() => { DEMO.UI.pi = 1; DEMO.render(); World3D.focus(E.lanesOf(DEMO.S.G, 1), true); });
  // end turns until an enemy unit is incoming (at most 3 rounds)
  const ghost = () => p.evaluate(() => DEMO.S.G.intents.some(I => !I.done && !I.hidden && CARDS[DEMO.S.G.c[I.uid].id].type === 'unit'));
  for (let k = 0; k < 3 && !(await ghost()); k++) {
    const r0 = await p.evaluate(() => DEMO.S.G.round); await p.keyboard.press('e');
    for (let w = 0; w < 80; w++) { await p.waitForTimeout(500); if (await p.evaluate(r => DEMO.S.G.round > r && DEMO.S.G.phase === 'main', r0)) break; }
  }
  await p.waitForTimeout(3000);
  await shot(p, 'start');
  // the hand: the strip along the bottom
  const hb = await p.evaluate(() => { const rs = [...document.querySelectorAll('.hand .card')].map(c => c.getBoundingClientRect()); const x0 = Math.min(...rs.map(r => r.left)), y0 = Math.min(...rs.map(r => r.top)), x1 = Math.max(...rs.map(r => r.right)); return { x: Math.max(0, x0 - 12), y: Math.max(0, y0 - 12), width: x1 - x0 + 24, height: innerHeight - y0 + 12 }; });
  await shot(p, 'hand', { clip: hb });
  // units on the board: ally units of this faction in P1's lanes, enemy units across from them, in several states
  const placed = await p.evaluate(F => {
    const G = DEMO.S.G, L = E.lanesOf(G, 1), C = Object.values(CARDS);
    const gl = new Set(G.intents.map(I => I.lane).filter(l => l != null));
    const al = C.filter(d => d.fac === F && d.type === 'unit' && !d.token && !d.enemy && d.rar !== 'S');
    const pick = (arr, n, f) => { const out = [], seen = new Set(); for (const d of arr.filter(f)) { if (out.length >= n) break; if (!seen.has(d.id)) { seen.add(d.id); out.push(d); } } return out; };
    const allies = [...pick(al, 2, d => (d.kw || []).length), ...pick(al, 2, d => !(d.kw || []).length && d.text)].slice(0, 4);
    const ens = [...new Set(Object.values(G.foes || {}).flatMap(f => (f.deck || []).concat(f.disc || [])).map(u => G.c[u].id))].map(id => CARDS[id]).filter(d => d.type === 'unit');
    const more = C.filter(d => d.enemy && d.type === 'unit' && (d.kw || []).length > 1);
    const enemies = [...ens, ...more].filter((d, i, a) => a.findIndex(x => x.id === d.id) === i).slice(0, 4);
    const lanes = L.filter(l => !gl.has(l)); const out = [];
    allies.forEach((d, i) => { const l = lanes[i]; if (l == null || G.ally[l]) return; const u = E.mk(G, d.id, 1); E.enter(G, u, 'a', l);
      if (i === 1) G.c[u].dmg = Math.max(1, (d.def || 2) - 1); if (i === 2) E.mod(G, u, { atk: 2, def: 1, until: 'battle', label: '+2 Atk, +1 Def' }); if (i === 3) E.status(G, u, 'shield', 2);
      G.c[u].entered = G.round - 1; out.push(['ally', d.name, ['plain', 'damaged', 'buffed', 'shielded'][i]]); });
    enemies.forEach((d, i) => { const l = lanes[i]; if (l == null || G.enemy[l]) return; const u = E.mk(G, d.id, E.foeFor(G, 1)); G.c[u].for = 1; E.enter(G, u, 'e', l);
      if (i === 1) G.c[u].dmg = 1; if (i === 2) E.status(G, u, 'weak', 1); if (i === 3) E.status(G, u, 'stun', 1); out.push(['enemy', d.name, ['plain', 'damaged', 'weakened', 'stunned'][i]]); });
    G.events = []; DEMO.render(); World3D.focus(L, true); return out;
  }, FAC);
  console.log(FAC, JSON.stringify(placed));
  await p.mouse.move(1430, 640); await p.waitForTimeout(6000);
  await shot(p, 'board');
  // the 3D card faces, flat, straight from their canvases
  const faces = await p.evaluate(() => {
    const st = World3D.state, out = [];
    const grab = (v, kind) => { const t = v.tex; if (!t || !t.userData || !t.userData.c) return; out.push({ kind, id: (t.userData.o || {}).id, url: t.userData.c.toDataURL('image/png') }); };
    for (const [, v] of st.units) grab(v, v.side === 'a' ? 'ally' : 'enemy');
    for (const [, v] of st.ghosts) grab(v, 'incoming');
    return out;
  });
  for (const f of faces) fs.writeFileSync(path.join(OUT, `${FAC}_tex_${f.kind}_${f.id}.png`), Buffer.from(f.url.split(',')[1], 'base64'));
  console.log(FAC, 'faces', faces.map(f => f.kind + ':' + f.id).join(' '));
  // hover cards: a hand card, an ally unit, an enemy unit, an intent
  const tipOf = async (sel, n) => {
    const el = await p.$(sel); if (!el) { console.log('no', sel); return; }
    await p.mouse.move(1430, 640); await p.waitForTimeout(300); await el.hover({ force: true }).catch(() => {}); await p.waitForTimeout(1200);
    const t = await p.$('#tip:not([hidden])'); if (t) await t.screenshot({ path: path.join(OUT, `${FAC}_tip_${n}.png`) }); else console.log('no tip', n);
  };
  await tipOf('.hand .card', 'hand');
  await tipOf('.sp.a:not(.far) .u[data-h]', 'ally');
  await tipOf('.sp.e:not(.far) .u[data-h]', 'enemy');
  await tipOf('.intent[data-h] .ic', 'intent');
  // Alt zoom over a hand card
  const hc = await p.$$('.hand .card'); if (hc[2]) { await hc[2].hover({ force: true }); await p.keyboard.down('Alt'); await p.waitForTimeout(900); const z = (await p.$('#zoom:not([hidden]) .card')) || (await p.$('#zoom:not([hidden])')); if (z) await z.screenshot({ path: path.join(OUT, `${FAC}_zoom.png`) }); else console.log('no zoom'); await p.keyboard.up('Alt'); }
  console.log(FAC, 'errors', p.errs.slice(-3));
  await b.close();
})();
