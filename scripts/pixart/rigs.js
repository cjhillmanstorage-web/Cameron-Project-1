// Characters: a posable humanoid (people, elves, animal folk, undead, insects), plus four-legged
// beasts, dragons, birds and a few one-off creatures. Everything is drawn facing right around the
// point between the feet; `flip` mirrors it. One unit is one pixel of the finished art.
'use strict';
{
  const { rnd, rr, pick, mix, shade, rgba, P, SK, E, R, LG, RG, poly, line, light, tint, group, at, star } = PX;
  const sh = shade;
  const M = { steel: '#b9c3cf', iron: '#7d8794', dark: '#4a4f5c', gold: '#e2b23e', bronze: '#c08040', wood: '#7a5232', wood2: '#5a3a22', bone: '#e8dcc0', leather: '#8a5a32', red: '#b8323a', white: '#f2ece0', black: '#241c24' };
  PX.M = M;
  const V = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

  // Where effects should go: converts a local point to scene units and queues a glow.
  PX.collect = null;
  const toScene = (c, x, y) => { const m = c.getTransform(), b = PX.base || new DOMMatrix(); const p = b.inverse().transformPoint(m.transformPoint(new DOMPoint(x, y))); return [p.x, p.y]; };
  const glowAt = (c, x, y, col, r = 3, a = .6, ry) => { if (!PX.collect) return; const m = c.getTransform(), b = PX.base || new DOMMatrix(), [sx, sy] = toScene(c, x, y), k = Math.hypot(m.a, m.b) / Math.hypot(b.a, b.b); PX.collect.push({ t: 'glow', x: sx, y: sy, rx: r * k, ry: (ry || r) * k, col, a }); };
  PX.toScene = toScene; PX.glowAt = glowAt;

  // ---------------- items held in a hand (drawn pointing up; rotate to aim) ----------------
  const ITEM = {
    sword(c, o) { const m = o.metal || M.steel; P(c, 'M-.75 -2.6 L.75 -2.6 L.7 -14 L0 -15.6 L-.7 -14 Z', LG(c, -1, 0, 1, 0, sh(m, -.3), sh(m, .45))); R(c, -.15, -13.6, .3, 10, sh(m, .6)); R(c, -2.6, -2.9, 5.2, 1.1, o.hilt || M.gold); R(c, -.55, -1.8, 1.1, 2.6, M.wood2); E(c, 0, 1.1, .9, .9, o.hilt || M.gold); if (o.glow) glowAt(c, 0, -9, o.glow, 2.2, .55, 7); },
    greatsword(c, o) { const m = o.metal || M.steel; P(c, 'M-1.1 -3 L1.1 -3 L1 -19 L0 -21 L-1 -19 Z', LG(c, -1.2, 0, 1.2, 0, sh(m, -.35), sh(m, .45))); R(c, -.2, -18, .4, 14, sh(m, .6)); R(c, -3.6, -3.4, 7.2, 1.3, o.hilt || M.gold); R(c, -.6, -2.2, 1.2, 4, M.wood2); E(c, 0, 2.1, 1, 1, o.hilt || M.gold); if (o.glow) glowAt(c, 0, -12, o.glow, 2.6, .6, 9); },
    dagger(c, o) { const m = o.metal || M.steel; P(c, 'M-.6 -1.8 L.6 -1.8 L0 -7.4 Z', LG(c, -.6, 0, .6, 0, sh(m, -.2), sh(m, .5))); R(c, -1.6, -2.1, 3.2, .8, o.hilt || M.gold); R(c, -.45, -1.3, .9, 2, M.wood2); if (o.glow) glowAt(c, 0, -5, o.glow, 2, .6); },
    spear(c, o) { const L = o.len || 24, m = o.metal || M.steel; R(c, -.5, -L * .62, 1, L, LG(c, -.5, 0, .5, 0, sh(o.wood || M.wood, -.2), sh(o.wood || M.wood, .25))); P(c, `M0 ${-L * .62 - 5.2} L1.3 ${-L * .62 - 1.6} L0 ${-L * .62 + .2} L-1.3 ${-L * .62 - 1.6} Z`, LG(c, -1.3, 0, 1.3, 0, sh(m, -.2), sh(m, .5))); if (o.pennant) P(c, `M.5 ${-L * .62 + 1} L6 ${-L * .62 + 2.4} L.5 ${-L * .62 + 4} Z`, o.pennant); if (o.glow) glowAt(c, 0, -L * .62 - 2.6, o.glow, 2.4, .6); },
    halberd(c, o) { ITEM.spear(c, { ...o, len: 27 }); const y = -27 * .62; P(c, `M.5 ${y + .6} C4 ${y - .4} 4.6 ${y + 3} 4.2 ${y + 5} C3 ${y + 3.6} 2 ${y + 3.4} .5 ${y + 3.6} Z`, sh(o.metal || M.steel, .1)); P(c, `M-.5 ${y + 1} L-2.6 ${y + 2} L-.5 ${y + 2.6} Z`, o.metal || M.steel); },
    lance(c, o) { const col = o.c || M.red; P(c, 'M-1.6 6 L1.6 6 L.4 -24 L0 -27 L-.4 -24 Z', LG(c, -1.6, 0, 1.6, 0, sh(col, -.3), col, sh(col, .35))); for (let y = 2; y > -22; y -= 5) P(c, `M-1.4 ${y} L1.3 ${y - 2.2} L1.2 ${y - 1} L-1.3 ${y + 1.2}Z`, o.c2 || M.white); P(c, 'M-2.6 6.4 L2.6 6.4 L1.6 3.6 L-1.6 3.6 Z', M.steel); if (o.pennant) P(c, 'M.4 -20 L7 -18 L.4 -16 Z', o.pennant); },
    axe(c, o) { R(c, -.55, -11, 1.1, 14, o.wood || M.wood); P(c, 'M.5 -11 C4.6 -12.4 5.6 -8.4 5.2 -5.6 C4 -7 2.4 -7.2 .5 -7 Z', LG(c, 0, -11, 5, -6, sh(o.metal || M.steel, .4), sh(o.metal || M.steel, -.2))); if (o.dbl) P(c, 'M-.5 -11 C-4.6 -12.4 -5.6 -8.4 -5.2 -5.6 C-4 -7 -2.4 -7.2 -.5 -7 Z', sh(o.metal || M.steel, -.1)); },
    hammer(c, o) { R(c, -.55, -12, 1.1, 15, o.wood || M.wood); R(c, -3.2, -14.4, 6.4, 3.6, LG(c, -3, 0, 3, 0, sh(o.metal || M.iron, -.2), sh(o.metal || M.iron, .4))); R(c, -3.2, -12, 6.4, .6, sh(o.metal || M.iron, -.4)); },
    mace(c, o) { R(c, -.5, -9, 1, 11, o.wood || M.wood2); E(c, 0, -10.4, 2.2, 2.2, sh(o.metal || M.iron, .2)); for (const [x, y] of [[0, -13.2], [2.6, -10.4], [-2.6, -10.4], [1.8, -12.4], [-1.8, -12.4]]) E(c, x, y, .6, .6, sh(o.metal || M.iron, .45)); },
    club(c, o) { P(c, 'M-.8 2 L.8 2 L2.4 -10 C2.4 -13 -2.4 -13 -2.4 -10 Z', LG(c, -2.4, 0, 2.4, 0, sh(o.wood || M.wood, -.25), sh(o.wood || M.wood, .25))); for (const [x, y] of [[1.6, -9], [-1.4, -7], [.6, -11.6]]) E(c, x, y, .5, .5, M.steel); },
    staff(c, o) { const w = o.wood || M.wood; R(c, -.5, -16, 1, 26, LG(c, -.5, 0, .5, 0, sh(w, -.25), sh(w, .25))); if (o.orb) { SK(c, 'M0 -16 C-2.6 -17 -2.4 -21 0 -21.4 C2.4 -21 2.6 -17 0 -16', sh(w, .1), .7); E(c, 0, -18.6, 1.7, 1.7, RG(c, -.4, -19.2, 1.8, sh(o.orb, .7), o.orb, sh(o.orb, -.3))); glowAt(c, 0, -18.6, o.orb, 3.4, .65); } else if (o.crook) SK(c, 'M0 -15.6 C0 -20 4.6 -20 4 -16.8', w, 1); else if (o.antler) { SK(c, 'M0 -15 L-2.6 -19.6 M-1.4 -17.4 L-3.6 -17.2 M0 -15 L2.4 -19.8 M1.2 -17.6 L3.4 -18', M.bone, .6); } else if (o.skull) { E(c, 0, -17.4, 1.8, 1.7, M.bone); E(c, -.6, -17.4, .45, .5, '#140c10'); E(c, .6, -17.4, .45, .5, '#140c10'); if (o.eye) { glowAt(c, 0, -17.4, o.eye, 2.6, .6); E(c, .6, -17.4, .3, .3, o.eye); E(c, -.6, -17.4, .3, .3, o.eye); } } else E(c, 0, -16.2, .9, .9, sh(w, .3)); if (o.flame) { flame(c, 0, -17, 1.1, o.flame); } },
    wand(c, o) { R(c, -.35, -6.5, .7, 8, o.wood || M.wood2); E(c, 0, -7, .7, .7, o.glow || '#bff8ff'); glowAt(c, 0, -7, o.glow || '#bff8ff', 2.4, .7); },
    scepter(c, o) { R(c, -.4, -9, .8, 11, M.gold); E(c, 0, -10, 1.4, 1.4, o.gem || '#d0304a'); R(c, -1.6, -8.8, 3.2, .7, M.gold); },
    torch(c, o) { R(c, -.55, -4, 1.1, 9, M.wood2); R(c, -.9, -5, 1.8, 1.6, '#5a4632'); flame(c, 0, -5.4, 1.2, o.flame || '#ff9a3a'); },
    flame(c, o) { flame(c, 0, -1.4, o.size || 1.3, o.col || '#ff9a3a'); },
    orb(c, o) { E(c, 0, -1.8, 1.9, 1.9, RG(c, -.5, -2.4, 2.2, sh(o.col || '#7fd8ff', .7), o.col || '#7fd8ff', sh(o.col || '#7fd8ff', -.35))); glowAt(c, 0, -1.8, o.col || '#7fd8ff', 4, .6); },
    lantern(c, o) { SK(c, 'M0 0 L0 1.4', M.dark, .4); R(c, -1.4, 1.4, 2.8, 3.4, o.col || '#ffd27a'); R(c, -1.6, 1.2, 3.2, .6, M.dark); R(c, -1.6, 4.6, 3.2, .6, M.dark); R(c, -.2, 1.4, .4, 3.4, M.dark); glowAt(c, 0, 3.1, o.col || '#ffd27a', 4.5, .55); },
    book(c, o) { R(c, -2, -3.2, 4, 5, o.c || '#7a2a3a'); R(c, -1.6, -3, 3.2, .5, M.gold); R(c, 1.4, -2.8, .7, 4.3, '#efe2c0'); if (o.glow) glowAt(c, 0, -.7, o.glow, 3, .5); },
    openbook(c, o) { P(c, 'M-4.4 -1 L0 .2 L4.4 -1 L4.4 2 L0 3 L-4.4 2 Z', o.c || '#5a2a3a'); P(c, 'M-4 -1.4 L0 -.4 L0 2.2 L-4 1.2 Z', '#f2ead2'); P(c, 'M4 -1.4 L0 -.4 L0 2.2 L4 1.2 Z', '#dcd0b0'); for (const y of [-.4, .5]) { SK(c, `M-3.4 ${y} L-.8 ${y + .6}`, '#8a7a6a', .25); SK(c, `M3.4 ${y} L.8 ${y + .6}`, '#8a7a6a', .25); } if (o.glow) { glowAt(c, 0, -1, o.glow, 4, .6); } },
    scroll(c, o) { R(c, -1.2, -3.6, 2.4, 6, '#f2ead2'); R(c, -1.6, -4, 3.2, .9, '#c8b090'); R(c, -1.6, 2.2, 3.2, .9, '#c8b090'); if (o.seal) E(c, .4, 1.2, .8, .8, o.seal); },
    horn(c, o) { P(c, 'M-.6 1 C-1 -3 0 -6 3 -8 L4.6 -7 C2.6 -5.6 1 -3 .9 1 Z', LG(c, -1, 0, 4, -8, o.c || '#e8d8b0', o.c2 || '#c9a24a')); E(c, 3.8, -7.6, 1.3, .7, o.c2 || '#c9a24a', -.6); R(c, -.7, .6, 1.8, .8, M.gold); },
    shovel(c, o) { R(c, -.5, -12, 1, 18, M.wood); P(c, 'M-2 6 L2 6 L2 9 L0 10.6 L-2 9 Z', M.iron); },
    scythe(c, o) { R(c, -.5, -16, 1, 24, M.wood2); P(c, 'M0 -16 C-6 -17 -11 -13.6 -12 -9.6 C-9 -12.4 -5 -14 0 -14 Z', LG(c, -12, -12, 0, -16, sh(o.metal || M.steel, -.2), sh(o.metal || M.steel, .5))); },
    sickle(c, o) { R(c, -.45, -1, .9, 3, M.wood2); SK(c, 'M0 -1 C3 -2 3.6 -6 1 -8', o.metal || M.steel, .9); },
    chalice(c, o) { P(c, 'M-1.6 -4 L1.6 -4 C1.4 -2 .6 -1.4 .3 -1 L.3 .6 L1.2 1.2 L-1.2 1.2 L-.3 .6 L-.3 -1 C-.6 -1.4 -1.4 -2 -1.6 -4 Z', M.gold); if (o.col) { E(c, 0, -3.9, 1.4, .4, o.col); glowAt(c, 0, -4.2, o.col, 2.6, .5); } },
    lute(c, o) { E(c, 0, 1.2, 2.6, 3, LG(c, -2, 0, 2, 0, '#8a5a2a', '#c98a3a')); E(c, 0, .6, .7, .7, '#3a2412'); R(c, -.45, -8, .9, 8, M.wood2); R(c, -.8, -9, 1.6, 1.4, M.wood2); },
    quill(c, o) { P(c, 'M0 0 C-1 -3 -.4 -6 1.6 -8 C1.4 -5 1 -2 0 0 Z', '#f2ece0'); },
    key(c, o) { R(c, -.3, -5, .6, 5, M.gold); E(c, 0, -5.6, 1.1, 1.1, M.gold); R(c, .3, -1.6, 1.2, .6, M.gold); },
    skull(c, o) { E(c, 0, -2, 1.9, 1.8, M.bone); R(c, -1, -.8, 2, 1.2, M.bone); E(c, -.7, -2, .5, .6, '#140c10'); E(c, .7, -2, .5, .6, '#140c10'); if (o.eye) { E(c, -.7, -2, .3, .3, o.eye); E(c, .7, -2, .3, .3, o.eye); glowAt(c, 0, -2, o.eye, 2.6, .5); } },
    heart(c, o) { P(c, 'M0 1 C-3 -1 -2.4 -4 -.8 -3.8 C-.2 -3.8 0 -3.2 0 -3 C0 -3.2 .2 -3.8 .8 -3.8 C2.4 -4 3 -1 0 1 Z', o.col || '#c0283a'); },
    coin(c, o) { E(c, 0, -1, 1.5, 1.5, M.gold); E(c, -.3, -1.3, .6, .6, sh(M.gold, .5)); },
    bread(c, o) { E(c, 0, -1.4, 2.4, 1.5, '#c98a3a'); SK(c, 'M-1 -2.4 L-.4 -1 M.6 -2.4 L1.2 -1', '#8a5a2a', .4); },
    mug(c, o) { R(c, -1.4, -3.2, 2.8, 3.6, '#a8784a'); R(c, -1.4, -3.6, 2.8, .9, '#f2ece0'); SK(c, 'M1.4 -2.6 C3 -2.6 3 -.6 1.4 -.6', '#a8784a', .6); },
    none() {},
    crossbow(c, o) { R(c, -.6, -11, 1.2, 12, LG(c, -.6, 0, .6, 0, sh(M.wood, -.2), sh(M.wood, .3))); SK(c, 'M-5.4 -6.6 C-3 -9.4 3 -9.4 5.4 -6.6', o.metal || M.iron, 1); SK(c, 'M-5.4 -6.6 L0 -4.4 L5.4 -6.6', '#e8e0d0', .3); R(c, -.3, -13, .6, 8, '#d8c8a0'); P(c, 'M0 -14.6 L.9 -12.8 L-.9 -12.8 Z', M.steel); },
    rapier(c, o) { R(c, -.35, -16, .7, 14, LG(c, -.4, 0, .4, 0, sh(o.metal || M.steel, -.2), sh(o.metal || M.steel, .6))); SK(c, 'M-1.6 -1.8 C-2 .6 1.6 1.2 1.8 -1.8', o.hilt || M.gold, .5); R(c, -2, -2.4, 4, .7, o.hilt || M.gold); R(c, -.45, -1.6, .9, 2.4, M.wood2); if (o.glow) glowAt(c, 0, -10, o.glow, 2, .5, 6); },
    censer(c, o) { SK(c, 'M0 -3 L0 3', M.gold, .3); E(c, 0, 4.4, 1.6, 1.4, M.gold); R(c, -1.6, 4, 3.2, .4, sh(M.gold, -.3)); E(c, -1.4, 1.4, 1.2, 1, rgba('#e8e0f0', .7)); E(c, -2.6, -.4, 1.4, 1.1, rgba('#e8e0f0', .5)); glowAt(c, 0, 4.4, '#ffd27a', 2.4, .6); },
    spyglass(c, o) { R(c, -.7, -7, 1.4, 8, LG(c, -.7, 0, .7, 0, sh(M.gold, -.2), M.gold)); R(c, -.9, -7.4, 1.8, 1, sh(M.gold, -.3)); R(c, -.5, 0, 1, 2, M.wood2); },
    pick(c, o) { R(c, -.5, -10, 1, 13, M.wood); SK(c, 'M-5 -8 C-2 -11.4 2 -11.4 5 -8', M.iron, 1.1); },
    claws(c, o) { for (let i = -1; i <= 1; i++) SK(c, `M${i * .7} 0 L${i * 1.1 + 1.8} -2.8`, o.col || M.bone, .45); },
    net(c, o) { SK(c, 'M0 0 C-3 2 -5 6 -4 9 M0 0 C1 3 1 6 0 9', '#c8b890', .5); },
    rope(c, o) { SK(c, 'M0 0 C2 2 -2 4 0 6 C2 8 -2 10 0 12', '#c8a870', .6); },
    sling(c, o) { SK(c, 'M0 0 L-1 4 L1 4.4 Z', '#8a5a32', .5); },
    bomb(c, o) { E(c, 0, -2, 2.2, 2.2, '#3a3440'); R(c, -.4, -4.8, .8, 1, '#7a7a80'); SK(c, 'M0 -4.8 C.8 -6 1.6 -6 2 -7', '#c8a870', .4); E(c, 2.1, -7.2, .7, .7, '#ffe07a'); glowAt(c, 2.1, -7.2, '#ffb030', 2.4, .7); },
    banner(c, o) { const col = o.c || M.red, c2 = o.c2 || M.gold; R(c, -.5, -24, 1, 31, LG(c, -.5, 0, .5, 0, sh(M.wood, -.2), sh(M.wood, .2))); E(c, 0, -24.6, .9, .9, M.gold); R(c, -.2, -23, 9.4, .8, M.gold);
      P(c, 'M.4 -22.6 L9 -22.6 L9 -10.6 L4.7 -13.2 L.4 -10.6 Z', LG(c, 0, 0, 9, 0, sh(col, -.25), col, sh(col, .15))); R(c, .4, -22.2, 8.6, .7, c2); emblem(c, o.emb || 'dragon', 4.7, -17.6, 1.05, c2); },
  };
  function flame(c, x, y, s, col) {
    P(c, `M${x} ${y + 1.4 * s} C${x - 2 * s} ${y + 1.2 * s} ${x - 2.2 * s} ${y - 1.6 * s} ${x - .2 * s} ${y - 4 * s} C${x} ${y - 2.6 * s} ${x + 1 * s} ${y - 2.4 * s} ${x + 1.2 * s} ${y - 3.2 * s} C${x + 2.4 * s} ${y - 1 * s} ${x + 1.8 * s} ${y + 1.2 * s} ${x} ${y + 1.4 * s} Z`, sh(col, -.1));
    E(c, x, y - .2 * s, .9 * s, 1.3 * s, sh(col, .55)); glowAt(c, x, y - 1 * s, col, 3.4 * s, .7);
  }
  PX.flame = flame;
  // Small crests for shields and banners.
  function emblem(c, k, x, y, s, col) {
    at(c, x, y, s, false, c => {
      if (k === 'dragon') P(c, 'M-2.6 1.6 C-2 -.6 -.6 -1.4 .8 -1.2 L1.6 -2.6 L2 -1 C2.8 -.6 3 .2 2.6 .6 L1.2 .2 C.6 1 -.6 1.8 -2.6 1.6 Z M-1.2 -.6 L-2.6 -2.8 L-.2 -1.2 Z', col);
      else if (k === 'cross') { R(c, -.6, -2.6, 1.2, 5.2, col); R(c, -2.2, -1.2, 4.4, 1.2, col); }
      else if (k === 'sun') { E(c, 0, 0, 1.3, 1.3, col); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; SK(c, `M${Math.cos(a) * 1.8} ${Math.sin(a) * 1.8} L${Math.cos(a) * 2.8} ${Math.sin(a) * 2.8}`, col, .5); } }
      else if (k === 'leaf') P(c, 'M0 2.6 C-2.6 .6 -1.6 -2 0 -2.8 C1.6 -2 2.6 .6 0 2.6 Z', col);
      else if (k === 'acorn') { E(c, 0, .6, 1.5, 1.8, col); P(c, 'M-1.9 -.4 C-1.6 -2 1.6 -2 1.9 -.4 Z', sh(col, -.3)); }
      else if (k === 'skull') { E(c, 0, -.4, 1.8, 1.6, col); R(c, -.9, .6, 1.8, 1, col); E(c, -.7, -.4, .45, .5, '#140c10'); E(c, .7, -.4, .45, .5, '#140c10'); }
      else if (k === 'eye') { E(c, 0, 0, 2.4, 1.3, col); E(c, 0, 0, .8, .8, '#140c10'); }
      else if (k === 'moon') { c.save(); c.beginPath(); c.rect(-4, -4, 8, 8); c.arc(.9, -.6, 1.8, 0, 7, true); c.clip(); E(c, 0, 0, 2.2, 2.2, col); c.restore(); }
      else if (k === 'star') star(c, 0, 0, 2.6, col);
      else if (k === 'crown') P(c, 'M-2.4 1.4 L-2.4 -1.6 L-1.2 -.2 L0 -2 L1.2 -.2 L2.4 -1.6 L2.4 1.4 Z', col);
      else if (k === 'tower') { R(c, -1.2, -1.6, 2.4, 4, col); R(c, -1.8, -2.4, 3.6, 1, col); }
      else if (k === 'paw') { E(c, 0, .8, 1.3, 1.1, col); for (const [dx, dy] of [[-1.4, -.8], [-.5, -1.6], [.5, -1.6], [1.4, -.8]]) E(c, dx, dy, .5, .55, col); }
      else if (k === 'bug') { E(c, 0, .4, 1.4, 2, col); SK(c, 'M-.5 -1.4 L-1.6 -2.8 M.5 -1.4 L1.6 -2.8', col, .4); }
      else if (k === 'book') { R(c, -2, -1.4, 4, 3, col); R(c, -.2, -1.4, .4, 3, '#140c10'); }
      else if (k === 'hand') { R(c, -1.2, -.6, 2.4, 2.6, col); for (let i = 0; i < 4; i++) R(c, -1.2 + i * .62, -2.6, .5, 2.2, col); }
    });
  }
  PX.emblem = emblem;
  function shield(c, o) {
    const col = o.c || M.red, rim = o.rim || M.gold, k = o.kind || 'heater';
    const path = k === 'round' ? null : k === 'tower' ? 'M-4 -6.6 L4 -6.6 L4 5 C4 7 0 8.4 0 8.4 C0 8.4 -4 7 -4 5 Z' : k === 'kite' ? 'M-3.6 -5.4 C-1.6 -6.6 1.6 -6.6 3.6 -5.4 C3.6 0 2 4.6 0 8.6 C-2 4.6 -3.6 0 -3.6 -5.4 Z' : 'M-3.8 -4.8 L3.8 -4.8 L3.8 -.4 C3.8 3 1.6 5.4 0 6.4 C-1.6 5.4 -3.8 3 -3.8 -.4 Z';
    if (!path) { E(c, 0, 0, 4.4, 4.4, rim); E(c, 0, 0, 3.7, 3.7, LG(c, -3, -3, 3, 3, sh(col, .25), sh(col, -.25))); E(c, 0, 0, 1.2, 1.2, rim); }
    else { P(c, path, rim); c.save(); c.translate(0, .3); c.scale(.82, .84); P(c, path, LG(c, -4, -4, 4, 4, sh(col, .25), col, sh(col, -.3))); c.restore(); }
    if (o.emb && k !== 'round') emblem(c, o.emb, 0, k === 'tower' ? 0 : -.4, k === 'tower' ? 1.25 : 1.05, rim);
    if (o.glow) glowAt(c, 0, 0, o.glow, 5.5, .45);
  }
  PX.shield = shield;

  // ---------------- humanoid ----------------
  const B = { // stand pose, facing right; feet at y = 0
    hb: [-1.7, -13], kb: [-2, -6.5], fb: [-2.6, 0], hf: [1.7, -13], kf: [2.1, -6.6], ff: [2.9, 0],
    sb: [-3.3, -22.6], eb: [-4.6, -18], wb: [-4.8, -13.6], sf: [3.3, -22.6], ef: [5, -18.4], wf: [6.6, -15.2], neck: [.2, -24.4], head: [.5, -29.2], af: -.12, ab: .15 };
  const LEGW = { hb: [-2, -12.8], kb: [-3.8, -6.6], fb: [-5.6, 0], hf: [1.9, -12.8], kf: [4.2, -7], ff: [5.6, 0] };
  const LUNGE = { hb: [-2.4, -12], kb: [-6, -6.2], fb: [-9.2, 0], hf: [1.8, -12.2], kf: [5.8, -7.2], ff: [6.8, 0] };
  const POSE = {
    stand: {},
    idle: { wf: [5.2, -13.6], ef: [4.6, -18.2], af: 3.0 },
    guard: { ...LEGW, sb: [-3, -22.4], eb: [-6.4, -20.6], wb: [-5.8, -25.4], sf: [3.5, -22.4], ef: [6.2, -19], wf: [8, -19], neck: [.4, -24.2], head: [.8, -29], ab: .4, af: 0 },
    strike: { ...LUNGE, sb: [-1.4, -21.6], eb: [-4, -17.4], wb: [-6.6, -16], sf: [4.6, -21.8], ef: [8.2, -25], wf: [10.6, -28.2], neck: [2, -23.6], head: [3, -28.2], af: .95, ab: 2.5 },
    slash: { ...LUNGE, sb: [-1.4, -21.6], eb: [-4, -17.4], wb: [-6.6, -16], sf: [4.6, -21.8], ef: [8.6, -19.6], wf: [11.6, -17.4], neck: [2, -23.6], head: [3, -28.2], af: 1.75, ab: 2.5 },
    thrust: { ...LUNGE, sb: [-1.2, -21.6], eb: [1.2, -16.8], wb: [4.4, -17.4], sf: [4.6, -21.8], ef: [7.8, -19.4], wf: [10.4, -18.8], neck: [2, -23.6], head: [3, -28.2], af: 1.48, two: 1 },
    brace: { ...LEGW, sb: [-3, -22.4], eb: [-1, -17.6], wb: [2.6, -18.4], sf: [3.5, -22.4], ef: [6.4, -20], wf: [8.6, -21.8], neck: [.4, -24.2], head: [.8, -29], af: .9, two: 1 },
    cast: { ...LEGW, sb: [-3.2, -22.6], eb: [-5, -18], wb: [-5.4, -13.6], sf: [3.4, -22.6], ef: [7, -24.4], wf: [10, -26.8], neck: [.4, -24.4], head: [.8, -29.2], af: .5, ab: 0 },
    cast2: { ...LEGW, sb: [-3.2, -22.6], eb: [-6.4, -25.6], wb: [-6.4, -31], sf: [3.4, -22.6], ef: [7.4, -25.4], wf: [9.6, -30.6], neck: [.4, -24.4], head: [.8, -29.6], af: .3, ab: -.3 },
    command: { ...LEGW, sb: [-3, -22.4], eb: [-5.8, -19.4], wb: [-7.4, -16.6], sf: [3.5, -22.6], ef: [7.6, -24.8], wf: [11.4, -27.2], neck: [.6, -24.4], head: [1, -29.2], af: 1.05, ab: .5 },
    hero: { ...LEGW, sb: [-3.2, -22.6], eb: [-6.8, -21], wb: [-9.4, -19.2], sf: [3.3, -22.8], ef: [5.4, -28.4], wf: [6.4, -34], neck: [.4, -24.4], head: [.8, -29.4], af: .12, ab: -.5 },
    summon: { ...LEGW, sb: [-3.2, -22.6], eb: [-7.8, -26.2], wb: [-10.8, -30.4], sf: [3.4, -22.6], ef: [8.2, -26.2], wf: [11.4, -30.6], neck: [.4, -24.4], head: [.8, -29.6], af: .6, ab: -.6 },
    raise: { sf: [3.2, -22.8], ef: [4.8, -28.2], wf: [5.6, -33.6], af: .05 },
    draw: { hb: [-2, -12.8], kb: [-3.6, -6.4], fb: [-5.2, 0], hf: [1.8, -12.8], kf: [3.6, -6.8], ff: [4.6, 0], sb: [-2.6, -22.6], eb: [-6, -23.4], wb: [.8, -25.4], sf: [3.6, -22.6], ef: [7.2, -23.8], wf: [10.6, -24.4], neck: [.4, -24.4], head: [.8, -29], bow: 1 },
    aim: { ...LEGW, sb: [-3, -22.6], eb: [1, -18.8], wb: [5, -20.6], sf: [3.4, -22.6], ef: [6.6, -19.6], wf: [9.4, -21.2], neck: [.6, -24.4], head: [1, -28.9], af: 1.5708 },
    blow: { sf: [3.3, -22.6], ef: [5.8, -22.4], wf: [4.4, -26.6], af: .95 },
    read: { sb: [-3.3, -22.6], eb: [-1.2, -17.6], wb: [3, -18.6], sf: [3.3, -22.6], ef: [5.6, -18], wf: [7.6, -19], af: 0, head: [.9, -29], bk: 1 },
    walk: { hb: [-1.6, -13], kb: [-3.4, -6.6], fb: [-5.4, 0], hf: [1.6, -13], kf: [4, -7.4], ff: [5, 0], eb: [-2.4, -18], wb: [-.6, -14], ef: [2.2, -18.4], wf: [.4, -14.4], af: -.3, ab: -.3 },
    run: { hb: [-1.2, -12.6], kb: [-5.4, -8.6], fb: [-8.4, -4.6], hf: [2.2, -12.6], kf: [6.2, -9.2], ff: [6.2, -2.4], sb: [-1.6, -22], eb: [-5.6, -19.6], wb: [-8, -21.6], sf: [4.6, -22.2], ef: [7.4, -18.4], wf: [10.4, -20.2], neck: [1.8, -24], head: [2.8, -28.6], af: .8, ab: -.6, up: [0, -1.6] },
    kneel: { hb: [-1.2, -8.2], kb: [-2.6, -.8], fb: [-7.2, -.4], hf: [2, -8.2], kf: [6.4, -8.6], ff: [6.6, 0], up: [0, 4.8] },
    hunch: { hb: [-2, -11.2], kb: [-1.2, -5.6], fb: [-3.4, 0], hf: [1.8, -11.4], kf: [4.6, -6], ff: [3.6, 0], sb: [-1.4, -19.6], eb: [2.6, -15.4], wb: [5, -11.6], sf: [4.4, -20], ef: [7.6, -15.8], wf: [9.6, -12.4], neck: [3.4, -21.4], head: [5.2, -25], af: 2.6, ab: 2.6 },
    ride: { hb: [-1, -13], kb: [3, -10.6], fb: [2.6, -4.8], hf: [1.4, -13], kf: [4.6, -10.4], ff: [4, -4.6], sb: [-2.4, -22.8], eb: [-.6, -17.6], wb: [3.2, -16.6], sf: [4, -22.8], ef: [6.6, -18.6], wf: [8.2, -16.4], neck: [.8, -24.6], head: [1.2, -29.2], af: 1.3, ab: 0 },
    float: { hb: [-1.4, -13], kb: [-2.4, -8], fb: [-5, -4], hf: [1.6, -13], kf: [0, -8], ff: [-2, -3], up: [0, -2] },
    sit: { hb: [-1.6, -8], kb: [3, -8.2], fb: [3.4, 0], hf: [1.4, -8], kf: [5.4, -8], ff: [5.8, 0], up: [0, 5] },
    salute: { sf: [3.3, -22.6], ef: [6.4, -26], wf: [3.2, -28.6], af: .1 },
  };
  const UPPER = ['sb', 'eb', 'wb', 'sf', 'ef', 'wf', 'neck', 'head'];
  const RACE = {
    human: { skin: '#e9c49e', hs: 1 }, elf: { skin: '#ecd0b2', hs: 1, ears: 'elf' }, drak: { skin: '#e0b090', hs: 1, ears: 'none', horns: 1, scales: '#c8402a' },
    goblin: { skin: '#7caa4a', hs: 1.12, ears: 'gob', h: .86 }, hob: { skin: '#9a7a5a', hs: 1.05, ears: 'gob', h: 1 }, orc: { skin: '#6a8a4a', hs: 1.05, tusks: 1, h: 1.05 },
    skeleton: { skin: '#e8dcc0', hs: .95, bone: 1 }, zombie: { skin: '#94a37f', hs: 1 }, ghoul: { skin: '#a3a8a0', hs: 1, ears: 'elf' }, hag: { skin: '#a8b88e', hs: 1.05, nose: 'hag' }, dryad: { skin: '#8fbf7a', hs: 1, ears: 'elf' },
    imp: { skin: '#c8403a', hs: 1.15, ears: 'gob', horns: 1, h: .8 }, ogre: { skin: '#8f9e6a', hs: .9, tusks: 1 },
    mouse: { fur: '#c8b8a8', hs: 1.12, animal: 'mouse', h: .88, tail: 'thin' }, hare: { fur: '#c8a07a', hs: 1.05, animal: 'hare', h: .95 }, rabbit: { fur: '#e2d8cc', hs: 1.08, animal: 'hare', h: .9, lop: 1 },
    fox: { fur: '#d8783a', hs: 1.05, animal: 'fox', tail: 'bush' }, badger: { fur: '#8a8a94', hs: 1.05, animal: 'badger', h: .95, bulk: 1.2 }, hedgehog: { fur: '#b8946a', hs: 1.1, animal: 'hedgehog', h: .86, spines: '#5a4030' },
    otter: { fur: '#8a5a3a', hs: 1, animal: 'otter', tail: 'otter' }, shrew: { fur: '#8a7a6a', hs: 1.1, animal: 'shrew', h: .8, tail: 'thin' }, mole: { fur: '#3e3846', hs: 1.05, animal: 'mole', h: .85, bulk: 1.15 },
    bear: { fur: '#7a4a2a', hs: 1, animal: 'bear', bulk: 1.4, h: 1.1 }, stag: { fur: '#a8784a', hs: 1, animal: 'stag', h: 1.05 }, owl: { fur: '#a8885a', hs: 1.15, animal: 'owl', h: .9 }, boar: { fur: '#6a4a32', hs: 1.05, animal: 'boar', bulk: 1.2 },
    bug: { fur: '#2f6a50', hs: 1, animal: 'bug', h: 1 }, rat: { fur: '#7a6a6a', hs: 1.05, animal: 'rat', h: .9, tail: 'thin' }, lizard: { fur: '#b8502a', hs: 1, animal: 'lizard', tail: 'lizard' },
  };
  PX.RACE = RACE;

  const DEF = o => ({ x: 50, y: 55, s: 1.3, ...o });
  const withSh = (fn, o, w) => { fn.sh = o.noShadow ? null : [o.x, o.y, w * (o.s || 1)]; return fn; };
  function hum(o) { o = DEF(o);
    return withSh(c => at(c, o.x, o.y, o.s || 1, o.flip, c => humBody(c, o), o.rot || 0), o, o.pose === 'float' || o.ghost ? 0 : 6 * (o.bulk || 1));
  }
  function humBody(c, o) {
    const race = RACE[o.race || 'human'], base = POSE[o.pose || 'stand'];
    const J = { ...B, ...base }; if (base.up) for (const k of UPPER) J[k] = [J[k][0] + base.up[0], J[k][1] + base.up[1]];
    const hgt = o.h || race.h || 1; if (hgt !== 1) for (const k in J) if (Array.isArray(J[k])) J[k] = [J[k][0], J[k][1] * hgt];
    const bulk = o.bulk || race.bulk || 1;
    if (bulk !== 1) for (const k of ['sb', 'sf', 'hb', 'hf', 'eb', 'ef', 'wb', 'wf', 'kb', 'kf', 'fb', 'ff']) J[k] = [J[k][0] * (k[0] === 'k' || k[0] === 'f' ? Math.sqrt(bulk) : bulk), J[k][1]];
    const fur = o.fur || race.fur, skin = o.skin || race.skin || fur;
    const outfit = o.outfit || 'tunic', c1 = o.c1 || '#7a5a9a', c2 = o.c2 || M.gold, c3 = o.c3 || sh(c1, -.45);
    const metal = o.metal || M.steel, bone = race.bone;
    const plate = outfit === 'plate', robe = outfit === 'robe' || outfit === 'dress', none = outfit === 'none';
    const limbArm = plate ? metal : outfit === 'carapace' ? c1 : none || outfit === 'vest' ? skin : robe ? c1 : outfit === 'mail' ? (o.sleeve || '#8a909c') : (o.sleeve || c1);
    const limbLeg = plate ? metal : outfit === 'carapace' ? c1 : none ? skin : o.legs || (outfit === 'mail' ? '#4a4048' : c3);
    const boot = o.boot || (plate ? sh(metal, -.2) : race.animal && !o.boots ? sh(fur, -.2) : '#4a3222');
    const hand = o.glove || (plate ? sh(metal, .1) : skin);
    const aw = (bone ? 1.3 : 2.5) * Math.sqrt(bulk), lw = (bone ? 1.4 : 3) * Math.sqrt(bulk);
    const dk = s => sh(s, -.28);

    // behind everything: wings, cape, tail
    if (o.wings) wingsBack(c, J, o.wings);
    if (o.cape && o.capeWind) { const cp = o.cape, k = o.capeWind, x0 = J.sb[0] - .6, y0 = J.sb[1] - .4, hb = J.hb[0];
      const path = `M${x0} ${y0} C${x0 - 4 * k} ${y0 - 3} ${x0 - 8 * k} ${y0 + 1} ${x0 - 12 * k} ${y0 - 1} C${x0 - 15 * k} ${y0 - 2.4} ${x0 - 17 * k} ${y0 + .4} ${x0 - 20 * k} ${y0 + 1.6} C${x0 - 18 * k} ${y0 + 5} ${x0 - 17 * k} ${y0 + 8} ${x0 - 14 * k} ${y0 + 11} C${x0 - 11 * k} ${y0 + 13} ${x0 - 8 * k} ${y0 + 11} ${x0 - 5 * k} ${y0 + 15} C${x0 - 3 * k} ${y0 + 17} ${hb - 1} ${-5} ${hb + 1} ${-4} L${J.sf[0] + .2} ${J.sf[1] - .6} Z`;
      P(c, path, LG(c, x0 - 20 * k, y0, x0, y0 + 6, sh(cp, -.45), sh(cp, -.1), cp, sh(cp, .15)));
      if (o.capeIn) P(c, `M${x0 - 20 * k} ${y0 + 1.6} C${x0 - 18 * k} ${y0 + 5} ${x0 - 17 * k} ${y0 + 8} ${x0 - 14 * k} ${y0 + 11} C${x0 - 11 * k} ${y0 + 13} ${x0 - 8 * k} ${y0 + 11} ${x0 - 5 * k} ${y0 + 15} L${x0 - 6 * k} ${y0 + 12.6} C${x0 - 9 * k} ${y0 + 9.6} ${x0 - 12 * k} ${y0 + 10.4} ${x0 - 14.6 * k} ${y0 + 8.6} C${x0 - 16.6 * k} ${y0 + 6} ${x0 - 17.6 * k} ${y0 + 4} ${x0 - 20 * k} ${y0 + 1.6} Z`, sh(o.capeIn, -.1));
      for (const [ex, ey] of [[-12, 2], [-16, 6], [-9, 10]]) SK(c, `M${x0 - .6} ${y0 + 1.4} Q${x0 + ex * k * .5} ${y0 + ey * .4} ${x0 + ex * k} ${y0 + ey}`, sh(cp, -.4), .45);
    }
    else if (o.cape) { const cp = o.cape, t = o.pose === 'run' ? -9 : -6.5; P(c, `M${J.sb[0] - .6} ${J.sb[1] - .4} L${J.sf[0] + .2} ${J.sf[1] - .6} C${J.sf[0] - 1} ${J.hf[1]} ${J.hb[0] + 1} ${-3} ${J.hb[0] + 2} ${-1} L${J.hb[0] + t} ${-.6} C${J.hb[0] + t + 1} ${-8} ${J.sb[0] - 3} ${-16} ${J.sb[0] - .6} ${J.sb[1] - .4} Z`, LG(c, J.hb[0] + t, 0, J.sf[0], 0, sh(cp, -.4), cp, sh(cp, .1))); if (o.capeIn) P(c, `M${J.hb[0] + t} ${-.6} L${J.hb[0] + t + 2.2} ${-.6} C${J.hb[0] + t + 2} ${-8} ${J.sb[0] - 1} ${-15} ${J.sb[0] + .4} ${J.sb[1]} C${J.sb[0] - 2.6} ${-15} ${J.hb[0] + t + 1} ${-8} ${J.hb[0] + t} ${-.6} Z`, o.capeIn); }
    const tail = o.tail !== undefined ? o.tail : race.tail;
    if (tail === 'thin') SK(c, `M${J.hb[0]} ${J.hb[1] + 1} C${J.hb[0] - 6} ${J.hb[1] + 4} ${J.hb[0] - 9} ${J.hb[1] - 2} ${J.hb[0] - 8} ${J.hb[1] - 6}`, o.tailc || '#e0a8a0', .7);
    if (tail === 'bush') P(c, `M${J.hb[0]} ${J.hb[1]} C${J.hb[0] - 5} ${J.hb[1] + 3} ${J.hb[0] - 10} ${J.hb[1] + 1} ${J.hb[0] - 11} ${J.hb[1] - 4} C${J.hb[0] - 9} ${J.hb[1] - 2.6} ${J.hb[0] - 6} ${J.hb[1] - 2} ${J.hb[0] + 1} ${J.hb[1] - 2} Z`, LG(c, J.hb[0] - 11, 0, J.hb[0], 0, '#f2ece0', '#f2ece0', fur, fur));
    if (tail === 'otter') P(c, `M${J.hb[0]} ${J.hb[1]} C${J.hb[0] - 4} ${J.hb[1] + 6} ${J.hb[0] - 7} ${J.hb[1] + 11} ${J.hb[0] - 9} ${J.hb[1] + 12} C${J.hb[0] - 6} ${J.hb[1] + 9} ${J.hb[0] - 3} ${J.hb[1] + 5} ${J.hb[0] + 1} ${J.hb[1] + 2} Z`, sh(fur, -.15));
    if (tail === 'lizard' || tail === 'drak') P(c, `M${J.hb[0] + 1} ${J.hb[1] - 1} C${J.hb[0] - 4} ${J.hb[1] + 4} ${J.hb[0] - 6} ${-1} ${J.hb[0] - 11} ${-1.4} C${J.hb[0] - 6} ${.4} ${J.hb[0] - 3} ${J.hb[1] + 6} ${J.hb[0] + 1} ${J.hb[1] + 2} Z`, tail === 'drak' ? (o.scale || '#b8402a') : sh(fur, -.1));
    if (o.spines || race.spines) { const sp = o.spines || race.spines; for (let i = 0; i < 9; i++) { const y = J.sb[1] - 2 + i * 1.6, x = J.sb[0] - 1.2 - Math.sin(i / 8 * Math.PI) * 1.6; P(c, `M${x + 2} ${y - 1.4} L${x - 3.6} ${y + .4} L${x + 2} ${y + 1.4} Z`, i % 2 ? sp : sh(sp, .2)); } }

    // back limbs
    const legs = !(o.pose === 'float' || o.ghost);
    if (legs && !robe) { line(c, [J.hb, J.kb, J.fb], dk(limbLeg), lw); E(c, J.fb[0] + .8, J.fb[1] - .7, 1.9 * Math.sqrt(bulk), 1.1, dk(boot)); }
    if (legs && robe) E(c, J.fb[0] + .8, J.fb[1] - .7, 1.8, 1, dk(boot));
    const backArm = () => { line(c, [J.sb, J.eb, J.wb], dk(limbArm), aw * (robe ? 1.2 : 1)); if (robe && !bone) E(c, J.wb[0], J.wb[1], 1.5, 1.3, dk(limbArm)); E(c, J.wb[0], J.wb[1], 1.05, 1.05, dk(hand)); };
    const itemB = o.B && ITEM[o.B.k || o.B];
    if (!base.two) { backArm(); if (itemB) at(c, J.wb[0], J.wb[1], 1, false, c => ITEM[o.B.k || o.B](c, o.B), o.B.a !== undefined ? o.B.a : (J.ab || 0)); }
    if (o.backShield) at(c, J.sb[0] - 1, J.sb[1] + 6, .9, false, c => shield(c, o.backShield));

    // front leg
    if (legs && !robe) { line(c, [J.hf, J.kf, J.ff], limbLeg, lw); E(c, J.ff[0] + .8, J.ff[1] - .7, 1.9 * Math.sqrt(bulk), 1.1, boot); if (plate) { E(c, J.kf[0] + .3, J.kf[1], 1.3, 1.3, sh(metal, .35)); E(c, J.kb[0] + .3, J.kb[1], 1.1, 1.1, sh(metal, -.1)); } }
    if (legs && robe) E(c, J.ff[0] + .8, J.ff[1] - .7, 1.8, 1, boot);
    if (!legs) { const tc = o.ghostc || c1; P(c, `M${J.hb[0] - 2} ${J.hb[1]} L${J.hf[0] + 2} ${J.hf[1]} C${J.hf[0] + 1} ${-6} ${-2} ${-3} ${-8} ${-1} C${-5} ${-4} ${J.hb[0] - 3} ${-7} ${J.hb[0] - 2} ${J.hb[1]} Z`, LG(c, 0, J.hb[1], 0, 0, tc, sh(tc, -.5))); }

    // torso
    const wx = 1.9 * bulk, sx = 1.2 * bulk;
    const tor = [[J.sb[0] - sx + .4, J.sb[1] - .8], [J.sf[0] + sx - .4, J.sf[1] - .8], [J.hf[0] + wx - .2, J.hf[1] + .4], [J.hb[0] - wx + .2, J.hb[1] + .4]];
    const torG = col => LG(c, J.hb[0] - wx, 0, J.hf[0] + wx, 0, sh(col, -.35), col, sh(col, .22));
    if (robe) { const hem = o.hem !== undefined ? o.hem : 0; P(c, `M${tor[0][0]} ${tor[0][1]} L${tor[1][0]} ${tor[1][1]} L${tor[2][0]} ${tor[2][1]} C${tor[2][0] + 1} ${-6} ${J.ff[0] + 2.4} ${-3} ${J.ff[0] + 2.6} ${-hem - .4} L${J.fb[0] - 2.4} ${-hem - .4} C${J.fb[0] - 2} ${-4} ${tor[3][0] - 1} ${-7} ${tor[3][0]} ${tor[3][1]} Z`, torG(c1));
      R(c, J.fb[0] - 2.2, -hem - 1.4, J.ff[0] - J.fb[0] + 4.6, 1, c2); if (o.robeTrim !== false) P(c, `M${(J.sb[0] + J.sf[0]) / 2 + .2} ${J.sf[1] - .6} L${(J.sb[0] + J.sf[0]) / 2 + 1.4} ${J.sf[1] - .6} L${(J.fb[0] + J.ff[0]) / 2 + 1.6} ${-hem - 1} L${(J.fb[0] + J.ff[0]) / 2 + .2} ${-hem - 1} Z`, sh(c2, -.1));
      R(c, tor[3][0] + .4, J.hb[1] - 1.2, tor[2][0] - tor[3][0] - .8, 1, o.belt || sh(c2, -.25)); }
    else if (none && bone) { // ribcage and spine
      line(c, [[J.neck[0], J.neck[1]], [(J.hb[0] + J.hf[0]) / 2, J.hb[1]]], skin, 1.2); for (let i = 0; i < 4; i++) { const t = .15 + i * .2, l = V(J.sb, J.hb, t), r = V(J.sf, J.hf, t); SK(c, `M${l[0] + .4} ${l[1]} Q${(l[0] + r[0]) / 2} ${l[1] + 1.4} ${r[0] - .4} ${r[1]}`, skin, .8); }
      E(c, (J.hb[0] + J.hf[0]) / 2, J.hb[1] + .4, 2.6, 1.2, skin); }
    else {
      const body = outfit === 'mail' ? '#8a909c' : outfit === 'carapace' ? c1 : none || outfit === 'vest' ? skin : c1;
      poly(c, tor, torG(body));
      if (outfit === 'mail' || outfit === 'tabard') { // tabard over mail
        const tc = outfit === 'mail' ? c1 : c1; P(c, `M${tor[0][0] + 1.4} ${tor[0][1] + 1} L${tor[1][0] - 1.4} ${tor[1][1] + 1} L${tor[2][0] - .8} ${J.hf[1] + 4.6} L${(J.hb[0] + J.hf[0]) / 2} ${J.hf[1] + 6} L${tor[3][0] + .8} ${J.hb[1] + 4.6} Z`, torG(tc));
        if (o.emb) emblem(c, o.emb, (J.sb[0] + J.sf[0]) / 2 + .6, (J.sf[1] + J.hf[1]) / 2 - .4, .8, c2);
        R(c, tor[3][0] + .2, J.hb[1] - 1.2, tor[2][0] - tor[3][0] - .4, 1, o.belt || '#4a3222'); E(c, (J.hb[0] + J.hf[0]) / 2 + .6, J.hb[1] - .7, .7, .6, M.gold); }
      if (outfit === 'tunic' || outfit === 'leather' || outfit === 'rags' || outfit === 'vest') { const hemY = J.hf[1] + (outfit === 'vest' ? 2 : 4.4); const rag = outfit === 'rags';
        P(c, `M${tor[3][0]} ${tor[3][1] - .4} L${tor[2][0]} ${tor[2][1] - .4} L${tor[2][0] + 1.2} ${hemY} ${rag ? `L${tor[2][0] - 1} ${hemY - 1.6} L${tor[2][0] - 2.6} ${hemY + .6} L${tor[3][0] + 2} ${hemY - 1.2}` : ''} L${tor[3][0] - 1.2} ${hemY} Z`, torG(outfit === 'vest' ? c3 : body));
        if (outfit === 'vest') P(c, `M${tor[0][0]} ${tor[0][1]} L${tor[0][0] + 2.4} ${tor[0][1]} L${tor[3][0] + 2.6} ${tor[3][1]} L${tor[3][0]} ${tor[3][1]} Z M${tor[1][0]} ${tor[1][1]} L${tor[1][0] - 2.2} ${tor[1][1]} L${tor[2][0] - 2.2} ${tor[2][1]} L${tor[2][0]} ${tor[2][1]} Z`, c1);
        R(c, tor[3][0] + .2, J.hb[1] - 1.2, tor[2][0] - tor[3][0] - .4, 1, o.belt || (outfit === 'leather' ? '#3a2416' : sh(c2, -.2)));
        if (o.trim !== false && outfit === 'tunic') { SK(c, `M${tor[0][0] + 1.6} ${tor[0][1] + .4} L${(tor[0][0] + tor[1][0]) / 2 + .4} ${tor[0][1] + 2.4} L${tor[1][0] - 1.6} ${tor[1][1] + .4}`, c2, .6); }
        if (o.emb) emblem(c, o.emb, (J.sb[0] + J.sf[0]) / 2 + .6, (J.sf[1] + J.hf[1]) / 2 - .8, .7, c2); }
      if (plate) { P(c, `M${tor[3][0]} ${tor[3][1] - .4} L${tor[2][0]} ${tor[2][1] - .4} L${tor[2][0] + 1} ${J.hf[1] + 3.6} L${tor[3][0] - 1} ${J.hb[1] + 3.6} Z`, torG(sh(metal, -.1)));
        SK(c, `M${tor[3][0] - .4} ${J.hb[1] + 1.8} L${tor[2][0] + .5} ${J.hf[1] + 1.8}`, sh(metal, -.45), .4);
        E(c, (J.sf[0] + J.hf[0]) / 2 + .2, (J.sf[1] + J.hf[1]) / 2 - 1.2, 1.4, 2.4, sh(metal, .5));
        if (o.tabard) { P(c, `M${(J.sb[0] + J.sf[0]) / 2 - 1.2} ${J.sf[1] + 1} L${(J.sb[0] + J.sf[0]) / 2 + 2.2} ${J.sf[1] + 1} L${(J.hb[0] + J.hf[0]) / 2 + 2.4} ${J.hf[1] + 5.4} L${(J.hb[0] + J.hf[0]) / 2 - 1.4} ${J.hf[1] + 5.4} Z`, torG(o.tabard)); if (o.emb) emblem(c, o.emb, (J.sb[0] + J.sf[0]) / 2 + .6, (J.sf[1] + J.hf[1]) / 2, .7, c2); }
        R(c, tor[3][0] + .2, J.hb[1] - 1.2, tor[2][0] - tor[3][0] - .4, 1, o.belt || '#4a3222'); }
      if (outfit === 'carapace') { for (let i = 1; i < 4; i++) { const l = V(tor[0], tor[3], i / 4), r = V(tor[1], tor[2], i / 4); SK(c, `M${l[0] + .3} ${l[1]} Q${(l[0] + r[0]) / 2} ${l[1] + 1} ${r[0] - .3} ${r[1]}`, sh(c1, -.45), .45); }
        E(c, (J.sf[0] + J.hf[0]) / 2 - .2, (J.sf[1] + J.hf[1]) / 2 - 1.6, 1.2, 2.2, sh(c1, .45));
        P(c, `M${tor[3][0]} ${tor[3][1] - .4} L${tor[2][0]} ${tor[2][1] - .4} L${tor[2][0] + 1.4} ${J.hf[1] + 4} L${tor[3][0] - 1.4} ${J.hb[1] + 4} Z`, torG(o.c2 && o.skirt ? o.c2 : sh(c1, -.15))); }
      if (none && race.animal) E(c, (J.sf[0] + J.hf[0]) / 2, (J.sf[1] + J.hf[1]) / 2, 2.2 * bulk, 4, sh(fur, .35));
    }
    if (o.sash) line(c, [[J.sb[0] - .4, J.sb[1] + .4], [J.hf[0] + 1.4, J.hf[1] - .6]], o.sash, 1.1, 'butt');
    if (plate || o.pauldrons) { E(c, J.sb[0] - .4, J.sb[1] + .2, 2.4 * Math.sqrt(bulk), 2, sh(o.pauldrons || metal, -.25)); }
    if (o.mantle) P(c, `M${J.sb[0] - 1.8} ${J.sb[1] + 2} C${J.sb[0] - 1} ${J.sb[1] - 1.6} ${J.sf[0] + 1} ${J.sf[1] - 1.6} ${J.sf[0] + 1.8} ${J.sf[1] + 2} L${(J.sb[0] + J.sf[0]) / 2} ${J.sf[1] + 3.6} Z`, LG(c, J.sb[0], 0, J.sf[0], 0, sh(o.mantle, -.3), o.mantle));
    if (o.fur_collar) E(c, (J.sb[0] + J.sf[0]) / 2, J.sf[1] - .2, 4.6 * bulk, 1.6, o.fur_collar);

    // head
    head(c, J, o, race, skin, fur);

    // front arm and items
    const iF = o.F ? (o.F.k || o.F) : null;
    const frontArm = () => { line(c, [J.sf, J.ef, J.wf], limbArm, aw * (robe ? 1.25 : 1)); if (robe && !bone) E(c, J.wf[0] - .4, J.wf[1] + .2, 1.7, 1.5, limbArm); if (plate) E(c, J.ef[0], J.ef[1], 1.2, 1.2, sh(metal, .4)); E(c, J.wf[0], J.wf[1], 1.1, 1.1, hand); };
    if (base.bow) { drawBow(c, J, o, limbArm, hand); }
    else {
      if (base.two) { // both hands on one shaft
        if (iF) at(c, J.wf[0], J.wf[1], 1, false, c => ITEM[iF](c, o.F), o.F.a !== undefined ? o.F.a : J.af);
        backArm(); frontArm();
      } else {
        const fa = o.F && o.F.a !== undefined ? o.F.a : (J.af || 0);
        const behind = iF && (iF === 'spear' || iF === 'staff' || iF === 'banner' || iF === 'halberd' || iF === 'pike') && Math.abs(fa) < .5;
        if (iF && behind) at(c, J.wf[0], J.wf[1], 1, false, c => ITEM[iF](c, o.F), fa);
        frontArm();
        if (iF && !behind && iF !== 'shield') at(c, J.wf[0], J.wf[1], 1, false, c => ITEM[iF](c, o.F), fa);
      }
      if (o.shield) at(c, J.wf[0] + 1.2, J.wf[1] + 1.6, o.shield.s || 1, false, c => shield(c, o.shield));
      if (o.magic) { const m = o.magic; E(c, J.wf[0] + 1.2, J.wf[1] - 1, m.r || 1.6, m.r || 1.6, RG(c, J.wf[0] + 1, J.wf[1] - 1.4, m.r || 1.6, sh(m.col, .7), m.col)); glowAt(c, J.wf[0] + 1.2, J.wf[1] - 1, m.col, m.glow || 5, .75); }
      if (o.magicB) { const m = o.magicB; E(c, J.wb[0], J.wb[1] - 1, m.r || 1.4, m.r || 1.4, RG(c, J.wb[0], J.wb[1] - 1.4, m.r || 1.4, sh(m.col, .7), m.col)); glowAt(c, J.wb[0], J.wb[1] - 1, m.col, m.glow || 4, .7); }
    }
    if (o.extra) o.extra(c, J);
  }

  function drawBow(c, J, o, arm, hand) {
    const bw = o.bowc || M.wood, a = ang(J.wb, J.wf), ca = Math.cos(a), sa = Math.sin(a), cx = J.wf[0] - 6 * ca, cy = J.wf[1] - 6 * sa;
    line(c, [J.sf, J.ef, J.wf], arm, 2.3); E(c, J.wf[0], J.wf[1], 1, 1, hand);
    c.lineWidth = 1.1; c.strokeStyle = LG(c, cx, cy - 7, cx + 7, cy, sh(bw, .3), bw); c.beginPath(); c.arc(cx, cy, 6.6, a - 1.1, a + 1.1); c.stroke(); PX.reg(bw); PX.reg(sh(bw, .3));
    const t1 = [cx + 6.6 * Math.cos(a - 1.1), cy + 6.6 * Math.sin(a - 1.1)], t2 = [cx + 6.6 * Math.cos(a + 1.1), cy + 6.6 * Math.sin(a + 1.1)];
    line(c, [t1, J.wb, t2], '#e8e0d0', .3);
    line(c, [J.wb, [J.wb[0] + 13 * ca, J.wb[1] + 13 * sa]], '#e8dcc0', .5); const hx = J.wb[0] + 14.4 * ca, hy = J.wb[1] + 14.4 * sa; P(c, `M${hx} ${hy} L${hx - 2 * ca - .9 * sa} ${hy - 2 * sa + .9 * ca} L${hx - 2 * ca + .9 * sa} ${hy - 2 * sa - .9 * ca} Z`, o.arrowc || M.steel);
    if (o.arrowGlow) glowAt(c, hx, hy, o.arrowGlow, 2.6, .7);
    line(c, [J.sb, J.eb, J.wb], sh(arm, -.2), 2.3); E(c, J.wb[0], J.wb[1], 1, 1, hand);
  }

  function wingsBack(c, J, w) {
    const col = w.c || '#8a2a2a', x = J.sb[0] + .6, y = J.sb[1] + 1, sp = w.size || 1;
    if (w.kind === 'feather') { P(c, `M${x} ${y} C${x - 6 * sp} ${y - 10 * sp} ${x - 14 * sp} ${y - 12 * sp} ${x - 18 * sp} ${y - 8 * sp} C${x - 14 * sp} ${y - 6 * sp} ${x - 15 * sp} ${y - 2 * sp} ${x - 12 * sp} ${y + 2 * sp} C${x - 9 * sp} ${y + 1} ${x - 7 * sp} ${y + 4 * sp} ${x - 2} ${y + 4} Z`, LG(c, x - 18 * sp, 0, x, 0, sh(col, .3), col, sh(col, -.2))); for (let i = 0; i < 4; i++) SK(c, `M${x - (5 + i * 3) * sp} ${y - (5 - i) * sp} L${x - (7 + i * 3) * sp} ${y + (1 + i * .3) * sp}`, sh(col, -.3), .35); return; }
    P(c, `M${x} ${y} L${x - 4 * sp} ${y - 11 * sp} L${x - 15 * sp} ${y - 13 * sp} C${x - 13 * sp} ${y - 8 * sp} ${x - 14 * sp} ${y - 4 * sp} ${x - 12 * sp} ${y - 1 * sp} C${x - 10 * sp} ${y - 3 * sp} ${x - 8 * sp} ${y - 2 * sp} ${x - 7 * sp} ${y + 1 * sp} C${x - 5 * sp} ${y} ${x - 3 * sp} ${y + 2 * sp} ${x} ${y + 3} Z`, LG(c, x - 15 * sp, 0, x, 0, sh(col, -.1), col, sh(col, -.35)));
    line(c, [[x, y], [x - 4 * sp, y - 11 * sp], [x - 15 * sp, y - 13 * sp]], sh(w.bone || col, -.4), .8); SK(c, `M${x - 4 * sp} ${y - 11 * sp} L${x - 12 * sp} ${y - 1 * sp} M${x - 4 * sp} ${y - 11 * sp} L${x - 7 * sp} ${y + 1 * sp}`, sh(col, -.4), .4);
  }

  function head(c, J, o, race, skin, fur) {
    const hs = (o.hs || race.hs || 1) * (o.bulk ? Math.sqrt(Math.sqrt(o.bulk)) : 1), [hx, hy] = J.head, r = 4.2 * hs;
    const an = o.race && race.animal, hair = o.hair, hg = o.head || 'none', eye = o.eye || '#1a1020';
    const fullHelm = hg === 'great' || hg === 'greatplume' || hg === 'bughelm' || hg === 'barbute';
    // neck
    if (!an || race.animal === 'bug') R(c, J.neck[0] - 1.1, J.neck[1] - 1.6, 2.2, 2.6, sh(skin, -.25));
    // hair behind
    if (hair && !fullHelm && (o.hairStyle === 'long' || o.hairStyle === 'wild' || o.hairStyle === 'braid')) { const hc = hair; if (o.hairStyle === 'wild') P(c, `M${hx - r - 1} ${hy - 1} C${hx - r - 3} ${hy + 4} ${hx - r - 1} ${hy + 8} ${hx - 2} ${hy + 9} C${hx - 1} ${hy + 6} ${hx + 1} ${hy + 4} ${hx + r - 1} ${hy - 2} Z`, sh(hc, -.15)); else P(c, `M${hx - r + .2} ${hy - 2} C${hx - r - 1.2} ${hy + 3} ${hx - r - .4} ${hy + 7.6} ${hx - r + 1.6} ${hy + 9.4} L${hx + .6} ${hy + 8.6} C${hx + .2} ${hy + 5} ${hx + 1} ${hy + 3} ${hx + 1.4} ${hy} Z`, LG(c, hx - r, 0, hx + 1, 0, sh(hc, -.3), hc)); }
    if (hair && !fullHelm && o.hairWind) { const k = o.hairWind, hc = hair, top = o.hairStyle === 'ponytail' ? hy - r + .6 : hy - 2.4;
      P(c, `M${hx - r + 1.4} ${top - 1} C${hx - r - 3 * k} ${top - 2.6} ${hx - r - 6 * k} ${top + 1} ${hx - r - 10 * k} ${top - .6} C${hx - r - 8.4 * k} ${top + 2} ${hx - r - 11 * k} ${top + 3.4} ${hx - r - 14 * k} ${top + 3.6} C${hx - r - 10 * k} ${top + 5.6} ${hx - r - 6 * k} ${top + 4} ${hx - r - 3 * k} ${top + 6.6} C${hx - r - 1.4} ${top + 7.6} ${hx - r + .4} ${hy + 4} ${hx - 1} ${hy + 3} Z`, LG(c, hx - r - 14 * k, 0, hx, 0, sh(hc, -.35), sh(hc, -.1), hc));
      SK(c, `M${hx - r} ${top + 1} C${hx - r - 4 * k} ${top} ${hx - r - 7 * k} ${top + 3} ${hx - r - 11 * k} ${top + 2.4}`, sh(hc, .3), .4); }
    if (o.hood) { const hc = o.hood; P(c, `M${hx - r - 1.6} ${hy + 4.4} C${hx - r - 2.6} ${hy - 3} ${hx - 2} ${hy - r - 2.6} ${hx + 1} ${hy - r - 1.8} C${hx + r + 1.6} ${hy - r - 1} ${hx + r + 2} ${hy} ${hx + r + 1.2} ${hy + 4} Z`, LG(c, hx - r, 0, hx + r, 0, sh(hc, -.3), hc, sh(hc, .2))); }

    if (an) animalHead(c, hx, hy, r, race.animal, fur, o, race);
    else {
      // face
      E(c, hx, hy, r, r * 1.06, LG(c, hx - r, 0, hx + r, 0, sh(skin, -.3), skin, sh(skin, .18)));
      if (race.bone) { E(c, hx + .4, hy + 2.8, r * .7, r * .5, sh(skin, -.05)); E(c, hx + 1, hy - .1, 1.15, 1.3, '#140c10'); E(c, hx + 3.1, hy - .1, .9, 1.2, '#140c10'); R(c, hx + 1.6, hy + 1.6, .7, .8, '#140c10'); for (let i = 0; i < 4; i++) R(c, hx - .4 + i * 1, hy + 3, .5, .8, '#5a5040'); if (o.glowEyes) { E(c, hx + 1, hy - .1, .5, .5, o.glowEyes); E(c, hx + 3.1, hy - .1, .45, .45, o.glowEyes); glowAt(c, hx + 2, hy - .1, o.glowEyes, 3, .75); } }
      else {
        if (!fullHelm) {
          if (o.glowEyes) { E(c, hx + 1.1, hy - .1, .8, .6, o.glowEyes); E(c, hx + 3.2, hy - .1, .7, .55, o.glowEyes); glowAt(c, hx + 2, hy - .2, o.glowEyes, 2.6, .7); }
          else if (!o.hood || o.face !== false) { R(c, hx + .5, hy - .8, 1.1, 1.5, eye); R(c, hx + 2.7, hy - .8, 1, 1.5, eye); }
          if (race.nose === 'hag') P(c, `M${hx + 3.2} ${hy} L${hx + 6.6} ${hy + 2.6} L${hx + 3.4} ${hy + 2.2} Z`, sh(skin, -.12));
          else R(c, hx + 3.6, hy + .8, .8, .9, sh(skin, -.22));
          if (o.mouth) R(c, hx + 1.4, hy + 2.4, 1.8, .5, o.mouth);
          if (o.fem) { R(c, hx + 1.2, hy + 2.3, 2.1, .7, o.mouth || '#b8485a'); if (!o.glowEyes) { R(c, hx + 3.5, hy - 1.4, 1, .5, eye); R(c, hx + .1, hy - 1.4, .8, .5, eye); } }
          if (race.tusks) { R(c, hx + 1, hy + 2, .6, 1.4, M.bone); R(c, hx + 3, hy + 2, .6, 1.4, M.bone); }
        }
        if (race.ears === 'elf' && !fullHelm) P(c, `M${hx - 1} ${hy - .4} L${hx - 5.4} ${hy - 3.8} L${hx - .6} ${hy + 1.6} Z`, sh(skin, -.05));
        if (race.ears === 'gob') { P(c, `M${hx - 1.4} ${hy - 1} L${hx - 7.6} ${hy - 3.4} L${hx - 1.2} ${hy + 1.6} Z`, sh(skin, -.1)); P(c, `M${hx + 2.4} ${hy - 2.4} L${hx + 6.8} ${hy - 5.6} L${hx + 3.6} ${hy - .4} Z`, sh(skin, .1)); if (race !== RACE.imp) P(c, `M${hx + 3} ${hy} L${hx + 6.2} ${hy + 1.6} L${hx + 3.2} ${hy + 2} Z`, sh(skin, -.05)); }
        if (race.scales || o.scales) { const sc = o.scales || race.scales; for (const [dx, dy] of [[-1.4, 1], [-2.4, -.2], [-.4, 2.2], [-2, 2]]) R(c, hx + dx, hy + dy, .7, .7, sc); }
      }
      // hair on top
      if (hair && !fullHelm && hg !== 'hood') {
        const hc = hair, st = o.hairStyle || 'short';
        if (st !== 'bald') P(c, `M${hx - r - .3} ${hy + (st === 'short' ? .4 : 1.4)} C${hx - r - .4} ${hy - r - 1} ${hx + r + .6} ${hy - r - 1.6} ${hx + r + .4} ${hy - 1.4} L${hx + 2.6} ${hy - 2.8} L${hx + .6} ${hy - 1.4} L${hx - 1.2} ${hy - 2.2} C${hx - 2} ${hy - .8} ${hx - 2.4} ${hy + .6} ${hx - 2.2} ${hy + 2.4} Z`, LG(c, hx - r, 0, hx + r, 0, sh(hc, -.3), hc, sh(hc, .25)));
        if (st === 'bun') E(c, hx - r + .4, hy - r + .6, 2, 2, sh(hc, -.1));
        if (st === 'ponytail') P(c, `M${hx - r + .8} ${hy - 2} C${hx - r - 3} ${hy - 1} ${hx - r - 3} ${hy + 5} ${hx - r - 1} ${hy + 7} C${hx - r - 1} ${hy + 4} ${hx - r} ${hy + 1} ${hx - r + 2} ${hy} Z`, sh(hc, -.1));
        // a long lock falling past the cheek to the shoulder
        if (o.fem && st !== 'short') P(c, `M${hx - 2.6} ${hy - 1} C${hx - 3.2} ${hy + 3.4} ${hx - 2.8} ${hy + 6.6} ${hx - 1.2} ${hy + 8.4} L${hx + .4} ${hy + 7.8} C${hx - .9} ${hy + 6} ${hx - 1.2} ${hy + 3} ${hx - .6} ${hy + .2} Z`, LG(c, hx - 3, 0, hx, 0, sh(hc, -.15), sh(hc, .2)));
      }
      if (o.beard) P(c, `M${hx - 1.4} ${hy + 1.2} C${hx - 1} ${hy + 6} ${hx + 2} ${hy + (o.beardLong ? 9 : 6.6)} ${hx + 3.4} ${hy + (o.beardLong ? 9.4 : 6.4)} C${hx + 4.6} ${hy + 4} ${hx + 4.4} ${hy + 2} ${hx + 4.2} ${hy + 1.4} L${hx + 2.6} ${hy + 2.6} L${hx + .6} ${hy + 1.6} Z`, LG(c, hx, 0, hx + 4, 0, sh(o.beard, -.2), o.beard));
      if (race.horns || o.horns) { const hcol = o.hornc || '#3a2a2a'; P(c, `M${hx - 1.6} ${hy - r + 1} C${hx - 3} ${hy - r - 1.4} ${hx - 4.6} ${hy - r - 2.6} ${hx - 6.4} ${hy - r - 2.2} C${hx - 4.6} ${hy - r - 1} ${hx - 3.4} ${hy - r + .6} ${hx - 2.6} ${hy - r + 2} Z`, hcol); P(c, `M${hx + 1.4} ${hy - r + .8} C${hx + 1.2} ${hy - r - 1.6} ${hx + .4} ${hy - r - 3.2} ${hx - 1} ${hy - r - 3.8} C${hx} ${hy - r - 2} ${hx + .2} ${hy - r} ${hx + .2} ${hy - r + 1.4} Z`, sh(hcol, .25)); }
    }
    headgear(c, hx, hy, r, hg, o, race, skin);
    if (o.hood && !race.animal) { const hc = o.hood; P(c, `M${hx - r - 1.6} ${hy + 4.4} C${hx - r - 2.6} ${hy - 3} ${hx - 2} ${hy - r - 2.6} ${hx + 1} ${hy - r - 1.8} C${hx + r + 1.6} ${hy - r - 1} ${hx + r + 2} ${hy} ${hx + r + 1.2} ${hy + 4} L${hx + r - .2} ${hy + 3.6} C${hx + r} ${hy - 1} ${hx + r - 1} ${hy - r + .6} ${hx + .6} ${hy - r + .6} C${hx - 2} ${hy - r + 1} ${hx - 1.6} ${hy + 1} ${hx - .8} ${hy + 4.4} Z`, LG(c, hx - r, 0, hx + r, 0, sh(hc, -.3), hc, sh(hc, .2)));
      if (o.face === false) { E(c, hx + 1.8, hy + .6, r * .62, r * .78, '#0c0812'); if (o.glowEyes) { E(c, hx + 1, hy, .6, .45, o.glowEyes); E(c, hx + 3, hy, .55, .45, o.glowEyes); glowAt(c, hx + 2, hy, o.glowEyes, 2.4, .7); } } }
  }

  function headgear(c, hx, hy, r, hg, o, race, skin) {
    const m = o.helm || o.metal || M.steel, g = o.crownc || M.gold;
    const HG = LG(c, hx - r, 0, hx + r, 0, sh(m, -.35), m, sh(m, .4));
    if (hg === 'helm' || hg === 'plume') { P(c, `M${hx - r - .6} ${hy + .2} C${hx - r - .6} ${hy - r - 2} ${hx + r + .6} ${hy - r - 2} ${hx + r + .6} ${hy + .2} L${hx + r + 1.6} ${hy + .6} L${hx - r - 1} ${hy + .8} Z`, HG); R(c, hx - .2, hy - r - .6, .7, r + .6, sh(m, .5)); if (o.nasal) R(c, hx + 2, hy - .6, .7, 3, sh(m, .2)); }
    if (hg === 'plume' || hg === 'greatplume') { const pc = o.plume || M.red; P(c, `M${hx} ${hy - r - .6} C${hx - 2} ${hy - r - 5} ${hx - 6} ${hy - r - 4} ${hx - 9} ${hy - r + 1} C${hx - 6} ${hy - r - 1} ${hx - 3} ${hy - r} ${hx + 1} ${hy - r + .6} Z`, LG(c, hx - 9, 0, hx, 0, sh(pc, -.3), pc, sh(pc, .3))); }
    if (hg === 'great' || hg === 'greatplume' || hg === 'barbute') { P(c, `M${hx - r - .4} ${hy + r * .9} L${hx - r - .6} ${hy - 1} C${hx - r - .4} ${hy - r - 1.6} ${hx + r + .4} ${hy - r - 1.6} ${hx + r + .6} ${hy - 1} L${hx + r + .6} ${hy + r * .9} Z`, HG);
      if (hg === 'barbute') P(c, `M${hx + .6} ${hy - 1.6} L${hx + r + .7} ${hy - 1.6} L${hx + r + .7} ${hy + 3.4} L${hx + 3} ${hy + 3.4} L${hx + 2} ${hy + .6} L${hx + .6} ${hy + .6} Z`, '#1a1420');
      else { R(c, hx + .4, hy - .9, r + .4, .9, '#140c14'); R(c, hx + 2.2, hy + .6, .6, 2.6, sh(m, -.45)); for (let i = 0; i < 3; i++) R(c, hx + 1 + i * 1.2, hy + 1.6, .5, .5, '#140c14'); }
      if (o.glowEyes) { E(c, hx + 2.6, hy - .5, 1.6, .5, o.glowEyes); glowAt(c, hx + 2.6, hy - .5, o.glowEyes, 2.6, .7); }
      if (o.helmCrown) P(c, `M${hx - r} ${hy - r + .8} L${hx - r} ${hy - r - 1.6} L${hx - r + 1.6} ${hy - r - .2} L${hx} ${hy - r - 2.4} L${hx + 1.6} ${hy - r - .2} L${hx + r} ${hy - r - 1.6} L${hx + r} ${hy - r + .8} Z`, g); }
    if (hg === 'crown' || hg === 'circlet') { if (hg === 'crown') P(c, `M${hx - r + .2} ${hy - r + 1.8} L${hx - r} ${hy - r - 1.8} L${hx - r + 2} ${hy - r} L${hx} ${hy - r - 2.8} L${hx + 2} ${hy - r - .2} L${hx + r} ${hy - r - 1.8} L${hx + r - .2} ${hy - r + 1.8} Z`, LG(c, hx - r, 0, hx + r, 0, sh(g, -.3), g, sh(g, .5))); else SK(c, `M${hx - r + .2} ${hy - r + 2} Q${hx} ${hy - r + .2} ${hx + r - .2} ${hy - r + 1.4}`, g, .6); E(c, hx + .4, hy - r + 1, .6, .6, o.gem || '#d0304a'); }
    if (hg === 'mitre') { P(c, `M${hx - r + .4} ${hy - r + 2} L${hx - 2} ${hy - r - 5} L${hx + .6} ${hy - r - 7} L${hx + 3} ${hy - r - 5} L${hx + r - .2} ${hy - r + 2} Z`, LG(c, hx - r, 0, hx + r, 0, sh(o.c2 || M.white, -.25), o.c2 || M.white)); R(c, hx - .1, hy - r - 6, .8, 7.6, g); R(c, hx - r + .4, hy - r + 1, 2 * r - .6, .9, g); }
    if (hg === 'wizard' || hg === 'witch') { const hc = o.hatc || o.c1 || '#4b286b', bent = hg === 'witch'; P(c, `M${hx - r - 3} ${hy - r + 2.6} C${hx - r} ${hy - r + 1} ${hx + r} ${hy - r + 1} ${hx + r + 3.6} ${hy - r + 2.6} C${hx + r} ${hy - r + 3.4} ${hx - r} ${hy - r + 3.4} ${hx - r - 3} ${hy - r + 2.6} Z`, sh(hc, -.2)); P(c, `M${hx - r + .4} ${hy - r + 2} C${hx - 2} ${hy - r - 4} ${hx - 1} ${hy - r - 8} ${bent ? `${hx - 5} ${hy - r - 10}` : `${hx - 2} ${hy - r - 11}`} C${hx + 1} ${hy - r - 7} ${hx + 3} ${hy - r - 3} ${hx + r - .2} ${hy - r + 2} Z`, LG(c, hx - r, 0, hx + r, 0, sh(hc, -.35), hc, sh(hc, .25))); R(c, hx - r + .4, hy - r + .6, 2 * r - .6, 1, o.hatband || o.c2 || M.gold); if (o.hatstar) star(c, hx + 1, hy - r - 3, 1.1, o.c2 || M.gold); }
    if (hg === 'cap') P(c, `M${hx - r - .2} ${hy - .4} C${hx - r} ${hy - r - 1.4} ${hx + r} ${hy - r - 1.4} ${hx + r + .2} ${hy - .6} L${hx + r + 2.4} ${hy - .4} Z`, LG(c, hx - r, 0, hx + r, 0, sh(o.capc || o.c1 || M.red, -.3), o.capc || o.c1 || M.red));
    if (hg === 'feathercap') { P(c, `M${hx - r - .2} ${hy - .4} C${hx - r} ${hy - r - 1.4} ${hx + r} ${hy - r - 1.4} ${hx + r + .2} ${hy - .6} L${hx + r + 2.4} ${hy - .4} Z`, LG(c, hx - r, 0, hx + r, 0, sh(o.capc || '#3a6a3a', -.3), o.capc || '#3a6a3a')); P(c, `M${hx - 1} ${hy - r} C${hx - 4} ${hy - r - 4} ${hx - 7} ${hy - r - 4} ${hx - 8} ${hy - r - 2} C${hx - 6} ${hy - r - 1.6} ${hx - 4} ${hy - r - .6} ${hx - 1} ${hy - r + 1} Z`, o.feather || M.red); }
    if (hg === 'tricorn' || hg === 'hat') P(c, `M${hx - r - 2.6} ${hy - r + 2.6} C${hx - r} ${hy - r + 1.6} ${hx - r + 1} ${hy - r - 2.6} ${hx} ${hy - r - 2.6} C${hx + r - 1} ${hy - r - 2.6} ${hx + r} ${hy - r + 1.6} ${hx + r + 3} ${hy - r + 2.6} Z`, LG(c, hx - r, 0, hx + r, 0, sh(o.hatc || '#4a3222', -.3), o.hatc || '#4a3222'));
    if (hg === 'bughelm') { const cc = o.c1 || '#2f6a50'; P(c, `M${hx - r - .4} ${hy + r * .8} L${hx - r - .6} ${hy - 1} C${hx - r - .4} ${hy - r - 2} ${hx + r + .4} ${hy - r - 2} ${hx + r + 1} ${hy - 1.4} L${hx + r + 2.6} ${hy + 1.6} L${hx + r + .4} ${hy + r * .8} Z`, LG(c, hx - r, 0, hx + r, 0, sh(cc, -.35), cc, sh(cc, .35))); E(c, hx + 2.6, hy - .4, 1.6, 1.3, o.eyec || '#c6ff5e'); E(c, hx + 2.2, hy - .8, .5, .4, '#ffffff'); SK(c, `M${hx} ${hy - r - .8} C${hx + 1} ${hy - r - 5} ${hx + 4} ${hy - r - 7} ${hx + 6} ${hy - r - 6}`, sh(cc, -.3), .5); }
    if (hg === 'antlers') { const ac = o.antc || '#e0cca0'; SK(c, `M${hx - 1} ${hy - r + .6} C${hx - 3} ${hy - r - 3} ${hx - 6} ${hy - r - 4} ${hx - 8} ${hy - r - 7} M${hx - 4.4} ${hy - r - 2.8} L${hx - 5} ${hy - r - 6.8} M${hx + 1} ${hy - r + .4} C${hx + 2} ${hy - r - 3} ${hx + 2} ${hy - r - 5} ${hx + 4.6} ${hy - r - 8} M${hx + 2} ${hy - r - 3.4} L${hx + 5} ${hy - r - 4.4}`, ac, .75); }
    if (hg === 'leafcrown') { for (let i = 0; i < 6; i++) { const a = Math.PI + i / 5 * Math.PI, x = hx + Math.cos(a) * (r + .4), y = hy - r * .4 + Math.sin(a) * (r * .8); E(c, x, y, 1.4, .8, i % 2 ? '#4fb38a' : '#8fd06a', a); } if (o.flowers) for (const [dx, dy] of [[-2, -r], [2.2, -r - .4]]) E(c, hx + dx, hy + dy, .7, .7, o.flowers); }
    if (hg === 'skullcap') { E(c, hx - .4, hy - r + .6, r * .9, r * .6, M.bone); E(c, hx + 1, hy - r + .6, .5, .5, '#140c10'); }
    if (hg === 'bandana') { P(c, `M${hx - r} ${hy - 1} C${hx - r} ${hy - r - 1} ${hx + r} ${hy - r - 1} ${hx + r} ${hy - 1.4} Z`, o.bandc || M.red); P(c, `M${hx - r} ${hy - 1.6} L${hx - r - 3} ${hy + .6} L${hx - r - 1.6} ${hy + 1.2} Z`, o.bandc || M.red); }
    if (hg === 'veil') P(c, `M${hx - r - .6} ${hy - r} C${hx} ${hy - r - 2} ${hx + r} ${hy - r - 1} ${hx + r + .4} ${hy - 1} L${hx + r} ${hy + 2} C${hx + 1} ${hy + 1} ${hx - r} ${hy + 4} ${hx - r - 2} ${hy + 9} Z`, LG(c, hx - r, 0, hx + r, 0, sh(o.veilc || '#3a2a4a', -.3), o.veilc || '#3a2a4a'));
  }

  function animalHead(c, hx, hy, r, k, fur, o, race) {
    const F = LG(c, hx - r, 0, hx + r + 2, 0, sh(fur, -.3), fur, sh(fur, .25)), eye = o.eye || '#140c14', pink = '#e8a0a0', lite = sh(fur, .5);
    const eyeAt = (x, y, s = 1) => { E(c, x, y, .85 * s, 1 * s, eye); };
    if (k === 'mouse' || k === 'rat' || k === 'shrew') {
      E(c, hx - 2.2, hy - r + .4, 2.8, 2.8, sh(fur, -.15)); E(c, hx - 2.2, hy - r + .4, 1.6, 1.6, pink);
      E(c, hx, hy, r * .95, r * .9, F);
      P(c, `M${hx + 1} ${hy - 1.8} C${hx + 4} ${hy - 1.6} ${hx + (k === 'shrew' ? 8.6 : 6.6)} ${hy + .4} ${hx + (k === 'shrew' ? 8.8 : 6.8)} ${hy + 1.4} C${hx + 5} ${hy + 2.8} ${hx + 2} ${hy + 3} ${hx + .6} ${hy + 2.4} Z`, F);
      E(c, hx + (k === 'shrew' ? 8.6 : 6.6), hy + 1.2, .8, .7, k === 'rat' ? '#c87880' : pink);
      E(c, hx + 1.6, hy - r + .8, 2.4, 2.4, sh(fur, .05)); E(c, hx + 1.6, hy - r + .9, 1.3, 1.3, pink);
      eyeAt(hx + 2.4, hy - .6); SK(c, `M${hx + 5.2} ${hy + 1.6} L${hx + 8} ${hy + 1} M${hx + 5.2} ${hy + 2} L${hx + 8} ${hy + 2.6}`, sh(fur, .5), .25);
    } else if (k === 'hare') {
      if (race.lop) { P(c, `M${hx - 1.6} ${hy - r + .4} C${hx - 5} ${hy - r} ${hx - 6.4} ${hy - 1} ${hx - 6} ${hy + 3} C${hx - 4.6} ${hy + 1} ${hx - 3} ${hy - 1} ${hx - .4} ${hy - r + 1.6} Z`, sh(fur, -.2)); }
      else { E(c, hx - 2.4, hy - r - 3.6, 1.5, 5, sh(fur, -.15), -.3); E(c, hx - 2.4, hy - r - 3.6, .7, 3.8, pink, -.3); }
      E(c, hx, hy, r * .9, r * .92, F);
      P(c, `M${hx + 1} ${hy - 1.4} C${hx + 3.6} ${hy - 1.6} ${hx + 5.6} ${hy + .4} ${hx + 5.6} ${hy + 1.6} C${hx + 4.6} ${hy + 3} ${hx + 2} ${hy + 3.2} ${hx + .6} ${hy + 2.6} Z`, F);
      E(c, hx + 5.4, hy + 1, .7, .6, pink); E(c, hx + 4, hy + 2.4, 1.4, .8, lite);
      if (!race.lop) { E(c, hx + .6, hy - r - 4.4, 1.6, 5.2, sh(fur, .05), .15); E(c, hx + .6, hy - r - 4.4, .8, 4, pink, .15); } else P(c, `M${hx + .4} ${hy - r + .2} C${hx - 1} ${hy - r - 2} ${hx - 3} ${hy - 1} ${hx - 2} ${hy + 3.6} C${hx - 1} ${hy + 1} ${hx} ${hy - 1} ${hx + 1.4} ${hy - r + 1.4} Z`, sh(fur, .05));
      eyeAt(hx + 2.2, hy - .8);
    } else if (k === 'fox') {
      P(c, `M${hx - 3.4} ${hy - r + 2} L${hx - 2.6} ${hy - r - 4.4} L${hx - .2} ${hy - r + 1} Z`, sh(fur, -.2));
      E(c, hx, hy, r * .92, r * .88, F);
      P(c, `M${hx + .6} ${hy - 1.8} C${hx + 3} ${hy - 1.6} ${hx + 6} ${hy + .2} ${hx + 8} ${hy + 1.4} C${hx + 6} ${hy + 2.8} ${hx + 3} ${hy + 3.2} ${hx} ${hy + 2.8} Z`, F);
      P(c, `M${hx - 1.4} ${hy + 1} C${hx + 1} ${hy + 1.4} ${hx + 4} ${hy + 1.6} ${hx + 7.6} ${hy + 1.8} C${hx + 5} ${hy + 3.2} ${hx + 1} ${hy + 4.2} ${hx - 1.6} ${hy + 3} Z`, '#f2ece0');
      E(c, hx + 8, hy + 1.3, .7, .6, '#1a1020');
      P(c, `M${hx + .4} ${hy - r + 1.6} L${hx + 2.2} ${hy - r - 4.4} L${hx + 3.6} ${hy - r + 1.8} Z`, fur); P(c, `M${hx + 1.2} ${hy - r + 1.2} L${hx + 2.2} ${hy - r - 2.6} L${hx + 2.8} ${hy - r + 1.2} Z`, '#3a2018');
      R(c, hx + 2.4, hy - .9, 1, .7, eye);
    } else if (k === 'badger') {
      E(c, hx - 1.6, hy - r + 1.2, 1.4, 1.2, '#2a2430');
      E(c, hx, hy, r * .98, r * .9, F);
      P(c, `M${hx + .6} ${hy - 2} C${hx + 3.6} ${hy - 1.6} ${hx + 6.2} ${hy + .4} ${hx + 6.8} ${hy + 1.4} C${hx + 5} ${hy + 3} ${hx + 2} ${hy + 3.2} ${hx} ${hy + 2.8} Z`, F);
      P(c, `M${hx - 2.6} ${hy - r + .2} C${hx} ${hy - r - .4} ${hx + 3} ${hy - 2} ${hx + 6.8} ${hy + .8} L${hx + 5.4} ${hy + 1.8} C${hx + 3} ${hy} ${hx} ${hy - 1} ${hx - 2.6} ${hy - 1.8} Z`, '#f2ece0');
      P(c, `M${hx - 1.6} ${hy - 1.4} C${hx + 1} ${hy - .6} ${hx + 3} ${hy + .2} ${hx + 4.4} ${hy + 1.6} L${hx + 3.6} ${hy + 2.8} C${hx + 2} ${hy + 1.4} ${hx} ${hy + 1.2} ${hx - 1.8} ${hy + 1.4} Z`, '#2a2430');
      E(c, hx + 6.8, hy + 1.2, .8, .7, '#1a1020'); eyeAt(hx + 2.2, hy - .2, .9); E(c, hx - 2, hy + 3, 2.4, 1.4, '#f2ece0');
    } else if (k === 'hedgehog') {
      for (let i = 0; i < 9; i++) { const a = -2.6 + i * .28, x = hx - .6 + Math.cos(a) * (r + .2), y = hy - .4 + Math.sin(a) * (r + .2); P(c, `M${x - Math.sin(a) * 1.2} ${y + Math.cos(a) * 1.2} L${x + Math.cos(a) * 3.6} ${y + Math.sin(a) * 3.6} L${x + Math.sin(a) * 1.2} ${y - Math.cos(a) * 1.2} Z`, i % 2 ? race.spines : sh(race.spines, .25)); }
      E(c, hx, hy + .4, r * .85, r * .82, LG(c, hx - r, 0, hx + r, 0, sh('#e8cca0', -.3), '#e8cca0'));
      P(c, `M${hx + 1} ${hy - .8} C${hx + 3.6} ${hy - .4} ${hx + 6} ${hy + 1.2} ${hx + 6.6} ${hy + 2} C${hx + 4.6} ${hy + 3.2} ${hx + 2} ${hy + 3.4} ${hx + .6} ${hy + 3} Z`, '#e8cca0'); E(c, hx + 6.6, hy + 1.8, .8, .7, '#1a1020'); eyeAt(hx + 2.4, hy - .2, .9);
    } else if (k === 'otter') {
      E(c, hx, hy, r * .95, r * .85, F); E(c, hx - 2.4, hy - r + 1.4, 1, .9, sh(fur, -.3));
      E(c, hx + 3.2, hy + 1.2, 3, 2.2, F); E(c, hx + 3, hy + 2.4, 2.6, 1.3, '#e8d0b0'); E(c, hx + 5.6, hy + .6, .8, .6, '#1a1020'); eyeAt(hx + 2.2, hy - 1.2, .85);
      SK(c, `M${hx + 4.6} ${hy + 1.6} L${hx + 7.6} ${hy + 1} M${hx + 4.6} ${hy + 2} L${hx + 7.6} ${hy + 2.6}`, '#f2ece0', .25);
    } else if (k === 'mole') {
      E(c, hx, hy, r * .95, r * .88, F); P(c, `M${hx + 1} ${hy - 1} C${hx + 4} ${hy - .4} ${hx + 6} ${hy + 1} ${hx + 6.4} ${hy + 2} C${hx + 4} ${hy + 3} ${hx + 2} ${hy + 3} ${hx + .4} ${hy + 2.6} Z`, F);
      E(c, hx + 6.6, hy + 1.8, 1.2, 1.1, '#e88a9a'); R(c, hx + 2.4, hy - .4, .7, .4, '#1a1020');
    } else if (k === 'bear') {
      E(c, hx - 2.4, hy - r + .8, 1.8, 1.8, sh(fur, -.2)); E(c, hx, hy, r * 1.05, r * .98, F); E(c, hx + 2.2, hy - r + .6, 1.8, 1.8, fur); E(c, hx + 2.2, hy - r + .7, .9, .9, sh(fur, -.4));
      E(c, hx + 3.4, hy + 1.6, 3, 2.2, sh(fur, .35)); E(c, hx + 5.8, hy + .8, 1, .8, '#1a1020'); eyeAt(hx + 1.8, hy - 1, .85);
    } else if (k === 'stag') {
      const ac = o.antc || '#e0cca0'; SK(c, `M${hx - 1} ${hy - r + 1} C${hx - 3} ${hy - r - 3} ${hx - 6} ${hy - r - 4} ${hx - 8} ${hy - r - 8} M${hx - 4.4} ${hy - r - 2.6} L${hx - 4.6} ${hy - r - 7} M${hx - 6.6} ${hy - r - 5} L${hx - 9.4} ${hy - r - 5} M${hx + 1} ${hy - r + .6} C${hx + 2} ${hy - r - 3} ${hx + 2} ${hy - r - 6} ${hx + 4.6} ${hy - r - 9} M${hx + 2} ${hy - r - 3.6} L${hx + 5} ${hy - r - 4.6} M${hx + 2.6} ${hy - r - 6.4} L${hx + .4} ${hy - r - 8.4}`, ac, .8);
      P(c, `M${hx - 2} ${hy - 1} L${hx - 6} ${hy - 3.4} L${hx - 2.4} ${hy + 1} Z`, sh(fur, -.1));
      E(c, hx, hy, r * .85, r * .9, F); P(c, `M${hx + .6} ${hy - 2} C${hx + 3.6} ${hy - 1} ${hx + 6} ${hy + 2} ${hx + 6.4} ${hy + 3.4} C${hx + 4.4} ${hy + 4.6} ${hx + 1.6} ${hy + 4} ${hx} ${hy + 3} Z`, F);
      E(c, hx + 6, hy + 3, .9, .8, '#1a1020'); E(c, hx + 3, hy + 3.6, 1.8, 1, lite); eyeAt(hx + 2, hy - .6, .9);
      P(c, `M${hx + 1.6} ${hy - 2.4} L${hx + 5.2} ${hy - 4.2} L${hx + 2.6} ${hy - .6} Z`, sh(fur, .15));
    } else if (k === 'owl') {
      P(c, `M${hx - 3} ${hy - r + 1} L${hx - 3.4} ${hy - r - 3} L${hx - 1} ${hy - r + .4} Z M${hx + 3} ${hy - r + 1} L${hx + 3.8} ${hy - r - 3} L${hx + 1.4} ${hy - r + .4} Z`, sh(fur, -.2));
      E(c, hx, hy, r * 1.05, r, F); E(c, hx - .6, hy + .4, 2.3, 2.4, '#f2e6cc'); E(c, hx + 3, hy + .4, 2.3, 2.4, '#f2e6cc');
      E(c, hx - .6, hy + .4, 1.3, 1.3, o.eyec || '#f2a83a'); E(c, hx + 3, hy + .4, 1.3, 1.3, o.eyec || '#f2a83a'); E(c, hx - .4, hy + .4, .6, .6, '#140c14'); E(c, hx + 3.2, hy + .4, .6, .6, '#140c14');
      P(c, `M${hx + 1} ${hy + 1.6} L${hx + 2.2} ${hy + 1.6} L${hx + 1.6} ${hy + 3.6} Z`, '#e0a030');
    } else if (k === 'boar') {
      P(c, `M${hx - 3} ${hy - r} L${hx - 2.6} ${hy - r - 3.6} L${hx - .6} ${hy - r + .6} Z`, sh(fur, -.2));
      for (let i = 0; i < 5; i++) P(c, `M${hx - 5 + i * 1.2} ${hy - r + 1} L${hx - 6 + i * 1.4} ${hy - r - 2.6} L${hx - 3.6 + i * 1.2} ${hy - r + 1.4} Z`, '#2a1a12');
      E(c, hx, hy, r, r * .9, F); P(c, `M${hx + .6} ${hy - 2} C${hx + 4} ${hy - 1.6} ${hx + 7} ${hy} ${hx + 7.6} ${hy + 1} L${hx + 7.6} ${hy + 3.4} C${hx + 5} ${hy + 3.6} ${hx + 2} ${hy + 3.6} ${hx} ${hy + 3} Z`, F);
      E(c, hx + 7.6, hy + 2.2, .9, 1.4, sh(fur, .4)); E(c, hx + 7.8, hy + 1.8, .3, .4, '#1a1020'); E(c, hx + 7.8, hy + 2.8, .3, .4, '#1a1020');
      P(c, `M${hx + 4} ${hy + 3} Q${hx + 6.4} ${hy + 3.6} ${hx + 6.6} ${hy} L${hx + 5.8} ${hy + .6} Q${hx + 5.6} ${hy + 2.4} ${hx + 4.2} ${hy + 2.2} Z`, '#f2ead2');
      eyeAt(hx + 2.6, hy - 1, .8); P(c, `M${hx + 1} ${hy - r + .6} L${hx + 1.6} ${hy - r - 3.4} L${hx + 3.2} ${hy - r + 1} Z`, fur);
    } else if (k === 'bug') {
      const cc = fur; SK(c, `M${hx - .4} ${hy - r + .4} C${hx + .6} ${hy - r - 4} ${hx + 4} ${hy - r - 6.6} ${hx + 6.4} ${hy - r - 5.4} M${hx - 1.4} ${hy - r + .6} C${hx - 1.4} ${hy - r - 4} ${hx + 1} ${hy - r - 7.4} ${hx + 3} ${hy - r - 7.6}`, sh(cc, -.35), .5);
      E(c, hx, hy, r * .95, r * .92, LG(c, hx - r, 0, hx + r, 0, sh(cc, -.35), cc, sh(cc, .35)));
      E(c, hx + 2.4, hy - .8, 1.9, 2.3, o.eyec || '#c6ff5e'); E(c, hx + 2, hy - 1.6, .6, .6, '#ffffff'); E(c, hx - .9, hy - .8, 1.1, 1.7, sh(o.eyec || '#c6ff5e', -.35));
      P(c, `M${hx + 1.4} ${hy + 2.4} C${hx + 3} ${hy + 4.6} ${hx + 5.4} ${hy + 4.4} ${hx + 6} ${hy + 3} C${hx + 4.6} ${hy + 3.4} ${hx + 3.4} ${hy + 2.8} ${hx + 2.8} ${hy + 1.6} Z`, sh(cc, -.2));
      P(c, `M${hx + .4} ${hy + 2.6} C${hx + 1.4} ${hy + 5} ${hx + 3.6} ${hy + 5.4} ${hx + 4.6} ${hy + 4.4} C${hx + 3} ${hy + 4.2} ${hx + 2} ${hy + 3.4} ${hx + 1.6} ${hy + 2.2} Z`, sh(cc, -.4));
    } else if (k === 'lizard') {
      E(c, hx, hy, r * .9, r * .85, F); P(c, `M${hx} ${hy - 2} C${hx + 4} ${hy - 2} ${hx + 7} ${hy} ${hx + 7.6} ${hy + 1} C${hx + 6} ${hy + 2.6} ${hx + 2} ${hy + 3} ${hx} ${hy + 2.6} Z`, F);
      P(c, `M${hx - 3} ${hy - 2} L${hx - 6} ${hy - 5} L${hx - 1} ${hy - 3.6} Z M${hx - 1} ${hy - r + .6} L${hx - 2} ${hy - r - 3.6} L${hx + 1} ${hy - r + .4} Z`, o.hornc || '#3a2a2a');
      E(c, hx + 2.2, hy - 1, .9, .8, o.eyec || '#ffd04a'); R(c, hx + 2.1, hy - 1.6, .3, 1.2, '#140c14');
    }
  }

  // ---------------- four-legged beasts ----------------
  // kinds: boar, elk, stag, wolf, hound, horse, bear, rat, lion, toad, goat
  function beast(o) { o = { x: 50, y: 56, s: 1.2, ...o }; return withSh(c => at(c, o.x, o.y, o.s || 1, o.flip, c => beastBody(c, o)), o, o.kind === 'rat' ? 6 : o.kind === 'toad' ? 9 : 11); }
  function beastBody(c, o) {
    const k = o.kind || 'wolf', col = o.c || ({ boar: '#7a5232', elk: '#8a6a4a', stag: '#a8784a', wolf: '#6a6a78', hound: '#5a3a32', horse: '#e8e0d0', bear: '#6a4228', rat: '#7a6a6a', lion: '#c8943a', toad: '#6a8a3a', goat: '#d8d0c0' })[k];
    const L = { boar: 6, elk: 11, stag: 11, wolf: 8, hound: 8, horse: 12, bear: 7, rat: 3, lion: 8, goat: 9 }[k] || 8, BL = { boar: 15, elk: 15, stag: 14, wolf: 14, hound: 13, horse: 17, bear: 17, rat: 10, lion: 15, goat: 12 }[k] || 14, BH = { boar: 8.4, elk: 7, stag: 6.6, wolf: 6, hound: 5.6, horse: 7.4, bear: 9.6, rat: 4.4, lion: 7, goat: 6 }[k] || 6;
    const run = o.pose === 'run' || o.pose === 'leap', leap = o.pose === 'leap', rear = o.pose === 'rear';
    const by = -L - BH / 2 + (leap ? -4 : 0), bx = 0, ex = BL / 2;
    const G = LG(c, 0, by - BH / 2, 0, by + BH / 2, sh(col, .25), col, sh(col, -.4));
    const legc = sh(col, -.3), hoof = o.hoof || (['elk', 'stag', 'horse', 'goat', 'boar'].includes(k) ? '#2a1a12' : sh(col, -.5));
    const lw = { boar: 2.2, bear: 3.4, horse: 2, elk: 1.8, stag: 1.6, wolf: 1.8, hound: 1.7, rat: 1.1, lion: 2.2, goat: 1.6 }[k] || 2;
    if (k === 'toad') return toad(c, o, col);
    // tail
    const tx = bx - ex + 1, ty = by - BH * .2;
    if (k === 'wolf' || k === 'hound' || k === 'lion') P(c, `M${tx} ${ty} C${tx - 4} ${ty - 1} ${tx - 7} ${ty + (run ? -3 : 3)} ${tx - 8} ${ty + (run ? -5 : 6)} C${tx - 5} ${ty + (run ? -2 : 4)} ${tx - 3} ${ty + 1.6} ${tx + 1} ${ty + 2} Z`, k === 'lion' ? sh(col, -.1) : sh(col, -.15));
    if (k === 'lion') E(c, tx - 8, ty + (run ? -5 : 6), 1.2, 1.2, '#6a3a1a');
    if (k === 'horse') P(c, `M${tx} ${ty - 1} C${tx - 4} ${ty} ${tx - 6} ${ty + 6} ${tx - 5} ${ty + 11} C${tx - 3} ${ty + 7} ${tx - 1} ${ty + 4} ${tx + 1} ${ty + 2} Z`, o.mane || sh(col, -.4));
    if (k === 'rat') SK(c, `M${tx} ${ty + 1} C${tx - 6} ${ty + 3} ${tx - 9} ${ty - 3} ${tx - 13} ${ty - 1}`, '#c88890', .8);
    if (k === 'boar' || k === 'elk' || k === 'stag' || k === 'goat') P(c, `M${tx} ${ty} Q${tx - 3} ${ty - 1} ${tx - 2.6} ${ty + 3} Q${tx - 1} ${ty + 1} ${tx + 1} ${ty + 1.4} Z`, sh(col, -.3));
    // legs (back pair darker)
    const legs = rear ? [[-ex + 3, -ex + 1, 0, 0], [-ex + 5, -ex + 4, 0, 0], [ex - 3, ex + 2, -L * .8, -L * 1.2], [ex - 1, ex + 4, -L * .5, -L * .9]] :
      run ? [[-ex + 3, -ex - 3, 0, -2], [-ex + 5, -ex - 1, 0, -1], [ex - 3, ex + 4, -1, -3], [ex - 1, ex + 6, 0, -1]] :
        [[-ex + 2.6, -ex + 2, 0, 0], [-ex + 4.6, -ex + 5, 0, 0], [ex - 3.6, ex - 3.4, 0, 0], [ex - 1.6, ex - 1, 0, 0]];
    legs.forEach(([x0, x1, y0, yo], i) => { const back = i % 2 === 0, x2 = x1, y2 = (leap ? -3 : 0) + yo, mid = [(x0 + x2) / 2 + (i < 2 ? -1 : 1) * (run ? 1.5 : .4), by + BH / 2 - 1 + (y2 - (by + BH / 2)) * .55];
      if (back) { line(c, [[x0, by + 1], mid, [x2, y2]], sh(legc, -.15), lw); E(c, x2 + .4, y2 - .4, lw * .6, .7, hoof); } });
    // body
    if (k === 'boar') { E(c, bx, by, ex + .6, BH / 2 + .4, G, -.05); P(c, `M${-ex + 2} ${by - BH / 2 + 1} L${-ex + 3} ${by - BH / 2 - 3} L${-ex + 5} ${by - BH / 2 - .4} L${-ex + 7} ${by - BH / 2 - 4} L${-ex + 9} ${by - BH / 2 - .6} L${-ex + 11} ${by - BH / 2 - 4.4} L${-ex + 13} ${by - BH / 2 - .4} L${ex} ${by - BH / 2 - 2.6} L${ex + 1} ${by - BH / 2 + 1.6} Z`, o.mane || '#2a1a12'); }
    else if (k === 'bear') { E(c, bx, by, ex + .6, BH / 2, G); E(c, bx + ex - 3, by - BH / 2 + 1, 5, 3.6, G); }
    else if (k === 'horse') { E(c, bx, by, ex, BH / 2, G); }
    else E(c, bx, by, ex, BH / 2, G);
    if (o.saddle) { P(c, `M${-3} ${by - BH / 2 + .4} Q${1} ${by - BH / 2 - 1.6} ${5} ${by - BH / 2 + .6} L${4.6} ${by - BH / 2 + 3.6} Q${1} ${by - BH / 2 + 2.6} ${-2.6} ${by - BH / 2 + 3.6} Z`, o.saddle); SK(c, `M${-2.6} ${by - BH / 2 + 3.4} Q${1} ${by - BH / 2 + 2.4} ${4.6} ${by - BH / 2 + 3.4}`, o.saddle2 || M.gold, .5); }
    if (o.barding) { P(c, `M${-ex + 1} ${by - 1} Q${0} ${by - BH / 2 - 1.6} ${ex} ${by - 2} L${ex + 1} ${by + BH / 2 + 1.6} L${ex - 2} ${by + BH / 2 + .4} L${ex - 4} ${by + BH / 2 + 2} L${-ex + 4} ${by + BH / 2 + 2} L${-ex + 2} ${by + BH / 2 + .4} L${-ex} ${by + BH / 2 + 1.6} Z`, LG(c, 0, by - BH / 2, 0, by + BH / 2, sh(o.barding, .2), o.barding, sh(o.barding, -.3))); for (let x = -ex + 3; x < ex; x += 3.4) R(c, x, by + BH / 2 - .6, 1.4, 1.4, o.barding2 || M.gold); if (o.emb) emblem(c, o.emb, -1, by + 1, 1.1, o.barding2 || M.gold); }
    legs.forEach(([x0, x1, y0, yo], i) => { const back = i % 2 === 0, x2 = x1, y2 = (leap ? -3 : 0) + yo, mid = [(x0 + x2) / 2 + (i < 2 ? -1 : 1) * (run ? 1.5 : .4), by + BH / 2 - 1 + (y2 - (by + BH / 2)) * .55];
      if (!back) { line(c, [[x0, by + 1], mid, [x2, y2]], legc, lw); E(c, x2 + .4, y2 - .4, lw * .6, .7, hoof); } });
    // neck + head
    const nx = ex - 1, ny = by - BH * .2;
    if (k === 'boar') { P(c, `M${nx - 3} ${by - BH / 2 + 1} C${nx + 3} ${by - BH / 2} ${nx + 6} ${by - 1} ${nx + 8} ${by + 1.6} C${nx + 9} ${by + 3} ${nx + 7.6} ${by + 4.2} ${nx + 6} ${by + 4} L${nx} ${by + 4.4} Z`, LG(c, nx, 0, nx + 9, 0, col, sh(col, .25))); E(c, nx + 8.4, by + 2.4, 1.2, 1.7, sh(col, .45)); E(c, nx + 8.8, by + 2, .3, .4, '#1a1020'); E(c, nx + 8.8, by + 3, .3, .4, '#1a1020'); P(c, `M${nx + 5} ${by + 3.6} Q${nx + 8} ${by + 4.2} ${nx + 8.4} ${by + .6} L${nx + 7.4} ${by + 1.2} Q${nx + 7} ${by + 3} ${nx + 5.2} ${by + 2.8} Z`, '#f2ead2'); E(c, nx + 4.2, by - .6, .8, .8, o.eye || '#1a1020'); if (o.eyeGlow) glowAt(c, nx + 4.2, by - .6, o.eyeGlow, 2, .8); P(c, `M${nx + 1.6} ${by - BH / 2 + 1} L${nx + 2.6} ${by - BH / 2 - 3} L${nx + 4} ${by - BH / 2 + .6} Z`, sh(col, -.2)); }
    else if (k === 'horse') {
      P(c, `M${nx - 4} ${by - 1} L${nx - 1.6} ${by - BH / 2 - .6} C${nx} ${by - 9} ${nx + 2} ${by - 12} ${nx + 3.4} ${by - 13.6} L${nx + 6.6} ${by - 12.2} C${nx + 5} ${by - 9} ${nx + 4} ${by - 6} ${nx + 3.4} ${by - 2} L${nx + 1.6} ${by + 2.4} Z`, LG(c, nx - 4, 0, nx + 7, 0, sh(col, -.25), col, sh(col, .2)));
      P(c, `M${nx + 2.4} ${by - 14.6} C${nx + 5} ${by - 16} ${nx + 7} ${by - 14.6} ${nx + 10.6} ${by - 10} C${nx + 11.4} ${by - 8.8} ${nx + 10.6} ${by - 7.6} ${nx + 9.4} ${by - 7.8} L${nx + 5.6} ${by - 10.4} L${nx + 3.4} ${by - 11} Z`, LG(c, nx + 2, 0, nx + 11, 0, col, sh(col, .25)));
      E(c, nx + 9.8, by - 8.8, .4, .35, '#1a1020');
      P(c, `M${nx - 2.6} ${by - BH / 2 - 1} C${nx - 1} ${by - 9} ${nx + 1} ${by - 12.6} ${nx + 3} ${by - 15} L${nx + 3.8} ${by - 13.4} C${nx + 2.4} ${by - 11} ${nx + .6} ${by - 8} ${nx - .4} ${by - 3.4} Z`, o.mane || sh(col, -.45));
      P(c, `M${nx + 3.6} ${by - 14.4} L${nx + 3.4} ${by - 17.4} L${nx + 5.2} ${by - 14.8} Z`, sh(col, -.1));
      E(c, nx + 5.6, by - 12.6, .6, .6, o.eye || '#1a1020'); if (o.eyeGlow) glowAt(c, nx + 5.6, by - 12.6, o.eyeGlow, 2.2, .8);
      if (o.bridle) SK(c, `M${nx + 4.6} ${by - 13.4} L${nx + 8.6} ${by - 8.4} M${nx + 8} ${by - 9} L${nx + 1} ${by - 6}`, o.bridle, .45); }
    else if (k === 'elk' || k === 'stag' || k === 'goat') { P(c, `M${nx - 3} ${by - 2} C${nx - 1} ${by - 7} ${nx + 1} ${by - 10} ${nx + 3} ${by - 11} L${nx + 8} ${by - 8} C${nx + 9} ${by - 7} ${nx + 8.6} ${by - 6} ${nx + 7.4} ${by - 6} L${nx + 4} ${by - 6.6} C${nx + 3} ${by - 4} ${nx + 2} ${by - 1} ${nx + 1} ${by + 2} Z`, LG(c, nx - 3, 0, nx + 9, 0, sh(col, -.2), col, sh(col, .3)));
      if (k === 'elk') P(c, `M${nx} ${by - 5} C${nx + 1} ${by - 3} ${nx + 2} ${by} ${nx + 2.4} ${by + 2} L${nx + .6} ${by + 1} Z`, sh(col, -.35));
      E(c, nx + 3.4, by - 9.6, .6, .6, o.eye || '#1a1020'); if (o.eyeGlow) glowAt(c, nx + 3.4, by - 9.6, o.eyeGlow, 2.2, .8); E(c, nx + 8, by - 6.8, .6, .5, '#1a1020'); P(c, `M${nx + 1.6} ${by - 10.4} L${nx - 1.6} ${by - 12} L${nx + 1} ${by - 9.4} Z`, sh(col, -.1));
      const ac = o.antc || '#e8d8b0', x0 = nx + 2, y0 = by - 11;
      if (k === 'goat') SK(c, `M${x0} ${y0} C${x0 - 2} ${y0 - 3} ${x0 - 5} ${y0 - 2} ${x0 - 5} ${y0 + 1}`, ac, 1);
      else SK(c, k === 'elk' ? `M${x0} ${y0} C${x0 - 1} ${y0 - 4} ${x0 - 4} ${y0 - 6} ${x0 - 8} ${y0 - 7} M${x0 - 2} ${y0 - 4} L${x0} ${y0 - 8} M${x0 - 4.6} ${y0 - 5.6} L${x0 - 4} ${y0 - 9.6} M${x0 - 6.6} ${y0 - 6.6} L${x0 - 7.4} ${y0 - 10} M${x0 + 1} ${y0} C${x0 + 2} ${y0 - 3} ${x0 + 4} ${y0 - 5} ${x0 + 6} ${y0 - 7} M${x0 + 3} ${y0 - 3.6} L${x0 + 6} ${y0 - 3.6}`
        : `M${x0} ${y0} C${x0 - 1} ${y0 - 4} ${x0 - 3} ${y0 - 7} ${x0 - 6} ${y0 - 9} M${x0 - 1.4} ${y0 - 4} L${x0 + 1} ${y0 - 7.4} M${x0 - 3.6} ${y0 - 6.8} L${x0 - 2.2} ${y0 - 10} M${x0 + 1} ${y0} C${x0 + 2} ${y0 - 4} ${x0 + 3} ${y0 - 6} ${x0 + 5} ${y0 - 8} M${x0 + 2.4} ${y0 - 4.4} L${x0 + 5} ${y0 - 4}`, ac, k === 'elk' ? 1 : .8);
      if (o.antGlow) glowAt(c, x0 - 1, y0 - 6, o.antGlow, 6, .5); }
    else if (k === 'bear') { E(c, nx + 3.4, by - 2.4, 4.4, 3.8, LG(c, nx, 0, nx + 8, 0, col, sh(col, .2))); P(c, `M${nx + 5} ${by - 3} C${nx + 8} ${by - 3} ${nx + 10} ${by - 1.6} ${nx + 10} ${by} C${nx + 8} ${by + 1} ${nx + 6} ${by + 1} ${nx + 5} ${by + .6} Z`, sh(col, .35)); E(c, nx + 10, by - .8, .9, .8, '#1a1020'); E(c, nx + 1.4, by - 5.8, 1.6, 1.6, sh(col, -.1)); E(c, nx + 5.6, by - 3.6, .6, .6, o.eye || '#1a1020'); if (o.eyeGlow) glowAt(c, nx + 5.6, by - 3.6, o.eyeGlow, 2, .8); }
    else if (k === 'rat') { P(c, `M${nx - 2} ${by - 2} C${nx + 2} ${by - 3} ${nx + 5} ${by - 1} ${nx + 7} ${by + 1} C${nx + 5} ${by + 2} ${nx + 2} ${by + 2} ${nx - 1} ${by + 1.4} Z`, LG(c, nx, 0, nx + 7, 0, col, sh(col, .25))); E(c, nx + 7, by + .8, .6, .5, '#c87880'); E(c, nx + .4, by - 2.8, 1.5, 1.5, '#c88890'); E(c, nx + 3, by - 1, .5, .5, o.eye || '#ff4040'); if (o.eyeGlow) glowAt(c, nx + 3, by - 1, o.eyeGlow, 1.6, .8); }
    else { // wolf, hound, lion
      const mane = k === 'lion'; if (mane) E(c, nx + 2, by - 3, 5.6, 5.4, o.mane || '#7a3a1a');
      P(c, `M${nx - 3} ${by - 1} C${nx - 1} ${by - 5} ${nx + 1} ${by - 6} ${nx + 3} ${by - 6.4} L${nx + 9} ${by - 3.6} C${nx + 9.6} ${by - 2.6} ${nx + 9} ${by - 1.8} ${nx + 8} ${by - 1.8} L${nx + 4} ${by - 1.4} C${nx + 3} ${by} ${nx + 2} ${by + 2} ${nx + 1} ${by + 3} Z`, LG(c, nx - 3, 0, nx + 9, 0, sh(col, -.15), col, sh(col, .3)));
      if (!mane) P(c, `M${nx + 1} ${by - 5.6} L${nx + 1.4} ${by - 9.4} L${nx + 3.4} ${by - 6} Z M${nx - .6} ${by - 5} L${nx - 1} ${by - 8.4} L${nx + 1.4} ${by - 5.6} Z`, sh(col, -.2));
      E(c, nx + 9, by - 3, .6, .5, '#1a1020'); E(c, nx + 4, by - 4.4, .6, .5, o.eye || '#f2d04e'); if (o.eyeGlow) glowAt(c, nx + 4, by - 4.4, o.eyeGlow, 2, .8);
      if (o.snarl) { P(c, `M${nx + 4} ${by - 1.6} L${nx + 8.4} ${by - 2} L${nx + 7.6} ${by - .4} L${nx + 4.6} ${by - .4} Z`, '#5a1a1a'); for (let i = 0; i < 3; i++) R(c, nx + 5 + i * 1.1, by - 1.8, .4, .7, '#f2ece0'); } }
    if (o.rider) { const rd = o.rider; at(c, rd.dx || 0, by - BH / 2 + 13.6 + (rd.dy || 0), rd.s || .95, false, c => humBody(c, { ...rd, pose: rd.pose || 'ride' })); }
    if (o.wings) { const wc = o.wings; P(c, `M${-2} ${by - BH / 2 + 1} L${-5} ${by - BH / 2 - 10} L${-16} ${by - BH / 2 - 12} C${-14} ${by - BH / 2 - 7} ${-14} ${by - BH / 2 - 4} ${-12} ${by - BH / 2 - 1} C${-9} ${by - BH / 2 - 3} ${-7} ${by - BH / 2 - 2} ${-5} ${by - BH / 2 + 1} Z`, LG(c, -16, 0, 0, 0, sh(wc, -.1), wc, sh(wc, -.35))); line(c, [[-2, by - BH / 2 + 1], [-5, by - BH / 2 - 10], [-16, by - BH / 2 - 12]], sh(wc, -.45), .7); }
    if (o.scorpion) { const sc = o.scorpion; line(c, [[tx, ty], [tx - 4, ty - 4], [tx - 5, ty - 10], [tx - 2, ty - 14], [tx + 2, ty - 14]], sc, 1.6); P(c, `M${tx + 1} ${ty - 15.4} L${tx + 5} ${ty - 13.6} L${tx + 1.4} ${ty - 12.4} Z`, '#f2e6cc'); }
  }
  function toad(c, o, col) {
    const G = LG(c, 0, -12, 0, 0, sh(col, .3), col, sh(col, -.35));
    line(c, [[-6, -4], [-10, -2], [-8, 0]], sh(col, -.25), 3); E(c, -9, -.4, 2.4, .8, sh(col, -.3));
    E(c, 0, -6.4, 9, 6.4, G); E(c, 2, -3.6, 6, 3, sh(col, .45));
    for (const [x, y, r] of [[-5, -9, 1.2], [-2, -11, .9], [-6, -5.6, .8], [1, -10, .7]]) E(c, x, y, r, r, sh(col, -.25));
    E(c, 4, -11, 2.6, 2.6, col); E(c, 4.4, -11.4, 1.5, 1.5, o.eyec || '#f2d04e'); R(c, 3.8, -11.6, 1.4, .5, '#140c14');
    SK(c, 'M2 -6 Q6 -5 9 -7.4', sh(col, -.5), .6); line(c, [[5, -3], [7, -1], [8.6, 0]], col, 2.4); E(c, 9.2, -.3, 1.6, .6, sh(col, -.1));
  }

  // ---------------- dragons ----------------
  // pose: perch | fly | roar ; size scales the whole beast; c main, belly, wing
  function dragon(o) { o = { x: 52, y: 55, s: 1.1, ...o }; return withSh(c => at(c, o.x, o.y, o.s || 1, o.flip, c => dragonBody(c, o)), o, o.pose === 'fly' ? 0 : o.baby ? 7 : 13); }
  function hatchling(c, o) {
    const col = o.c || '#c86a3a', belly = o.belly || '#f2c890', horn = o.horn || '#f2e6cc', G = LG(c, 0, -14, 0, 0, sh(col, .3), col, sh(col, -.35));
    P(c, 'M-4 -3 C-9 -2 -12 -5 -11 -9 C-10 -6 -8 -5 -4 -6 Z', sh(col, -.2)); P(c, 'M-11 -9 L-12.6 -11 L-10 -10 Z', horn);
    P(c, 'M-3 -9 C-6 -15 -10 -16 -12 -13 C-10 -13 -9 -11 -9 -9 C-7 -10 -6 -9 -5 -7 Z', LG(c, -12, 0, -3, 0, sh(o.wing || col, -.1), sh(o.wing || col, -.35)));
    E(c, -1, -6, 6, 5.4, G); E(c, .6, -4.6, 3.6, 3.6, belly); for (let i = 0; i < 3; i++) R(c, -1.4 + i * .1, -6.4 + i * 1.6, 3.6, .3, sh(belly, -.25));
    line(c, [[-3, -3], [-3.6, 0]], sh(col, -.35), 2.2); E(c, -2.8, -.4, 1.6, .8, sh(col, -.5)); line(c, [[2.6, -3], [3, 0]], sh(col, -.15), 2.2); E(c, 3.6, -.4, 1.6, .8, sh(col, -.4));
    line(c, [[3, -7], [5, -5.6]], col, 1.6);
    P(c, 'M-.6 -9 C-1 -13 2 -16 5 -16 C8 -16 11 -14 11.4 -11.6 C11.6 -10 10.4 -9.2 9 -9.4 L6 -9 C4 -7.6 1 -7.6 -.6 -9 Z', LG(c, -1, 0, 11, 0, sh(col, -.15), col, sh(col, .3)));
    P(c, 'M2 -15.6 C1 -18 -1 -19 -3 -18.6 C-1 -17.6 0 -16 .6 -14.6 Z', horn); P(c, 'M5 -16 C5 -18.6 4 -20 2.4 -20.6 C3.4 -19 3.6 -17.6 3.4 -15.6 Z', sh(horn, -.1));
    E(c, 5.4, -12.6, 1.5, 1.6, '#f2ece0'); E(c, 5.9, -12.4, .9, 1.1, o.eyec || '#3a2010'); R(c, 5.2, -13.4, .5, .5, '#ffffff');
    E(c, 10.4, -11.6, .4, .3, '#3a1a10'); SK(c, 'M6.4 -9.6 Q8 -9 9.6 -9.8', sh(col, -.45), .35);
    if (o.puff) { E(c, 13.6, -11, 1.4, 1, '#ffb030'); glowAt(c, 13.6, -11, '#ffb030', 2.4, .7); }
  }
  function dragonBody(c, o) {
    if (o.baby) return hatchling(c, o);
    const col = o.c || '#b8323a', belly = o.belly || '#f2c14e', wing = o.wing || sh(col, -.25), horn = o.horn || '#f2e6cc', pose = o.pose || 'perch', bone = o.bone;
    const fly = pose === 'fly', roar = pose === 'roar' || o.fire, baby = o.baby;
    const G = LG(c, 0, -22, 0, 0, sh(col, .3), col, sh(col, -.35));
    const by = fly ? -16 : -10, wy = by - 5;
    // far wing
    const wingPath = (x, y, sp, up) => `M${x} ${y} L${x - 4 * sp} ${y - (up ? 16 : 10) * sp} L${x - 17 * sp} ${y - (up ? 18 : 12) * sp} C${x - 15 * sp} ${y - 12 * sp} ${x - 16 * sp} ${y - 7 * sp} ${x - 13 * sp} ${y - 3 * sp} C${x - 11 * sp} ${y - 5 * sp} ${x - 9 * sp} ${y - 4 * sp} ${x - 8 * sp} ${y - 1 * sp} C${x - 6 * sp} ${y - 2 * sp} ${x - 4 * sp} ${y} ${x} ${y + 3} Z`;
    const ws = baby ? .55 : (o.wingSize || 1);
    if (!o.noWings) { P(c, wingPath(4, wy, ws * .9, fly), sh(wing, -.35)); }
    // tail
    P(c, `M-6 ${by - 2} C-12 ${by} -16 ${by + 6} -22 ${by + 7} C-25 ${by + 7.4} -27 ${by + 5} -28 ${by + 3} C-25 ${by + 6} -21 ${by + 5} -18 ${by + 3} C-14 ${by} -10 ${by + 2} -5 ${by + 4} Z`, LG(c, -28, 0, -5, 0, sh(col, -.3), col));
    P(c, `M-28 ${by + 3} L-31 ${by + 1} L-28.6 ${by + 5.6} Z`, horn);
    // back legs
    if (!fly) { line(c, [[-4, by + 1], [-6, by + 6], [-4, 0]], sh(col, -.4), 3); E(c, -3, -.6, 2, .9, sh(col, -.5)); }
    else line(c, [[-4, by + 2], [-8, by + 7], [-12, by + 9]], sh(col, -.4), 2.4);
    // body
    E(c, 0, by, 9, 5.6, G); P(c, `M-7 ${by + 2} C-2 ${by + 6.6} 5 ${by + 6} 9 ${by + 1} L8 ${by + 3.6} C4 ${by + 6.6} -3 ${by + 6.8} -7 ${by + 3.6} Z`, belly);
    for (let i = 0; i < 5; i++) P(c, `M${-6 + i * 3} ${by - 5} L${-5 + i * 3} ${by - 7.6} L${-4 + i * 3} ${by - 5} Z`, horn);
    if (bone) { for (let i = 0; i < 4; i++) SK(c, `M${-5 + i * 3} ${by - 4} Q${-4 + i * 3} ${by} ${-5 + i * 3} ${by + 4}`, sh(col, -.5), .6); }
    // front legs
    if (!fly) { line(c, [[5, by + 2], [6.4, by + 6], [6, 0]], sh(col, -.15), 2.6); E(c, 7, -.6, 2, .9, sh(col, -.4)); line(c, [[2, by + 3], [2.4, by + 7], [1.6, 0]], sh(col, -.3), 2.4); E(c, 2.6, -.6, 1.8, .8, sh(col, -.5)); }
    else { line(c, [[5, by + 3], [8, by + 7], [11, by + 7]], sh(col, -.2), 2.2); }
    // neck and head
    const hx = roar ? 15 : 13, hy = roar ? by - 14 : by - 12;
    P(c, `M3 ${by - 4} C6 ${by - 8} 8 ${hy + 6} ${hx - 2} ${hy + 1} L${hx + 1} ${hy + 3} C${hx - 2} ${hy + 6} 10 ${by - 2} 8 ${by + 2} Z`, LG(c, 3, 0, hx, 0, col, sh(col, .2)));
    P(c, `M6.6 ${by - 1} C8 ${by - 4} 10 ${hy + 7} ${hx - 1} ${hy + 3.4} L${hx} ${hy + 4} C${hx - 2} ${hy + 7} 10 ${by - 1} 8.6 ${by + 1.6} Z`, belly);
    at(c, hx, hy, baby ? 1.3 : 1, false, c => {
      P(c, 'M-3 -1 C-3 -4 1 -4.6 3 -3 L7.6 -1.4 C8.6 -.8 8.4 .8 7.4 1.2 L4 2 L3 3.6 C1 4.4 -2.6 3.4 -3 1 Z', LG(c, -3, 0, 8, 0, sh(col, -.1), col, sh(col, .25)));
      if (roar) P(c, 'M2 1.6 L7.6 1.2 L7 4.4 L2.6 3.6 Z', '#5a1a1a');
      P(c, 'M-1.6 -3 C-3 -6 -5 -7 -7.6 -7 C-5.6 -5.6 -4 -4 -3 -1.6 Z', horn); P(c, 'M.4 -3.6 C0 -6.4 -1 -8 -3 -9 C-1.6 -7 -1 -5 -.8 -3 Z', sh(horn, -.15));
      E(c, 1.8, -1.4, .8, .6, o.eyec || '#ffe07a'); glowAt(c, 1.8, -1.4, o.eyec || '#ffe07a', 1.6, .6);
      E(c, 7, -.6, .4, .3, '#1a0c0c'); if (baby) R(c, 2.6, 1.6, .5, .6, '#f2ece0');
    });
    if (o.armor) { const a = o.armor; P(c, `M-5 ${by - 5.4} C-1 ${by - 7} 5 ${by - 6.6} 8 ${by - 3.6} L6 ${by + 1} C2 ${by - 1} -2 ${by - 1.4} -6 ${by - 1} Z`, LG(c, -5, 0, 8, 0, sh(a, -.3), a, sh(a, .4))); for (let i = 0; i < 4; i++) E(c, -3 + i * 3, by - 4, .6, .6, sh(a, .6)); if (o.emb) emblem(c, o.emb, 1, by - 3, .9, o.emb2 || '#b8323a'); }
    if (o.rider) { const rd = o.rider; at(c, rd.dx || -1, by - 1 + (rd.dy || 0), rd.s || .8, false, c => humBody(c, { ...rd, pose: rd.pose || 'ride' })); }
    // near wing
    if (!o.noWings) { P(c, wingPath(2, wy + 1, ws, fly), LG(c, -15, 0, 2, 0, sh(wing, .15), wing, sh(wing, -.3))); const x = 2, y = wy + 1, sp = ws; line(c, [[x, y], [x - 4 * sp, y - (fly ? 16 : 10) * sp], [x - 17 * sp, y - (fly ? 18 : 12) * sp]], sh(col, -.45), .9); SK(c, `M${x - 4 * sp} ${y - (fly ? 16 : 10) * sp} L${x - 13 * sp} ${y - 3 * sp} M${x - 4 * sp} ${y - (fly ? 16 : 10) * sp} L${x - 8 * sp} ${y - 1 * sp}`, sh(col, -.45), .5); }
    if (o.fire) { const fx = hx + 8, fy = hy + 2; PX.collect && PX.collect.push({ t: 'glow', ...(() => { const [sx, sy] = toScene(c, fx + 8, fy + 2); return { x: sx, y: sy }; })(), rx: 10, ry: 5, col: '#ffb030', a: .55 });
      P(c, `M${fx - 1} ${fy - 1} C${fx + 6} ${fy - 4} ${fx + 14} ${fy - 4} ${fx + 22} ${fy - 1} C${fx + 18} ${fy + 2} ${fx + 20} ${fy + 4} ${fx + 24} ${fy + 7} C${fx + 14} ${fy + 7} ${fx + 6} ${fy + 4} ${fx - 1} ${fy + 2} Z`, LG(c, fx, 0, fx + 24, 0, '#fff2b0', '#ffb030', o.fire === true ? '#e0402a' : o.fire));
      P(c, `M${fx} ${fy - .2} C${fx + 5} ${fy - 1.6} ${fx + 10} ${fy - 1} ${fx + 14} ${fy + .6} C${fx + 10} ${fy + 2} ${fx + 5} ${fy + 2} ${fx} ${fy + 1.2} Z`, '#fff6d0'); }
  }

  // ---------------- birds ----------------
  function bird(o) { o = { x: 50, y: 52, s: 1.3, ...o }; return withSh(c => at(c, o.x, o.y, o.s || 1, o.flip, c => birdBody(c, o)), o, o.kind === 'owl' && o.pose !== 'fly' ? 5 : 0); }
  function birdBody(c, o) {
    const k = o.kind || 'owl', col = o.c || ({ owl: '#a8885a', hawk: '#8a5a32', crow: '#2a2430', bat: '#3a2a3a', moth: '#d8c8a0' })[k];
    if (k === 'owl' && o.pose !== 'fly') { // perched owl, facing viewer
      E(c, 0, -7, 5.6, 7.4, LG(c, -5, 0, 5, 0, sh(col, -.3), col, sh(col, .2))); E(c, 0, -5, 3.6, 4.6, sh(col, .45));
      for (let y = -8; y < -1; y += 1.6) for (let x = -2.4; x < 3; x += 1.6) R(c, x + (y % 3 ? .6 : 0), y, .6, .5, sh(col, -.15));
      P(c, 'M-5.4 -9 C-7.6 -5 -7 -1 -4 1 L-3 -6 Z', sh(col, -.3)); P(c, 'M5.4 -9 C7.6 -5 7 -1 4 1 L3 -6 Z', sh(col, -.2));
      E(c, 0, -15, 5, 4.6, LG(c, -5, 0, 5, 0, sh(col, -.3), col, sh(col, .2))); P(c, 'M-4.4 -17.4 L-5 -21.4 L-2 -18.6 Z M4.4 -17.4 L5 -21.4 L2 -18.6 Z', sh(col, -.2));
      E(c, -2, -15, 2.2, 2.2, '#f2e6cc'); E(c, 2, -15, 2.2, 2.2, '#f2e6cc'); E(c, -2, -15, 1.3, 1.3, o.eyec || '#f2a83a'); E(c, 2, -15, 1.3, 1.3, o.eyec || '#f2a83a'); E(c, -2, -15, .6, .6, '#140c14'); E(c, 2, -15, .6, .6, '#140c14');
      if (o.eyeGlow) { glowAt(c, -2, -15, o.eyeGlow, 2, .6); glowAt(c, 2, -15, o.eyeGlow, 2, .6); }
      P(c, 'M-.7 -13.6 L.7 -13.6 L0 -11.6 Z', '#e0a030'); for (const x of [-1.6, 1.6]) SK(c, `M${x - .8} 0 L${x} -1 L${x + .8} 0`, '#e0a030', .5);
      if (o.helm) P(c, `M-4.6 -16 C-4.6 -21 4.6 -21 4.6 -16 Z`, o.helm);
      return;
    }
    if (k === 'bat') { const G = col; P(c, 'M0 0 C-2 -3 -5 -4 -9 -3 C-8 -2 -8 -1 -7 0 C-6 -1 -5 -1 -4 1 C-3 0 -2 0 0 2 C2 0 3 0 4 1 C5 -1 6 -1 7 0 C8 -1 8 -2 9 -3 C5 -4 2 -3 0 0 Z', G); E(c, 0, 0, 1.4, 1.8, sh(col, .15)); P(c, 'M-.9 -1.4 L-.6 -3 L-.1 -1.6 Z M.9 -1.4 L.6 -3 L.1 -1.6 Z', col); R(c, -.7, -.6, .4, .4, o.eyec || '#ff5a5a'); R(c, .3, -.6, .4, .4, o.eyec || '#ff5a5a'); return; }
    if (k === 'moth') { const wc = col; E(c, -2.4, -1, 2.8, 2, wc, -.5); E(c, 2.4, -1, 2.8, 2, wc, .5); E(c, -1.8, 1.4, 1.8, 1.4, sh(wc, -.15), .4); E(c, 1.8, 1.4, 1.8, 1.4, sh(wc, -.15), -.4); E(c, -2.4, -1, .8, .8, o.dot || '#ffd27a'); E(c, 2.4, -1, .8, .8, o.dot || '#ffd27a'); E(c, 0, 0, .6, 2.4, '#4a3a2a'); if (o.glow) glowAt(c, 0, 0, o.glow, 3, .6); return; }
    // flying hawk / crow / owl in flight: side view, wings up
    const G = LG(c, -6, 0, 6, 0, sh(col, -.3), col, sh(col, .25)), wy = o.wingDown ? 4 : -10;
    P(c, `M-2 -3 C-5 ${wy * .5} -9 ${wy} -16 ${wy - 1} C-13 ${wy + 2} -14 ${wy + 4} -11 ${wy + 6} C-9 ${wy + 6} -8 ${wy + 7} -6 ${wy + 8} C-4 -2 -3 -1 -1 0 Z`, sh(col, -.35));
    P(c, 'M-6 -1 L-13 1 L-12 -1 L-14 -2 L-6 -3 Z', sh(col, -.2));
    E(c, 0, -2, 6.4, 2.8, G); if (k === 'hawk') E(c, 1, -1, 4, 1.6, sh(col, .5));
    E(c, 6, -4, 2.6, 2.4, G); P(c, 'M8 -4.6 L10.6 -3.6 L8.6 -2.6 Z', k === 'crow' ? '#3a3440' : '#e0a030'); E(c, 6.8, -4.6, .5, .5, o.eyec || (k === 'crow' ? '#ff5a5a' : '#140c14'));
    P(c, `M0 -3 C-1 ${wy * .4} -4 ${wy} -11 ${wy - 3} C-8 ${wy} -8 ${wy + 3} -6 ${wy + 5} C-4 ${wy + 5} -3 ${wy + 6} -1 ${wy + 7} C0 -2 1 -1 2 -1 Z`, LG(c, -11, wy, 2, 0, sh(col, .2), col));
    if (o.talons) SK(c, 'M1 0 L2 3 M3 0 L4 3', '#e0a030', .6);
  }

  // ---------------- other bodies ----------------
  // Bulky stone/iron/bone/book golem, facing right-ish.
  function golem(o) { o = { x: 50, y: 56, s: 1.2, ...o }; return withSh(c => at(c, o.x, o.y, o.s || 1, o.flip, c => {
    const m = o.c || '#8a8a96', d = sh(m, -.4), l = sh(m, .3), g = o.glow || '#7fd8ff', k = o.kind || 'stone';
    const blk = (x, y, w, h, col = m) => { R(c, x, y, w, h, LG(c, x, 0, x + w, 0, sh(col, -.3), col, sh(col, .25))); R(c, x, y, w, .6, sh(col, .4)); if (k === 'stone') { SK(c, `M${x + w * .3} ${y + 1} L${x + w * .5} ${y + h * .5} L${x + w * .4} ${y + h - .5}`, sh(col, -.45), .3); } };
    blk(-6, -10, 4.4, 10, sh(m, -.2)); blk(1.6, -10, 4.4, 10); R(c, -6.6, -1.4, 5.6, 1.4, d); R(c, 1, -1.4, 5.6, 1.4, d);
    blk(-9, -24, 17, 14); if (k === 'book') { for (let i = 0; i < 4; i++) R(c, -8.4, -22.6 + i * 3.2, 15.8, 2.6, ['#7a2a3a', '#2a4a7a', '#3a6a3a', '#8a6a2a'][i]); for (let i = 0; i < 4; i++) R(c, 6.4, -22.4 + i * 3.2, 1, 2.2, '#efe2c0'); }
    if (k === 'iron') { for (const [x, y] of [[-7, -22], [5, -22], [-7, -12], [5, -12]]) E(c, x, y, .6, .6, l); }
    if (k === 'crystal') for (const [x, y, h] of [[-6, -24, 6], [-2, -25, 8], [3, -24, 6]]) P(c, `M${x} ${y} L${x + 1.6} ${y - h} L${x + 3.2} ${y} Z`, LG(c, x, y - h, x + 3, y, sh(g, .5), g));
    E(c, -.4, -17, 2.4, 2.4, g); glowAt(c, -.4, -17, g, 5, .5);
    blk(-4, -31, 9, 7.4, sh(m, .05)); R(c, -1, -28.6, 5.6, 1.2, '#140c14'); R(c, 1, -28.4, 3.4, .8, g); glowAt(c, 2.6, -28, g, 2.6, .8);
    blk(-14, -24, 5.4, 6, sh(m, -.25)); blk(-14.4, -18, 4.6, 9, sh(m, -.3)); blk(-14.8, -9.6, 5.4, 4, sh(m, -.35));
    blk(8, -24, 5.4, 6, sh(m, .1)); blk(9, -18, 4.6, 9); blk(9, -9.6, 5.6, 4.4, l);
    if (o.extra) o.extra(c);
  }), o, 12); }

  // Walking tree with a face.
  function treant(o) { o = { x: 50, y: 57, s: 1.05, ...o }; return withSh(c => at(c, o.x, o.y, o.s || 1, o.flip, c => {
    const b = o.c || '#6a4a2a', lf = o.leaf || '#4f9a4a', G = LG(c, -6, 0, 6, 0, sh(b, -.35), b, sh(b, .25));
    for (const [x, y, r] of [[-10, -34, 7], [-3, -40, 8], [6, -36, 7], [10, -30, 5], [-12, -27, 5], [1, -32, 6]]) E(c, x, y, r, r * .85, sh(lf, -.3));
    P(c, 'M-7 0 L-5 -6 L-6 -18 C-6 -28 -3 -34 0 -34 C4 -34 6 -28 6 -18 L5 -6 L8 0 L4 0 L2 -5 L-1 -5 L-3 0 Z', G);
    SK(c, 'M-4 -6 L-3 -20 M2 -8 L3 -22 M-1 -14 L0 -28', sh(b, -.45), .4);
    line(c, [[-5, -22], [-11, -18], [-14, -12]], sh(b, -.2), 2.4); line(c, [[-11, -18], [-13, -21]], sh(b, -.2), 1.2); line(c, [[5, -23], [11, -26], [15, -24]], b, 2.4); line(c, [[11, -26], [12, -30]], b, 1.2);
    E(c, -1.6, -22, 1.4, 1, '#140c08'); E(c, 2.4, -22, 1.4, 1, '#140c08'); E(c, -1.6, -22, .6, .5, o.eyec || '#c6ff5e'); E(c, 2.4, -22, .6, .5, o.eyec || '#c6ff5e'); glowAt(c, .4, -22, o.eyec || '#c6ff5e', 3, .5);
    P(c, 'M-2 -17 C0 -16 2 -16 3 -17 L2 -15.4 C1 -15 -1 -15 -1.6 -15.6 Z', '#140c08');
    for (const [x, y, r] of [[-8, -36, 6], [-1, -42, 7], [7, -38, 6], [11, -32, 4], [-12, -30, 4], [3, -34, 5]]) E(c, x, y, r, r * .8, LG(c, x - r, y - r, x + r, y + r, sh(lf, .3), lf, sh(lf, -.2)));
    if (o.flowers) for (let i = 0; i < 8; i++) E(c, -10 + rnd() * 22, -44 + rnd() * 14, .7, .7, o.flowers);
    if (o.moss) for (let i = 0; i < 6; i++) E(c, -5 + rnd() * 10, -30 + rnd() * 24, 1, .7, o.moss);
  }), o, 10); }

  // Skeleton is a humanoid with race 'skeleton'; ghosts are humanoids faded and lit.
  function ghost(o) { o = DEF(o); return c => group(c, gc => at(gc, o.x, o.y, o.s || 1, o.flip, gc => humBody(gc, { ...o, ghost: 1 })), gc => { tint(gc, o.tint || '#9fe8ff', o.ta || .28); gc.save(); gc.globalCompositeOperation = 'destination-in'; gc.fillStyle = 'rgba(0,0,0,.9)'; gc.fillRect(-300, -300, 700, 700); gc.restore(); }); }
  function spirit(fn, col = '#bff8ff', a = .5) { return c => group(c, fn, gc => tint(gc, col, a)); }

  // Insects for swarms and the Swarm encounter.
  function bug(o) { o = { x: 50, y: 55, s: 1.4, ...o }; return withSh(c => at(c, o.x, o.y, o.s || 1, o.flip, c => {
    const col = o.c || '#86b33a', G = LG(c, 0, -8, 0, 0, sh(col, .35), col, sh(col, -.35));
    for (const [x0, x1, y1] of [[-3, -7, 0], [0, -2, 0], [3, 4, 0]]) { line(c, [[x0, -4], [x0 + (x1 - x0) * .5, -6], [x1, y1]], sh(col, -.45), .8); }
    E(c, -3, -5, 5, 3.6, G); if (o.stripes) for (let i = 0; i < 3; i++) SK(c, `M${-6 + i * 2.4} -8 L${-6.6 + i * 2.4} -2`, o.stripes, .6);
    E(c, 3, -5, 2.6, 2.4, sh(col, -.1)); E(c, 5.6, -5.4, 2, 1.8, G); E(c, 6.2, -6, .7, .6, o.eyec || '#ffd34d'); glowAt(c, 6.2, -6, o.eyec || '#ffd34d', 1.4, .6);
    SK(c, 'M6.4 -7 C7 -10 9 -11 10 -10.4 M5.4 -7.2 C5 -10 6 -12 7.6 -12.4', sh(col, -.45), .4);
    if (o.wings) { E(c, -3, -9.4, 4.6, 1.8, rgba('#e8fff0', .55), -.3); E(c, -1, -9.6, 3.6, 1.4, rgba('#e8fff0', .45), -.6); }
    if (o.jaws) { P(c, 'M7 -4.6 L10 -3 L7.4 -3.4 Z M7 -5.6 L10 -7.4 L7.6 -6.4 Z', sh(col, -.5)); }
    for (const [x0, x1] of [[-1, 1.6], [2, 5], [-4, -3.6]]) line(c, [[x0, -3], [x0 + (x1 - x0) * .4 + .6, -1.6], [x1, 0]], sh(col, -.3), .8);
  }), o, o.fly ? 0 : 6); }

  Object.assign(PX, { hum, humBody, beast, dragon, bird, golem, treant, ghost, spirit, bug, ITEM, POSE });
}
