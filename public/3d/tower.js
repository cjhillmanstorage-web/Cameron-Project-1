// The Dragon Tower seen from outside: a colossal ruined tower of pale fluted stone on a rock pinnacle,
// reached only by a spindly arched bridge from a brick outpost (gatehouse, keep and courtyard) on a spur.
// Clouds, floating stones, rings of light and a circling dragon. Three looks: 'colour' (day), 'dusk' (evening) and 'ink' (night, black and white).
//
// buildTower(THREE) makes the whole thing as a three.js scene and leaves the renderer, the camera and any
// controls to whoever uses it. THREE is passed in, so the same code runs on the game's own three.js
// (public/3d/vendor) and on the r128 build the standalone viewer uses.
//
//   const T = buildTower(THREE);       // T.scene, T.look('colour' | 'dusk' | 'ink'), T.tick(dt, seconds), T.dispose()
//   T.H(x, z)                          // the ground height anywhere
//   T.VIEWS                            // named viewpoints: { k, name, t: target, p: camera position }
//   T.TOP, T.DECK, T.WZ, T.WY          // the pinnacle top, the bridge deck, and where the outpost stands
//
// Units: the tower is about 3000 tall; the bridge deck is 5 wide. Use a camera with near ~2 and far ~30000.
export function buildTower(THREE, { look: firstLook = 'colour' } = {}) {
  const NEW = +THREE.REVISION >= 152;            // colour management, sRGB textures
  const LI = +THREE.REVISION >= 155 ? Math.PI : 1; // physically based light units
  const scene = new THREE.Scene();

  // ---------- noise ----------
  const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  const fbm = (x, y) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * vn(x * f, y * f); f *= 2.03; a *= .5; } return s; };
  const ridged = (x, y) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(vn(x * f + 9, y * f + 3) * 2 - 1)) ** 2; f *= 2.03; a *= .5; } return s; };
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- the land: a valley round a rock pinnacle, a spur running out to the watchtower ----------
  const TOP = 400, DECK = TOP + 6;
  function H(x, z) {
    const d = Math.hypot(x, z);
    let h = ridged(x / 760, z / 760) * 1350 * sm(1300, 3300, d) + fbm(x / 170, z / 170) * 70 - 45;
    h = Math.max(h, TOP - Math.max(0, d - 200) * 5.5 + fbm(x / 30, z / 30) * 14 * sm(190, 220, d));
    if (z > 400) h = Math.max(h, TOP - 4 - Math.max(0, Math.abs(x) - 50 - (z - 640) * .25) * 1.6 - Math.max(0, 640 - z) * 5 + fbm(x / 45, z / 45) * 24 + Math.max(0, z - 900) * .35);
    const tr = sm(100, 72, Math.hypot(x * .9, z - 700)); if (tr > 0) h = h * (1 - tr) + (DECK - 1 + fbm(x / 20, z / 20) * .8) * tr;
    return h;
  }

  // ---------- materials ----------
  const LOOKS = {
    colour: { sky: ['#dfe9f2', '#f2eef6'], fog: '#e4e6ef', stone: '#efe9de', stone2: '#d8d0c4', ink: '#1a1622', grass: '#7f9d58', dark: '#4b6843', rock: '#a59a8c', snow: '#ffffff', win: '#1f1a2a', lit: '#ffcf7a', glow: '#7fd4ff', banner: '#8e2a26', wood: '#7a5636', cloud: '#ffffff', sun: '#fff6e8', amb: ['#f4f0ff', '#9a9384', .95], stars: 0, sunI: .75, sunPos: [-1800, 2600, 1400], cloudE: '#8f93a3' },
    ink: { sky: ['#000000', '#121218'], fog: '#2a2a30', stone: '#f4f4f4', stone2: '#dcdcdc', ink: '#000000', grass: '#d8d8d8', dark: '#9a9a9a', rock: '#bdbdbd', snow: '#ffffff', win: '#000000', lit: '#ffffff', glow: '#ffffff', banner: '#111111', wood: '#e6e6e6', cloud: '#ffffff', sun: '#ffffff', amb: ['#ffffff', '#555555', .8], stars: 1, sunI: .55, sunPos: [-1800, 2600, 1400], cloudE: '#9a9a9a' },
    // evening: a low warm sun from the west, a deep blue sky going amber at the horizon
    dusk: { sky: ['#1a2450', '#f09a62'], fog: '#c98468', stone: '#f6dcc0', stone2: '#d9b498', ink: '#2a1a1e', grass: '#6e7c44', dark: '#3a4630', rock: '#9c7c6a', snow: '#ffe0c4', win: '#1d1420', lit: '#ffbf4a', glow: '#8fdcff', banner: '#8e2a26', wood: '#6a4630', cloud: '#ffcaa4', sun: '#ffb27a', amb: ['#8f96cc', '#5a4638', .7], stars: 1, sunI: 1.05, sunPos: [-2600, 1300, 900], cloudE: '#8a5a58' },
  };
  let L = LOOKS.colour;
  // canvas textures: brick for the outpost, slate tiles for its roofs; one for colour and one for ink
  function tex(kind, ink) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = Math.random;
    if (kind === 'brick') {
      g.fillStyle = ink ? '#000' : '#b8a68e'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 8; y++) for (let i = -1; i < 4; i++) { const x = i * 64 + (y % 2) * 32, l = r();
        g.fillStyle = ink ? (l < .15 ? '#d4d4d4' : '#fff') : `hsl(${10 + r() * 16},${28 + r() * 16}%,${32 + l * 17}%)`; g.fillRect(x + 3, y * 32 + 3, 58, 26);
        if (!ink) { g.fillStyle = 'rgba(255,236,214,.14)'; g.fillRect(x + 3, y * 32 + 3, 58, 4); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + 3, y * 32 + 25, 58, 4); }
        else if (l > .78) { g.strokeStyle = '#000'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(x + 10 + k * 12, y * 32 + 26); g.lineTo(x + 20 + k * 12, y * 32 + 6); } g.stroke(); } }
    } else {
      g.fillStyle = ink ? '#000' : '#2c323b'; g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 8; y++) for (let i = -1; i < 9; i++) { const x = i * 32 + (y % 2) * 16;
        g.fillStyle = ink ? '#fff' : `hsl(${205 + r() * 25},${10 + r() * 12}%,${32 + r() * 16}%)`;
        g.beginPath(); g.moveTo(x + 2, y * 32); g.lineTo(x + 30, y * 32); g.lineTo(x + 30, y * 32 + 20); g.quadraticCurveTo(x + 16, y * 32 + 33, x + 2, y * 32 + 20); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (NEW) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const TEX = { brick: [tex('brick', 0), tex('brick', 1)], tile: [tex('tile', 0), tex('tile', 1)] };
  // texture coordinates in world units, so every brick is the same size whatever it is laid on
  const BS = 10;
  function wuv(g) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, P = g.parameters || {};
    const round = /Cylinder|Cone/.test(g.type), k = round ? Math.max(1, Math.round(2 * Math.PI * Math.max(P.radiusTop || 0, P.radiusBottom || P.radius || 0) / BS)) : 0;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      if (ay > .85) uv.setXY(i, x / BS, z / BS); else if (round) uv.setXY(i, uv.getX(i) * k, y / BS); else if (ax > az) uv.setXY(i, z / BS, y / BS); else uv.setXY(i, x / BS, y / BS); }
    uv.needsUpdate = true; return g;
  }
  const M = {
    brick: new THREE.MeshLambertMaterial({ map: TEX.brick[0], side: THREE.DoubleSide }),
    roof: new THREE.MeshLambertMaterial({ map: TEX.tile[0], side: THREE.DoubleSide }),
    banner: new THREE.MeshLambertMaterial({ color: '#8e2a26', side: THREE.DoubleSide }),
    wood: new THREE.MeshLambertMaterial({ color: '#7a5636' }),
    stone: new THREE.MeshLambertMaterial({ color: L.stone }),
    stone2: new THREE.MeshLambertMaterial({ color: L.stone2 }),
    line: new THREE.LineBasicMaterial({ color: L.ink }),
    win: new THREE.MeshBasicMaterial({ color: L.win }),
    lit: new THREE.MeshBasicMaterial({ color: L.lit }),
    cloud: new THREE.MeshLambertMaterial({ color: L.cloud, emissive: '#8f93a3', flatShading: true }),
    hull: new THREE.MeshBasicMaterial({ color: L.ink, side: THREE.BackSide }),
    land: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    dark: new THREE.MeshBasicMaterial({ color: L.ink }),
    glow: new THREE.MeshBasicMaterial({ color: '#9fe7ff', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  };
  // a solid with ink lines along its hard edges, like a pen drawing
  function inked(geo, mat = M.stone, ang = 28) {
    const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
    g.add(m, new THREE.LineSegments(new THREE.EdgesGeometry(geo, ang), M.line)); return g;
  }
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

  // ---------- sky, sun, stars, fog ----------
  const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,bot;varying float h;void main(){gl_FragColor=vec4(mix(bot,top,smoothstep(-.05,.6,h)),1.);' + (+THREE.REVISION >= 154 ? '\n#include <colorspace_fragment>\n' : '') + '}' })));
  scene.fog = new THREE.Fog(L.fog, 1500, 9000);
  const stars = (() => { const p = []; for (let i = 0; i < 1600; i++) { const t = rnd() * 6.283, u = rnd() * .95 + .05; p.push(Math.cos(t) * Math.sqrt(1 - u * u) * 18000, u * 18000, Math.sin(t) * Math.sqrt(1 - u * u) * 18000); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    return new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, fog: false })); })();
  scene.add(stars);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(520, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })); moon.position.set(-9000, 7000, -12000); moon.lookAt(0, 0, 0); scene.add(moon);
  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff', 1); sun.position.set(-1800, 2600, 1400); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -1600, right: 1600, top: 1900, bottom: -1600, near: 100, far: 8000 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006;
  scene.add(sun);

  // ---------- terrain ----------
  const landGeo = (() => {
    const S = 10000, N = 330, g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z)); }
    g.computeVertexNormals(); return g;
  })();
  function paintLand() {
    const p = landGeo.attributes.position, n = landGeo.attributes.normal, cols = [], c = new THREE.Color(), g = new THREE.Color(L.grass), d = new THREE.Color(L.dark), r = new THREE.Color(L.rock), s = new THREE.Color(L.snow);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), up = n.getY(i);
      c.copy(d).lerp(g, Math.min(1, sm(-40, 260, y) * .7 + fbm(p.getX(i) / 90, p.getZ(i) / 90) * .3)); c.lerp(r, sm(.82, .55, up)); c.lerp(s, sm(720, 900, y + fbm(p.getX(i) / 60, p.getZ(i) / 60) * 120) * sm(.5, .75, up)); cols.push(c.r, c.g, c.b); }
    landGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  }
  const land = new THREE.Mesh(landGeo, M.land); land.receiveShadow = true; scene.add(land);

  // ---------- the tower: three stepped tiers of fluted stone, each ringed with shafts like organ pipes ----------
  const tower = new THREE.Group(); scene.add(tower);
  const BASE = TOP - 4;
  // a cylinder with grooves down it: every other edge is pushed in
  function fluted(r0, r1, h, n) {
    const g = new THREE.CylinderGeometry(r0, r1, h, n * 2, 1), p = g.attributes.position, step = Math.PI / n;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (!x && !z) continue;
      if (Math.round(Math.atan2(x, z) / step) % 2) { p.setX(i, x * .93); p.setZ(i, z * .93); } }
    g.computeVertexNormals(); return g;
  }
  tower.add(at(inked(new THREE.CylinderGeometry(178, 192, 46, 28)), 0, BASE + 19, 0));
  tower.add(at(inked(new THREE.CylinderGeometry(166, 174, 26, 28), M.stone2), 0, BASE + 55, 0));
  const TIERS = [{ y0: BASE + 60, h: 1000, r: 150 }, { y0: BASE + 1040, h: 920, r: 116 }, { y0: BASE + 1940, h: 820, r: 84 }];
  const shafts = [];
  for (const [ti, T] of TIERS.entries()) {
    shafts.push({ x: 0, z: 0, r: T.r * .9, y0: T.y0 - 20, h: T.h + (ti === 2 ? 60 : 40), core: true });
    const n = Math.round(T.r / 6.5);
    for (let i = 0; i < n; i++) {
      if (rnd() < .12) continue; // a shaft that fell long ago
      const a = i / n * Math.PI * 2 + (rnd() - .5) * .1, r = T.r * (.09 + rnd() * .13), d = T.r * .9 + r * .2;
      const hang = rnd() < .18, y0 = hang ? T.y0 + T.h * (.2 + rnd() * .4) : T.y0, h = (hang ? .35 : .55) * T.h + rnd() * T.h * (hang ? .4 : .75);
      shafts.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r, y0, h, hang });
    }
    // a broken gallery round the top of the tier, and another part way up
    for (const [y, rr] of [[T.y0 + T.h * .48, T.r * 1.08], [T.y0 + T.h - 10, T.r * 1.14]]) {
      const t0 = rnd() * 6.283, arc = Math.PI * (1.1 + rnd() * .75);
      tower.add(at(inked(new THREE.CylinderGeometry(rr, rr * .97, 12, 48, 1, true, t0, arc), M.stone2, 30), 0, y, 0));
      tower.add(at(inked(new THREE.CylinderGeometry(rr + 3, rr - 4, 5, 48, 1, true, t0, arc), M.stone, 30), 0, y - 8.5, 0));
    }
  }
  const wins = [], lits = [];
  for (const s of shafts) {
    const g = s.core ? fluted(s.r, s.r * 1.02, s.h, 40) : fluted(s.r, s.r * (s.hang ? .8 : 1.03), s.h, 6);
    tower.add(at(inked(g, s.core ? M.stone : M.stone2, 20), s.x, s.y0 + s.h / 2, s.z));
    if (s.hang) tower.add(at(inked(new THREE.ConeGeometry(s.r * .8, s.r * 3.4, 12, 1).rotateX(Math.PI), M.stone2, 20), s.x, s.y0 - s.r * 1.7, s.z)); // its foot has crumbled to a point
    if (!s.core) for (let k = 0; k < 3; k++) { const t = rnd() * 6.283, w = s.r * (.3 + rnd() * .35), hh = 6 + rnd() * s.r * 1.6; // broken crown
      tower.add(at(inked(new THREE.BoxGeometry(w, hh, w)), s.x + Math.cos(t) * s.r * .5, s.y0 + s.h + hh / 2, s.z + Math.sin(t) * s.r * .5)); }
    // window slits, in runs
    const n = Math.round(s.h * s.r / (s.core ? 900 : 380));
    for (let k = 0; k < n; k++) { const t = rnd() * 6.283, y = s.y0 + 30 + rnd() * (s.h - 50), len = 6 + rnd() ** 2 * 40, run = 1 + Math.floor(rnd() * 4);
      for (let j = 0; j < run; j++) { const tt = t + j * (5 / s.r);
        (rnd() < .03 ? lits : wins).push({ x: s.x + Math.cos(tt) * (s.r + .4), y, z: s.z + Math.sin(tt) * (s.r + .4), ry: -tt + Math.PI / 2, len }); } }
  }
  function slits(list, mat) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1, 1), mat, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach((o, i) => { e.set(0, o.ry, 0); q.setFromEuler(e); m.compose(new THREE.Vector3(o.x, o.y, o.z), q, new THREE.Vector3(1, o.len, 1)); im.setMatrixAt(i, m); });
    tower.add(im); return im;
  }
  slits(wins, M.win); slits(lits, M.lit);
  // the crumbled crown: stumps of the core, and two needles still standing
  { const T = TIERS[2], top = T.y0 + T.h + 40;
    for (let i = 0; i < 9; i++) { const t = rnd() * 6.283, d = rnd() * T.r * .6, w = 14 + rnd() * 30, h = 10 + rnd() ** 2 * 120;
      tower.add(at(inked(new THREE.BoxGeometry(w, h, w * (.5 + rnd()))), Math.cos(t) * d, top + h / 2 - 4, Math.sin(t) * d)); }
    for (const [t, h] of [[.7, 380], [3.6, 250]]) { const x = Math.cos(t) * T.r * .55, z = Math.sin(t) * T.r * .55;
      tower.add(at(inked(fluted(13, 17, h, 6), M.stone2, 20), x, top + h / 2, z));
      tower.add(at(inked(new THREE.ConeGeometry(15, 50, 6)), x, top + h + 25, z)); } }
  // ledges jutting from the shafts
  for (let i = 0; i < 40; i++) { const T = TIERS[Math.floor(rnd() * 3)], t = rnd() * 6.283, y = T.y0 + 60 + rnd() * (T.h - 80), w = 14 + rnd() * 30;
    const b = inked(new THREE.BoxGeometry(w, 5 + rnd() * 7, 20 + rnd() * 16), M.stone); b.position.set(Math.cos(t) * T.r * 1.08, y, Math.sin(t) * T.r * 1.08); b.rotation.y = -t + Math.PI / 2; tower.add(b); }
  // the gate the bridge reaches, on the bridge side of the plinth
  { const sh = new THREE.Shape(); sh.moveTo(-20, 0); sh.lineTo(20, 0); sh.lineTo(20, 40); sh.absarc(0, 40, 20, 0, Math.PI, false); sh.lineTo(-20, 0);
    const hole = new THREE.Path(); hole.moveTo(-11, 0); hole.lineTo(11, 0); hole.lineTo(11, 36); hole.absarc(0, 36, 11, 0, Math.PI, false); hole.lineTo(-11, 0); sh.holes.push(hole);
    const gate = inked(new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: false }), M.stone2, 30); gate.position.set(0, DECK + 1, 182); tower.add(gate);
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(22, 48), M.dark); dark.position.set(0, DECK + 25, 190); tower.add(dark); }
  // stones that float round the upper tower: blocks and broken lengths of shaft
  const floaters = [];
  for (let i = 0; i < 60; i++) { const s = 5 + rnd() ** 2 * 34, b = rnd() < .4 ? inked(new THREE.CylinderGeometry(s * .35, s * .35, s * 2.2, 8), M.stone2) : inked(new THREE.BoxGeometry(s, s * (.5 + rnd()), s * (.6 + rnd())));
    b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); tower.add(b); floaters.push({ b, r: 130 + rnd() * 240, t: rnd() * 6.283, y: BASE + 1500 + rnd() * 1300, sp: (rnd() - .5) * .05, sp2: rnd() * .4 }); }

  // rings of pale light that circle the upper tiers, the tower's old magic
  const halos = [];
  for (const [y, r, tilt] of [[BASE + 1500, 230, .12], [BASE + 2180, 175, -.18], [BASE + 2620, 130, .22]]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(r, 1.6, 6, 120), M.glow); h.position.y = y; h.rotation.set(Math.PI / 2 + tilt, 0, tilt * .6); tower.add(h); halos.push(h);
    const runes = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 9, 1), M.glow, 36), m = new THREE.Matrix4();
    for (let i = 0; i < 36; i++) { const t = i / 36 * 6.283; m.makeRotationZ(-t); m.setPosition(Math.cos(t) * (r + 9), Math.sin(t) * (r + 9), 0); runes.setMatrixAt(i, m); }
    h.add(runes);
  }
  // ---------- the outpost at the bridge head: brick, raised long after the tower by other hands ----------
  const WZ = 680, WY = H(0, WZ);
  const outpost = new THREE.Group(); outpost.position.set(0, WY, WZ); scene.add(outpost);
  {
    let os = 11; const orn = () => (os = (os * 16807) % 2147483647) / 2147483647;
    const B = (geo, mat = M.brick) => inked(wuv(geo), mat, 30);
    const S = (geo, mat = M.stone2) => inked(geo, mat, 30);
    const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; outpost.add(o); return o; };
    const flat = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); return put(m, x, y, z, ry); };
    const f = DECK + 1.5 - WY, GZ = -35; // f: the bridge deck's height here; the gatehouse front is at z = GZ - 11
    const slit = (x, y, z, ry, h = 4) => { flat(new THREE.BoxGeometry(.9, h, .4), M.win, x, y, z, ry); flat(new THREE.BoxGeometry(2.4, .5, .4), M.win, x, y + h * .15, z, ry); };
    // a slit or window on a round wall: a is the direction it faces
    const onRound = (cx, cz, r, a, y, fn) => fn(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r, a);
    const window_ = (x, y, z, a, lit) => { flat(new THREE.BoxGeometry(2.2, 4.6, .5), lit ? M.lit : M.win, x, y, z, a);
      const arch = put(S(new THREE.TorusGeometry(1.4, .35, 4, 8, Math.PI)), x, y + 2.3, z, a);
      put(S(new THREE.BoxGeometry(3.2, .55, 1.1)), x, y - 2.5, z, a); return arch; };
    function merlons(x1, z1, x2, z2, y, gap = 5) {
      const L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(L / gap)), ry = Math.atan2(x2 - x1, z2 - z1);
      for (let i = 0; i <= n; i++) if (orn() > .07) put(B(new THREE.BoxGeometry(1.8, 3.2, 2.6)), x1 + (x2 - x1) * i / n, y + 1.6, z1 + (z2 - z1) * i / n, ry);
    }
    function wall(x1, z1, x2, z2, top = 12, th = 3.2, crenel = true) {
      const L = Math.hypot(x2 - x1, z2 - z1), ry = Math.atan2(x2 - x1, z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      put(B(new THREE.BoxGeometry(th, top + 16, L)), mx, (top - 16) / 2, mz, ry);
      put(S(new THREE.BoxGeometry(th + .7, .8, L)), mx, top + .4, mz, ry);
      if (crenel) merlons(x1, z1, x2, z2, top + .8);
    }
    function quoins(x, z, y0, y1, ry) { for (let y = y0, k = 0; y < y1; y += 2.4, k++) put(S(new THREE.BoxGeometry(k % 2 ? 2.6 : 1.8, 2.2, k % 2 ? 1.8 : 2.6)), x, y + 1.1, z, ry); }

    // --- the gatehouse, straddling the bridge head ---
    put(B(new THREE.BoxGeometry(10, 86, 22)), -10, f - 7, GZ);
    put(B(new THREE.BoxGeometry(10, 86, 22)), 10, f - 7, GZ);
    put(B(new THREE.BoxGeometry(10, 50, 22)), 0, f - 25, GZ);
    { const sh = new THREE.Shape(); sh.moveTo(-5, 36); sh.lineTo(-5, 15); sh.absarc(0, 15, 5, Math.PI, 0, true); sh.lineTo(5, 36); sh.lineTo(-5, 36);
      put(B(new THREE.ExtrudeGeometry(sh, { depth: 22, bevelEnabled: false })), 0, f, GZ - 11); }
    for (const z of [GZ - 11.25, GZ + 11.25]) { // dressed-stone arch and jambs at both ends of the passage
      put(S(new THREE.TorusGeometry(5.9, .9, 4, 14, Math.PI)), 0, f + 15, z);
      put(S(new THREE.BoxGeometry(2.2, 2.8, 2)), 0, f + 21.2, z);
      for (const x of [-5.9, 5.9]) put(S(new THREE.BoxGeometry(1.8, 15, 1.4)), x, f + 7.5, z); }
    // the portcullis, half raised
    for (let x = -4.2; x <= 4.3; x += 1.4) { flat(new THREE.BoxGeometry(.45, 9, .45), M.dark, x, f + 16.5, GZ - 9); flat(new THREE.ConeGeometry(.35, 1.4, 4).rotateX(Math.PI), M.dark, x, f + 11.3, GZ - 9); }
    for (const y of [f + 14, f + 18.5]) flat(new THREE.BoxGeometry(9.4, .45, .45), M.dark, 0, y, GZ - 9);
    // the wooden gates, swung open against the passage walls
    for (const s of [-1, 1]) put(B(new THREE.BoxGeometry(.8, 14, 4.8), M.wood), s * 4.4, f + 7, GZ - 5.5);
    put(S(new THREE.BoxGeometry(30.8, 1.2, 22.8)), 0, f + 24, GZ);
    for (const [x, z] of [[-15, GZ - 11], [15, GZ - 11], [-15, GZ + 11], [15, GZ + 11]]) quoins(x, z, f, f + 34, 0);
    // machicolations: corbels under an overhanging parapet
    for (let x = -14; x <= 14.1; x += 3.5) for (const z of [GZ - 11.7, GZ + 11.7]) put(S(new THREE.BoxGeometry(1.3, 2.4, 1.8)), x, f + 34.8, z);
    put(B(new THREE.BoxGeometry(32, 3, 24.4)), 0, f + 37.5, GZ);
    merlons(-15.2, GZ - 11.4, 15.2, GZ - 11.4, f + 39, 4.3); merlons(-15.2, GZ + 11.4, 15.2, GZ + 11.4, f + 39, 4.3);
    merlons(-15.2, GZ - 7, -15.2, GZ + 7, f + 39, 4.6); merlons(15.2, GZ - 7, 15.2, GZ + 7, f + 39, 4.6);
    // a lookout hut on the roof, and a brazier
    put(B(new THREE.BoxGeometry(9, 7, 8)), -6, f + 42.5, GZ + 3);
    { const tri = new THREE.Shape(); tri.moveTo(-5.2, 0); tri.lineTo(5.2, 0); tri.lineTo(0, 4.5); tri.lineTo(-5.2, 0);
      const g = new THREE.ExtrudeGeometry(tri, { depth: 10.4, bevelEnabled: false }); g.translate(0, 0, -5.2); g.rotateY(Math.PI / 2); put(B(g, M.roof), -6, f + 46, GZ + 3); }
    flat(new THREE.BoxGeometry(1.6, 2.6, .4), M.lit, -6, f + 42, GZ - 1.05);
    put(S(new THREE.CylinderGeometry(1.4, .8, 1.6, 8)), 7, f + 39.8, GZ + 4); flat(new THREE.ConeGeometry(1.1, 2.4, 6), M.lit, 7, f + 41.6, GZ + 4);
    // arrow loops, lanterns and the banner over the gate
    for (const x of [-10, 10]) { slit(x, f + 29, GZ - 11.15, 0); slit(x, f + 13, GZ - 11.15, 0, 3.2); }
    for (const s of [-1, 1]) { flat(new THREE.BoxGeometry(.3, .3, 1.6), M.dark, s * 7.4, f + 12.6, GZ - 11.8); flat(new THREE.BoxGeometry(1.1, 1.7, 1.1), M.lit, s * 7.4, f + 11.4, GZ - 12.4); }
    { const sh = new THREE.Shape(); sh.moveTo(-3, 0); sh.lineTo(0, 2.2); sh.lineTo(3, 0); sh.lineTo(3, 11); sh.lineTo(-3, 11); sh.lineTo(-3, 0);
      flat(new THREE.ShapeGeometry(sh), M.banner, 0, f + 23.2, GZ - 11.5, Math.PI); flat(new THREE.CircleGeometry(1.5, 14), M.lit, 0, f + 29.5, GZ - 11.6, Math.PI);
      flat(new THREE.BoxGeometry(7, .4, .4), M.dark, 0, f + 34.2, GZ - 11.5); }
    // drum turrets flanking the gate
    for (const s of [-1, 1]) { const x = s * 16.5, z = GZ - 8;
      put(B(new THREE.CylinderGeometry(6.5, 7.6, 96, 20)), x, f - 6, z);
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; put(S(new THREE.BoxGeometry(1.2, 2, 1.4)), x + Math.sin(a) * 6.9, f + 41, z + Math.cos(a) * 6.9, a); }
      put(S(new THREE.CylinderGeometry(7.9, 6.7, 2.4, 20)), x, f + 43.2, z);
      put(B(new THREE.CylinderGeometry(7.9, 7.9, 3.4, 20)), x, f + 46.1, z);
      put(B(new THREE.ConeGeometry(8.7, 16, 20), M.roof), x, f + 55.8, z);
      flat(new THREE.CylinderGeometry(.22, .22, 4, 5), M.dark, x, f + 65.5, z);
      put(S(new THREE.SphereGeometry(.7, 6, 4)), x, f + 64, z);
      for (const [a, y] of [[Math.PI, f + 6], [Math.PI + s * .9, f + 20], [Math.PI, f + 33], [s * Math.PI / 2, f + 27]]) onRound(x, z, 6.7, a, y, (px, py, pz, ry) => slit(px, py, pz, ry, 3.6));
    }

    // --- the keep: a round watchtower guarding the bridge head ---
    const KX = -34, KZ = -10;
    put(B(new THREE.CylinderGeometry(13.6, 17, 40, 24)), KX, -16, KZ);
    put(S(new THREE.CylinderGeometry(13.9, 13.9, 1.2, 24)), KX, 4.6, KZ);
    put(B(new THREE.CylinderGeometry(12, 13, 84, 24)), KX, 46, KZ);
    for (const y of [32, 62]) put(S(new THREE.CylinderGeometry(13.2 - (y - 4) / 84, 13.2 - (y - 4) / 84, 1.2, 24)), KX, y, KZ);
    for (const [a, y, lit] of [[1.2, 14, 0], [2.4, 22, 0], [-.6, 40, 0], [.4, 50, 1], [3.1, 46, 0], [1.6, 72, 0], [-1.6, 70, 1], [2.9, 78, 0]]) onRound(KX, KZ, 13.15 - (y - 4) / 84, a, y, (x, yy, z, ry) => window_(x, yy, z, ry, lit));
    for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283; put(S(new THREE.BoxGeometry(1.4, 2.6, 2)), KX + Math.sin(a) * 12.6, 86.6, KZ + Math.cos(a) * 12.6, a); }
    put(S(new THREE.CylinderGeometry(15.2, 12.6, 3, 24)), KX, 89.4, KZ);
    put(B(new THREE.CylinderGeometry(15.2, 15.2, 5, 24, 1, true)), KX, 93.4, KZ);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; put(B(new THREE.BoxGeometry(3.1, 3.4, 1.6)), KX + Math.sin(a) * 14.4, 97.6, KZ + Math.cos(a) * 14.4, a); }
    put(B(new THREE.ConeGeometry(12.6, 38, 24), M.roof), KX, 110, KZ);
    for (const a of [0.6, 2.7, 4.8]) { const x = KX + Math.sin(a) * 9, z = KZ + Math.cos(a) * 9; // dormers in the roof
      put(B(new THREE.BoxGeometry(3.4, 4, 3)), x, 101.5, z, a); put(B(new THREE.ConeGeometry(2.8, 3.4, 4).rotateY(Math.PI / 4), M.roof), x, 105.2, z, a);
      flat(new THREE.BoxGeometry(1.4, 2.4, .3), M.win, x + Math.sin(a) * 1.55, 101.3, z + Math.cos(a) * 1.55, a); }
    flat(new THREE.CylinderGeometry(.3, .3, 9, 5), M.dark, KX, 132, KZ);
    put(S(new THREE.SphereGeometry(1, 8, 6)), KX, 129.4, KZ);
    { const fl = new THREE.Shape(); fl.moveTo(0, 0); fl.lineTo(9, .6); fl.lineTo(7, 2.2); fl.lineTo(9, 3.8); fl.lineTo(0, 4.4); fl.lineTo(0, 0);
      const flag = flat(new THREE.ShapeGeometry(fl), M.banner, KX, 131.6, KZ, -.9); flag.userData.flag = true; outpost.userData.flag = flag; }
    // a stair turret clinging to the keep, and its door onto the courtyard
    { const x = KX + 10.5, z = KZ + 7;
      put(B(new THREE.CylinderGeometry(4.2, 4.6, 98, 14)), x, 41, z);
      put(S(new THREE.CylinderGeometry(5, 4.3, 1.6, 14)), x, 90.8, z);
      put(B(new THREE.ConeGeometry(5.2, 13, 14), M.roof), x, 98, z);
      for (let k = 0; k < 6; k++) { const a = .9 + k * .9; onRound(x, z, 4.45, a, 12 + k * 13, (px, py, pz, ry) => slit(px, py, pz, ry, 2.6)); }
      const a = Math.atan2(30, 22); onRound(KX, KZ, 13, a + .5, 4, (px, py, pz, ry) => { flat(new THREE.BoxGeometry(3.6, 7, .6), M.wood, px, py + 3.5, pz, ry); put(S(new THREE.TorusGeometry(2.2, .5, 4, 10, Math.PI)), px, py + 7, pz, ry);
        put(S(new THREE.BoxGeometry(5, 1, 2.4)), px + Math.sin(ry) * 1.2, py + .5, pz + Math.cos(ry) * 1.2, ry); }); }

    // --- curtain walls round a small courtyard, a postern to the road, one stretch fallen ---
    wall(-15.5, GZ + 6, -24.5, KZ - 7);
    wall(KX - 6, KZ + 11, -44, 38);
    wall(-44, 38, -6, 38); wall(6, 38, 26, 38);
    wall(26, 38, 26, 12); wall(26, 12, 26, -6, 4, 3.2, false); wall(26, -6, 26, GZ + 6); wall(26, GZ + 6, 15.5, GZ + 6);
    for (let i = 0; i < 9; i++) put(B(new THREE.BoxGeometry(1.6 + orn() * 2, 1 + orn() * 1.4, 1.6 + orn() * 2)), 26 + (orn() - .3) * 8, 4.6 + orn() * .6, -6 + orn() * 18, orn() * 3); // its rubble
    for (const x of [-5.6, 5.6]) put(B(new THREE.BoxGeometry(3, 30, 3.6)), x, -1, 38);
    put(B(new THREE.TorusGeometry(5.6, 1.5, 4, 12, Math.PI)), 0, 10.6, 38); put(S(new THREE.BoxGeometry(14.2, 1, 4.2)), 0, 17.6, 38);
    for (const [x, z] of [[-44, 38], [26, 38]]) { put(B(new THREE.CylinderGeometry(4.6, 5.4, 46, 14)), x, 1, z); put(S(new THREE.CylinderGeometry(5.6, 4.7, 1.4, 14)), x, 24.6, z); put(B(new THREE.ConeGeometry(6, 10, 14), M.roof), x, 30.2, z);
      onRound(x, z, 4.8, Math.atan2(x, z), 16, (px, py, pz, ry) => slit(px, py, pz, ry, 3)); }

    // --- inside: a barracks with a tiled roof, a well, stores, and a flagstone road ---
    put(B(new THREE.BoxGeometry(26, 11, 11)), -18, 5.5, 30.5);
    { const tri = new THREE.Shape(); tri.moveTo(-6.8, 0); tri.lineTo(6.8, 0); tri.lineTo(0, 6.5); tri.lineTo(-6.8, 0);
      const g = new THREE.ExtrudeGeometry(tri, { depth: 27.4, bevelEnabled: false }); g.translate(0, 0, -13.7); g.rotateY(Math.PI / 2); put(B(g, M.roof), -18, 11, 30.5); }
    put(B(new THREE.BoxGeometry(2.6, 8, 2.6)), -26, 15, 32); put(S(new THREE.BoxGeometry(3.2, .7, 3.2)), -26, 19.3, 32);
    for (const [x, lit] of [[-27, 0], [-21, 1], [-9, 0]]) { flat(new THREE.BoxGeometry(2.2, 3, .4), lit ? M.lit : M.win, x, 6.5, 24.9); put(S(new THREE.BoxGeometry(3, .5, .9)), x, 4.8, 24.9); }
    flat(new THREE.BoxGeometry(3.2, 6, .5), M.wood, -15, 3, 24.9); put(S(new THREE.BoxGeometry(4.2, 1, .8)), -15, 6.4, 24.9);
    put(B(new THREE.CylinderGeometry(2.6, 2.8, 2.6, 14)), 9, 1.3, 12); flat(new THREE.CircleGeometry(2.1, 14).rotateX(-Math.PI / 2), M.dark, 9, 2.62, 12);
    for (const x of [6.8, 11.2]) flat(new THREE.BoxGeometry(.4, 5, .4), M.wood, x, 4.6, 12); flat(new THREE.BoxGeometry(5.2, .4, .4), M.wood, 9, 7, 12);
    for (const [x, z] of [[18, 26], [20.5, 27], [19, 29.5], [-38, 20]]) put(B(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 10), M.wood), x, 1.3, z);
    for (const [x, z, s] of [[16, 30, 2.6], [21, 31.5, 2.2], [20.6, 31.5, 1.6]]) put(B(new THREE.BoxGeometry(s, s, s), M.wood), x, s / 2 + (s < 2 ? 2.2 : 0), z, orn());
    put(S(new THREE.BoxGeometry(7, .5, 80), M.stone), 0, .35, -2);
    for (let i = 0; i < 26; i++) put(S(new THREE.BoxGeometry(2 + orn() * 2, .5, 2 + orn() * 2), M.stone), (orn() - .5) * 8, .4, 44 + i * 5 + (orn() - .5) * 2, orn()); // the road on down the spur
  }

  // ---------- the bridge ----------
  const bridge = new THREE.Group(); scene.add(bridge);
  { const z0 = 196, z1 = WZ - 46, span = 27, n = Math.round((z1 - z0) / span);
    const deck = inked(new THREE.BoxGeometry(5, 3, z1 - z0)); deck.position.set(0, DECK, (z0 + z1) / 2); bridge.add(deck);
    for (let i = 0; i <= n; i++) { const z = z0 + i * span, g = H(0, z), h = DECK - g + 30; if (h < 8) continue;
      bridge.add(at(inked(new THREE.BoxGeometry(3.2, h, 3.2)), 0, g - 30 + h / 2, z));
      if (h > 40) bridge.add(at(inked(new THREE.BoxGeometry(5.6, 6, 5.6), M.stone2), 0, g + 3, z)); }
    // two tiers of arches between the piers; a few have fallen
    for (const [y, tube] of [[DECK - 1.5, 1.1], [DECK - 82, .9], [DECK - 164, .8], [DECK - 246, .8], [DECK - 328, .8]]) for (let i = 0; i < n; i++) {
      const z = z0 + (i + .5) * span; if (H(0, z) > y - 12 || (y < DECK - 10 && rnd() < .22)) continue;
      const a = inked(new THREE.TorusGeometry(span / 2 - 1.6, tube, 5, 14, Math.PI), M.stone, 30); a.rotation.y = Math.PI / 2; a.position.set(0, y - span / 2 + 1.6, z); bridge.add(a);
      if (y < DECK - 10) bridge.add(at(inked(new THREE.BoxGeometry(2.4, 2.2, span)), 0, y + 1, z)); }
    // the parapets, broken in places
    for (let i = 0; i < n; i++) for (const x of [-2.2, 2.2]) if (rnd() > .25) bridge.add(at(inked(new THREE.BoxGeometry(.6, 2.2, span * (.5 + rnd() * .5))), x, DECK + 2.6, z0 + (i + .5) * span));
  }

  // ---------- clouds: a collar round the tower's middle, and banks over the valleys ----------
  const clouds = new THREE.Group(); scene.add(clouds);
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  function cloud(x, y, z, s, n) {
    const g = new THREE.Group(); g.position.set(x, y, z);
    for (let i = 0; i < n; i++) { const r = s * (.45 + rnd() * .55), px = (rnd() - .5) * s * 2.6, pz = (rnd() - .5) * s * 1.4, py = (rnd() - .3) * s * .35;
      const m = new THREE.Mesh(puffGeo, M.cloud); m.scale.set(r * 1.5, r * .7, r); m.position.set(px, py, pz); g.add(m);
      const h = new THREE.Mesh(puffGeo, M.hull); h.scale.set(r * 1.5 + 2.4, r * .7 + 2.4, r + 2.4); h.position.copy(m.position); g.add(h); }
    g.rotation.y = rnd() * 6.283; clouds.add(g); return g;
  }
  for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283 + rnd() * .2, d = 200 + rnd() * 200; cloud(Math.cos(t) * d, 1000 + rnd() * 110, Math.sin(t) * d, 16 + rnd() * 20, 6); }
  for (let i = 0; i < 12; i++) { const t = rnd() * 6.283, d = 140 + rnd() * 180; cloud(Math.cos(t) * d, 2100 + rnd() * 90, Math.sin(t) * d, 14 + rnd() * 16, 5); }
  for (let i = 0; i < 46; i++) { const t = rnd() * 6.283, d = 700 + rnd() * 3800; cloud(Math.cos(t) * d, 480 + rnd() * 420 + d * .08, Math.sin(t) * d, 40 + rnd() * 70, 8); }

  // ---------- a dragon wheeling round the tower ----------
  const dragon = new THREE.Group(); scene.add(dragon);
  const dm = new THREE.MeshBasicMaterial({ color: L.ink, side: THREE.DoubleSide });
  { const body = new THREE.Mesh(new THREE.ConeGeometry(3, 46, 6).rotateX(Math.PI / 2), dm); dragon.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(1.6, 40, 5).rotateX(-Math.PI / 2), dm); tail.position.z = -40; dragon.add(tail); }
  const wing = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 10, 0, 0, -14, s * 56, 0, -22, 0, 0, 10, s * 56, 0, -22, s * 34, 0, 6], 3)); const m = new THREE.Mesh(g, dm); dragon.add(m); return m; };
  const wl = wing(-1), wr = wing(1);

  // ---------- looks ----------
  function look(k) {
    L = LOOKS[k];
    skyU.top.value.set(L.sky[0]); skyU.bot.value.set(L.sky[1]); scene.fog.color.set(L.fog);
    for (const [m, c] of [[M.stone, L.stone], [M.stone2, L.stone2], [M.line, L.ink], [M.win, L.win], [M.lit, L.lit], [M.cloud, L.cloud], [M.hull, L.ink], [M.dark, L.ink], [dm, L.ink], [M.glow, L.glow], [M.banner, L.banner], [M.wood, L.wood]]) m.color.set(c);
    const ink = +(k === 'ink'); M.brick.map = TEX.brick[ink]; M.roof.map = TEX.tile[ink];
    hemi.color.set(L.amb[0]); hemi.groundColor.set(L.amb[1]); hemi.intensity = L.amb[2] * LI; sun.color.set(L.sun); sun.intensity = L.sunI * LI; sun.position.set(...L.sunPos);
    M.cloud.emissive.set(L.cloudE); stars.visible = moon.visible = !!L.stars; paintLand();
  }

  // ---------- viewpoints ----------
  const VIEWS = [
    { k: 'valley', name: 'Valley', t: [0, 700, 330], p: [1350, 420, 860] },
    { k: 'watch', name: 'Watchtower', t: [0, 380, 260], p: [170, WY + 150, WZ + 250] },
    { k: 'gate', name: 'Gatehouse', t: [-10, WY + 32, WZ - 8], p: [-150, WY + 40, WZ - 140] },
    { k: 'bridge', name: 'Bridge', t: [0, DECK + 70, 170], p: [26, DECK + 34, 560] },
    { k: 'clouds', name: 'Clouds', t: [0, 1500, 0], p: [-760, 1050, 700] },
    { k: 'crown', name: 'Crown', t: [0, 3180, 0], p: [760, 3560, -620] },
  ];

  function tick(dt, T) {
    for (const f of floaters) { f.t += f.sp * dt; f.b.position.set(Math.cos(f.t) * f.r, f.y + Math.sin(T * .5 + f.r) * 6, Math.sin(f.t) * f.r); f.b.rotation.y += f.sp2 * dt * .3; f.b.rotation.x += f.sp2 * dt * .2; }
    outpost.userData.flag.rotation.y = -.9 + Math.sin(T * 1.7) * .18;
    clouds.rotation.y = T * .004; halos.forEach((h, i) => h.rotation.z = T * (i % 2 ? -.05 : .04));
    const a = T * .09, flap = Math.sin(T * 3.2) * .5;
    dragon.position.set(Math.cos(a) * 700, 1850 + Math.sin(T * .4) * 80, Math.sin(a) * 700); dragon.rotation.set(0, -a, .25); wl.rotation.z = flap; wr.rotation.z = -flap;
  }
  function dispose() {
    const mats = new Set();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => mats.add(m)); });
    mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
    for (const t of [...TEX.brick, ...TEX.tile]) t.dispose();
  }
  look(firstLook);
  return { scene, look, tick, dispose, H, VIEWS, TOP, DECK, WZ, WY, sun };
}
