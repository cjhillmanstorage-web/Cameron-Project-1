#!/usr/bin/env node
// Packs the 3D table as a stand-alone page for claude.ai artifacts: relative paths, no game server.
// No accounts (the collection stays in the browser), no testing tools, and online play over the
// artifact's own "room" in place of the worker's lobby.
// Usage: node scripts/artifact3d.js <out dir> [share url]
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), pub = path.join(root, 'public');
const out = path.resolve(process.argv[2] || path.join(root, 'dist', 'table'));
const share = process.argv[3] || '';

fs.rmSync(out, { recursive: true, force: true });
const copy = rel => { const to = path.join(out, rel); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(pub, rel), to); };
['style.css', 'cardkit.js', 'foes.js', 'cards.js', 'campaign.js', 'art.js', 'engine.js', 'bot.js', 'net.js',
  '3d/style.css', '3d/world.js', '3d/tower.js', '3d/ui.js', '3d/vendor/three.min.js', 'art/index.js',
  ...fs.readdirSync(path.join(pub, 'fac')).map(f => 'fac/' + f),
  ...fs.readdirSync(path.join(pub, 'art')).filter(f => f.endsWith('.png')).map(f => 'art/' + f)].forEach(copy);

// The lobby: the page's room on claude.ai, which offers the calls room.js gives on the game server.
fs.writeFileSync(path.join(out, 'room.js'), `// Online play inside a claude.ai artifact: the artifact's room stands in for the game server's lobby.
(() => {
  const wait = ms => new Promise(r => setTimeout(r, ms, null));
  async function connect() {
    try {
      if (!window.claude || typeof window.claude.use !== 'function') return null;
      const room = await Promise.race([window.claude.use('room'), wait(20000)]);
      return room || null;
    } catch (e) { return null; }
  }
  window.ROOM = { connect };
})();
`);

let html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
const swap = (a, b) => { if (!html.includes(a)) throw new Error('index.html changed: ' + a); html = html.split(a).join(b); };
swap('<title>The Dragon Tower</title>', '<title>The Dragon Tower</title>\n<meta name="claude:search" content="The Dragon Tower, a co-op fantasy card battler for two to four players (solo with AI teammates, or together online), played on a 3D ring-shaped war table in a moonlit tower room with pixel-art cards. Pick a faction and ruler, build a deck, and fight up the tower floor by floor, solo or online, each player on their own screen. A lane-based deckbuilding card game in the style of a medieval RPG.">');
swap('href="/style.css"', 'href="style.css"');
swap('href="/3d/style.css"', 'href="3d/style.css"');
swap("window.ART_BASE = '/';", `window.ART_BASE = ''; window.DT_LOCAL = true;${share ? ` window.DT_SHARE_URL = ${JSON.stringify(share)};` : ''}`);
html = html.replace(/src="\/(?:3d\/)?/g, m => m.replace('"/', '"'));
swap('  <p>The Dragon Tower is a playtest build. Names, numbers and art can still change.</p>\n', '');
swap(' <b>Testing tools</b> pause or step the Queue, add mana, draw, and force a win or loss.', '');
swap('Anyone with the link can join; nobody needs an account.', 'Anyone who can open this page while signed in to claude.ai can join.');
swap('    <li>Not in this build yet: timers, player accounts (seats are matched by name) and a lasting collection.</li>\n', '    <li>Your collection, rulers and decks are kept in this browser. Seats are matched by name.</li>\n');
// An artifact holds at most 512 files, and the art alone is 499: the classic scripts go out as one file, in page order.
const order = [...html.matchAll(/<script defer src="([^"?]+)(?:\?[^"]*)?"><\/script>\n/g)].filter(m => !m[1].startsWith('3d/'));
// Pictures are asked for by plain path (no ?v= hash): an artifact's files are served per version.
const extra = { 'art/index.js': '\nwindow.PIXV = [];' };
fs.writeFileSync(path.join(out, 'game.js'), order.map(m => `// ---- ${m[1]} ----\n${fs.readFileSync(path.join(out, m[1]), 'utf8')}${extra[m[1]] || ''}\n;`).join('\n'));
order.forEach((m, i) => { html = html.replace(m[0], i ? '' : '<script defer src="game.js"></script>\n'); fs.rmSync(path.join(out, m[1])); });
fs.rmSync(path.join(out, 'fac'), { recursive: true, force: true });
if (/(?:src|href)="\//.test(html)) throw new Error('an absolute path is left in index.html');
fs.writeFileSync(path.join(out, 'index.html'), html);

let n = 0; (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(path.join(d, f.name)) : n++; })(out);
console.log(`${n} files in ${out}`);
