// MOCK-UP: the changes public/3d/world.js and public/3d/ui.js would need for the centre tower.
// Nothing here edits the game. shots.mjs serves patched copies of the two files to a local copy of the
// game through Playwright, and `node mockups/centre-tower/patch.mjs` writes the changes out as diffs.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
function rep(s, a, b) { if (s.split(a).length !== 2) throw new Error('patch anchor not found once: ' + a.slice(0, 80)); return s.replace(a, () => b); }

export function patchWorld(s) {
  s = rep(s, "import { buildTower } from './tower.js';\n", "import { buildTower } from './tower.js';\nimport { buildCentreTower } from './centre-tower.js';\n");
  // the dais and rune disc become a function, so the menus can stand the tower on them too
  const a = s.indexOf('  const dais = new THREE.Mesh('), b = s.indexOf('g.add(disc); }\n', a) + 'g.add(disc); }\n'.length;
  if (a < 0 || b < a) throw new Error('dais block not found');
  const daisCode = s.slice(a, b);
  s = s.slice(0, a) + `  daisInto(g, L);
  // the Dragon Tower in miniature, behind the foe's frame, so the frame hangs on its face like a banner
  st.ctw = buildCentreTower(THREE, { glow: st.tex.glow });
  st.ctwPivot = new THREE.Group(); st.ctwPivot.position.y = -.14; st.ctwPivot.add(st.ctw.g); g.add(st.ctwPivot);
  st.ctw.g.position.z = -clamp(L.Rin - .76, .42, .8);
  crisp(st.ctwPivot); st.ctwPivot.traverse(o => (o.userData.ct = 1));
` + s.slice(b);
  s = rep(s, '// ---------- cards on the table ----------', `// The stone dais in the middle of the ring, with a rune disc on it, so its turning can be seen.
function daisInto(g, L) {
${daisCode}}

// Would the centre tower cover an enemy card from where the camera is? Then it fades.
const _p = new THREE.Vector3(), _c = new THREE.Vector3();
function screenRect(pts) { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const p of pts) { p.project(camera); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return { x0, y0, x1, y1 }; }
function ctwCovers() {
  const g = st.ctw.g; g.updateWorldMatrix(true, false);
  const pts = []; for (const x of [-.66, .66]) for (const y of [0, 4.1]) for (const z of [-.66, .66]) pts.push(new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld));
  const T = screenRect(pts), dT = g.getWorldPosition(_c).distanceTo(camera.position), L = st.layout, R = Math.max(L.ew, L.eh) / 2;
  for (const v of st.units.values()) {
    if (v.side !== 'e' || !v.g.visible) continue;
    v.g.getWorldPosition(_p); if (_p.distanceTo(camera.position) < dT) continue;
    const C = screenRect([[R, 0], [-R, 0], [0, R], [0, -R]].map(([dx, dz]) => new THREE.Vector3(_p.x + dx, _p.y, _p.z + dz)));
    const w = Math.min(T.x1, C.x1) - Math.max(T.x0, C.x0), h = Math.min(T.y1, C.y1) - Math.max(T.y0, C.y0);
    if (w > 0 && h > 0 && w * h > .15 * (C.x1 - C.x0) * (C.y1 - C.y0)) return true;
  }
  return false;
}

// ---------- cards on the table ----------`);
  s = rep(s, "  if (st.foe) { st.foe.g.parent.remove(st.foe.g); st.foe = null; }\n  st.fires = st.fires.filter(f => !f.local);",
    "  if (st.foe) { st.foe.g.parent.remove(st.foe.g); st.foe = null; }\n  if (st.ctw) { st.ctw.dispose(); st.ctw = null; }\n  st.fires = st.fires.filter(f => !f.local);");
  s = rep(s, "    if (st.foe) { st.foe.g.parent.remove(st.foe.g); st.foe = null; st.foeId = null; st.fires = st.fires.filter(f => !f.local); }",
    "    if (st.foe) { st.foe.g.parent.remove(st.foe.g); st.foe = null; st.foeId = null; st.fires = st.fires.filter(f => !f.local); }\n    if (st.ctw) { st.ctw.dispose(); st.ctw = null; }");
  // spaces behind the tower stay usable: it fades instead of hiding them
  s = rep(s, "st.foe.g.traverse(o => { if (o.isMesh && o.visible) m.push(o); });", "st.foe.g.traverse(o => { if (o.isMesh && o.visible && !o.userData.ct) m.push(o); });");
  // game state
  s = rep(s, "  if (o.foe && (o.foe !== st.foeId || !st.foe)) { st.foeId = o.foe; st.foeName = o.foeName; buildFoe(o.foe); }\n",
    `  if (o.foe && (o.foe !== st.foeId || !st.foe)) { st.foeId = o.foe; st.foeName = o.foeName; buildFoe(o.foe); }
  if (st.ctw) {
    st.ctw.setRun(o.run && o.run.mode === 'run' ? o.run.stop : null); st.ctw.setBoss(!!o.boss);
    st.ctw.setLife(G.emax ? G.elife / G.emax : 1); st.ctw.setResult(G.phase === 'won' || G.phase === 'lost' ? G.phase : null);
  }
`);
  s = rep(s, "    } else if (e.k === 'life') {", "    } else if (e.k === 'phase') {\n      if (st.ctw) later(wait, () => st.ctw && st.ctw.flare());\n    } else if (e.k === 'life') {");
  // menus: the tower on a dais, turning with the ring, with the dragon's heart floating in its crown
  s = rep(s, `  if (on && !st.heart) {
    const g = new THREE.Group(); g.position.y = 2.2;`, `  if (on && !st.heart) {
    const tg = new THREE.Group(); st.ring.add(tg); daisInto(tg, st.layout);
    const T = buildCentreTower(THREE, { glow: st.tex.glow }); T.g.position.y = -.14; tg.add(T.g); st.menuTower = T; st.menuTowerG = tg;
    const g = new THREE.Group(); g.position.y = T.crownY + .42; g.scale.setScalar(.26);`);
  s = rep(s, "    scene.add(g); st.heart = { g, m };", "    T.g.add(g); crisp(T.g); st.heart = { g, m, y0: g.position.y };");
  s = rep(s, "  if (st.heart) st.heart.g.visible = on;", "  if (st.heart) { st.heart.g.visible = on; st.menuTowerG.visible = on; }");
  s = rep(s, "st.heart.g.position.y = 2.2 + Math.sin(st.t * 1.2) * .18; }",
    "st.heart.g.position.y = st.heart.y0 + Math.sin(st.t * 1.2) * .06; st.menuTower.update(dt, st.t); }");
  s = rep(s, "  if (st.foe && camera) {\n", `  if (st.ctw) {
    st.ctwPivot.rotation.y = st.foe ? st.foe.fr.rotation.y : 0; st.ctw.update(dt, st.t);
    if (st.mode === 'battle') st.ctw.setFade(ctwCovers() ? .3 : 1);
  }
  if (st.foe && camera) {
`);
  return s;
}
export function patchUi(s) {
  return rep(s, "gid: (S.run ? S.run.stop : '') + ':' + G.enc + ':' + G.seats.join(''), focus: E.lanesOf(G, UI.pi) });",
    "gid: (S.run ? S.run.stop : '') + ':' + G.enc + ':' + G.seats.join(''), focus: E.lanesOf(G, UI.pi), run: S.run ? { mode: S.run.mode, stop: S.run.stop } : null, boss: !!enc.boss });");
}
// only for taking the pictures: a fixed camera, and a one-player (non-wrapping) board from the local setup
export function mockHooks(world, ui) {
  world = rep(world, "function placeCamera(dt) {\n  const L = st.layout;\n", "function placeCamera(dt) {\n  const L = st.layout;\n  if (W._cam) { const o = W._cam; camera.position.set(...o.p); camera.lookAt(...o.t); camera.fov = o.fov || 36; camera.updateProjectionMatrix(); return; }\n");
  world = rep(world, "W.pixel = () => st.pxMode;", "W.pixel = () => st.pxMode;\nW._st = st;");
  ui = rep(ui, "S.setup.n = Math.max(2, Math.min(4, S.setup.n || 2));", "S.setup.n = Math.max(window.MOCK_SOLO ? 1 : 2, Math.min(4, S.setup.n || 2));");
  return [world, ui];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tmp = mkdtempSync(join(tmpdir(), 'ctw-'));
  for (const [f, fn, out] of [['public/3d/world.js', patchWorld, 'world.js.diff'], ['public/3d/ui.js', patchUi, 'ui.js.diff']]) {
    const src = readFileSync(join(ROOT, f), 'utf8'); writeFileSync(join(tmp, 'a'), src); writeFileSync(join(tmp, 'b'), fn(src));
    let d = ''; try { execSync(`diff -u --label a/${f} --label b/${f} ${join(tmp, 'a')} ${join(tmp, 'b')}`); } catch (e) { d = e.stdout.toString(); }
    writeFileSync(join(ROOT, 'mockups/centre-tower', out), d); console.log('wrote', out, d.split('\n').length, 'lines');
  }
}
