// The two picture settings: a run at floor 1 with the defaults (models Fine, scenery Chunky) and swapped, the intro,
// a single battle indoors, and the deck and graveyard counts.
const { browser, page, shot } = require('./h');
const away = p => p.mouse.move(1430, 640);
(async () => {
  const b = await browser(); const p = await page(b, { asc: 1 });
  console.log('defaults', await p.evaluate(() => [World3D.pixel('models'), World3D.pixel('scenery')]));
  await shot(p, 'tiers_intro', 4000);
  await p.click('[data-a=gosolo] >> visible=true'); await p.waitForTimeout(500);
  await p.click('[data-a=smode][data-v=run] >> visible=true'); await p.waitForTimeout(300);
  await p.click('[data-a=start] >> visible=true'); await p.waitForTimeout(2500);
  await p.click('[data-a=mullgo] >> visible=true').catch(() => {}); await away(p);
  await shot(p, 'tiers_default', 7000);
  await p.selectOption('#pix-models', 'pixel'); await p.selectOption('#pix-scenery', 'crisp'); await away(p);
  await shot(p, 'tiers_swapped', 6000);
  console.log('after', await p.evaluate(() => [World3D.pixel('models'), World3D.pixel('scenery'), localStorage.getItem('dt3d-models'), localStorage.getItem('dt3d-scenery')]));
  // single battle indoors
  await p.selectOption('#pix-models', 'crisp'); await p.selectOption('#pix-scenery', 'chunky');
  await p.click('[data-a=menu] >> visible=true').catch(e => console.log('menu', e.message.slice(0, 60))); await p.waitForTimeout(1000);
  console.log(p.errs);
  await b.close();
})();
