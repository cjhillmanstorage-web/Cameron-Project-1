// Screenshot harness for the Ascension work: the real game served by wrangler dev at 127.0.0.1:8787.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || path.join(__dirname, '..', 'shots');
fs.mkdirSync(OUT, { recursive: true });
async function browser() { return chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); }
async function page(b, { w = 1440, h = 900, dsf = 1, asc = null } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf });
  const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') p.errs.push(m.text()); });
  if (asc) await p.addInitScript(a => { localStorage.setItem('dragon-tower-ascension', String(a)); }, asc);
  await p.goto('http://127.0.0.1:8787/'); await p.waitForTimeout(1500);
  await p.waitForSelector('input:visible', { timeout: 90000 }); const ins = p.locator('input:visible'); await ins.nth(0).fill('Asc' + Math.floor(Math.random() * 1e8)); await ins.nth(1).fill('pass12345');
  await p.click('[data-a=accgo]'); await p.waitForTimeout(1800);
  return p;
}
const shot = async (p, name, wait = 900) => { await p.waitForTimeout(wait); await p.screenshot({ path: path.join(OUT, name + '.png') }); console.log('shot', name, p.errs.length ? p.errs.slice(-3) : ''); };
module.exports = { browser, page, shot, OUT };
