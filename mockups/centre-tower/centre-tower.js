// A table-top model of the Dragon Tower for the middle of the ring board (MOCK-UP: not used by the game yet).
// It is a game piece, not the full scene of public/3d/tower.js: the same pale fluted stone, three stepped
// tiers ringed with organ-pipe shafts, a crumbled crown with two needles, a few floating stones and pale
// rings of light, but low-poly, flat-shaded and textured with a 32-pixel stone tile so it sits with the
// pixel look of the board. It is drawn on the CRISP layer by whoever adds it (world.js), like the foe frame.
//
//   const T = buildCentreTower(THREE, { glow })  // glow: the soft round sprite texture world.js already has
//   ring.add(T.g)                                 // stands at y = 0, about 4 units tall, 0.62 in radius
//   T.setRun(stop | null)   // run mode: stops 0-5. Floors before it glow gold, its own floor pulses
//   T.setBoss(on)           // the crown lights for the Boss
//   T.setLife(frac)         // enemy life / max: the rings of light dim as it drops
//   T.setResult(null | 'won' | 'lost')   // won: the lights go out one by one; lost: it glows red
//   T.flare()               // a boss at half life: the crown flares red, a stone breaks off, the tower shakes
//   T.setFade(a)            // opacity it should ease to (1, or about .3 when it would cover a card)
//   T.update(dt, t)         // every frame
//   T.dispose()             // geometries and its own materials; the stone texture and stone are shared
//
// Six floor bands, two per tier, from the bottom: Battle, Battle, Event, Battle, Elite, Boss.

const TILE = .7; // world units per repeat of the 32-pixel stone tile
let shared = null; // materials every centre tower uses

function stoneTile(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  x.fillStyle = '#d6cfc1'; x.fillRect(0, 0, 32, 32);
  for (let u = 0; u < 32; u += 4) { x.fillStyle = '#b3aa9b'; x.fillRect(u, 0, 1, 32); x.fillStyle = '#ebe5d8'; x.fillRect(u + 1, 0, 1, 32); } // flutes
  x.fillStyle = 'rgba(120,110,96,.35)'; for (let v = 7; v < 32; v += 8) x.fillRect(0, v, 32, 1); // courses
  x.fillStyle = '#1d1824'; for (const [u, v, h] of [[2, 2, 5], [10, 12, 4], [18, 3, 6], [26, 18, 5], [6, 22, 4], [14, 26, 5], [22, 10, 3]]) x.fillRect(u, v, 2, h); // window slits
  x.fillStyle = '#ffcf7a'; x.fillRect(30, 26, 1, 2); // one lit
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
function getShared(THREE) {
  if (shared) return shared;
  const map = stoneTile(THREE);
  // a little light of its own, so the foe's red fire and the chandelier tint the pale stone without drowning it
  const m = o => new THREE.MeshLambertMaterial({ map, flatShading: true, transparent: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .42, ...o });
  shared = { map, stone: m({ color: '#ffffff' }), shaft: m({ color: '#d9d0c6' }), rubble: m({ color: '#bfb5a8', emissiveIntensity: .22 }) };
  return shared;
}
// texture coordinates so the tile keeps one size on every piece
function tileUV(g) {
  const P = g.parameters || {}, uv = g.attributes.uv, r = Math.max(P.radiusTop || 0, P.radiusBottom || P.radius || 0, P.width || 0), h = P.height || 1;
  const ku = Math.max(1, Math.round(2 * Math.PI * r / TILE)), kv = h / TILE;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ku, uv.getY(i) * kv);
  return g;
}

