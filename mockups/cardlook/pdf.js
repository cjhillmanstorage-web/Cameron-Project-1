const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://' + path.join(__dirname, 'cardlook.html')); await p.waitForTimeout(1500);
  await p.pdf({ path: path.join(__dirname, 'card-look-survey.pdf'), format: 'A4', landscape: true, printBackground: true }); await b.close(); })();
