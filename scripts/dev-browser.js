// Opens the game in a headless browser signed in as an account, starts a battle with the developer console (window.DEV),
// runs any steps you give it, and saves a screenshot. See docs/dev-tools.md.
// Usage: node scripts/dev-browser.js [options]
//   --as NAME        the account to sign in as (default Claude-Dev; made as a developer if it doesn't exist yet)
//   --base URL       the server (default http://127.0.0.1:8787), which needs DEV_KEY as for scripts/dev.js
//   --enc ID         start a single battle against this encounter (default scrappers); --run ASC starts a Full run instead
//   --rulers ID,ID   rulers for the seats
//   --scenario FILE  build the battle from a scenario file instead (docs/dev-tools.md); --enc and --rulers then add to it
//   --tools          open the Dev tools panel (otherwise even its button is hidden, so the screen is exactly a player's)
//   --tab NAME       the panel's tab: battle, cards, units, foes, scen, run
//   --ai             AI teammates play every seat, yours too
//   --eval JS        run this in the page after the start (repeatable), e.g. "DEV.give('d_tracker')"
//   --wait MS        wait this long before the screenshot (default 1500)
//   --shot FILE      the screenshot (default dev-shot.png in the scratch folder or the current folder)
//   --size WxH       window size (default 1600x900)
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; }, flag = k => args.includes('--' + k);
const all = k => args.flatMap((a, i) => (a === '--' + k ? [args[i + 1]] : []));
const base = (opt('base') || process.env.DT_BASE || 'http://127.0.0.1:8787').replace(/\/+$/, '');
const die = m => { console.error(m); process.exit(1); };

function devKey() {
  if (process.env.DEV_KEY) return process.env.DEV_KEY;
  try { const m = fs.readFileSync(path.join(__dirname, '..', '.dev.vars'), 'utf8').match(/^\s*DEV_KEY\s*=\s*"?([^"\n]*)"?/m); return m ? m[1] : ''; } catch (e) { return ''; }
}
async function dev(method, p, body) {
  const key = devKey(); if (!key) die('No DEV_KEY: run node scripts/dev.js keygen and restart npm run dev.');
  const r = await fetch(base + '/api/dev/' + p, { method, headers: { 'Content-Type': 'application/json', 'X-Dev-Key': key }, body: body ? JSON.stringify(body) : undefined }).catch(e => die(`Could not reach ${base}: ${e.message}`));
  return { ok: r.ok, status: r.status, j: await r.json().catch(() => null) };
}

(async () => {
  const name = opt('as') || 'Claude-Dev';
  let t = await dev('POST', 'token', { name });
  if (t.status === 404 && t.j && t.j.error === 'No such account.') {
    await dev('POST', 'create', { name, pass: crypto.randomBytes(12).toString('base64url'), dev: true });
    t = await dev('POST', 'token', { name });
  }
  if (!t.ok) die(`Could not sign in as ${name}: ${t.status} ${(t.j && t.j.error) || ''}`);
  const { token, dev: isDev } = t.j;

  const { chromium } = require('playwright');
  const [w, h] = (opt('size') || '1600x900').split('x').map(Number);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  page.on('pageerror', e => errs.push('page error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await page.addInitScript(([tok, nm, d]) => { if (!sessionStorage.getItem('dt-dev-once')) { localStorage.clear(); localStorage.setItem('dragon-tower-account-1', JSON.stringify({ token: tok, name: nm, dev: d })); sessionStorage.setItem('dt-dev-once', '1'); } }, [token, t.j.name, isDev]);
  await page.goto(base + '/', { waitUntil: 'load' });
  // Wait until the page has asked the server who this is (window.DEV appears for developers).
  await page.waitForFunction(() => window.DEMO && document.querySelector('#app') && !document.querySelector('.loading'), null, { timeout: 20000 });
  await page.waitForTimeout(800);
  if (!isDev) console.log(`${name} is not a developer: window.DEV is ${await page.evaluate(() => typeof window.DEV)}.`);
  else {
    const start = { mode: opt('run') ? 'run' : 'battle', asc: +(opt('run') || 1), enc: opt('enc') || 'scrappers', tools: flag('tools'), speed: 'fast' };
    if (opt('rulers')) start.rulers = opt('rulers').split(',');
    if (opt('scenario')) {
      const t = fs.readFileSync(opt('scenario'), 'utf8'), sc = opt('scenario').endsWith('.js') ? require('vm').runInNewContext('(' + t.trim().replace(/;$/, '') + ')') : JSON.parse(t);
      if (opt('enc')) sc.enc = opt('enc'); if (start.rulers) sc.rulers = start.rulers;
      await page.evaluate(([sc, tools]) => { window.DEMO.UI.tools = tools; window.DEV.scenario(sc); window.DEV.speed('fast'); }, [sc, start.tools]);
    } else await page.evaluate(o => { window.DEV.start(o); }, start);
    if (opt('tab')) await page.evaluate(t => { window.DEMO.UI.dvTab = t; window.DEMO.render(); }, opt('tab'));
    if (flag('ai')) await page.evaluate(() => window.DEV.ai(true));
    if (!start.tools) await page.addStyleTag({ content: '[data-a="tools"]{display:none!important}' });
    await page.waitForTimeout(500);
    for (const js of all('eval')) { const out = await page.evaluate(js).catch(e => 'error: ' + e.message); console.log(`> ${js}\n${out === undefined ? '' : JSON.stringify(out)}`); }
  }
  await page.waitForTimeout(+(opt('wait') || 1500));
  const shot = opt('shot') || 'dev-shot.png';
  await page.screenshot({ path: shot });
  const G = await page.evaluate(() => window.DEMO.S.G && { round: window.DEMO.S.G.round, phase: window.DEMO.S.G.phase, life: window.DEMO.S.G.life, elife: window.DEMO.S.G.elife });
  console.log(`Screenshot: ${path.resolve(shot)}${G ? `\nBattle: round ${G.round}, ${G.phase}, party life ${G.life}, enemy life ${G.elife}` : ''}`);
  if (errs.length) console.log('\nErrors in the page:\n  ' + errs.join('\n  '));
  await browser.close();
  process.exitCode = errs.length ? 2 : 0;
})();
