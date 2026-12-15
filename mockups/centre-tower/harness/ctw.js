// Mock-up harness: the game with the centre tower patched in (served copies; the game's files are untouched)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = '/home/user/Cameron-Project-1', OUT = process.env.OUT || path.join(__dirname, 'shots/ctw');
fs.mkdirSync(OUT, { recursive: true });
async function patched() {
  const m = await import(ROOT + '/mockups/centre-tower/patch.mjs');
  const [w, u] = m.mockHooks(m.patchWorld(fs.readFileSync(ROOT + '/public/3d/world.js', 'utf8')), m.patchUi(fs.readFileSync(ROOT + '/public/3d/ui.js', 'utf8')));
  return { w, u, ct: fs.readFileSync(ROOT + '/mockups/centre-tower/centre-tower.js', 'utf8') };
}
async function page(b, P, { solo = false, w = 1280, h = 800 } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
  const js = body => r => r.fulfill({ body, contentType: 'application/javascript' });
  await p.route('**/3d/world.js', js(P.w)); await p.route('**/3d/ui.js', js(P.u)); await p.route('**/3d/centre-tower.js', js(P.ct));
  if (solo) await p.addInitScript(() => { window.MOCK_SOLO = 1; });
  await p.goto('http://127.0.0.1:8787/'); await p.waitForTimeout(1500);
  const ins = p.locator('input:visible'); await ins.nth(0).fill('Ctw' + Date.now() % 1e6); await ins.nth(1).fill('pass12345');
  await p.click('[data-a=accgo]'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const o = World3D.sync; World3D.sync = (G, x) => o(G, x && window.MOCK ? { ...x, ...window.MOCK } : x); });
  return p;
}
async function battle(p, n) {
  await p.click('[data-a=gosolo] >> visible=true');
  if (n === 1) await p.evaluate(() => { DEMO.S.setup.n = 1; });
  else await p.click(`[data-a=sn][data-v="${n}"] >> visible=true`);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(1200);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await p.waitForTimeout(1500);
}
const set = (p, fn, arg) => p.evaluate(fn, arg);
const shot = async (p, name, wait = 900) => { await p.waitForTimeout(wait); await p.screenshot({ path: path.join(OUT, name + '.png') }); console.log('shot', name); };
module.exports = { patched, page, battle, set, shot, OUT };