export function buildCentreTower(THREE, { glow = null } = {}) {
  const S = getShared(THREE);
  const g = new THREE.Group(); g.name = 'centre-tower';
  const body = new THREE.Group(); g.add(body); // what shakes
  const own = []; // materials and geometries of this tower, to dispose
  const mat = m => (own.push(m), m), geo = x => (own.push(x), x);
  const add = (parent, gm, m, x, y, z) => { const o = new THREE.Mesh(gm, m); o.position.set(x, y, z); parent.add(o); return o; };
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // plinth and three tiers; every tier is a core ringed with shafts whose tops are broken at different heights
  add(body, geo(tileUV(new THREE.CylinderGeometry(.58, .64, .16, 10))), S.shaft, 0, .08, 0);
  const TIERS = [{ y0: .16, h: 1.42, r: .44 }, { y0: 1.58, h: 1.08, r: .34 }, { y0: 2.66, h: .84, r: .25 }];
  const bands = [];
  for (const [ti, T] of TIERS.entries()) {
    add(body, geo(tileUV(new THREE.CylinderGeometry(T.r * .92, T.r * .96, T.h + .06, 10))), S.stone, 0, T.y0 + T.h / 2, 0);
    const n = 9 - ti, rs = T.r * .2;
    for (let i = 0; i < n; i++) {
      if (rnd() < .12) continue;
      const a = (i + .5) / n * Math.PI * 2, d = T.r * .92 + rs * .3, h = T.h * (.62 + rnd() * .5);
      add(body, geo(tileUV(new THREE.CylinderGeometry(rs, rs * 1.05, h, 6))), S.shaft, Math.sin(a) * d, T.y0 + h / 2, Math.cos(a) * d);
      if (rnd() < .5) add(body, geo(new THREE.BoxGeometry(rs * .8, rs * 1.2, rs * .8)), S.rubble, Math.sin(a) * d, T.y0 + h + rs * .6, Math.cos(a) * d); // broken top
    }
    // two floor bands on each tier: a lit gallery ring round the shafts
    for (const f of [.3, .74]) {
      const m = mat(new THREE.MeshBasicMaterial({ color: '#3a332c', transparent: true, fog: false }));
      const b = add(body, geo(new THREE.CylinderGeometry(T.r + rs * 1.35, T.r + rs * 1.35, .075, 14, 1, true)), m, 0, T.y0 + T.h * f, 0);
      m.side = THREE.DoubleSide; bands.push({ m, b, k: 0 });
    }
  }
  // the crown: stumps of the core, and two needles still standing
  const top = 3.5;
  for (const [a, d, w, h] of [[.4, .12, .09, .14], [1.9, .15, .08, .22], [3.4, .1, .1, .09], [4.6, .16, .07, .17]])
    add(body, geo(new THREE.BoxGeometry(w, h, w)), S.rubble, Math.sin(a) * d, top + h / 2, Math.cos(a) * d);
  for (const [a, h] of [[1.1, .36], [4.1, .26]]) {
    const x = Math.sin(a) * .15, z = Math.cos(a) * .15;
    add(body, geo(new THREE.CylinderGeometry(.035, .045, h, 5)), S.shaft, x, top + h / 2, z);
    add(body, geo(new THREE.ConeGeometry(.045, .14, 5)), S.shaft, x, top + h + .07, z);
  }
  // the crown's light: a beacon in the broken top, and a soft glow round it
  const crownM = mat(new THREE.MeshBasicMaterial({ color: '#3a332c', transparent: true, fog: false }));
  const beacon = add(body, geo(new THREE.OctahedronGeometry(.07, 0)), crownM, 0, top + .1, 0);
  const crownGlow = glow ? new THREE.Sprite(mat(new THREE.SpriteMaterial({ map: glow, color: '#ffcf6a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }))) : null;
  if (crownGlow) { crownGlow.scale.set(1.3, 1.3, 1); crownGlow.position.y = top + .12; body.add(crownGlow); }
  const lossGlow = glow ? new THREE.Sprite(mat(new THREE.SpriteMaterial({ map: glow, color: '#ff3a1a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }))) : null;
  if (lossGlow) { lossGlow.scale.set(3.2, 5, 1); lossGlow.position.y = 1.9; body.add(lossGlow); }
  // rings of pale light round the upper tiers
  const haloM = mat(new THREE.MeshBasicMaterial({ color: '#9fe7ff', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const halos = [[2.25, .62, .16], [3.08, .5, -.22]].map(([y, r, tilt]) => {
    const h = add(body, geo(new THREE.TorusGeometry(r, .016, 3, 28)), haloM, 0, y, 0); h.rotation.set(Math.PI / 2 + tilt, 0, tilt * .5); return h; });
  // a few stones floating round the upper tower
  const floaters = [];
  for (let i = 0; i < 6; i++) { const s = .04 + rnd() * .07, b = add(body, geo(new THREE.BoxGeometry(s, s * (.7 + rnd()), s)), S.rubble, 0, 0, 0);
    floaters.push({ b, r: .52 + rnd() * .3, a: rnd() * 6.28, y: 2.3 + rnd() * 1.3, sp: (rnd() < .5 ? -1 : 1) * (.15 + rnd() * .2) }); }

  // ---------- state ----------
  const C = { off: new THREE.Color('#5a5045'), gold: new THREE.Color('#ffb648'), pale: new THREE.Color('#fff0c0'), red: new THREE.Color('#ff3a1a'), crown: new THREE.Color('#ffcf6a') };
  const s = { stop: null, boss: false, life: 1, lifeShown: 1, result: null, outT: 0, lostT: 0, flare: 0, shake: 0, fade: 1, fadeT: 1, shards: [] };
  const api = {
    g, crownY: top + .12,
    setRun(stop) { s.stop = stop == null ? null : Math.max(0, Math.min(5, stop)); },
    setBoss(on) { s.boss = !!on; },
    setLife(f) { s.life = Math.max(0, Math.min(1, f)); },
    setResult(r) { if (r === s.result) return; s.result = r; s.outT = 0; s.lostT = 0; },
    flare() { s.flare = 1.6; s.shake = .7;
      const sz = .09, b = add(g, geo(new THREE.BoxGeometry(sz, sz * 1.3, sz)), S.rubble, Math.sin(.8) * .3, 3.2, Math.cos(.8) * .3); // a stone breaks off the upper tier
      s.shards.push({ b, v: new THREE.Vector3(Math.sin(.8) * 1.1, 1.4, Math.cos(.8) * 1.1), t: 0 }); },
    setFade(a) { s.fadeT = a; },
    update,
    dispose() { for (const x of own) x.dispose(); g.removeFromParent(); },
  };
  function update(dt, t) {
    // floors: cleared ones gold, the current one pulsing, the rest dark
    const pulse = .5 + .5 * Math.sin(t * 4.2);
    bands.forEach((b, i) => {
      let col = C.off, on = 0;
      if (s.stop != null) { if (i < s.stop) { col = C.gold; on = 1; } else if (i === s.stop) { col = C.off.clone().lerp(C.pale, .35 + .65 * pulse); on = 1; } }
      b.m.color.copy(col); b.k = on;
    });
    let crown = s.boss ? .7 + .3 * pulse : 0, crownCol = C.crown;
    if (s.flare > 0) { s.flare -= dt; crown = Math.max(crown, Math.min(1, s.flare)); crownCol = C.red; }
    // enemy life: the rings of light dim as it drops
    s.lifeShown += (s.life - s.lifeShown) * (1 - Math.exp(-dt * 3));
    let halo = .15 + .7 * s.lifeShown;
    // won: the lights go out one by one, from the top down; lost: everything burns red
    if (s.result === 'won') {
      s.outT += dt; const step = .35, out = k => s.outT > k * step;
      if (out(0)) halo = 0; if (out(1)) crown = 0;
      bands.forEach((b, i) => { if (b.k && out(2 + (5 - i))) b.m.color.copy(C.off); });
    } else if (s.result === 'lost') {
      s.lostT += dt; const k = Math.min(1, s.lostT / .8), p = .7 + .3 * Math.sin(t * 2.4);
      bands.forEach(b => b.m.color.copy(C.off).lerp(C.red, k * p)); crown = k; crownCol = C.red; haloM.color.copy(C.red); halo = .5 * k;
      if (lossGlow) lossGlow.material.opacity = .45 * k * p;
    }
    if (s.result !== 'lost') { haloM.color.set('#9fe7ff'); if (lossGlow) lossGlow.material.opacity = 0; }
    crownM.color.copy(C.off).lerp(crownCol, crown);
    if (crownGlow) { crownGlow.material.color.copy(crownCol); crownGlow.material.opacity = .9 * crown; }
    halos.forEach((h, i) => { h.rotation.z += dt * (i ? -.25 : .2); });
    beacon.rotation.y += dt * 1.5;
    for (const f of floaters) { f.a += f.sp * dt; f.b.position.set(Math.sin(f.a) * f.r, f.y + Math.sin(t * .8 + f.r * 9) * .04, Math.cos(f.a) * f.r); f.b.rotation.y += dt * .4; }
    // the stone that broke off falls to the table and is gone
    for (const sh of s.shards) { sh.t += dt; sh.v.y -= 6 * dt; sh.b.position.addScaledVector(sh.v, dt); sh.b.rotation.x += dt * 5; if (sh.b.position.y < .05) { sh.b.position.y = .05; sh.v.set(0, 0, 0); } }
    s.shards = s.shards.filter(sh => { if (sh.t < 1.4) return true; sh.b.removeFromParent(); return false; });
    if (s.shake > 0) { s.shake -= dt; body.position.x = Math.sin(t * 70) * .04 * s.shake; } else body.position.x = 0;
    // fade when it would cover a card
    s.fade += (s.fadeT - s.fade) * (1 - Math.exp(-dt * 8));
    const a = s.fade;
    for (const m of [S.stone, S.shaft, S.rubble]) { m.opacity = a; m.depthWrite = a > .95; }
    bands.forEach(b => (b.m.opacity = a)); crownM.opacity = a; haloM.opacity = .85 * halo * a;
    if (crownGlow) crownGlow.material.opacity *= a;
  }
  return api;
}
