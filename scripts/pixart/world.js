// Backgrounds ("biomes"), set pieces and the scene builder.
// A biome draws a far layer and a mid layer in the 100 x 60 space, and says where its light comes
// from so the characters can be lit to match. Feet stand around y = 54.
'use strict';
{
  const { rnd, rr, pick, mix, shade: sh, rgba, P, SK, E, R, LG, RG, poly, line, light, tint, at, star, M } = PX;

  // ---------- painting helpers ----------
  const sky = (c, ...cols) => R(c, -60, -60, 220, 180, LG(c, 0, 0, 0, 46, ...cols));
  const stars = (c, n, col = '#e6f0ff', h = 34) => { for (let i = 0; i < n; i++) R(c, rnd() * 100, rnd() * h, .45, .45, rgba(col, .35 + rnd() * .65)); };
  const moon = (c, x, y, r, col = '#f4f7ff', halo = '#a9c8e8', crescent) => {
    E(c, x, y, r * 2.4, r * 2.4, RG(c, x, y, r * 2.4, rgba(halo, .5), rgba(halo, .12), rgba(halo, 0)));
    if (crescent) { c.save(); c.beginPath(); c.rect(-60, -60, 220, 180); c.arc(x - r * .45, y - r * .3, r * .92, 0, 7, true); c.clip(); }
    E(c, x, y, r, r, RG(c, x - r * .3, y - r * .3, r * 1.2, '#ffffff', col, sh(col, -.2))); if (crescent) c.restore();
    else for (const [dx, dy, s] of [[-.3, -.2, .2], [.3, .3, .14], [.1, -.4, .1]]) E(c, x + dx * r, y + dy * r, r * s, r * s, rgba(sh(col, -.3), .6));
  };
  const sun = (c, x, y, r, col = '#fff6dc') => { E(c, x, y, r * 3, r * 3, RG(c, x, y, r * 3, rgba(col, .85), rgba(col, .25), rgba(col, 0))); E(c, x, y, r, r, col); };
  const cloud = (c, x, y, s, col = '#d8eef8', hi = '#ffffff') => { for (const [dx, dy, r] of [[0, 0, 4], [4, -1.5, 4.6], [8.5, 0, 3.8], [3, 1.4, 3.6], [6, 1.6, 3.4]]) E(c, x + dx * s, y + dy * s, r * s * 1.25, r * s * .75, col); for (const [dx, dy, r] of [[0, -.6, 3.6], [4, -2.1, 4.2], [8.5, -.6, 3.4]]) E(c, x + dx * s, y + dy * s, r * s * 1.2, r * s * .6, hi); };
  const ridge = (c, y, amp, col, n = 8, rough = 1) => { let d = `M-10 70 L-10 ${y}`; for (let i = 0; i <= n; i++) d += ` L${-10 + 120 * i / n} ${y + (rnd() - .5) * amp + (i % 2 ? -amp * .3 * rough : 0)}`; P(c, d + ' L110 70 Z', col); };
  const hillsSmooth = (c, y, amp, col) => { let d = `M-10 70 L-10 ${y}`; const n = 5; let px = -10, py = y; for (let i = 1; i <= n; i++) { const x = -10 + 120 * i / n, yy = y + (rnd() - .5) * amp; d += ` Q${(px + x) / 2} ${Math.min(py, yy) - amp * .5} ${x} ${yy}`; px = x; py = yy; } P(c, d + ' L110 70 Z', col); };
  const pines = (c, y, col, n = 30, h0 = 7, h1 = 15, col2) => { for (let i = 0; i < n; i++) { const x = -4 + i * 108 / n + rr(-1.5, 1.5), h = rr(h0, h1), w = h * .32; c.fillStyle = PX.reg(col2 && rnd() > .5 ? col2 : col); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x, y - h); c.lineTo(x + w, y); c.fill(); c.beginPath(); c.moveTo(x - w * .75, y - h * .42); c.lineTo(x, y - h * 1.08); c.lineTo(x + w * .75, y - h * .42); c.fill(); } };
  const roundTrees = (c, y, col, n = 14, r0 = 3, r1 = 6, col2) => { for (let i = 0; i < n; i++) { const x = -4 + i * 108 / n + rr(-2, 2), r = rr(r0, r1); R(c, x - .5, y - r, 1, r, sh(col, -.3)); E(c, x, y - r * 1.4, r, r * .9, col2 && rnd() > .5 ? col2 : col); E(c, x + r * .3, y - r * 1.6, r * .55, r * .45, sh(col, .15)); } };
  const grass = (c, y0, y1, cols, n = 80, h = 2) => { for (let i = 0; i < n; i++) { const x = rnd() * 100, y = y0 + rnd() * (y1 - y0), hh = (.8 + rnd()) * h; c.fillStyle = PX.reg(pick(cols)); c.beginPath(); c.moveTo(x - .35, y); c.lineTo(x + (rnd() - .5), y - hh); c.lineTo(x + .35, y); c.fill(); } };
  const flowers = (c, y0, y1, cols, n = 30) => { for (let i = 0; i < n; i++) E(c, rnd() * 100, y0 + rnd() * (y1 - y0), .4, .4, cols[i % cols.length]); };
  const ground = (c, y, top, bot, wav = 1.5) => P(c, `M-10 ${y + 1} C20 ${y - wav} 50 ${y + wav} 110 ${y - .5} L110 70 L-10 70 Z`, LG(c, 0, y, 0, 60, top, bot));
  const flag = (c, x, y, h, col, c2 = M.gold, dir = 1) => { R(c, x - .3, y - h, .6, h, '#5a4a3a'); P(c, `M${x} ${y - h} L${x + 5 * dir} ${y - h + 1.2} L${x + 4 * dir} ${y - h + 2.2} L${x + 5.4 * dir} ${y - h + 3.2} L${x} ${y - h + 3.4} Z`, col); R(c, x, y - h + 1.6, 3.6 * dir, .4, c2); };
  const crenel = (c, x0, x1, y, h, col, hi, mw = 3, gap = 2) => { R(c, x0, y, x1 - x0, h, LG(c, 0, y, 0, y + h, hi, col)); for (let x = x0; x < x1; x += mw + gap) R(c, x, y - 2.2, mw, 2.4, hi); for (let x = x0; x < x1; x += 4) for (let yy = y + 1.6; yy < y + h; yy += 2.4) R(c, x + ((yy / 2.4 | 0) % 2 ? 2 : 0), yy, .3, 1.6, rgba(sh(col, -.4), .5)); };
  const towerS = (c, x, y, w, h, col, roof, win = '#ffd27a', pen) => { R(c, x - w / 2, y - h, w, h, LG(c, x - w / 2, 0, x + w / 2, 0, sh(col, -.3), col, sh(col, .15))); if (roof) P(c, `M${x - w / 2 - 1} ${y - h} L${x} ${y - h - w * 1.3} L${x + w / 2 + 1} ${y - h} Z`, LG(c, x - w, 0, x + w, 0, sh(roof, -.3), roof)); else for (let i = 0; i < 3; i++) R(c, x - w / 2 + i * w / 2.5, y - h - 1.6, w / 5, 1.8, col); if (win) for (let yy = y - h + 3; yy < y - 3; yy += 5) R(c, x - .5, yy, 1, 1.8, win); if (pen) flag(c, x, y - h - w * 1.3, 3, pen); };
  const arch = (c, x, y, w, h, fill) => P(c, `M${x - w / 2} ${y} L${x - w / 2} ${y - h + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h + w / 2} L${x + w / 2} ${y} Z`, fill);
  const pillar = (c, x, y0, y1, w, col) => { R(c, x - w / 2, y0, w, y1 - y0, LG(c, x - w / 2, 0, x + w / 2, 0, sh(col, -.4), col, sh(col, .2), sh(col, -.2))); R(c, x - w / 2 - .8, y0, w + 1.6, 1.6, sh(col, .15)); R(c, x - w / 2 - .8, y1 - 1.6, w + 1.6, 1.6, sh(col, -.1)); for (let i = 1; i < 3; i++) R(c, x - w / 2 + i * w / 3, y0 + 1.6, .3, y1 - y0 - 3.2, rgba(sh(col, -.5), .5)); };
  const flagstones = (c, y, col, line_ = sh(col, -.35)) => { R(c, -10, y, 120, 30, LG(c, 0, y, 0, 60, sh(col, .1), col, sh(col, -.4))); for (let yy = y + 1.4, k = 0; yy < 62; yy += 1.6 + k * .7, k++) { R(c, -10, yy, 120, .3, rgba(line_, .7)); for (let x = (k % 2) * 3 - 6; x < 106; x += 5 + k * 1.4) R(c, x, yy, .3, 1.6 + k * .7, rgba(line_, .6)); } };
  const brick = (c, y0, y1, col, ln = sh(col, -.4)) => { R(c, -10, y0, 120, y1 - y0, col); for (let y = y0; y < y1; y += 3) { R(c, -10, y, 120, .3, rgba(ln, .7)); for (let x = (y / 3 | 0) % 2 ? -3 : 0; x < 100; x += 6) R(c, x, y, .3, 3, rgba(ln, .6)); } };
  const fog = (c, y, h, col, a = .3) => R(c, -10, y - h, 120, h * 2, LG(c, 0, y - h, 0, y + h, rgba(col, 0), rgba(col, a), rgba(col, 0)));
  const candle = (c, x, y, h, wax = '#e8dcc0', fl = '#ffd27a') => { R(c, x - .6, y - h, 1.2, h, wax); R(c, x - .6, y - h, .4, h, '#ffffff'); E(c, x, y - h - .9, .55, 1, sh(fl, -.1)); E(c, x, y - h - .7, .3, .55, sh(fl, .5)); };
  const tomb = (c, x, y, s, col, kind) => { at(c, x, y, s, false, c => { if (kind === 'cross') { R(c, -.6, -7, 1.2, 7, col); R(c, -2.4, -5.4, 4.8, 1.2, col); } else { P(c, 'M-2.4 0 L-2.4 -5 C-2.4 -7.4 2.4 -7.4 2.4 -5 L2.4 0 Z', LG(c, -2.4, 0, 2.4, 0, sh(col, -.3), col, sh(col, .2))); R(c, -1.2, -4.4, 2.4, .4, sh(col, -.4)); R(c, -1, -3.4, 2, .4, sh(col, -.4)); } }); };
  const deadTree = (c, x, y, s, col) => at(c, x, y, s, false, c => { line(c, [[0, 0], [.4, -8], [-1, -14], [-4, -19]], col, 2.2); line(c, [[.2, -9], [4, -13], [6, -18]], col, 1.4); line(c, [[-1, -14], [1, -18]], col, .9); line(c, [[4, -13], [7.6, -13.6]], col, .8); line(c, [[-2.6, -17], [-6, -17.6]], col, .8); });
  const lantern = (c, x, y, col = '#ffd27a') => { SK(c, `M${x} ${y - 3} L${x} ${y - 1.4}`, '#3a3440', .4); R(c, x - 1, y - 1.4, 2, 2.6, col); R(c, x - 1.2, y - 1.6, 2.4, .5, '#3a3440'); R(c, x - 1.2, y + 1, 2.4, .5, '#3a3440'); };
  const banner = (c, x, y, w, h, col, c2 = M.gold, emb = 'dragon') => { R(c, x - w / 2 - .6, y - .6, w + 1.2, .8, M.wood2); P(c, `M${x - w / 2} ${y} L${x + w / 2} ${y} L${x + w / 2} ${y + h} L${x} ${y + h - w * .35} L${x - w / 2} ${y + h} Z`, LG(c, x - w / 2, 0, x + w / 2, 0, sh(col, -.3), col, sh(col, .1))); R(c, x - w / 2, y + .6, w, .6, c2); PX.emblem(c, emb, x, y + h * .42, w / 7, c2); };
  const books = (c, x0, x1, y, h, seedcols) => { for (let x = x0; x < x1;) { const w = rr(.9, 1.7), hh = h * rr(.7, 1); R(c, x, y - hh, w - .2, hh, pick(seedcols)); R(c, x, y - hh + .6, w - .2, .3, rgba('#f2e6cc', .5)); x += w; } };
  const shelf = (c, x, y, w, h, wood, cols) => { R(c, x, y, w, h, LG(c, x, 0, x + w, 0, sh(wood, -.4), wood, sh(wood, -.4))); for (let yy = y + 1; yy < y + h - 2; yy += 5) { books(c, x + .8, x + w - .8, yy + 4.4, 4, cols); R(c, x + .4, yy + 4.4, w - .8, .7, sh(wood, .2)); } };
  const window_ = (c, x, y, w, h, glass, frame) => { arch(c, x, y, w + 1.6, h + 1.6, frame); arch(c, x, y - .8, w, h, glass); R(c, x - .25, y - h, .5, h, frame); R(c, x - w / 2, y - h * .45, w, .5, frame); };
  const mushroom = (c, x, y, s, cap = '#c0403a', dot = '#f2ece0') => at(c, x, y, s, false, c => { R(c, -.5, -2.4, 1, 2.4, '#e8dcc0'); P(c, 'M-2 -2 C-2 -4.4 2 -4.4 2 -2 Z', cap); E(c, -.7, -3, .35, .35, dot); E(c, .8, -3.4, .3, .3, dot); });
  const rock = (c, x, y, w, h, col) => P(c, `M${x - w / 2} ${y} C${x - w / 2} ${y - h * .7} ${x - w * .2} ${y - h} ${x + w * .1} ${y - h} C${x + w * .4} ${y - h} ${x + w / 2} ${y - h * .5} ${x + w / 2} ${y} Z`, LG(c, x - w / 2, 0, x + w / 2, 0, sh(col, -.3), col, sh(col, .2)));
  const reeds = (c, x, y, n, col) => { for (let i = 0; i < n; i++) { const xx = x + rr(-3, 3), h = rr(4, 9); SK(c, `M${xx} ${y} Q${xx + rr(-1, 1)} ${y - h / 2} ${xx + rr(-1.5, 1.5)} ${y - h}`, col, .45); if (rnd() > .6) E(c, xx + .2, y - h * .8, .5, 1.4, '#6a4a2a'); } };
  const water = (c, y, col, hi) => { R(c, -10, y, 120, 30, LG(c, 0, y, 0, 60, sh(col, .15), col, sh(col, -.35))); for (let i = 0; i < 26; i++) { const x = rnd() * 100, yy = y + 1 + rnd() * (60 - y); R(c, x, yy, rr(2, 6), .35, rgba(hi, .5)); } };
  Object.assign(PX, { sky, stars, moon, sun, cloud, ridge, hillsSmooth, pines, roundTrees, grass, flowers, ground, flag, crenel, towerS, arch, pillar, flagstones, brick, fog, candle, tomb, deadTree, lantern, banner, books, shelf, window_, mushroom, rock, reeds, water });


  // ---------- foreground framing ----------
  // Dark shapes close to the viewer at the edges of the picture, so the subject sits inside a frame
  // and the scene gains depth. Drawn in picture space (0..100 x 0..60), lit faintly from the key side.
  const FAM = { meadow: 'leaf', village: 'leaf', hedge: 'leaf', river: 'leaf', autumn: 'leaf', glade: 'leaf', deepwood: 'leaf', grove: 'leaf', fen: 'reed', swamp: 'reed',
    graveyard: 'dead', coven: 'dead', badlands: 'rock', battlefield: 'dead', isles: 'rock', hive: 'rock', roost: 'rock',
    castle: 'stone', ramparts: 'stone', spires: 'stone', tower: 'stone',
    hall: 'room', temple: 'room', library: 'room', lecture: 'room', inn: 'room', burrow: 'room', crypt: 'room', hexcrypt: 'room', foundry: 'room', arcane: 'room' };
  const tuft = (c, x, y, h, col, n = 7, lean = 0) => { for (let i = 0; i < n; i++) { const xx = x + rr(-3, 3), hh = h * rr(.5, 1), b = rr(-1.6, 1.6) + lean; c.fillStyle = PX.reg(col); c.beginPath(); c.moveTo(xx - .7, y + 2); c.quadraticCurveTo(xx + b * .3, y - hh * .5, xx + b, y - hh); c.quadraticCurveTo(xx + b * .2 + .3, y - hh * .4, xx + .7, y + 2); c.fill(); } };
  const leafy = (c, x, y, r, col, n = 9) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.3, d = r * Math.sqrt(rnd()); E(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .7, rr(1.4, 2.6), rr(.9, 1.5), col, rr(-.8, .8)); } };
  PX.fore = function (fam, lx, shc, key) {
    const d0 = shc, d1 = mix(shc, key, .12), d2 = mix(shc, key, .26), side = lx < 50 ? 1 : -1; // put the overhang on the side away from the light
    const X = x => side > 0 ? x : 100 - x;
    return c => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      const trunk = (x, w, col, col2) => P(c, `M${X(x - w)} 62 C${X(x - w * .7)} 40 ${X(x - w * .4)} 20 ${X(x - w * .8)} -2 L${X(x + w * .5)} -2 C${X(x + w * .2)} 20 ${X(x + w * .5)} 40 ${X(x + w * 1.2)} 62 Z`, LG(c, X(x - w), 0, X(x + w), 0, col, col2));
      const canopy = (x0, x1, y0, y1, n, lit) => { for (let i = 0; i < n; i++) { const x = rr(x0, x1), y = rr(y0, y1) + (x - x0) * .12, rx = rr(1.6, 3.2), ry = rx * rr(.55, .8); E(c, X(x), y, rx, ry, d0, rr(-.6, .6)); if (lit && rnd() < .5) E(c, X(x) - side * rx * .3, y - ry * .35, rx * .55, ry * .4, d2); } };
      if (fam === 'leaf') {
        trunk(2.6, 2.6, d0, d1); line(c, [[X(3), 10], [X(12), 4], [X(20), 3]], d0, 1.2);
        canopy(-3, 24, -4, 5, 34, true);
        tuft(c, X(3), 60, 12, d0, 12, side * .5); tuft(c, X(12), 60, 6, d1, 6); tuft(c, 100 - X(3), 60, 8, d0, 9, -side * .6);
      } else if (fam === 'reed') {
        for (const x of [1, 4, 7, 97, 94]) PX.reeds(c, X(x), 61, 3, x < 50 ? d0 : d1);
        tuft(c, X(5), 60, 6, d0, 8); tuft(c, 100 - X(3), 60, 5, d0, 6);
      } else if (fam === 'dead') {
        trunk(2.2, 2.2, d0, d1); line(c, [[X(3), 14], [X(10), 8], [X(16), 7], [X(22), 2]], d0, 1.1); line(c, [[X(10), 8], [X(12), 2]], d0, .7); line(c, [[X(16), 7], [X(19), 10.6]], d0, .6); line(c, [[X(4), 24], [X(9), 21]], d0, .8);
        tuft(c, X(4), 60, 8, d0, 9, side * .5); tuft(c, 100 - X(4), 60, 6, d0, 7); PX.rock(c, X(12), 61.5, 8, 3.4, d1);
      } else if (fam === 'rock') {
        PX.rock(c, X(4), 62, 14, 8, d0); PX.rock(c, X(13), 62, 8, 4, d1); PX.rock(c, 100 - X(3), 62, 9, 5, d0);
      } else if (fam === 'stone') {
        const x0 = side > 0 ? -1 : 85; R(c, x0, 52, 16, 10, LG(c, 0, 52, 0, 60, d1, d0)); R(c, x0, 51, 16, 1.2, d2); R(c, x0 + (side > 0 ? 9 : 0), 47, 7, 5, d0); R(c, x0 + (side > 0 ? 9 : 0), 46.2, 7, 1, d2);
        PX.rock(c, 100 - X(3), 62, 8, 3.4, d0);
      } else if (fam === 'room') {
        const x0 = side > 0 ? 100 - 5 : 0; R(c, x0, -2, 5, 64, LG(c, x0, 0, x0 + 5, 0, side > 0 ? d1 : d0, side > 0 ? d0 : d1));
        R(c, side > 0 ? 100 - 7 : 0, -2, 7, 3, d0); R(c, side > 0 ? 100 - 7 : 0, 57, 7, 4, d0);
        P(c, `M${side > 0 ? 0 : 100} 60 L${side > 0 ? 0 : 100} 56 Q${side > 0 ? 6 : 94} 55 ${side > 0 ? 11 : 89} 60 Z`, d0);
      }
    };
  };

  // ---------- biomes ----------
  // tod: day | dusk | night. Each returns { far, mid, lt:[x,y,col,a,r], sh: shadow colour, fxBack, fxFront }
  const BIO = {};
  BIO.castle = (v = {}) => {
    const tod = v.tod || (rnd() < .3 ? 'dusk' : 'day'), dusk = tod === 'dusk', night = tod === 'night';
    return {
      far(c) {
        if (night) { sky(c, '#0a0c1e', '#16203e', '#2c3c66'); stars(c, 50); moon(c, 78, 12, 4.4); }
        else if (dusk) { sky(c, '#3a1e4a', '#a0405a', '#f0905a', '#ffd08a'); sun(c, 22, 30, 4, '#fff0c0'); cloud(c, 54, 10, .9, '#f0a080', '#ffd0a0'); }
        else { sky(c, '#4f94d8', '#7cb6ea', '#bfe0f4', '#fff6dc'); sun(c, 28, 7, 3.4); cloud(c, 40, 10, .9); cloud(c, 66, 4, 1.2); cloud(c, 92, 17, .7); }
        hillsSmooth(c, 34, 6, night ? '#1c2a3e' : dusk ? '#6a3a4a' : '#8ab8a0');
        const wall = night ? '#4a5266' : dusk ? '#9a6a6a' : '#c8bca8', hi = sh(wall, .2);
        towerS(c, 14, 40, 8, 22, wall, night ? '#5a2030' : '#b8323a', '#ffd27a', '#b8323a'); towerS(c, 86, 40, 9, 25, wall, night ? '#5a2030' : '#b8323a', '#ffd27a', '#f2c14e');
        crenel(c, -10, 110, 30, 14, sh(wall, -.15), hi); towerS(c, 50, 31, 7, 7, wall, null, null);
        for (const x of [28, 40, 60, 72]) banner(c, x, 31.4, 4.4, 8, '#b8323a', '#f2c14e', 'dragon');
        if (v.gate) { arch(c, 50, 44, 12, 12, '#2a1a1a'); for (let x = 45; x < 56; x += 1.6) R(c, x, 33, .5, 11, '#5a4a3a'); }
      },
      mid(c) { flagstones(c, 44, night ? '#5a6070' : dusk ? '#a07a6a' : '#b8ac98'); if (!night) R(c, -10, 44, 120, 2, rgba('#fff6dc', .2)); },
      lt: night ? [78, 12, '#c8d8ff', .35, 60] : dusk ? [20, 30, '#ffb070', .45, 60] : [28, 6, '#fff0c8', .4, 70], sh: night ? '#0a0c1e' : '#3a2a3a',
      fxBack: night ? [] : [{ t: 'rays', x: dusk ? 22 : 28, y: dusk ? 30 : 6, a: .14, col: '#fff6dc', n: 5, ang: dusk ? .1 : .75, spread: .9, len: 90 }],
    };
  };
  BIO.tower = (v = {}) => ({
    far(c) {
      sky(c, '#2a0a1a', '#6a1a2a', '#c8402a', '#f8a040'); sun(c, 30, 40, 5, '#ffe0a0');
      for (let i = 0; i < 4; i++) { const y = 10 + i * 6; E(c, rr(10, 90), y, rr(14, 26), 1.2, rgba('#ff9a6a', .35)); }
      ridge(c, 38, 8, '#4a1220', 9);
      const tx = v.tx || 70; P(c, `M${tx - 5} 46 L${tx - 3.6} 6 L${tx - 5} 4 L${tx} -2 L${tx + 5} 4 L${tx + 3.6} 6 L${tx + 5} 46 Z`, LG(c, tx - 5, 0, tx + 5, 0, '#2a0a14', '#4a1420', '#6a2030'));
      for (let y = 10; y < 40; y += 6) R(c, tx - .5, y, 1, 2, '#ffb030'); E(c, tx, 1, 2, 2, '#ffd27a');
      if (!v.nodragon) at(c, tx - 18, 12, .5, false, c => P(c, 'M0 0 C-3 -3 -8 -4 -12 -2 C-8 -2 -6 0 -4 1 C-6 2 -9 5 -10 8 C-6 5 -3 3 0 2 L6 1 L8 -1 Z', '#2a0a14'));
      ridge(c, 42, 6, '#3a0c18', 7);
    },
    mid(c) { ground(c, 46, '#4a1a1a', '#1a0608'); grass(c, 46, 60, ['#5a2420', '#2a0a0c'], 60, 1.6); for (let i = 0; i < 6; i++) rock(c, rr(0, 100), rr(50, 60), rr(3, 6), rr(1.5, 3), '#3a1418'); },
    lt: [30, 40, '#ffb070', .5, 60], sh: '#1a0608', fxBack: [{ t: 'rays', x: 30, y: 40, a: .12, col: '#ffd08a', n: 6, ang: -1.6, spread: 2.6, len: 70 }],
    fxFront: [{ t: 'motes', n: 10, box: [0, 100, 20, 56], col: '#ffb030', r: .4 }],
  });
  BIO.hall = (v = {}) => ({
    far(c) {
      brick(c, -10, 50, v.wall || '#5a4038'); R(c, -10, -10, 120, 70, LG(c, 0, 0, 0, 50, 'rgba(10,4,4,.5)', 'rgba(10,4,4,0)'));
      window_(c, 50, 34, 14, 28, LG(c, 0, 6, 0, 34, '#ffe8a0', '#f2a040', '#c0402a'), '#2a1a14');
      for (let i = 0; i < 5; i++) R(c, 44 + i * 3, 12 + (i % 2) * 6, 1.6, 1.6, i % 2 ? '#c0402a' : '#3a6ac0');
      for (const x of [22, 78]) banner(c, x, 4, 7, 18, v.banner || '#b8323a', '#f2c14e', v.emb || 'dragon');
      pillar(c, 8, 0, 48, 7, '#8a7a6a'); pillar(c, 92, 0, 48, 7, '#8a7a6a'); pillar(c, 33, 2, 46, 5, '#6a5a4e'); pillar(c, 67, 2, 46, 5, '#6a5a4e');
    },
    mid(c) { flagstones(c, 46, '#6a5a50'); P(c, 'M42 46 L58 46 L72 62 L28 62 Z', LG(c, 0, 46, 0, 60, '#8a2030', '#b8323a')); SK(c, 'M42.6 46 L29.4 62 M57.4 46 L70.6 62', '#f2c14e', .5);
      for (const x of [18, 82]) { R(c, x - 1, 40, 2, 8, '#3a2a2a'); P(c, `M${x - 3} 40 L${x + 3} 40 L${x + 2} 38 L${x - 2} 38 Z`, '#5a4a3a'); PX.flame(c, x, 37.6, 1.3, '#ff9a3a'); } },
    lt: [50, 20, '#ffd08a', .45, 45], sh: '#1a0a08', fxBack: [{ t: 'rays', x: 50, y: 10, a: .12, col: '#ffe0a0', n: 5, ang: 1.57, spread: .7, len: 60 }, { t: 'glow', x: 18, y: 36, rx: 6, col: '#ff9a3a', a: .35 }, { t: 'glow', x: 82, y: 36, rx: 6, col: '#ff9a3a', a: .35 }],
    fxFront: [{ t: 'motes', n: 10, box: [30, 70, 10, 50], col: '#ffe0a0', r: .4 }],
  });
  BIO.ramparts = (v = {}) => {
    const night = v.tod === 'night';
    return {
      far(c) {
        if (night) { sky(c, '#080a1a', '#141c38', '#2a3a60'); stars(c, 60); moon(c, 24, 12, 3.6); }
        else sky(c, '#3a4a8a', '#8a6aa0', '#f0a070', '#ffd890');
        if (!night) sun(c, 74, 34, 4.4, '#ffe8b0');
        ridge(c, 34, 8, night ? '#1c2440' : '#6a4a6a', 10); ridge(c, 40, 5, night ? '#141a30' : '#4a3050', 8);
        for (let i = 0; i < 9; i++) { const x = 6 + i * 11, h = rr(3, 8); R(c, x, 42 - h, rr(4, 7), h, night ? '#1a1a2a' : '#3a2440'); P(c, `M${x - .6} ${42 - h} L${x + 3} ${38 - h} L${x + 7} ${42 - h} Z`, night ? '#2a1a2a' : '#5a2a3a'); if (night) R(c, x + 2, 40 - h / 2, .8, .8, '#ffd27a'); }
      },
      mid(c) { crenel(c, -10, 110, 47, 16, night ? '#3a3a4e' : '#7a6a6a', night ? '#5a5a70' : '#a8988a', 5, 3); flag(c, 8, 47, 14, '#b8323a'); flag(c, 92, 47, 14, '#b8323a', M.gold, -1); },
      lt: night ? [24, 12, '#c8d8ff', .35, 60] : [74, 34, '#ffc080', .45, 60], sh: '#1a1020',
      fxBack: night ? [] : [{ t: 'glow', x: 74, y: 34, rx: 16, col: '#ffd890', a: .3 }],
    };
  };
  BIO.roost = (v = {}) => ({
    far(c) {
      sky(c, '#1a0608', '#3a0c0e', '#6a1a14', '#a03a1a'); for (let i = 0; i < 40; i++) R(c, rnd() * 100, rnd() * 40, .4, .4, rgba('#ffb060', .3 + rnd() * .5));
      P(c, 'M40 40 L52 14 L56 16 L60 13 L74 40 Z', '#2a0a0a'); E(c, 56, 14, 4, 2, '#ff7a2a'); R(c, -10, 0, 120, 40, RG(c, 56, 12, 30, 'rgba(255,122,42,.25)', 'rgba(255,122,42,0)'));
      SK(c, 'M56 14 C54 8 58 4 54 -2', rgba('#5a3a3a', .6), 3);
      for (const [x, h, w] of [[8, 30, 8], [22, 22, 6], [86, 34, 9], [96, 24, 6]]) P(c, `M${x - w} 46 L${x - w * .3} ${46 - h} L${x + w * .2} ${46 - h * .9} L${x + w} 46 Z`, LG(c, x - w, 0, x + w, 0, '#2a0c0c', '#4a1a16'));
    },
    mid(c) { ground(c, 46, '#3a1612', '#140606'); for (let i = 0; i < 7; i++) { const x = rr(0, 100), y = rr(49, 60); SK(c, `M${x} ${y} L${x + rr(2, 5)} ${y + rr(-1, 1)} L${x + rr(5, 9)} ${y + rr(-1, 1)}`, '#ff7a2a', .5); } for (let i = 0; i < 5; i++) rock(c, rr(0, 100), rr(50, 60), rr(4, 8), rr(2, 4), '#2a0e0c'); },
    lt: [56, 14, '#ff9a4a', .45, 60], sh: '#100404', fxBack: [{ t: 'glow', x: 56, y: 14, rx: 14, ry: 8, col: '#ff7a2a', a: .4 }],
    fxFront: [{ t: 'motes', n: 18, box: [0, 100, 10, 58], col: '#ffa040', r: .4 }],
  });
  BIO.temple = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, LG(c, 0, 0, 0, 50, '#24160c', '#3a2614', '#5a3a1c'));
      arch(c, 50, 46, 30, 44, LG(c, 0, 0, 0, 46, '#f8d890', '#c88a3a', '#6a3a14'));
      at(c, 50, 44, 1.2, false, c => { P(c, 'M-6 0 L-4 -10 C-6 -14 -4 -20 0 -22 C4 -20 6 -14 4 -10 L6 0 Z', '#5a3a1a'); P(c, 'M-2 -20 L-4 -26 L0 -22 L4 -26 L2 -20 Z', '#5a3a1a'); P(c, 'M-4 -12 L-14 -22 L-12 -14 L-6 -8 Z M4 -12 L14 -22 L12 -14 L6 -8 Z', '#4a2e14'); });
      pillar(c, 22, 0, 48, 8, '#7a6040'); pillar(c, 78, 0, 48, 8, '#7a6040');
    },
    mid(c) { flagstones(c, 46, '#6a5034'); for (const [x, y] of [[30, 50], [34, 52], [66, 50], [70, 52], [26, 54], [74, 54]]) PX.candle(c, x, y, 2.4); },
    lt: [50, 14, '#ffe0a0', .5, 50], sh: '#2a1408', fxBack: [{ t: 'rays', x: 50, y: -2, a: .16, col: '#fff0c0', n: 6, ang: 1.57, spread: .9, len: 70 }],
    fxFront: [{ t: 'motes', n: 14, box: [20, 80, 5, 50], col: '#fff0c0', r: .4 }, ...[[30, 47], [34, 49], [66, 47], [70, 49], [26, 51], [74, 51]].map(([x, y]) => ({ t: 'glow', x, y, rx: 2.2, col: '#ffd27a', a: .55 }))],
  });
  // --- Archaviosa ---
  BIO.library = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, '#1a1830'); const cols = ['#7a2a3a', '#2a4a7a', '#3a6a5a', '#8a6a2a', '#5a3a7a', '#a8784a'];
      shelf(c, -4, 2, 24, 46, '#4a2e22', cols); shelf(c, 80, 2, 24, 46, '#4a2e22', cols);
      window_(c, 50, 40, 18, 34, LG(c, 0, 8, 0, 40, '#1a2a5a', '#3a5a9a', '#6a8ac8'), '#2a2036'); stars(c, 0); for (let i = 0; i < 20; i++) R(c, 42 + rnd() * 16, 10 + rnd() * 26, .4, .4, rgba('#e6f0ff', .7));
      shelf(c, 24, 8, 14, 40, '#3a2418', cols); shelf(c, 62, 8, 14, 40, '#3a2418', cols);
      R(c, -10, -10, 120, 70, RG(c, 50, 30, 50, 'rgba(95,224,214,.12)', 'rgba(95,224,214,0)'));
    },
    mid(c) { R(c, -10, 46, 120, 20, LG(c, 0, 46, 0, 60, '#5a3a2a', '#2a1a14')); for (let x = -10; x < 110; x += 6) R(c, x, 46, .3, 20, '#2a1810'); R(c, -10, 46, 120, .6, '#7a5a3a');
      if (v.desk !== false) { R(c, 4, 44, 16, 2, '#6a4430'); R(c, 5, 46, 1.4, 8, '#4a2e22'); R(c, 18, 46, 1.4, 8, '#4a2e22'); PX.candle(c, 8, 44, 2.6); R(c, 12, 42.6, 5, 1.4, '#efe2c0'); }
      for (const [x, y] of [[30, 12], [70, 16], [16, 20], [86, 22]]) PX.candle(c, x, y, 2); },
    lt: [50, 20, '#9fe8ff', .3, 50], sh: '#0a0a18',
    fxBack: [{ t: 'glow', x: 50, y: 24, rx: 14, ry: 18, col: '#6a8ac8', a: .25 }, ...[[30, 9], [70, 13], [16, 17], [86, 19], [8, 41]].map(([x, y]) => ({ t: 'glow', x, y, rx: 2.4, col: '#ffd27a', a: .55 }))],
    fxFront: [{ t: 'motes', n: 14, box: [20, 80, 6, 50], col: '#9fe8ff', r: .4 }],
  });
  BIO.spires = (v = {}) => ({
    far(c) {
      sky(c, '#06081a', '#121a3a', '#1e2a5a', '#2a3a70'); stars(c, 70, '#e6f0ff', 40);
      for (let i = 0; i < 3; i++) P(c, `M-10 ${10 + i * 5} C20 ${2 + i * 6} 50 ${18 + i * 4} 110 ${6 + i * 5} L110 ${11 + i * 5} C50 ${23 + i * 4} 20 ${7 + i * 6} -10 ${15 + i * 5} Z`, rgba(i % 2 ? '#5fe0d6' : '#d36cff', .18));
      ridge(c, 42, 4, '#141a3a', 6);
      for (const [x, h, w] of [[12, 30, 5], [26, 38, 6], [40, 24, 4], [62, 42, 7], [78, 30, 5], [92, 36, 6]]) { P(c, `M${x - w / 2} 46 L${x - w / 2} ${46 - h} L${x} ${46 - h - w * 1.8} L${x + w / 2} ${46 - h} L${x + w / 2} 46 Z`, LG(c, x - w, 0, x + w, 0, '#141a3a', '#283670', '#3a4c92')); for (let y = 46 - h + 3; y < 44; y += 4) R(c, x - .5, y, 1, 1.4, rnd() > .3 ? '#5fe0d6' : '#ffd27a'); E(c, x, 46 - h - w * 1.8 - 1.4, .9, 1.4, '#b8fff6'); }
    },
    mid(c) { flagstones(c, 47, '#3a3a5a'); R(c, -10, 44.6, 120, 2.4, '#4a4a6e'); for (let x = -8; x < 110; x += 4) R(c, x, 46.4, 1.4, 1.6, '#2a2a46'); },
    lt: [50, 10, '#b8fff6', .3, 60], sh: '#06081a',
    fxBack: [{ t: 'sparkle', n: 6, box: [5, 95, 2, 30], col: '#b8fff6', r: 1 }],
    fxFront: [{ t: 'motes', n: 12, box: [0, 100, 10, 50], col: '#5fe0d6', r: .4 }],
  });
  BIO.arcane = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, RG(c, 50, 28, 70, '#3a3a8a', '#1a1a4a', '#08081e')); stars(c, 50, '#e6f0ff', 60);
      const col = v.col || '#5fe0d6';
      c.save(); c.translate(50, 28); for (const [r, a] of [[26, .35], [20, .25], [14, .35]]) { c.strokeStyle = rgba(col, a); c.lineWidth = .6; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; R(c, Math.cos(a) * 23 - .5, Math.sin(a) * 23 - .5, 1, 1, rgba(col, .6)); } c.restore();
    },
    mid(c) { P(c, 'M-10 50 C20 46 80 46 110 50 L110 70 L-10 70 Z', LG(c, 0, 46, 0, 60, '#3a3a6a', '#1a1a3a')); c.save(); c.translate(50, 52); c.scale(1, .26); c.strokeStyle = PX.reg(v.col || '#5fe0d6'); c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.stroke(); c.lineWidth = .7; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.stroke(); c.restore(); },
    lt: [50, 28, v.col || '#9fe8ff', .35, 50], sh: '#08081e',
    fxBack: [{ t: 'glow', x: 50, y: 28, rx: 24, col: v.col || '#5fe0d6', a: .2 }, { t: 'glow', x: 50, y: 52, rx: 24, ry: 6, col: v.col || '#5fe0d6', a: .3 }],
    fxFront: [{ t: 'motes', n: 16, box: [10, 90, 5, 55], col: v.col || '#9fe8ff', r: .4 }],
  });
  BIO.lecture = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, LG(c, 0, 0, 0, 50, '#2a2440', '#3a3058', '#4a3a66'));
      for (const x of [14, 86]) window_(c, x, 32, 10, 24, LG(c, 0, 8, 0, 32, '#3a5a9a', '#6a8ac8'), '#1e1a30');
      R(c, 30, 10, 40, 22, '#1e3a2e'); R(c, 29, 9, 42, 1.4, '#6a4430'); R(c, 29, 31.6, 42, 1.4, '#6a4430');
      SK(c, 'M34 16 L44 16 M34 19 L40 19 M50 14 C54 12 58 18 62 14 M48 24 L56 24 L52 18 Z M60 22 C60 19 66 19 66 22 C66 25 60 25 60 22', rgba('#e8f0e0', .8), .4);
      for (let i = 0; i < 3; i++) R(c, -10, 38 + i * 3, 120, 1.6, sh('#3a2418', i * .1));
    },
    mid(c) { R(c, -10, 46, 120, 20, LG(c, 0, 46, 0, 60, '#5a3a2a', '#2a1a14')); for (let x = -10; x < 110; x += 6) R(c, x, 46, .3, 20, '#2a1810'); R(c, 76, 38, 10, 8, '#6a4430'); R(c, 74, 37, 14, 1.6, '#8a5a3a'); },
    lt: [14, 20, '#c8d8ff', .3, 60], sh: '#100c1c', fxFront: [{ t: 'motes', n: 10, box: [10, 90, 6, 46], col: '#f2e6cc', r: .35 }],
  });
  // --- Idavale ---
  BIO.meadow = (v = {}) => {
    const dusk = v.tod === 'dusk';
    return {
      far(c) {
        if (dusk) { sky(c, '#4a3a7a', '#c86a6a', '#f8b070', '#ffe0a0'); sun(c, 78, 26, 3.6, '#fff0c0'); cloud(c, 20, 10, .9, '#f0a080', '#ffd0a0'); }
        else { sky(c, '#4f94d8', '#6fb0e8', '#a6d4f2', '#fff6dc'); sun(c, 14, 8, 3.4); cloud(c, 30, 9, 1); cloud(c, 66, 5, 1.3); cloud(c, 88, 14, .8); }
        hillsSmooth(c, 30, 6, dusk ? '#7a8a6a' : '#9ac862'); R(c, -10, 22, 120, 16, rgba('#d8eef8', .35));
        if (v.village !== false) for (const [x, y] of [[70, 28.6], [74, 29], [77.5, 28.4]]) { R(c, x, y, 2.2, 1.6, '#f2ead2'); P(c, `M${x - .4} ${y} L${x + 1.1} ${y - 1.4} L${x + 2.6} ${y} Z`, '#d0573a'); }
        if (v.mill !== false) { R(c, 62, 24, .9, 4.6, '#f2ead2'); SK(c, 'M60.4 23.4 L64.4 26.6 M64.4 23.4 L60.4 26.6', '#8a7a6a', .4); }
        hillsSmooth(c, 36, 5, dusk ? '#5a7a4a' : '#6aa04a'); roundTrees(c, 38, dusk ? '#3a5a3a' : '#4a8a3a', 6, 2.4, 4);
      },
      mid(c) {
        ground(c, 41, dusk ? '#5a7a3a' : '#6aa04a', dusk ? '#2a3a1a' : '#2f5a24');
        if (v.path !== false) P(c, 'M-5 58 C15 52 30 49 55 47.5 C75 46.5 90 46 105 45 L105 50 C88 50 72 51 58 53 C38 55 22 59 12 66 L-5 66 Z', LG(c, 0, 45, 0, 60, '#d8b080', '#a8784a'));
        if (v.fence !== false) { for (const x of [4, 13, 22]) { R(c, x, 37, 1.1, 6, '#7a5232'); R(c, x, 37, 1.1, .5, '#a8784a'); } R(c, 2, 38.4, 22, .7, '#a8784a'); R(c, 2, 40.6, 22, .7, '#a8784a'); }
        grass(c, 42, 60, dusk ? ['#2a3a1a', '#7a9a4a'] : ['#2f5a24', '#9ac862'], 80); flowers(c, 42, 60, ['#f2d04e', '#ffffff', '#d0573a', '#e8a0a0'], 36);
      },
      lt: dusk ? [78, 26, '#ffc080', .45, 70] : [10, 5, '#fff0c8', .38, 62], sh: '#2a1a12',
      fxBack: [{ t: 'rays', x: dusk ? 78 : 14, y: dusk ? 26 : 6, a: .14, col: '#fff6dc', n: 6, ang: dusk ? 2.6 : .75, spread: .9, len: 90 }],
      fxFront: [{ t: 'motes', n: 8, box: [5, 95, 5, 40], col: '#ffffff', r: .4 }],
    };
  };
  BIO.village = (v = {}) => {
    const dusk = v.tod === 'dusk', night = v.tod === 'night';
    return {
      far(c) {
        if (night) { sky(c, '#0c1030', '#1a2450', '#2a3a6a'); stars(c, 50); moon(c, 80, 10, 3.6, '#fff6dc', '#ffe0a0'); }
        else if (dusk) { sky(c, '#3a3a7a', '#b0607a', '#f8a060', '#ffd890'); sun(c, 20, 30, 3.6, '#fff0c0'); }
        else { sky(c, '#5a9ad8', '#8ac0ea', '#c8e4f4', '#fff6dc'); cloud(c, 40, 6, 1); cloud(c, 76, 10, .8); }
        hillsSmooth(c, 30, 8, night ? '#1a3020' : '#7aa85a'); roundTrees(c, 34, night ? '#14281a' : '#4a7a3a', 10, 2.6, 4.4, night ? '#1a301e' : '#5a8a3a');
        const house = (x, y, s) => at(c, x, y, s, false, c => { R(c, -6, -7, 12, 7, LG(c, -6, 0, 6, 0, '#c8a878', '#f2e0c0')); for (let i = 0; i < 4; i++) R(c, -6, -6 + i * 1.6, 12, .25, '#a8885a'); P(c, 'M-7.4 -6.6 C-7 -9 -3 -12.6 0 -13 C3 -12.6 7 -9 7.4 -6.6 Z', LG(c, 0, -13, 0, -6, '#e0b860', '#a8783a')); arch(c, 2.4, 0, 3, 4.6, '#6a3a1a'); E(c, 3.2, -2.2, .3, .3, M.gold); R(c, -4, -5, 2.4, 2, night || dusk ? '#ffd27a' : '#7ab0d8'); R(c, -2.9, -5, .2, 2, '#6a4a2a'); R(c, 3, -14, 1.4, 3, '#8a6a5a'); });
        house(20, 42, 1.2); house(78, 41, 1.05); house(56, 38, .7);
      },
      mid(c) { ground(c, 42, night ? '#2a4a2a' : '#6aa04a', night ? '#0e1a10' : '#2f5a24'); P(c, 'M40 66 C44 56 48 50 54 44 L60 44 C58 50 58 56 62 66 Z', LG(c, 0, 44, 0, 60, '#c8a070', '#8a6040'));
        grass(c, 43, 60, night ? ['#1a301a', '#3a5a3a'] : ['#2f5a24', '#9ac862'], 70); flowers(c, 44, 60, ['#f2d04e', '#ffffff', '#e8a0a0'], 24); if (night || dusk) for (const [x, y] of [[30, 44], [72, 43]]) { R(c, x - .3, y - 6, .6, 6, '#3a2a1a'); PX.lantern(c, x + 1, y - 5, '#ffd27a'); } },
      lt: night ? [80, 10, '#ffe0a0', .3, 50] : dusk ? [20, 30, '#ffc080', .45, 60] : [20, 4, '#fff0c8', .35, 60], sh: '#1a1a10',
      fxBack: (night || dusk) ? [[22, 36.6], [79, 35.6], [31, 40], [73, 39]].map(([x, y]) => ({ t: 'glow', x, y, rx: 3, col: '#ffd27a', a: .5 })) : [],
    };
  };
  BIO.hedge = (v = {}) => ({
    far(c) {
      sky(c, '#6aa0d8', '#a8d0ea', '#f2e8c8'); cloud(c, 40, 6, .9);
      P(c, 'M-10 46 L-10 4 C0 2 10 6 20 10 C28 14 34 24 38 46 Z', LG(c, -10, 0, 38, 0, '#2a4a1a', '#3a6a2a', '#4a7a32')); P(c, 'M110 46 L110 4 C100 2 90 6 80 10 C72 14 66 24 62 46 Z', LG(c, 62, 0, 110, 0, '#4a7a32', '#3a6a2a', '#2a4a1a'));
      for (let i = 0; i < 40; i++) { const l = rnd() > .5, x = l ? rr(-8, 30) : rr(70, 108), y = rr(6, 44); E(c, x, y, rr(1.4, 3), rr(1, 2), pick(['#5a8a3a', '#6a9a42', '#3a6a2a', '#c8a040'])); }
      for (let i = 0; i < 14; i++) E(c, rr(-6, 30) + (i % 2 ? 76 : 0), rr(8, 44), .6, .6, pick(['#d0573a', '#f2ece0', '#e8a0c0']));
      hillsSmooth(c, 36, 4, '#8ab860'); roundTrees(c, 38, '#6a9a4a', 5, 1.6, 2.6);
    },
    mid(c) { ground(c, 44, '#7aa04a', '#3a5a24'); P(c, 'M30 66 C38 56 44 50 48 44 L52 44 C56 50 62 56 70 66 Z', LG(c, 0, 44, 0, 60, '#d8b080', '#a8784a')); grass(c, 44, 60, ['#3a5a24', '#9ac862', '#c8a040'], 70); flowers(c, 44, 60, ['#f2d04e', '#d0573a', '#ffffff'], 24); },
    lt: [50, 0, '#fff0c8', .3, 60], sh: '#1a2a10', fxFront: [{ t: 'motes', n: 8, box: [10, 90, 10, 50], col: '#fff6dc', r: .35 }],
  });
  BIO.inn = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, LG(c, 0, 0, 0, 50, '#3a2214', '#5a3420', '#7a4a2a')); for (let x = -10; x < 110; x += 5) R(c, x, 0, .3, 46, '#3a2214');
      for (const y of [2, 16]) R(c, -10, y, 120, 2.4, LG(c, 0, y, 0, y + 2.4, '#8a5a32', '#4a2e18'));
      R(c, 60, 18, 22, 28, '#6a6a6e'); R(c, 58, 16, 26, 3, '#8a8a90'); arch(c, 71, 46, 12, 14, '#1a0c08'); PX.flame(c, 71, 44, 3, '#ff8a2a'); PX.flame(c, 68, 45, 1.8, '#ffb030'); PX.flame(c, 74, 45, 2, '#ffb030');
      R(c, 62, 19, 4, 2, '#5a3a22'); R(c, 76, 19, 4, 2, '#5a3a22');
      E(c, 24, 20, 6, 6, '#3a2214'); E(c, 24, 20, 5, 5, LG(c, 0, 15, 0, 25, '#2a3a6a', '#5a7aa8')); R(c, 23.7, 15, .6, 10, '#3a2214'); R(c, 19, 19.7, 10, .6, '#3a2214');
      for (const x of [6, 12, 36]) { R(c, x, 4.4, 3, 3.4, '#a8784a'); R(c, x, 4.4, 3, .8, '#f2ece0'); }
    },
    mid(c) { R(c, -10, 46, 120, 20, LG(c, 0, 46, 0, 60, '#6a4430', '#2a1810')); for (let x = -10; x < 110; x += 7) R(c, x, 46, .3, 20, '#3a2214');
      for (const [x, y] of [[8, 46], [14, 47]]) { E(c, x, y - 3, 3, 4, LG(c, x - 3, 0, x + 3, 0, '#5a3a22', '#8a5a32')); R(c, x - 3, y - 5, 6, .6, '#4a4a50'); R(c, x - 3, y - 1.6, 6, .6, '#4a4a50'); } R(c, 86, 44, 14, 2, '#7a4a2a'); R(c, 88, 46, 1.4, 8, '#5a3420'); R(c, 97, 46, 1.4, 8, '#5a3420'); R(c, 90, 42, 2.4, 2, '#c8a070'); R(c, 94, 41.6, 1.8, 2.4, '#a8784a'); },
    lt: [71, 40, '#ffb060', .5, 60], sh: '#1a0c06', fxBack: [{ t: 'glow', x: 71, y: 40, rx: 16, ry: 12, col: '#ff9a3a', a: .4 }], fxFront: [{ t: 'motes', n: 8, box: [60, 82, 22, 44], col: '#ffb030', r: .35 }],
  });
  BIO.burrow = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, '#2a1a10'); E(c, 50, 30, 60, 36, RG(c, 50, 30, 60, '#7a5a3a', '#5a3a22', '#2a1a10'));
      for (let i = 0; i < 16; i++) { const x = rr(0, 100); SK(c, `M${x} -2 C${x + rr(-3, 3)} ${rr(4, 8)} ${x + rr(-3, 3)} ${rr(8, 14)} ${x + rr(-4, 4)} ${rr(12, 20)}`, pick(['#4a2e18', '#6a4a2a']), rr(.4, 1)); }
      for (const x of [16, 84]) { R(c, x - 1.6, 4, 3.2, 44, LG(c, x - 2, 0, x + 2, 0, '#4a2e18', '#7a5232', '#4a2e18')); } R(c, 10, 4, 80, 3, LG(c, 0, 4, 0, 7, '#7a5232', '#4a2e18'));
      E(c, 50, 30, 10, 12, '#6a3a1a'); E(c, 50, 30, 8.6, 10.6, LG(c, 40, 0, 60, 0, '#8a5a2a', '#b07a3a')); E(c, 50, 30, 2, 2, '#e2b23e'); for (let a = 0; a < 6; a++) R(c, 49.8 + Math.cos(a) * 6, 30 + Math.sin(a) * 7, .4, .4, '#5a3a1a');
      for (const x of [26, 74]) PX.lantern(c, x, 16, '#ffd27a'); for (let i = 0; i < 8; i++) PX.rock(c, rr(0, 100), rr(40, 47), rr(2, 4), rr(1, 2), '#5a3a22');
    },
    mid(c) { ground(c, 46, '#6a4a2a', '#2a1a0e'); for (let i = 0; i < 20; i++) E(c, rr(0, 100), rr(48, 60), rr(.4, 1), rr(.3, .6), '#8a6a42'); if (v.straw !== false) for (let i = 0; i < 30; i++) { const x = rr(10, 90), y = rr(50, 58); SK(c, `M${x} ${y} L${x + rr(-2, 2)} ${y + rr(-.6, .6)}`, '#d8b060', .3); } },
    lt: [50, 20, '#ffd08a', .4, 50], sh: '#140a04', fxBack: [{ t: 'glow', x: 26, y: 17, rx: 4, col: '#ffd27a', a: .55 }, { t: 'glow', x: 74, y: 17, rx: 4, col: '#ffd27a', a: .55 }],
    fxFront: [{ t: 'motes', n: 8, box: [10, 90, 6, 46], col: '#ffe0a0', r: .35 }],
  });
  BIO.river = (v = {}) => ({
    far(c) {
      sky(c, '#5a9ad8', '#8ac0ea', '#d8ecf4', '#fff6dc'); cloud(c, 24, 8, 1); cloud(c, 70, 5, .9);
      hillsSmooth(c, 30, 6, '#8ab860'); roundTrees(c, 34, '#4a7a3a', 9, 2.4, 4, '#5a8a3a');
      P(c, 'M86 40 C84 20 92 10 102 8 L110 8 L110 46 Z', '#3a5a2a'); for (let i = 0; i < 12; i++) SK(c, `M${88 + i * 1.6} ${12 + i} C${86 + i * 1.6} ${24 + i} ${88 + i} ${32} ${86 + i * 1.4} ${40 + rr(0, 4)}`, pick(['#6a9a42', '#8ab860']), .5);
    },
    mid(c) { P(c, 'M-10 38 C20 36 60 40 110 37 L110 46 C70 44 30 46 -10 44 Z', '#5a8a3a'); water(c, 42, '#4a7aa8', '#c8e4f4'); P(c, 'M-10 52 C10 50 30 52 50 54 C70 56 90 54 110 52 L110 70 L-10 70 Z', LG(c, 0, 50, 0, 60, '#8ab050', '#3a5a24')); reeds(c, 6, 52, 8, '#5a8a3a'); reeds(c, 92, 52, 8, '#5a8a3a'); grass(c, 52, 60, ['#3a5a24', '#9ac862'], 40); },
    lt: [20, 4, '#fff0c8', .35, 60], sh: '#1a2a20', fxFront: [{ t: 'sparkle', n: 6, box: [5, 95, 43, 50], col: '#ffffff', r: .7 }],
  });
  BIO.autumn = (v = {}) => ({
    far(c) {
      sky(c, '#8ab0d8', '#d8d0b0', '#f8d890'); sun(c, 50, 18, 4, '#fff0c0');
      roundTrees(c, 36, '#c87a2a', 14, 3, 5, '#e0a040'); roundTrees(c, 42, '#a0502a', 10, 4, 7, '#d0782a');
      for (const x of [6, 94]) { R(c, x - 2, -4, 4, 50, LG(c, x - 2, 0, x + 2, 0, '#3a2414', '#6a4422')); for (let i = 0; i < 12; i++) E(c, x + rr(-10, 10), rr(-4, 14), rr(2, 5), rr(2, 4), pick(['#c8602a', '#e09a3a', '#a0402a'])); }
    },
    mid(c) { ground(c, 46, '#a8783a', '#4a3018'); P(c, 'M34 66 C40 56 46 50 48 46 L54 46 C56 50 60 56 66 66 Z', LG(c, 0, 46, 0, 60, '#d8b080', '#a8784a')); for (let i = 0; i < 60; i++) E(c, rr(0, 100), rr(47, 60), .7, .4, pick(['#c8602a', '#e09a3a', '#a0402a', '#f2c04a']), rr(0, 3)); },
    lt: [50, 18, '#ffd890', .4, 60], sh: '#2a1408', fxBack: [{ t: 'rays', x: 50, y: 14, a: .14, col: '#fff0c0', n: 7, ang: 1.57, spread: 1.6, len: 60 }],
    fxFront: [{ t: 'fn', fn: c => { c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 12; i++) E(c, rr(5, 95), rr(4, 50), .8, .45, pick(['#e09a3a', '#c8602a', '#f2c04a']), rr(0, 3)); } }],
  });
  // --- Lómen ---
  BIO.glade = (v = {}) => ({
    far(c) {
      sky(c, '#0b0d1f', '#16213e', '#2f5577'); stars(c, 60); moon(c, v.mx || 70, v.my || 14, 5, '#f4f7ff', '#a9c8e8', v.crescent);
      P(c, 'M-5 40 C10 34 20 37 32 33 C45 29 55 35 68 31 C80 28 92 33 105 30 L105 50 L-5 50 Z', '#1c2c4c'); pines(c, 45, '#16213e', 28, 8, 16, '#1a2848');
      R(c, -10, 36, 120, 14, LG(c, 0, 36, 0, 50, 'rgba(169,200,232,0)', 'rgba(169,200,232,.28)', 'rgba(169,200,232,0)'));
    },
    mid(c) {
      ground(c, 46.5, '#1a3a34', '#0b1a18'); E(c, 50, 55, 26, 4.5, rgba('#a9c8e8', .14));
      if (v.frame !== false) { P(c, 'M-2 -5 L9 -5 C8 15 7 35 9 60 L-2 60 Z', LG(c, -2, 0, 10, 0, '#05060e', '#0b1418', '#16302a')); P(c, 'M93 -5 L103 -5 L103 60 L91 60 C93 35 92 15 93 -5 Z', LG(c, 91, 0, 103, 0, '#16302a', '#0b1418', '#05060e')); for (const [x, y, r] of [[2, 2, 10], [10, -2, 8], [-2, 12, 7], [96, 0, 10], [90, 4, 6]]) E(c, x, y, r, r * .8, '#0b1a18'); }
      grass(c, 47, 60, ['#2f7a62', '#1a4a3c'], 80, 2); for (const [x, y, s] of [[17, 55, 1], [20, 56.5, .8], [80, 54, 1.1], [83, 56, .7]]) { R(c, x - .25 * s, y - 2 * s, .5 * s, 2 * s, '#d6dff0'); E(c, x, y - 2 * s, 1.3 * s, .8 * s, '#7fd8ff'); }
    },
    lt: [v.mx || 70, v.my || 14, '#d2e6ff', .45, 60], sh: '#05080f',
    fxBack: [{ t: 'rays', x: v.mx || 70, y: v.my || 14, a: .1, col: '#a9c8e8', n: 5, ang: 2.2, spread: .8, len: 70 }],
    fxFront: [{ t: 'glow', x: 17, y: 53, rx: 3, ry: 2, col: '#7fd8ff', a: .5 }, { t: 'glow', x: 80.5, y: 52, rx: 3, ry: 2, col: '#7fd8ff', a: .5 }, { t: 'motes', n: 12, box: [10, 90, 20, 56], col: '#f2e88a', r: .5 }],
  });
  BIO.deepwood = (v = {}) => {
    const day = v.tod === 'day';
    return {
      far(c) {
        R(c, -10, -10, 120, 70, LG(c, 0, 0, 0, 50, day ? '#6ab08a' : '#1a3a30', day ? '#3a7a5a' : '#12302a', day ? '#2a5a40' : '#0a1d19'));
        for (let i = 0; i < 9; i++) { const x = rr(0, 100), w = rr(2, 5); R(c, x - w / 2, -10, w, 60, LG(c, x - w, 0, x + w, 0, day ? '#2a4a34' : '#0e2420', day ? '#3a6a4a' : '#163a30')); }
        for (let i = 0; i < 16; i++) E(c, rr(-5, 105), rr(-6, 10), rr(8, 14), rr(5, 8), pick(day ? ['#2a6a3a', '#3a7a42', '#4a8a4a'] : ['#0e2a22', '#14342a', '#1a4034']));
        for (const x of [6, 92]) R(c, x - 4, -10, 8, 60, LG(c, x - 4, 0, x + 4, 0, '#0a1410', day ? '#3a2a1a' : '#1a2a20', '#0a1410'));
      },
      mid(c) { ground(c, 46, day ? '#3a6a3a' : '#1a3a2a', day ? '#14301a' : '#06120e'); for (let i = 0; i < 6; i++) { const x = rr(0, 100), y = rr(48, 58); for (let k = 0; k < 5; k++) SK(c, `M${x} ${y} Q${x + (k - 2) * 1.6} ${y - 3} ${x + (k - 2) * 3} ${y - 2}`, day ? '#5aa04a' : '#2a6a4a', .6); }
        grass(c, 47, 60, day ? ['#2a5a2a', '#6ab04a'] : ['#1a4a3c', '#2f7a62'], 50); for (let i = 0; i < 4; i++) PX.mushroom(c, rr(5, 95), rr(50, 59), .7, pick(['#c0403a', '#e0a040', '#7fd8ff'])); },
      lt: [60, -5, day ? '#e8ffc8' : '#9fe8c8', .35, 60], sh: '#04100c',
      fxBack: [{ t: 'rays', x: 60, y: -8, a: day ? .2 : .12, col: day ? '#f2ffd0' : '#9fe8c8', n: 6, ang: 1.9, spread: .8, len: 80 }],
      fxFront: [{ t: 'motes', n: 14, box: [5, 95, 10, 56], col: day ? '#f2ffd0' : '#c6ff9e', r: .45 }],
    };
  };
  BIO.fen = (v = {}) => ({
    far(c) {
      sky(c, '#0a1218', '#14242a', '#203a3a'); stars(c, 30); moon(c, 26, 12, 3.4, '#e8f0e0', '#a8c8b0');
      ridge(c, 36, 4, '#142a26', 6); pines(c, 40, '#10201e', 18, 6, 12);
      fog(c, 38, 6, '#a8c8b8', .3);
    },
    mid(c) { water(c, 44, '#1a2e30', '#6a9a90'); for (let i = 0; i < 6; i++) { const x = rr(0, 100), y = rr(47, 58); P(c, `M${x - 5} ${y + 1} C${x - 4} ${y - 1} ${x + 4} ${y - 1} ${x + 5} ${y + 1} Z`, '#1e3a2a'); grass(c, y - .5, y, ['#2a5a3a', '#3a6a4a'], 8, 1.4); }
      reeds(c, 8, 54, 9, '#3a6a4a'); reeds(c, 90, 52, 9, '#3a6a4a'); deadTree(c, 84, 46, 1.1, '#1a2420'); fog(c, 52, 5, '#a8c8b8', .25); },
    lt: [26, 12, '#c8e8d8', .3, 60], sh: '#040a0a',
    fxFront: [...[[20, 44], [64, 40], [76, 50], [40, 52]].map(([x, y]) => ({ t: 'glow', x, y, rx: 2.4, col: '#c6ff9e', a: .6 })), { t: 'motes', n: 10, box: [5, 95, 30, 56], col: '#c6ff9e', r: .4 }],
  });
  BIO.grove = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, LG(c, 0, 0, 0, 50, '#8ad0b0', '#5aa080', '#3a7a5a'));
      P(c, 'M38 46 C40 30 36 18 30 8 L44 4 L56 4 L70 8 C64 18 60 30 62 46 Z', LG(c, 30, 0, 70, 0, '#3a2a1a', '#6a4a2a', '#4a3020'));
      SK(c, 'M44 10 C46 20 44 34 46 46 M54 8 C52 20 56 34 54 46', '#2a1a10', .6);
      for (const [x, y, r] of [[20, 0, 16], [50, -6, 20], [80, 0, 16], [8, 12, 10], [92, 12, 10]]) E(c, x, y, r, r * .7, LG(c, x - r, y - r, x + r, y + r, '#7ad06a', '#3a8a4a', '#2a6a3a'));
      for (const [x, s] of [[36, 1], [64, -1]]) P(c, `M${x} 46 C${x - s * 4} 44 ${x - s * 8} 46 ${x - s * 12} 48 L${x - s * 2} 48 Z`, '#4a3020');
    },
    mid(c) { ground(c, 46, '#5a9a4a', '#2a5a2a'); if (v.pool !== false) { E(c, 50, 52, 12, 3, '#2a5a6a'); E(c, 50, 51.6, 10, 2.2, LG(c, 0, 50, 0, 54, '#9fe8ff', '#4a9ab0')); } grass(c, 47, 60, ['#3a7a3a', '#8ad06a'], 60); flowers(c, 47, 60, ['#ffffff', '#f2d04e', '#e8a0e0'], 30); },
    lt: [50, 0, '#f2ffd0', .4, 60], sh: '#0e2a14',
    fxBack: [{ t: 'rays', x: 50, y: -4, a: .18, col: '#f2ffd0', n: 6, ang: 1.57, spread: 1.2, len: 70 }],
    fxFront: [{ t: 'motes', n: 14, box: [10, 90, 6, 56], col: '#f2ffd0', r: .45 }, ...(v.pool !== false ? [{ t: 'glow', x: 50, y: 51.6, rx: 12, ry: 3, col: '#9fe8ff', a: .35 }] : [])],
  });
  BIO.starsky = (v = {}) => ({
    far(c) {
      sky(c, '#04050e', '#0a0e24', '#16204a', '#2a3a6a'); stars(c, 110, '#e6f0ff', 44);
      const pts = v.const || [[20, 10], [28, 6], [36, 12], [44, 8], [52, 14], [62, 6], [70, 12], [80, 8]];
      for (let i = 1; i < pts.length; i++) line(c, [pts[i - 1], pts[i]], rgba('#9fc8ff', .35), .3); for (const [x, y] of pts) star(c, x, y, 1.2, '#e6f0ff');
      moon(c, v.mx || 84, 22, 4, '#f4f7ff', '#a9c8e8', true);
      P(c, 'M-10 46 L-10 38 C10 36 20 30 30 32 C40 34 46 40 60 40 C80 40 90 34 110 36 L110 46 Z', '#0a1418'); pines(c, 44, '#08100e', 20, 5, 10);
    },
    mid(c) { P(c, 'M-10 47 C20 45 60 49 110 46 L110 70 L-10 70 Z', LG(c, 0, 46, 0, 60, '#1a2a3a', '#0a1018')); grass(c, 47, 60, ['#1a3a3a', '#2a5a5a'], 40); },
    lt: [50, 8, '#c8d8ff', .3, 60], sh: '#02030a', fxFront: [{ t: 'sparkle', n: 5, box: [5, 95, 2, 30], col: '#e6f0ff', r: 1 }, { t: 'motes', n: 10, box: [5, 95, 4, 40], col: '#9fc8ff', r: .4 }],
  });
  // --- Witchwood / undead ---
  BIO.graveyard = (v = {}) => ({
    far(c) {
      sky(c, '#0a0612', '#160e24', '#2a1a3a', '#3a2a48'); stars(c, 30); moon(c, v.mx || 74, 14, 6, '#f0f4e0', '#c8d8a0');
      for (let i = 0; i < 3; i++) E(c, rr(10, 90), rr(8, 24), rr(12, 20), 1.4, rgba('#3a2a48', .8));
      ridge(c, 38, 5, '#1a1424', 8); deadTree(c, 18, 44, 1.4, '#120c18');
      R(c, 26, 38, 54, .6, '#1a1424'); for (let x = 26; x < 80; x += 2.2) { R(c, x, 36, .5, 8, '#1a1424'); P(c, `M${x - .4} 36 L${x + .25} 34.6 L${x + .9} 36 Z`, '#1a1424'); }
      P(c, 'M60 44 L60 30 L64 26 L68 30 L68 44 Z', '#1a1424'); R(c, 63.4, 32, 1.2, 2.4, '#c6ff5e');
    },
    mid(c) { ground(c, 45, '#2a2a34', '#0a0810');
      for (const [x, y, s, k] of [[8, 52, 1.2], [26, 48, .9, 'cross'], [40, 49, .8], [72, 48, .9], [86, 51, 1.2, 'cross'], [94, 56, 1.3]]) tomb(c, x, y, s, '#5a5a6a', k);
      grass(c, 46, 60, ['#1a1a24', '#3a3a4a'], 50); fog(c, 47, 5, '#9a90b0', .3); },
    lt: [v.mx || 74, 14, '#d8e8c0', .35, 60], sh: '#050308',
    fxBack: [{ t: 'glow', x: 64, y: 33, rx: 2, col: '#c6ff5e', a: .6 }],
    fxFront: [{ t: 'motes', n: 8, box: [5, 95, 30, 56], col: '#c6ff5e', r: .4 }],
  });
  BIO.crypt = (v = {}) => ({
    far(c) {
      brick(c, -10, 50, '#2a2434', '#14101c'); R(c, -10, -10, 120, 70, RG(c, 50, 30, 60, 'rgba(0,0,0,0)', 'rgba(5,3,8,.6)'));
      for (const x of [20, 50, 80]) { arch(c, x, 44, 20, 36, '#120e18'); P(c, `M${x - 10} 44 L${x - 10} ${16} A10 10 0 0 1 ${x + 10} ${16} L${x + 10} 44 L${x + 8.6} 44 L${x + 8.6} ${16} A8.6 8.6 0 0 0 ${x - 8.6} ${16} L${x - 8.6} 44 Z`, '#3a3448'); }
      for (const [x, y] of [[14, 30], [26, 26], [74, 30], [86, 26]]) { R(c, x - 2, y - 2, 4, 3.4, '#0a0810'); E(c, x, y, 1.2, 1.1, M.bone); R(c, x - .7, y + .6, 1.4, .6, M.bone); }
      for (const x of [35, 65]) pillar(c, x, 0, 46, 5, '#4a4458');
    },
    mid(c) { flagstones(c, 46, '#3a3444'); if (v.coffin !== false) { P(c, 'M40 54 L38 50 L41 46 L59 46 L62 50 L60 54 Z', LG(c, 38, 0, 62, 0, '#3a2a2a', '#5a3a32', '#3a2a2a')); R(c, 49, 47.4, 2, 5.6, '#8a7a6a'); R(c, 46.6, 49, 6.8, 1.6, '#8a7a6a'); }
      for (const [x, y] of [[12, 52], [16, 54], [84, 52], [88, 55]]) PX.candle(c, x, y, rr(2, 3.4), '#c8c8a0', '#c6ff5e'); },
    lt: [50, 10, '#c6ff9e', .25, 50], sh: '#050308',
    fxBack: [{ t: 'glow', x: 50, y: 30, rx: 10, ry: 16, col: '#6a4a8a', a: .2 }, ...[[12, 48], [16, 50], [84, 48], [88, 51]].map(([x, y]) => ({ t: 'glow', x, y, rx: 2.4, col: '#c6ff5e', a: .55 }))],
    fxFront: [{ t: 'motes', n: 8, box: [10, 90, 10, 50], col: '#c6ff9e', r: .35 }],
  });
  BIO.swamp = (v = {}) => ({
    far(c) {
      sky(c, '#0a120e', '#142218', '#22382a', '#3a5038'); moon(c, 30, 14, 4, '#e0f0c0', '#a8c890');
      ridge(c, 38, 4, '#14201a', 6);
      for (const [x, s] of [[12, 1.3], [78, 1.6], [92, 1]]) { deadTree(c, x, 44, s, '#0e1610'); for (let i = 0; i < 4; i++) SK(c, `M${x + rr(-5, 6) * s} ${44 - rr(10, 16) * s} L${x + rr(-5, 6) * s} ${44 - rr(4, 8) * s}`, '#3a5a2a', .5); }
      fog(c, 40, 6, '#90b090', .35);
    },
    mid(c) { water(c, 45, '#1a2a1e', '#5a7a4a'); for (let i = 0; i < 8; i++) E(c, rr(0, 100), rr(47, 59), rr(1, 2.4), .6, '#3a6a2a'); reeds(c, 6, 56, 7, '#2a4a2a'); reeds(c, 94, 55, 7, '#2a4a2a'); for (let i = 0; i < 4; i++) PX.mushroom(c, rr(5, 95), rr(52, 59), .6, '#a04ad6', '#d6ff9e'); fog(c, 50, 4, '#90b090', .3); },
    lt: [30, 14, '#d0f0b0', .3, 60], sh: '#040806', fxFront: [{ t: 'motes', n: 12, box: [5, 95, 30, 56], col: '#a6ff5c', r: .4 }],
  });
  BIO.coven = (v = {}) => ({
    far(c) {
      sky(c, '#120618', '#2a0e34', '#4a1a52', '#6a2a5a'); stars(c, 30); moon(c, 82, 12, 4.6, '#f0d8ff', '#c08ad8');
      ridge(c, 38, 6, '#1e0c24', 7); pines(c, 42, '#160a1c', 18, 6, 12);
      at(c, 22, 44, 1, false, c => { for (const x of [-6, 6]) R(c, x - .5, -6, 1, 6, '#2a1a14'); R(c, -9, -15, 18, 9, LG(c, -9, 0, 9, 0, '#2a1a14', '#4a2e1e')); P(c, 'M-11 -14 L0 -24 L11 -14 Z', '#1a1012'); R(c, -2, -13, 3, 3, '#c6ff5e'); R(c, 4, -24, 2, 5, '#2a1a14'); });
    },
    mid(c) { ground(c, 45, '#2a1a2a', '#0c060e'); for (let i = 0; i < 6; i++) PX.mushroom(c, rr(4, 96), rr(48, 59), rr(.6, 1), pick(['#a04ad6', '#c0403a']), '#f2ece0'); grass(c, 46, 60, ['#1a0e1e', '#3a2a3a'], 40);
      if (v.cauldron !== false) { at(c, 78, 54, 1, false, c => { for (const x of [-3, 3]) R(c, x - .4, -2, .8, 2, '#1a1a1a'); E(c, 0, -4, 5, 3.6, '#2a2a30'); E(c, 0, -6.6, 4.4, 1.2, '#a6ff5c'); E(c, 0, -6.8, 3, .7, '#e8ffc0'); for (let i = 0; i < 3; i++) PX.flame(c, -2 + i * 2, -.4, .7, '#ff7a2a'); }); } },
    lt: [78, 46, '#a6ff5c', .35, 40], sh: '#060208',
    fxBack: [{ t: 'glow', x: 21, y: 32.6, rx: 3, col: '#c6ff5e', a: .5 }],
    fxFront: v.cauldron !== false ? [{ t: 'glow', x: 78, y: 47, rx: 7, ry: 4, col: '#a6ff5c', a: .55 }, { t: 'motes', n: 10, box: [70, 86, 30, 48], col: '#c6ff5e', r: .4 }] : [],
  });
  BIO.isles = (v = {}) => ({
    far(c) {
      sky(c, '#0e1218', '#1a2028', '#2a323c', '#3a4450'); for (let i = 0; i < 5; i++) E(c, rr(0, 100), rr(2, 22), rr(14, 24), rr(3, 5), rgba(pick(['#141a22', '#2a323c']), .9));
      line(c, [[70, 0], [66, 10], [70, 12], [64, 26]], '#e8f0ff', .6);
      water(c, 36, '#1a2a34', '#8aa8b8'); P(c, 'M84 46 L86 24 L90 22 L92 18 L96 22 L98 46 Z', '#14181e'); R(c, 89, 26, 1, 1.6, '#c6ff5e');
      P(c, 'M-10 46 L-10 30 L4 28 L10 34 L16 32 L22 46 Z', '#14181e');
    },
    mid(c) { P(c, 'M-10 48 C20 44 50 47 110 45 L110 70 L-10 70 Z', LG(c, 0, 45, 0, 60, '#3a3a40', '#141418')); for (let i = 0; i < 6; i++) PX.rock(c, rr(0, 100), rr(50, 60), rr(4, 8), rr(2, 4), '#2a2a32'); R(c, -10, 45, 120, 1, rgba('#c8d8e0', .4)); },
    lt: [68, 8, '#d8e8ff', .35, 60], sh: '#040608', fxBack: [{ t: 'glow', x: 68, y: 10, rx: 8, col: '#c8e0ff', a: .3 }],
  });
  // --- enemy encounters ---
  BIO.badlands = (v = {}) => ({
    far(c) {
      sky(c, '#2a0d0b', '#5c2016', '#a8481f', '#e8904a'); sun(c, 74, 26, 4, '#ffd08a');
      for (const [x, h, w] of [[6, 18, 12], [26, 12, 10], [88, 22, 14]]) P(c, `M${x - w} 42 L${x - w * .6} ${42 - h} L${x + w * .6} ${42 - h} L${x + w} 42 Z`, LG(c, x - w, 0, x + w, 0, '#4a1a12', '#7a3020'));
      ridge(c, 40, 4, '#5a2216', 6);
      for (const x of [40, 54]) { P(c, `M${x - 6} 44 L${x} 34 L${x + 6} 44 Z`, LG(c, x - 6, 0, x + 6, 0, '#5a3a22', '#a8784a')); P(c, `M${x - 1} 44 L${x} 38 L${x + 1} 44 Z`, '#2a1408'); }
      for (let x = 62; x < 82; x += 2) P(c, `M${x} 44 L${x + .9} 36 L${x + 1.8} 44 Z`, '#4a2a18');
    },
    mid(c) { ground(c, 45, '#7a3a22', '#2a0e08'); for (let i = 0; i < 6; i++) rock(c, rr(0, 100), rr(49, 60), rr(3, 6), rr(1.5, 3), '#4a1e12'); at(c, 16, 52, 1, false, c => { for (let i = 0; i < 4; i++) R(c, -3 + i * 1.6, -.6, 1.2, .8, '#3a2412'); PX.flame(c, 0, -1.6, 1.4, '#ff9f43'); }); grass(c, 46, 60, ['#5a2a1a', '#a85a32'], 30, 1.4); },
    lt: [74, 26, '#ffb070', .45, 60], sh: '#140604',
    fxBack: [{ t: 'glow', x: 16, y: 49, rx: 6, col: '#ff9f43', a: .4 }, { t: 'dust', pts: [[16, 40, 4], [18, 34, 5], [15, 28, 5]], col: '#5a3a3a', a: .35 }],
    fxFront: [{ t: 'motes', n: 8, box: [5, 40, 30, 52], col: '#ffb030', r: .35 }],
  });
  BIO.hexcrypt = (v = {}) => ({
    far(c) {
      R(c, -60, -60, 220, 180, LG(c, 0, 0, 0, 50, '#0d0716', '#1a0f2a', '#2b1a45')); brick(c, -10, 46, '#1e1430', '#0a0612');
      P(c, 'M44 6 C44 2 56 2 56 6 L56 32 L44 32 Z', '#14300f'); P(c, 'M45 7 C45 3.4 55 3.4 55 7 L55 31 L45 31 Z', LG(c, 0, 4, 0, 31, '#e8ffc0', '#a6ff5c', '#4fbf3a')); SK(c, 'M50 4 L50 31 M45 14 L55 14 M45 22 L55 22', '#14300f', .7);
      P(c, 'M14 46 L14 10 C14 4 24 4 24 10 L24 46 Z', LG(c, 14, 0, 24, 0, '#3a3550', '#5a5470', '#3a3550')); P(c, 'M76 46 L76 14 C76 8 86 8 86 14 L86 46 Z', LG(c, 76, 0, 86, 0, '#3a3550', '#5a5470', '#3a3550'));
      R(c, -50, 0, 200, 50, RG(c, 50, 18, 40, 'rgba(166,255,92,.22)', 'rgba(166,255,92,0)'));
    },
    mid(c) { P(c, 'M-5 44 L105 44 L105 65 L-5 65 Z', LG(c, 0, 44, 0, 60, '#2b1a45', '#1a0f2a', '#0d0716')); for (const y of [47, 51, 56]) SK(c, `M-5 ${y} L105 ${y}`, rgba('#07040d', .5), .3);
      c.save(); c.translate(50, 52.5); c.scale(1, .24); c.strokeStyle = PX.reg('#4fbf3a'); c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.stroke(); c.restore();
      for (const [x, y, h] of [[18, 50, 4], [22, 53, 3], [80, 50.5, 4.4], [84, 54, 2.8]]) PX.candle(c, x, y, h); },
    lt: [50, 18, '#a6ff5c', .35, 40], sh: '#07040d',
    fxBack: [{ t: 'glow', x: 50, y: 18, rx: 14, ry: 18, col: '#a6ff5c', a: .3 }, { t: 'glow', x: 50, y: 52.5, rx: 24, ry: 6, col: '#4fbf3a', a: .35 }],
    fxFront: [...[[18, 45], [22, 49], [80, 45], [84, 50]].map(([x, y]) => ({ t: 'glow', x, y, rx: 2.2, col: '#ffd27a', a: .55 })), { t: 'motes', n: 10, box: [20, 80, 6, 50], col: '#a6ff5c', r: .4 }],
  });
  BIO.hive = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, RG(c, 50, 26, 60, '#5a6a1a', '#2a3a0c', '#0d1609'));
      for (let y = -2; y < 44; y += 5.2) for (let x = (y / 5.2 | 0) % 2 ? -3 : 0; x < 104; x += 6) { const p = [[x, y - 3], [x + 2.6, y - 1.6], [x + 2.6, y + 1.6], [x, y + 3], [x - 2.6, y + 1.6], [x - 2.6, y - 1.6]]; poly(c, p, rnd() > .85 ? '#c89a2a' : rgba('#1a2a0c', .6)); line(c, [...p, p[0]], '#86b33a', .3); }
      for (const x of [10, 90]) P(c, `M${x - 8} 50 C${x - 6} 30 ${x - 2} 10 ${x} -10 L${x + 4} -10 C${x + 4} 10 ${x + 8} 30 ${x + 10} 50 Z`, LG(c, x - 8, 0, x + 10, 0, '#1a2a0c', '#3a5014', '#1a2a0c'));
      for (let i = 0; i < 8; i++) { const x = rr(10, 90); SK(c, `M${x} -2 L${x + rr(-1, 1)} ${rr(4, 10)}`, '#c6e05a', .4); }
    },
    mid(c) { ground(c, 46, '#3a4a14', '#0d1609'); for (const [x, y, s] of [[14, 54, 1], [20, 56, .8], [82, 54, 1.1], [88, 57, .8]]) { E(c, x, y - 2.6 * s, 2 * s, 2.6 * s, LG(c, x - 2, 0, x + 2, 0, '#c8d08a', '#f2f8c8')); E(c, x - .6 * s, y - 3.6 * s, .6 * s, .8 * s, '#ffffff'); } for (let i = 0; i < 10; i++) E(c, rr(0, 100), rr(48, 60), rr(1, 2), .5, '#c6e05a'); },
    lt: [50, 20, '#e0ff8a', .3, 50], sh: '#060c04', fxFront: [{ t: 'motes', n: 10, box: [5, 95, 10, 56], col: '#e0ff8a', r: .4 }],
  });
  BIO.battlefield = (v = {}) => ({
    far(c) {
      sky(c, '#1a1a22', '#2e2e3a', '#4a4650', '#6a5a58'); for (let i = 0; i < 6; i++) E(c, rr(0, 100), rr(4, 26), rr(12, 22), rr(2, 4), rgba(pick(['#2a2a34', '#5a5058']), .8));
      E(c, 30, 30, 18, 6, rgba('#d0433a', .25));
      ridge(c, 38, 4, '#2a2830', 8); for (let i = 0; i < 26; i++) { const x = rr(0, 100), y = rr(37, 41); R(c, x, y - 3, .8, 3, '#1e1c22'); R(c, x + .3, y - 6, .2, 3, '#1e1c22'); }
      for (const x of [20, 76]) { R(c, x, 26, .6, 16, '#2a2228'); P(c, `M${x + .6} 26 L${x + 7} 27 L${x + 5} 29 L${x + 7} 32 L${x + .6} 32 Z`, '#8a2a2a'); }
      for (let i = 0; i < 4; i++) { const x = rr(10, 90); SK(c, `M${x} 40 C${x - 2} 30 ${x + 2} 24 ${x - 1} 14`, rgba('#5a5058', .5), 3); }
    },
    mid(c) { ground(c, 44, '#4a4440', '#141214'); for (let i = 0; i < 8; i++) { const x = rr(0, 100), y = rr(47, 60), a = rr(-.6, .6); line(c, [[x, y], [x + Math.sin(a) * 8, y - Math.cos(a) * 8]], '#5a4a3a', .6); } for (let i = 0; i < 4; i++) PX.at(c, rr(5, 95), rr(52, 60), .7, false, c => PX.shield(c, { c: '#46454f', rim: '#7d808c', kind: 'round' })); grass(c, 45, 60, ['#2a2620', '#5a5040'], 40); },
    lt: [30, 20, '#ffd2a0', .3, 60], sh: '#0a0a0e', fxFront: [{ t: 'motes', n: 10, box: [5, 95, 10, 56], col: '#e0b34a', r: .35 }],
  });
  BIO.foundry = (v = {}) => ({
    far(c) {
      R(c, -10, -10, 120, 70, LG(c, 0, 0, 0, 50, '#120904', '#2d170a', '#48230d'));
      for (const x of [12, 88]) R(c, x - 3, -10, 6, 60, LG(c, x - 3, 0, x + 3, 0, '#1a0d05', '#3a2412', '#1a0d05')); R(c, -10, 4, 120, 3, '#2a1608');
      at(c, 50, 44, 1, false, c => { R(c, -14, -26, 28, 26, LG(c, -14, 0, 14, 0, '#2a1608', '#4a2a12', '#2a1608')); arch(c, 0, 0, 16, 18, '#1a0a04'); arch(c, 0, 0, 13, 15, LG(c, 0, -15, 0, 0, '#ffd27a', '#ff7a1a', '#c0400a')); for (let i = -5; i < 6; i += 2.2) R(c, i, -12, .8, 12, '#3a1a08'); });
      for (const x of [26, 74]) { for (let y = -10; y < 24; y += 2.4) E(c, x, y, .9, 1.2, '#5a4a3a'); }
      at(c, 82, 18, 1, false, c => { c.save(); E(c, 0, 0, 6, 6, '#3a2a1a'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; R(c, Math.cos(a) * 6 - 1, Math.sin(a) * 6 - 1, 2, 2, '#3a2a1a'); } E(c, 0, 0, 2, 2, '#1a0d05'); c.restore(); });
    },
    mid(c) { R(c, -10, 46, 120, 20, LG(c, 0, 46, 0, 60, '#3a2412', '#120904')); P(c, 'M-10 52 L110 50 L110 53 L-10 55 Z', LG(c, 0, 50, 100, 50, '#ff7a1a', '#ffd27a', '#ff7a1a')); for (let x = -10; x < 110; x += 8) R(c, x, 46, .4, 6, '#1a0d05'); },
    lt: [50, 34, '#ffb060', .5, 60], sh: '#0a0402',
    fxBack: [{ t: 'glow', x: 50, y: 36, rx: 16, ry: 12, col: '#ff9a3a', a: .45 }],
    fxFront: [{ t: 'glow', x: 50, y: 52, rx: 40, ry: 3, col: '#ffb030', a: .3 }, { t: 'motes', n: 14, box: [20, 80, 10, 50], col: '#ffb030', r: .4 }],
  });
  PX.BIO = BIO;

  // ---------- scene builder ----------
  // spec: { bg, v, ch:[fn], back:[fn] (mid layer, drawn after the biome), front:[fn] (char layer, last), fx:[], fxb:[], lt, focus, shadows:[[x,y,rx]] }
  PX.scene = function (id, spec) {
    const bio = typeof spec.bg === 'object' ? spec.bg : BIO[spec.bg](spec.v || {}), lt = spec.lt || bio.lt, shc = spec.shc || bio.sh || '#100810';
    const s0 = PX.hash(id);
    const fam = spec.frame === false ? null : spec.frame || (typeof spec.bg === 'string' ? FAM[spec.bg] : bio.fam);
    return {
      seed: s0 % 100000, focus: spec.focus || [50, 30], tidy: spec.tidy, aura: spec.aura, rim: spec.rim, vig: spec.vig,
      cine: spec.cine !== false, key: spec.key || lt, shc, cast: spec.cast, castA: spec.castA, keyK: spec.keyK, haze: spec.haze, edge: spec.edge, hz: spec.hz,
      fore: fam ? PX.fore(fam, (spec.key || lt)[0], shc, (spec.key || lt)[2]) : null,
      far(c) { bio.far(c); if (spec.far) spec.far(c); },
      mid(c) { bio.mid(c); const shs = spec.shadows || (spec.ch || []).map(f => f.sh).filter(Boolean); for (const [x, y, rx] of shs) if (rx) E(c, x, y, rx, rx * .22, rgba(shc, .45)); for (const f of spec.back || []) f(c); },
      char(c) {
        for (const f of spec.ch || []) f(c);
        if (spec.lit !== false) { const [lx, ly, lc, la, lr] = lt; light(c, lx, ly, Math.min(lr, 46), lc, la * .6); light(c, 50, 70, 26, shc, .4); }
        for (const f of spec.front || []) f(c);
      },
      fxBack: [...(spec.noBioFx ? [] : bio.fxBack || []), ...(spec.fxb || [])],
      fxFront: [...(spec.noBioFx ? [] : bio.fxFront || []), ...(spec.fx || [])],
    };
  };
}
