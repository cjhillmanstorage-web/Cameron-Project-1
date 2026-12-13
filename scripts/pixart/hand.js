// The four hand-painted scenes the art style was chosen from. They keep their own palettes.
'use strict';
{
  const { rnd, rgba, hex } = PX;
  const P = (c, d, f) => { c.fillStyle = f; c.fill(new Path2D(d)); };
  const SK = (c, d, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.stroke(new Path2D(d)); };
  const E = (c, x, y, rx, ry, f, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fillStyle = f; c.fill(); };
  const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const LG = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  const RG = (c, x, y, r, ...s) => { const g = c.createRadialGradient(x, y, 0, x, y, r); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  const light = (c, x, y, r, col) => { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = RG(c, x, y, r, col, 'rgba(0,0,0,0)'); c.fillRect(-200, -200, 500, 460); c.restore(); };
  // ---------------- scenes ----------------
  const SC = {};
  // ===== 1. Moonblade Sentinel =====
  SC.moonblade = {
    name: 'Moonblade Sentinel', sub: 'Lómen · Elf · Unit', focus: [46, 24], cfocus: [47, 21],
    pal: ['#05060e', '#0b0d1f', '#16213e', '#1c2c4c', '#22365a', '#2f5577', '#4a6f99', '#a9c8e8', '#f4f7ff', '#0b1a18', '#0f2a25', '#1a4a3c', '#2f7a62', '#4fb38a', '#3e4658', '#5b6478', '#9aa6bd', '#d6dff0', '#e9c9a8', '#b8927a', '#c9a24a', '#7fd8ff', '#f2e88a', '#3a2a1a'],
    far(c) {
      R(c, -50, -50, 200, 160, LG(c, 0, 0, 0, 46, '#0b0d1f', '#16213e', '#2f5577'));
      for (let i = 0; i < 70; i++) R(c, rnd() * 100, rnd() * 34, .45, .45, rgba('#d6dff0', .4 + rnd() * .6));
      E(c, 68, 17, 24, 24, RG(c, 68, 17, 24, 'rgba(169,200,232,.55)', 'rgba(169,200,232,.12)', 'rgba(169,200,232,0)'));
      E(c, 68, 17, 10, 10, RG(c, 65, 14, 12, '#ffffff', '#e8f0ff', '#bcd2f5'));
      for (const [x, y, r] of [[65, 15, 2], [71, 20, 1.4], [69, 13, 1], [64, 20, .9]]) E(c, x, y, r, r, 'rgba(160,185,220,.55)');
      P(c, 'M-5 40 C10 34 20 37 32 33 C45 29 55 35 68 31 C80 28 92 33 105 30 L105 50 L-5 50 Z', '#1c2c4c');
      for (let x = -4; x < 104; x += 3 + rnd() * 3) { const h = 8 + rnd() * 9, b = 45; c.fillStyle = rnd() > .5 ? '#16213e' : '#1a2848'; c.beginPath(); c.moveTo(x - 3, b); c.lineTo(x, b - h); c.lineTo(x + 3, b); c.fill(); c.beginPath(); c.moveTo(x - 2.3, b - h * .45); c.lineTo(x, b - h * 1.05); c.lineTo(x + 2.3, b - h * .45); c.fill(); }
      R(c, -50, 36, 200, 14, LG(c, 0, 36, 0, 50, 'rgba(169,200,232,0)', 'rgba(169,200,232,.28)', 'rgba(169,200,232,0)'));
    },
    mid(c) {
      P(c, 'M-5 47 C20 45 35 48 50 46.5 C70 45 85 48 105 46 L105 65 L-5 65 Z', LG(c, 0, 46, 0, 60, '#1a3a34', '#0f2a25', '#0b1a18'));
      E(c, 47, 56, 26, 4.5, 'rgba(169,200,232,.16)');
      // framing trees
      P(c, 'M-2 -5 L9 -5 C8 15 7 35 9 60 L-2 60 Z', LG(c, -2, 0, 10, 0, '#05060e', '#0b1418', '#16302a'));
      P(c, 'M93 -5 L103 -5 L103 60 L91 60 C93 35 92 15 93 -5 Z', LG(c, 91, 0, 103, 0, '#16302a', '#0b1418', '#05060e'));
      for (const [x, y, r] of [[2, 2, 10], [10, -2, 8], [-2, 12, 7], [96, 0, 10], [90, 4, 6]]) E(c, x, y, r, r * .8, '#0b1a18');
      for (let i = 0; i < 90; i++) { const x = rnd() * 100, y = 47 + rnd() * 13, h = 1 + rnd() * 2.2; c.fillStyle = rnd() > .5 ? '#2f7a62' : '#1a4a3c'; c.beginPath(); c.moveTo(x - .4, y); c.lineTo(x + (rnd() - .5) * .8, y - h); c.lineTo(x + .4, y); c.fill(); }
      for (const [x, y, s] of [[17, 55, 1], [20, 56.5, .8], [76, 54, 1.1], [79, 56, .7]]) { R(c, x - .25 * s, y - 2 * s, .5 * s, 2 * s, '#d6dff0'); E(c, x, y - 2 * s, 1.3 * s, .8 * s, '#7fd8ff'); }
      for (const [x, y, rx] of [[28, 57, 3], [66, 58, 2.4], [34, 58.5, 1.4]]) E(c, x, y, rx, rx * .45, '#3e4658');
    },
    char(c) {
      P(c, 'M39 22 C36 30 34 42 31 56 L35 55 L38 57 L42 55 L46 57 L50 55 L54 57 L58 55 C56 44 54 32 53 22 Z', LG(c, 31, 0, 58, 0, '#0b1a18', '#1a4a3c', '#2f7a62', '#4fb38a'));
      P(c, 'M43 11 C48 8 53 11 53 17 C55 23 57 28 59.5 33 C55 31.5 51.5 27 50 22 Z', LG(c, 43, 0, 59, 0, '#9aa6bd', '#d6dff0', '#f4f7ff'));
      const st = LG(c, 37, 0, 55, 0, '#3e4658', '#5b6478', '#9aa6bd', '#d6dff0');
      P(c, 'M41 38 L44.6 38 L44 53 L40.6 53 Z', st); P(c, 'M47.4 38 L51 38 L51.4 53 L48 53 Z', st);
      E(c, 42.6, 45, 1.9, 1.5, '#d6dff0'); E(c, 49.5, 45, 1.9, 1.5, '#d6dff0');
      P(c, 'M40 53 L44.6 53 L45.2 56.4 L38.4 56.4 Z', '#5b6478'); P(c, 'M47.4 53 L52 53 L53.6 56.4 L47.2 56.4 Z', '#5b6478');
      P(c, 'M38.4 32.5 L53.6 32.5 L55.2 40 L36.8 40 Z', st);
      for (const y of [35, 37.5]) SK(c, `M37.6 ${y} L54.4 ${y}`, '#3e4658', .35);
      P(c, 'M44 29 L48 29 L48.6 44 L46 46.5 L43.4 44 Z', LG(c, 43, 0, 49, 0, '#1a4a3c', '#2f7a62', '#4fb38a'));
      P(c, 'M39 21 L53 21 L54 33 L38 33 Z', st);
      E(c, 44, 25, 2.2, 2.6, 'rgba(244,247,255,.35)');
      E(c, 46, 26.4, 1.7, 1.7, '#7fd8ff'); E(c, 46.7, 25.9, 1.45, 1.45, '#9aa6bd');
      E(c, 38.6, 22.5, 3.7, 2.8, st); E(c, 53.4, 22.5, 3.7, 2.8, st);
      SK(c, 'M35.4 23.4 Q38.6 20.6 41.8 23.4', '#c9a24a', .45); SK(c, 'M50.2 23.4 Q53.4 20.6 56.6 23.4', '#c9a24a', .45);
      P(c, 'M35.8 23 L39.6 23 L42.2 30.6 L44.6 32.8 L42.6 34.6 L38.4 31.2 Z', st);
      P(c, 'M56.2 23 L52.4 23 L49.8 30.6 L47.4 32.8 L49.4 34.6 L53.6 31.2 Z', st);
      P(c, 'M45.2 37 L46.8 37 L46.6 55 L46 57.4 L45.4 55 Z', LG(c, 45, 0, 47, 0, '#9aa6bd', '#f4f7ff', '#7fd8ff'));
      SK(c, 'M46 38 L46 53', 'rgba(127,216,255,.9)', .3);
      P(c, 'M41.2 35.4 L50.8 35.4 L50.2 37.2 L41.8 37.2 Z', LG(c, 41, 0, 51, 0, '#c9a24a', '#f2e88a', '#c9a24a'));
      R(c, 45.4, 30, 1.2, 5.6, '#3a2a1a'); E(c, 46, 29.4, 1.2, 1.2, '#c9a24a');
      E(c, 46, 32.4, 2.7, 1.9, st);
      R(c, 44.6, 18.4, 2.8, 3.2, '#b8927a');
      E(c, 46, 15.8, 3.1, 3.8, LG(c, 43, 0, 49, 0, '#b8927a', '#e9c9a8', '#e9c9a8'));
      P(c, 'M43.1 15.6 L39 12.8 L43.2 17.6 Z', '#e9c9a8');
      P(c, 'M42.6 15.4 C42.2 9.6 49.8 9.4 49.6 15.4 L48.6 13.2 L46.2 12.8 L43.6 13.6 Z', LG(c, 42, 0, 50, 0, '#9aa6bd', '#d6dff0', '#f4f7ff'));
      P(c, 'M42.7 14 L43.4 22.5 L41.7 20 Z', '#d6dff0');
      SK(c, 'M42.7 13.5 Q46 12 49.4 13.5', '#c9a24a', .45); E(c, 46, 12.6, .55, .55, '#7fd8ff');
      R(c, 44.3, 15.9, 1, .65, '#16213e'); R(c, 47.1, 15.9, 1, .65, '#16213e');
      light(c, 66, 17, 26, 'rgba(210,230,255,.5)'); light(c, 30, 60, 32, 'rgba(5,8,20,.5)');
    },
    fxBack: [{ t: 'rays', x: 68, y: 17, a: .1, col: '#a9c8e8', n: 5, ang: 2.2, spread: .8, len: 70 }],
    fxFront: [{ t: 'glow', x: 46, y: 47, rx: 3.2, ry: 11, col: '#7fd8ff', a: .55 }, { t: 'glow', x: 46, y: 26.4, rx: 2.4, ry: 2.4, col: '#7fd8ff', a: .6 },
      { t: 'glow', x: 17, y: 53, rx: 3, ry: 2, col: '#7fd8ff', a: .5 }, { t: 'glow', x: 76.5, y: 52, rx: 3, ry: 2, col: '#7fd8ff', a: .5 },
      { t: 'motes', n: 16, box: [10, 90, 26, 56], col: '#f2e88a', r: .55 }],
  };
  // ===== 2. Boar Rider =====
  SC.boar = {
    name: 'Boar Rider', sub: 'Idavale · Boar · Unit', focus: [52, 34], cfocus: [53, 30],
    pal: ['#1a1220', '#2a1a12', '#5a3a22', '#7a5232', '#a8784a', '#d8b080', '#f2ead2', '#4f94d8', '#6fb0e8', '#a6d4f2', '#d8eef8', '#fff6dc', '#ffffff', '#2f5a24', '#4a7a32', '#6aa04a', '#9ac862', '#c8b8a8', '#8a7a6a', '#e8a0a0', '#c9a24a', '#f2d04e', '#d0573a', '#8a2a1a', '#9aa6bd', '#d6dff0'],
    far(c) {
      R(c, -50, -50, 200, 160, LG(c, 0, 0, 0, 36, '#4f94d8', '#6fb0e8', '#a6d4f2', '#fff6dc'));
      E(c, 14, 8, 26, 26, RG(c, 14, 8, 26, 'rgba(255,246,220,.9)', 'rgba(255,246,220,.25)', 'rgba(255,246,220,0)'));
      const cloud = (x, y, s) => { for (const [dx, dy, r] of [[0, 0, 4], [4, -1.5, 4.6], [8.5, 0, 3.8], [3, 1.4, 3.6], [6, 1.6, 3.4]]) E(c, x + dx * s, y + dy * s, r * s * 1.25, r * s * .75, '#d8eef8'); for (const [dx, dy, r] of [[0, -.6, 3.6], [4, -2.1, 4.2], [8.5, -.6, 3.4]]) E(c, x + dx * s, y + dy * s, r * s * 1.2, r * s * .6, '#ffffff'); };
      cloud(30, 9, 1); cloud(66, 5, 1.3); cloud(88, 14, .8); cloud(6, 18, .7);
      P(c, 'M-5 32 C10 27 22 30 34 27 C48 24 58 29 72 26 C84 24 94 28 105 26 L105 40 L-5 40 Z', '#9ac862');
      R(c, -50, 24, 200, 16, 'rgba(216,238,248,.45)');
      for (const [x, y] of [[74, 25.2], [78, 25.6], [81.5, 25]]) { R(c, x, y, 2.2, 1.6, '#f2ead2'); P(c, `M${x - .4} ${y} L${x + 1.1} ${y - 1.4} L${x + 2.6} ${y} Z`, '#d0573a'); }
      R(c, 70, 21, .9, 4.6, '#f2ead2'); SK(c, 'M68.4 20.4 L72.4 23.6 M72.4 20.4 L68.4 23.6', '#8a7a6a', .4);
      P(c, 'M-5 37 C12 33 26 36 40 33.5 C55 31 66 35 80 32.5 C90 31 98 33 105 32 L105 45 L-5 45 Z', '#6aa04a');
    },
    mid(c) {
      P(c, 'M-5 40 C20 38 50 40.5 105 38 L105 65 L-5 65 Z', LG(c, 0, 38, 0, 60, '#6aa04a', '#4a7a32', '#2f5a24'));
      P(c, 'M-5 58 C15 52 30 49 55 47.5 C75 46.5 90 46 105 45 L105 50 C88 50 72 51 58 53 C38 55 22 59 12 66 L-5 66 Z', LG(c, 0, 45, 0, 60, '#d8b080', '#a8784a'));
      for (const x of [4, 13, 22]) { R(c, x, 36, 1.1, 6, '#7a5232'); R(c, x, 36, 1.1, .5, '#a8784a'); }
      R(c, 2, 37.4, 22, .7, '#a8784a'); R(c, 2, 39.6, 22, .7, '#a8784a');
      for (let i = 0; i < 80; i++) { const x = rnd() * 100, y = 40 + rnd() * 20, h = .8 + rnd() * 1.8; c.fillStyle = rnd() > .5 ? '#2f5a24' : '#9ac862'; c.beginPath(); c.moveTo(x - .35, y); c.lineTo(x + (rnd() - .5), y - h); c.lineTo(x + .35, y); c.fill(); }
      for (let i = 0; i < 40; i++) E(c, rnd() * 100, 41 + rnd() * 18, .4, .4, ['#f2d04e', '#ffffff', '#d0573a', '#e8a0a0'][i % 4]);
    },
    char(c) {
      // boar
      P(c, 'M32.5 39 Q28.5 37 29.6 33.6 Q31 36.2 34 37.4 Z', '#5a3a22');
      P(c, 'M36.6 46 L40.4 47 L33 52.8 L31.2 51.2 Z', '#5a3a22'); P(c, 'M40.2 47 L43.2 47.6 L37.6 55.2 L35.6 54.2 Z', '#7a5232');
      P(c, 'M57 46 L60 46 L66.4 52 L64.6 53.6 Z', '#5a3a22'); P(c, 'M54 47 L57 47 L61.2 54.6 L59.2 55.6 Z', '#7a5232');
      for (const [x, y] of [[31.6, 52.2], [35.8, 55], [65.4, 53], [60.2, 55.4]]) E(c, x, y, 1.1, .8, '#1a1220');
      E(c, 47, 42, 14.5, 7.6, LG(c, 0, 34, 0, 50, '#a8784a', '#7a5232', '#5a3a22'), -.06);
      E(c, 47, 46.2, 10, 3, '#a8784a', -.06);
      P(c, 'M34 38 L36 33.4 L38 36.2 L40 32.2 L42 35.6 L44 31.4 L46 35 L48 31 L50 34.6 L52 31 L54 34.2 L57 32 L58.5 36.4 Z', '#2a1a12');
      P(c, 'M56 35 C61 33 66 35 69 39 L71 41 C71.2 43 69.6 44.2 67.6 44.2 L60 46.4 C57 45.4 54.6 42 56 35 Z', LG(c, 55, 0, 71, 0, '#7a5232', '#a8784a'));
      E(c, 70.4, 41.6, 1.4, 1.9, '#d8b080'); E(c, 70.8, 41.2, .35, .45, '#2a1a12'); E(c, 70.8, 42.4, .35, .45, '#2a1a12');
      P(c, 'M66.4 43 Q69.2 43.8 69.8 40.2 L68.8 40.8 Q68.2 42.6 66.6 42 Z', '#f2ead2');
      E(c, 63.6, 38.4, .9, .9, '#1a1220'); R(c, 63.6, 37.9, .4, .4, '#ffffff');
      SK(c, 'M61.6 37 L65 36.6', '#2a1a12', .5);
      P(c, 'M58.6 35.4 L60.4 30.2 L62.8 35 Z', '#5a3a22');
      // saddle
      P(c, 'M40.6 34.6 Q46 32.4 51.6 34.4 L51 37.6 Q46 36.4 41.2 37.6 Z', '#d0573a'); SK(c, 'M41 37.4 Q46 36.2 51 37.4', '#f2d04e', .5);
      // mouse rider
      P(c, 'M44 25.4 Q38 24.4 34.6 21 Q36.6 25 33.6 26.4 Q39 28 44.2 27.4 Z', LG(c, 34, 0, 44, 0, '#8a2a1a', '#d0573a'));
      P(c, 'M46 31.6 L48.6 31.6 L49.2 37.2 L46.6 37.8 Z', '#c8b8a8'); E(c, 48.2, 37.8, 1.4, .8, '#5a3a22');
      P(c, 'M43.4 25 L49.2 25 L50.2 33 L42.8 33 Z', LG(c, 43, 0, 50, 0, '#a8784a', '#c9a24a', '#f2d04e'));
      SK(c, 'M43.2 29 L49.8 29', '#8a2a1a', .5);
      E(c, 47.6, 21.2, 3.3, 3, '#c8b8a8'); E(c, 50.8, 22.2, 1.8, 1.25, '#c8b8a8'); E(c, 52.4, 22, .55, .55, '#2a1a12');
      E(c, 44.8, 17.4, 2.4, 2.4, '#c8b8a8'); E(c, 44.8, 17.4, 1.35, 1.35, '#e8a0a0');
      P(c, 'M44.4 19.8 Q47.6 15.8 51 19.6 L50.4 20.6 L45 20.8 Z', LG(c, 44, 0, 51, 0, '#9aa6bd', '#d6dff0'));
      P(c, 'M47.2 16.8 Q45 13 42 13.6 Q44.6 15 45.6 17.6 Z', '#d0573a');
      E(c, 49.4, 20.9, .55, .6, '#1a1220');
      P(c, 'M47 26.4 L51.2 28.6 L50.4 30 L46.4 27.8 Z', '#c8b8a8');
      c.save(); c.translate(40, 31); c.rotate(-.255); R(c, 0, -.45, 44, .9, '#d8b080'); R(c, 0, .1, 44, .35, '#a8784a'); P(c, 'M43.6 -1.1 L49 0 L43.6 1.1 Z', '#d6dff0'); R(c, 14, -.9, 1.2, 1.8, '#c9a24a');
      P(c, 'M15.5 .3 L23.5 .8 L21.6 3.2 L24.4 5.4 L16 4.2 Z', '#d0573a'); P(c, 'M15.5 2 L22.6 2.6 L23 3.6 L16 3.1 Z', '#f2d04e'); c.restore();
      light(c, 10, 5, 62, 'rgba(255,240,200,.38)'); light(c, 72, 62, 34, 'rgba(40,20,10,.4)');
    },
    fxBack: [{ t: 'rays', x: 14, y: 6, a: .14, col: '#fff6dc', n: 6, ang: .75, spread: .9, len: 90 }],
    fxFront: [{ t: 'glow', x: 14, y: 8, rx: 10, ry: 10, col: '#fff6dc', a: .5 },
      { t: 'dust', pts: [[30, 53, 3], [24.5, 51.5, 3.6], [19, 54, 4.2], [26, 56.5, 3], [13, 52, 3.2]], col: '#d8b080' },
      { t: 'lines', pts: [[16, 30, 9], [12, 36, 12], [18, 42, 8], [8, 27, 7]], col: '#ffffff', a: .75 },
      { t: 'motes', n: 10, box: [5, 95, 5, 40], col: '#ffffff', r: .4 }],
  };
  // ===== 3. Warlock =====
  SC.warlock = {
    name: 'Goblin Warlock', sub: 'Enemy · Caster', focus: [48, 24], cfocus: [47, 22],
    pal: ['#07040d', '#0d0716', '#1a0f2a', '#2b1a45', '#46306b', '#6b4f9a', '#3a3550', '#5a5470', '#8a84a0', '#14300f', '#1f5a2a', '#4fbf3a', '#a6ff5c', '#e8ffc0', '#2a4a1a', '#4a7a32', '#7caa4a', '#2a1240', '#4b286b', '#e8dcc0', '#a89878', '#ffef6a', '#c8742a', '#ffd27a', '#3a2a1a'],
    far(c) {
      R(c, -50, -50, 200, 160, LG(c, 0, 0, 0, 50, '#0d0716', '#1a0f2a', '#2b1a45'));
      for (let y = 0; y < 46; y += 3) for (let x = (y / 3) % 2 ? -3 : 0; x < 100; x += 6) { c.strokeStyle = 'rgba(7,4,13,.55)'; c.lineWidth = .3; c.strokeRect(x, y, 6, 3); }
      P(c, 'M50 6 C50 2 62 2 62 6 L62 32 L50 32 Z', '#14300f');
      P(c, 'M51 7 C51 3.4 61 3.4 61 7 L61 31 L51 31 Z', LG(c, 0, 4, 0, 31, '#e8ffc0', '#a6ff5c', '#4fbf3a'));
      SK(c, 'M56 4 L56 31 M51 14 L61 14 M51 22 L61 22', '#14300f', .7);
      P(c, 'M14 46 L14 10 C14 4 24 4 24 10 L24 46 Z', LG(c, 14, 0, 24, 0, '#3a3550', '#5a5470', '#3a3550'));
      P(c, 'M76 46 L76 14 C76 8 86 8 86 14 L86 46 Z', LG(c, 76, 0, 86, 0, '#3a3550', '#5a5470', '#3a3550'));
      P(c, 'M84 46 L84 24 L88 22 L90 30 L90 46 Z', '#2b1a45');
      for (const x of [30, 34, 66, 70]) { SK(c, `M${x} -2 L${x} ${10 + (x % 7)}`, '#5a5470', .45); E(c, x, 11 + (x % 7), .7, .9, '#8a84a0'); }
      R(c, -50, 0, 200, 50, RG(c, 56, 18, 40, 'rgba(166,255,92,.22)', 'rgba(166,255,92,0)'));
    },
    mid(c) {
      P(c, 'M-5 44 L105 44 L105 65 L-5 65 Z', LG(c, 0, 44, 0, 60, '#2b1a45', '#1a0f2a', '#0d0716'));
      for (let i = 0; i < 8; i++) SK(c, `M${-10 + i * 16} 44 L${-30 + i * 22} 62`, 'rgba(7,4,13,.6)', .3);
      for (const y of [47, 51, 56]) SK(c, `M-5 ${y} L105 ${y}`, 'rgba(7,4,13,.5)', .3);
      c.save(); c.translate(47, 52.5); c.scale(1, .24); c.strokeStyle = '#4fbf3a'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.stroke(); c.lineWidth = .9; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.stroke();
      c.strokeStyle = '#a6ff5c'; c.lineWidth = 1.1; for (let i = 0; i < 5; i++) { const a = i * 2 * Math.PI * 2 / 5 - Math.PI / 2; const a2 = (i + 1) * 2 * Math.PI * 2 / 5 - Math.PI / 2; c.beginPath(); c.moveTo(Math.cos(a) * 17, Math.sin(a) * 17); c.lineTo(Math.cos(a2) * 17, Math.sin(a2) * 17); c.stroke(); } c.restore();
      for (const [x, y, h] of [[21, 50, 4], [25, 53, 3], [71, 50.5, 4.4], [75, 54, 2.8], [17, 54.5, 2.2]]) { R(c, x - .6, y - h, 1.2, h, '#e8dcc0'); R(c, x - .6, y - h, .4, h, '#ffffff'); E(c, x, y - h - .9, .55, 1, '#ffd27a'); E(c, x, y - h - .7, .3, .55, '#ffef6a'); }
      for (const [x, y, s] of [[80, 56.5, 1], [83.4, 56.8, .9], [81.6, 54.4, .95], [12, 57.5, .8]]) { E(c, x, y, 1.6 * s, 1.4 * s, '#e8dcc0'); R(c, x - .9 * s, y + .6 * s, 1.8 * s, .9 * s, '#e8dcc0'); E(c, x - .55 * s, y, .45 * s, .5 * s, '#07040d'); E(c, x + .55 * s, y, .45 * s, .5 * s, '#07040d'); }
      P(c, 'M86 57 L93 57 L94 59.5 L85 59.5 Z', '#46306b'); P(c, 'M86.4 55 L92.6 55 L93 57 L86 57 Z', '#6b4f9a');
    },
    char(c) {
      R(c, 57, 8, .9, 49, LG(c, 57, 0, 58, 0, '#3a2a1a', '#5a3a22'));
      SK(c, 'M57.5 13 C54.6 10.4 56.4 6.6 59.6 7.4 C62.4 8.2 61.6 12.2 59 12.6', '#3a2a1a', .9);
      E(c, 58.8, 10.2, 1.9, 1.9, RG(c, 58.4, 9.6, 2, '#e8ffc0', '#a6ff5c', '#4fbf3a'));
      P(c, 'M38 56.4 C39 44 40.4 32 42.4 24 L52.4 24 C54.2 32 55.4 44 57 56.4 L53.4 55 L50.2 56.8 L47.2 55 L44 56.8 L41 55 Z', LG(c, 38, 0, 57, 0, '#2a1240', '#4b286b', '#2a1240'));
      SK(c, 'M43 33 L53.4 33', '#a89878', .7); E(c, 47.2, 35.4, 1.1, 1.2, '#e8dcc0'); E(c, 46.8, 35.2, .3, .3, '#07040d'); E(c, 47.6, 35.2, .3, .3, '#07040d');
      SK(c, 'M45 36 L44 52 M50.2 36 L51 52', 'rgba(13,7,22,.6)', .4);
      P(c, 'M41 27 C40 18.6 43 10.6 48.4 7 C47.4 10 51.4 12.4 53.4 17 C55.4 21.4 54.4 25.4 53.2 27.4 Z', LG(c, 40, 0, 55, 0, '#2a1240', '#4b286b', '#6b4f9a'));
      P(c, 'M48.4 7 C50 5 52.6 5.6 53.6 4 C53.4 7 51 8.6 49.6 9.4 Z', '#4b286b');
      E(c, 48.6, 20.2, 3.3, 3.8, '#07040d');
      E(c, 47.3, 19.6, .7, .45, '#ffef6a'); E(c, 49.9, 19.6, .7, .45, '#ffef6a');
      P(c, 'M48.6 20.6 L52.4 22.6 L48.8 22.2 Z', '#4a7a32');
      P(c, 'M43.2 19.2 L38.2 16.2 L43.6 21 Z', '#7caa4a'); P(c, 'M53.8 19.4 L58.4 16.6 L53.6 21.2 Z', '#4a7a32');
      P(c, 'M42 27 L37 24 L34.6 21 L36.6 19.6 L39.6 23 L43.6 25 Z', LG(c, 34, 0, 44, 0, '#6b4f9a', '#4b286b'));
      E(c, 35.2, 19.8, 1.7, 1.35, '#7caa4a'); for (const dx of [-1.1, -.3, .5]) R(c, 34.9 + dx, 17.4, .5, 1.6, '#7caa4a');
      P(c, 'M51 26 L55.6 29 L55 31.6 L51 29.6 Z', '#4b286b'); E(c, 56.6, 30, 1.5, 1.4, '#7caa4a');
      P(c, 'M35.2 18 C32.6 15 34.4 11.4 35 8.6 C36 11 38 12.4 37.6 15 C37.4 16.8 36.4 17.8 35.2 18 Z', LG(c, 0, 8, 0, 18, '#e8ffc0', '#a6ff5c', '#4fbf3a'));
      E(c, 35.3, 15.6, .9, 1.6, '#e8ffc0');
      light(c, 35, 16, 22, 'rgba(166,255,92,.55)'); light(c, 47, 60, 26, 'rgba(79,191,58,.4)'); light(c, 60, 14, 14, 'rgba(166,255,92,.3)');
    },
    fxBack: [{ t: 'glow', x: 56, y: 18, rx: 14, ry: 18, col: '#a6ff5c', a: .35 }, { t: 'glow', x: 47, y: 52.5, rx: 24, ry: 6, col: '#4fbf3a', a: .4 },
      { t: 'rays', x: 56, y: 6, a: .12, col: '#a6ff5c', n: 4, ang: 1.75, spread: .5, len: 60 }],
    fxFront: [{ t: 'glow', x: 35.3, y: 14, rx: 5, ry: 7, col: '#a6ff5c', a: .7 }, { t: 'glow', x: 58.8, y: 10.2, rx: 4, ry: 4, col: '#a6ff5c', a: .7 },
      ...[[21, 45], [25, 49], [71, 45], [75, 50]].map(([x, y]) => ({ t: 'glow', x, y, rx: 2.4, ry: 2.4, col: '#ffd27a', a: .6 })),
      { t: 'runes', x: 47, y: 30, r: 17, n: 9, col: '#a6ff5c' }, { t: 'motes', n: 18, box: [28, 66, 4, 50], col: '#a6ff5c', r: .45 }],
  };
  // ===== 4. Moonlight Volley =====
  const VOLLEY = [[64, 45], [72, 44], [80, 46], [88, 45], [58, 47], [70, 49], [92, 48], [76, 50], [96, 49], [62, 30], [74, 26], [86, 33], [52, 22], [66, 14], [82, 20], [93, 28]].map(([x, y]) => [x - 9.6, y - 22, x, y]);
  SC.volley = {
    name: 'Moonlight Volley', sub: 'Lómen · Spell', focus: [40, 30], cfocus: [22, 30],
    pal: ['#03040b', '#070a1a', '#121a3a', '#1f2d5a', '#33477e', '#5a72a8', '#bcd2f5', '#f4f7ff', '#e6f4ff', '#7fd8ff', '#3f8fd8', '#0f1a22', '#1c2e33', '#2a4048', '#05060f', '#9fc8ff', '#1a0f14', '#3a2028', '#6a3a3a', '#c9a24a', '#ffffff', '#0f2a25', '#1a4a3c', '#2f7a62', '#4fb38a', '#e9c9a8', '#b8927a', '#3a4458', '#d6dff0', '#3a2a1a', '#5a3a22', '#a8784a'],
    far(c) {
      R(c, -50, -50, 200, 160, LG(c, 0, 0, 0, 46, '#070a1a', '#121a3a', '#1f2d5a', '#33477e'));
      for (let i = 0; i < 90; i++) R(c, rnd() * 100, rnd() * 38, .4, .4, rgba('#e6f4ff', .3 + rnd() * .7));
      E(c, 80, 14, 28, 28, RG(c, 80, 14, 28, 'rgba(188,210,245,.5)', 'rgba(188,210,245,.1)', 'rgba(188,210,245,0)'));
      c.save(); c.beginPath(); c.rect(-50, -50, 200, 160); c.arc(75, 10.6, 11, 0, Math.PI * 2, true); c.clip(); E(c, 80, 14, 12, 12, RG(c, 84, 16, 14, '#ffffff', '#f4f7ff', '#bcd2f5')); c.restore();
      for (const [x, y, w] of [[10, 22, 30], [52, 28, 26], [70, 34, 34]]) { E(c, x + w / 2, y, w / 2, 1.6, 'rgba(90,114,168,.45)'); E(c, x + w / 2 + 3, y - .8, w / 3, 1, 'rgba(188,210,245,.25)'); }
      P(c, 'M-5 44 L8 36 L16 40 L28 33 L40 39 L50 35 L62 40 L74 34 L86 39 L105 35 L105 50 L-5 50 Z', '#121a3a');
    },
    mid(c) {
      P(c, 'M-5 45 C30 43 60 46 105 43 L105 65 L-5 65 Z', LG(c, 0, 43, 0, 60, '#1c2e33', '#0f1a22'));
      // goblin warband silhouettes
      for (const [x, y, s] of [[60, 47, 1], [67, 48.5, 1.1], [74, 46.6, .95], [81, 48.2, 1.05], [88, 46.8, .9], [94, 48.6, 1], [70, 44.6, .75], [84, 44.4, .7]]) {
        c.save(); c.translate(x, y); c.scale(s, s);
        for (const [col, ox, oy] of [['#6a3a3a', 0, 0], ['#1a0f14', -.4, .28]]) { P(c, `M${-1.6 + ox} ${oy} L${-1.2 + ox} ${-4 + oy} L${-2 + ox} ${-6.4 + oy} L${-1.2 + ox} ${-8 + oy} L${1.2 + ox} ${-8 + oy} L${2 + ox} ${-6.4 + oy} L${1.2 + ox} ${-4 + oy} L${1.6 + ox} ${oy} Z`, col);
        E(c, ox, -9.2 + oy, 1.5, 1.5, col); P(c, `M${-1.2 + ox} ${-9.6 + oy} L${-3.2 + ox} ${-10.6 + oy} L${-1.4 + ox} ${-8.8 + oy} Z M${1.2 + ox} ${-9.6 + oy} L${3.2 + ox} ${-10.6 + oy} L${1.4 + ox} ${-8.8 + oy} Z`, col); }
        R(c, 2, -14, .35, 14, '#3a2028'); P(c, 'M1.7 -14 L2.2 -16 L2.7 -14 Z', '#6a3a3a');
        SK(c, 'M-1.4 -8 L-1.4 -2 M1.4 -8 L1.4 -2', 'rgba(106,58,58,.5)', .25); c.restore();
      }
      for (const [, , x, y] of VOLLEY) { E(c, x, y + .6, 2.2, .6, 'rgba(127,216,255,.35)'); }
      // falling arrows (crisp core)
      for (const [x0, y0, x1, y1] of VOLLEY) { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
        c.strokeStyle = LG(c, x0, y0, x1, y1, 'rgba(63,143,216,0)', 'rgba(127,216,255,.6)', '#e6f4ff'); c.lineWidth = .8; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - ux * 1.5, y1 - uy * 1.5); c.stroke();
        c.strokeStyle = '#bcd2f5'; c.lineWidth = .4; c.beginPath(); const tx = x1 - ux * 9, ty = y1 - uy * 9; c.moveTo(tx - ux * 1.4 - uy * .9, ty - uy * 1.4 + ux * .9); c.lineTo(tx, ty); c.lineTo(tx - ux * 1.4 + uy * .9, ty - uy * 1.4 - ux * .9); c.stroke();
        c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - ux * 2.4 - uy * 1, y1 - uy * 2.4 + ux * 1); c.lineTo(x1 - ux * 2.4 + uy * 1, y1 - uy * 2.4 - ux * 1); c.fill(); }
    },
    char(c) {
      const archer = (ox, oy, s, back) => {
        c.save(); c.translate(ox, oy); c.scale(s, s); c.translate(-16, -50);
        P(c, 'M14.4 24.6 C9.4 28.6 6.6 36.4 4 47.6 C7.4 45.6 10 46.6 12.4 44.6 C13.4 37.6 15 31.6 17.4 27.6 Z', LG(c, 4, 0, 18, 0, '#0f2a25', '#1a4a3c', '#2f7a62'));
        P(c, 'M12.4 23.8 L14.8 22.8 L16.6 33 L14.2 34 Z', '#5a3a22'); for (const dx of [0, .8, 1.6]) P(c, `M${12.8 + dx} 23.6 L${12.2 + dx} 21.4 L${13.6 + dx} 23.2 Z`, '#d6dff0');
        P(c, 'M14 38 L12.4 49.6 L14.8 49.6 L16.2 39 Z', '#3a4458'); P(c, 'M17.2 38 L19.8 49.8 L22 49.8 L19.2 38 Z', '#3a4458');
        R(c, 12, 48.4, 3.2, 1.4, '#3a2a1a'); R(c, 19.6, 48.6, 3.2, 1.4, '#3a2a1a');
        P(c, 'M14.2 26 L19.8 26 L20.6 39 L13.4 39 Z', LG(c, 13, 0, 21, 0, '#1a4a3c', '#2f7a62', '#4fb38a'));
        R(c, 13.6, 34.4, 6.8, .9, '#c9a24a');
        // back (drawing) arm: shoulder -> elbow behind -> hand at cheek
        P(c, 'M18.6 26.2 L14.4 23.8 L14.2 25.6 L18 27.6 Z', '#2f7a62'); P(c, 'M14.2 23.6 L19 22 L19.4 23.4 L14.6 25.2 Z', '#b8927a');
        // head
        P(c, 'M15.6 19.8 C14.6 23 13.8 27 12.4 29.4 C13.6 25.6 14.4 22.4 15.4 19.6 Z', '#d6dff0');
        E(c, 17.6, 21.6, 2.3, 2.7, LG(c, 15, 0, 20, 0, '#b8927a', '#e9c9a8'));
        P(c, 'M15.2 19.8 C15.6 17.4 19.8 17.2 20.2 19.6 L20 20.2 L16.4 20.4 C15.8 21 15.4 21.6 15.2 22.4 Z', LG(c, 15, 0, 20, 0, '#9fc8ff', '#f4f7ff'));
        P(c, 'M16.2 21.6 L13.6 19.4 L16.4 22.8 Z', '#e9c9a8'); R(c, 18.8, 21.4, .7, .5, '#121a3a');
        // front (bow) arm, bow, arrow
        P(c, 'M19 26.2 L25.6 16.6 L26.8 17.6 L20.4 27.4 Z', '#2f7a62'); P(c, 'M22.6 21.4 L25.6 16.6 L26.8 17.6 L23.8 22.4 Z', '#5a3a22'); E(c, 26.2, 17.2, .9, .9, '#e9c9a8');
        const a = -.64, ca = Math.cos(a), sa = Math.sin(a), cx = 26.1 - 7 * ca, cy = 17.2 - 7 * sa;
        c.lineWidth = 1.15; c.strokeStyle = LG(c, cx, cy - 7, cx + 7, cy, '#a8784a', '#5a3a22'); c.beginPath(); c.arc(cx, cy, 7, a - 1.05, a + 1.05); c.stroke();
        c.lineWidth = .3; c.strokeStyle = '#d6dff0'; c.beginPath(); c.moveTo(cx + 7 * Math.cos(a - 1.05), cy + 7 * Math.sin(a - 1.05)); c.lineTo(19.2, 22.6); c.lineTo(cx + 7 * Math.cos(a + 1.05), cy + 7 * Math.sin(a + 1.05)); c.stroke();
        c.lineWidth = .5; c.strokeStyle = '#e6f4ff'; c.beginPath(); c.moveTo(19.2, 22.6); c.lineTo(19.2 + 13 * ca, 22.6 + 13 * sa); c.stroke();
        c.fillStyle = '#ffffff'; c.beginPath(); const hx = 19.2 + 14.6 * ca, hy = 22.6 + 14.6 * sa; c.moveTo(hx, hy); c.lineTo(hx - 2 * ca - .9 * sa, hy - 2 * sa + .9 * ca); c.lineTo(hx - 2 * ca + .9 * sa, hy - 2 * sa - .9 * ca); c.fill();
        if (back) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(5,6,15,.45)'; c.fillRect(0, 0, 40, 60); c.restore(); }
        c.restore();
      };
      archer(5.4, 49.6, .72, true);
      c.save(); c.globalCompositeOperation = 'destination-over'; SK(c, 'M-6 50 C2 48 10 47.4 16 49 C22 50.4 27 51.6 31 54', '#5a72a8', .5);
      P(c, 'M-6 66 L-6 50 C2 48 10 47.4 16 49 C22 50.4 27 51.6 31 54 C34 57 35.6 61 36.6 66 Z', LG(c, 0, 48, 0, 62, '#2a4048', '#1c2e33', '#0f1a22')); c.restore();
      archer(16, 50, 1, false);
      light(c, 80, 14, 70, 'rgba(200,225,255,.35)'); light(c, 0, 62, 30, 'rgba(3,4,11,.55)');
    },
    fxBack: [{ t: 'rays', x: 80, y: 14, a: .08, col: '#bcd2f5', n: 4, ang: 2.4, spread: .7, len: 80 }],
    fxFront: [...VOLLEY.map(([x0, y0, x1, y1]) => ({ t: 'streak', x0, y0, x1, y1, col: '#7fd8ff', a: .55 })),
      ...VOLLEY.map(([, , x, y]) => ({ t: 'glow', x, y, rx: 2.6, ry: 1.6, col: '#e6f4ff', a: .55 })),
      { t: 'glow', x: 30.4, y: 14.2, rx: 2.4, ry: 2.4, col: '#e6f4ff', a: .6 },
      { t: 'motes', n: 22, box: [30, 98, 20, 50], col: '#e6f4ff', r: .4 }],
  };

  const IDS = { moonblade: 'l_moonblade', boar: 'i_boar', warlock: 'e_warlock', volley: 'l_volley' };
  PX.HAND = {};
  for (const k in IDS) PX.HAND[IDS[k]] = { ...SC[k], seed: 11, fxSeed: 77, noRays: true };
}
