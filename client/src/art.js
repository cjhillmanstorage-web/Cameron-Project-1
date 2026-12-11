// Procedural SVG card art. Every card names a motif; the motif is drawn as a
// silhouette over a faction-tinted scene, so 100+ cards look distinct without
// shipping image files. Viewbox is 100×100; `c` = faction light, `d` = dark.
import { CARDS, FACTIONS } from '../../shared/cards.js';

const M = {
  // --- Wanderers
  wanderer: (c) => `<circle cx="50" cy="30" r="9" fill="${c}"/><path d="M36 92 L40 52 Q50 40 60 52 L64 92 Z" fill="${c}"/><path d="M33 26 Q50 8 67 26 L60 28 Q50 18 40 28Z" fill="#000" opacity=".55"/><path d="M68 40 L74 92" stroke="${c}" stroke-width="3"/>`,
  shield: (c, d) => `<path d="M50 14 L78 24 Q78 64 50 88 Q22 64 22 24 Z" fill="${c}"/><path d="M50 22 L70 30 Q70 60 50 78 Q30 60 30 30 Z" fill="${d}"/><path d="M50 30 v40 M36 44 h28" stroke="${c}" stroke-width="5"/>`,
  sword: (c) => `<path d="M50 8 L56 20 L56 64 L44 64 L44 20 Z" fill="${c}"/><rect x="34" y="64" width="32" height="6" rx="2" fill="${c}"/><rect x="47" y="70" width="6" height="16" fill="#6b4a2a"/><circle cx="50" cy="90" r="4" fill="${c}"/><path d="M50 14 v48" stroke="#fff" stroke-width="1.5" opacity=".6"/>`,
  potion: (c) => `<path d="M42 14 h16 v16 Q76 40 74 64 Q72 90 50 90 Q28 90 26 64 Q24 40 42 30 Z" fill="${c}" opacity=".9"/><path d="M30 62 Q50 54 70 62 Q70 86 50 86 Q30 86 30 62Z" fill="#e2416b"/><rect x="40" y="9" width="20" height="7" rx="2" fill="#8a6a44"/><circle cx="40" cy="70" r="3" fill="#fff" opacity=".7"/>`,
  rift: (c) => `<path d="M50 6 Q30 30 46 50 Q62 70 50 94 Q70 70 56 50 Q42 30 50 6Z" fill="${c}"/><ellipse cx="50" cy="50" rx="10" ry="34" fill="#fff" opacity=".35"/><circle cx="30" cy="30" r="2" fill="${c}"/><circle cx="72" cy="66" r="3" fill="${c}"/><circle cx="68" cy="24" r="1.5" fill="#fff"/>`,
  tome: (c, d) => `<path d="M16 30 Q34 22 50 32 Q66 22 84 30 L84 80 Q66 72 50 82 Q34 72 16 80 Z" fill="${c}"/><path d="M50 32 V82" stroke="${d}" stroke-width="2"/><path d="M24 40 Q34 36 44 42 M24 50 Q34 46 44 52 M56 42 Q66 36 76 40 M56 52 Q66 46 76 50" stroke="${d}" stroke-width="2" fill="none"/><circle cx="50" cy="20" r="6" fill="${c}" opacity=".6"/>`,
  banner: (c, d) => `<rect x="24" y="8" width="4" height="86" fill="#8a6a44"/><path d="M28 12 H76 L68 30 L76 48 H28 Z" fill="${c}"/><path d="M44 22 L50 34 L56 22" stroke="${d}" stroke-width="4" fill="none"/>`,
  // --- Neon Grid
  drone: (c) => `<ellipse cx="50" cy="52" rx="18" ry="10" fill="${c}"/><circle cx="50" cy="52" r="5" fill="#ff3b6b"/><path d="M32 48 L16 40 M68 48 L84 40 M32 56 L18 66 M68 56 L82 66" stroke="${c}" stroke-width="3"/><ellipse cx="16" cy="38" rx="9" ry="2" fill="${c}" opacity=".7"/><ellipse cx="84" cy="38" rx="9" ry="2" fill="${c}" opacity=".7"/><ellipse cx="18" cy="68" rx="9" ry="2" fill="${c}" opacity=".7"/><ellipse cx="82" cy="68" rx="9" ry="2" fill="${c}" opacity=".7"/>`,
  mech: (c, d) => `<rect x="36" y="12" width="28" height="20" rx="4" fill="${c}"/><rect x="42" y="18" width="16" height="6" fill="#ff3b6b"/><path d="M28 34 H72 L76 62 H24 Z" fill="${c}"/><rect x="12" y="34" width="14" height="34" rx="4" fill="${c}"/><rect x="74" y="34" width="14" height="34" rx="4" fill="${c}"/><rect x="32" y="62" width="12" height="30" fill="${c}"/><rect x="56" y="62" width="12" height="30" fill="${c}"/><circle cx="50" cy="46" r="6" fill="${d}"/><circle cx="50" cy="46" r="3" fill="#7ff"/>`,
  bolt: (c) => `<path d="M58 6 L26 54 H46 L38 94 L74 42 H54 Z" fill="${c}"/><path d="M58 6 L26 54 H46 L38 94 L74 42 H54 Z" fill="none" stroke="#fff" stroke-width="1.5" opacity=".7"/>`,
  hacker: (c, d) => `<path d="M26 92 Q26 56 50 52 Q74 56 74 92Z" fill="${c}"/><path d="M30 40 Q30 12 50 12 Q70 12 70 40 Q70 54 50 56 Q30 54 30 40Z" fill="${d}" stroke="${c}" stroke-width="2"/><rect x="36" y="32" width="28" height="7" rx="3" fill="#ff3b6b"/><path d="M20 80 H80 V86 H20Z" fill="${c}" opacity=".6"/><path d="M38 18 l4 6 M48 16 l2 7 M58 18 l-3 6" stroke="${c}" stroke-width="1.5"/>`,
  tank: (c, d) => `<rect x="14" y="62" width="72" height="18" rx="9" fill="${d}" stroke="${c}" stroke-width="3"/><path d="M20 62 L28 44 H72 L80 62Z" fill="${c}"/><rect x="34" y="32" width="30" height="14" rx="4" fill="${c}"/><rect x="62" y="36" width="30" height="5" fill="${c}"/><circle cx="26" cy="71" r="4" fill="${c}"/><circle cx="50" cy="71" r="4" fill="${c}"/><circle cx="74" cy="71" r="4" fill="${c}"/>`,
  chip: (c, d) => `<rect x="28" y="28" width="44" height="44" rx="4" fill="${c}"/><rect x="38" y="38" width="24" height="24" fill="${d}"/><path d="M34 28 v-12 M44 28 v-12 M56 28 v-12 M66 28 v-12 M34 72 v12 M44 72 v12 M56 72 v12 M66 72 v12 M28 34 h-12 M28 44 h-12 M28 56 h-12 M28 66 h-12 M72 34 h12 M72 44 h12 M72 56 h12 M72 66 h12" stroke="${c}" stroke-width="3"/><circle cx="50" cy="50" r="5" fill="#7ff"/>`,
  // --- Avalon
  helm: (c, d) => `<path d="M26 60 Q24 18 50 14 Q76 18 74 60 L66 84 H34 Z" fill="${c}"/><path d="M34 44 H66 V50 H54 V72 H46 V50 H34Z" fill="${d}"/><path d="M50 14 Q58 4 70 8 Q62 12 56 18" fill="#c0392b"/>`,
  giant: (c, d) => `<circle cx="50" cy="22" r="12" fill="${c}"/><path d="M22 92 L26 44 Q50 30 74 44 L78 92Z" fill="${c}"/><path d="M26 46 L10 74 L18 78 L32 56Z M74 46 L90 74 L82 78 L68 56Z" fill="${c}"/><circle cx="45" cy="20" r="2" fill="${d}"/><circle cx="55" cy="20" r="2" fill="${d}"/><path d="M40 58 L60 58 M36 70 L64 70" stroke="${d}" stroke-width="3" opacity=".6"/>`,
  fairy: (c) => `<path d="M50 50 Q20 14 12 34 Q10 54 50 52Z M50 50 Q80 14 88 34 Q90 54 50 52Z" fill="${c}" opacity=".55"/><path d="M50 54 Q28 80 22 66 Q22 56 50 54Z M50 54 Q72 80 78 66 Q78 56 50 54Z" fill="${c}" opacity=".4"/><circle cx="50" cy="36" r="6" fill="#fff"/><path d="M46 44 H54 L56 74 H44Z" fill="#fff"/><circle cx="30" cy="20" r="1.5" fill="#fff"/><circle cx="74" cy="80" r="2" fill="#fff"/>`,
  bow: (c) => `<path d="M30 10 Q80 50 30 90" stroke="${c}" stroke-width="5" fill="none"/><path d="M30 10 V90" stroke="#fff" stroke-width="1.2"/><path d="M18 50 H86" stroke="${c}" stroke-width="3"/><path d="M86 50 L76 44 V56Z" fill="${c}"/><path d="M18 50 l-6 -5 M18 50 l-6 5" stroke="${c}" stroke-width="2"/>`,
  castle: (c, d) => `<path d="M14 92 V40 H24 V32 H32 V40 H40 V32 H48 V40 H52 V32 H60 V40 H68 V32 H76 V40 H86 V92Z" fill="${c}"/><rect x="40" y="14" width="20" height="26" fill="${c}"/><path d="M40 14 L50 4 L60 14Z" fill="${c}"/><path d="M42 92 V70 Q50 60 58 70 V92Z" fill="${d}"/><rect x="24" y="52" width="6" height="10" fill="${d}"/><rect x="70" y="52" width="6" height="10" fill="${d}"/>`,
  grail: (c) => `<path d="M30 20 H70 Q70 52 50 56 Q30 52 30 20Z" fill="${c}"/><rect x="46" y="56" width="8" height="18" fill="${c}"/><path d="M34 86 Q50 70 66 86Z" fill="${c}"/><ellipse cx="50" cy="20" rx="20" ry="4" fill="#fff" opacity=".5"/><path d="M50 4 V14 M40 8 L44 14 M60 8 L56 14" stroke="#fff" stroke-width="2" opacity=".8"/>`,
  // --- Abyssal Order
  cultist: (c, d) => `<path d="M50 10 L72 50 L80 92 H20 L28 50Z" fill="${d}" stroke="${c}" stroke-width="2"/><path d="M40 36 Q50 26 60 36 L58 50 H42Z" fill="#000"/><circle cx="45" cy="42" r="1.8" fill="${c}"/><circle cx="55" cy="42" r="1.8" fill="${c}"/><circle cx="50" cy="70" r="8" fill="none" stroke="${c}" stroke-width="2"/><path d="M50 62 V78 M42 70 H58" stroke="${c}" stroke-width="1.5"/>`,
  tentacle: (c) => `<path d="M20 96 Q10 60 34 50 Q56 40 40 24 Q30 14 44 8 Q36 20 48 28 Q64 42 44 58 Q30 70 36 96Z" fill="${c}"/><path d="M64 96 Q56 70 74 58 Q88 48 78 34 Q92 44 86 60 Q76 74 80 96Z" fill="${c}" opacity=".75"/><circle cx="38" cy="62" r="2.5" fill="#fff" opacity=".6"/><circle cx="42" cy="46" r="2" fill="#fff" opacity=".6"/><circle cx="46" cy="34" r="1.6" fill="#fff" opacity=".6"/>`,
  detective: (c, d) => `<path d="M24 92 Q24 58 50 54 Q76 58 76 92Z" fill="${c}"/><path d="M42 54 L50 70 L58 54" fill="${d}"/><circle cx="50" cy="40" r="12" fill="${d}"/><path d="M22 32 Q50 24 78 32 L74 36 H26Z" fill="${c}"/><path d="M34 32 Q36 14 50 14 Q64 14 66 32Z" fill="${c}"/><rect x="34" y="27" width="32" height="4" fill="${d}"/><path d="M60 46 l12 -2" stroke="#ffcf66" stroke-width="2"/><circle cx="73" cy="44" r="1.6" fill="#ff8a3d"/>`,
  eye: (c) => `<path d="M8 50 Q50 8 92 50 Q50 92 8 50Z" fill="${c}"/><circle cx="50" cy="50" r="18" fill="#1a0b26"/><ellipse cx="50" cy="50" rx="5" ry="15" fill="${c}"/><circle cx="56" cy="44" r="3" fill="#fff"/><path d="M14 30 L22 38 M86 30 L78 38 M50 10 V18" stroke="${c}" stroke-width="2"/>`,
  // --- Celestial Court
  ninja: (c, d) => `<path d="M24 92 Q26 56 50 52 Q74 56 76 92Z" fill="${d}" stroke="${c}" stroke-width="2"/><circle cx="50" cy="34" r="16" fill="${d}" stroke="${c}" stroke-width="2"/><rect x="34" y="30" width="32" height="7" rx="3" fill="${c}"/><circle cx="44" cy="33" r="1.6" fill="#000"/><circle cx="56" cy="33" r="1.6" fill="#000"/><path d="M66 30 Q80 26 88 34 M66 34 Q78 34 84 42" stroke="${c}" stroke-width="2" fill="none"/><path d="M70 60 L90 40" stroke="#ddd" stroke-width="3"/>`,
  katana: (c) => `<path d="M18 86 Q50 50 86 12 L88 16 Q54 54 24 90Z" fill="#e8eef0"/><path d="M18 86 L10 94 L14 98 L24 90Z" fill="${c}"/><rect x="20" y="80" width="12" height="4" transform="rotate(-45 26 82)" fill="#c9a227"/><path d="M24 82 Q54 50 86 14" stroke="#fff" stroke-width="1" opacity=".8"/>`,
  monk: (c, d) => `<circle cx="50" cy="28" r="12" fill="#f0c89a"/><path d="M20 92 Q24 46 50 44 Q76 46 80 92Z" fill="${c}"/><path d="M50 44 L36 92 M50 44 L70 92" stroke="${d}" stroke-width="3" opacity=".6"/><circle cx="50" cy="62" r="5" fill="#f0c89a"/><path d="M30 60 Q40 72 50 62 Q60 72 70 60" stroke="#f0c89a" stroke-width="5" fill="none"/><circle cx="50" cy="28" r="18" fill="none" stroke="${c}" stroke-width="1.5" opacity=".7"/>`,
  fox: (c) => `<path d="M30 20 L38 40 L62 40 L70 20 L60 34 H40Z" fill="${c}"/><path d="M30 40 Q50 30 70 40 L50 66Z" fill="${c}"/><path d="M42 48 L46 46 M58 48 L54 46" stroke="#000" stroke-width="2"/><path d="M50 66 Q20 70 14 92 M50 66 Q40 80 34 96 M50 66 Q60 82 66 96 M50 66 Q80 70 86 92" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none" opacity=".75"/>`,
  lotus: (c) => `<path d="M50 20 Q62 44 50 70 Q38 44 50 20Z" fill="${c}"/><path d="M50 70 Q30 56 22 34 Q42 40 50 70Z M50 70 Q70 56 78 34 Q58 40 50 70Z" fill="${c}" opacity=".8"/><path d="M50 70 Q24 72 10 58 Q32 52 50 70Z M50 70 Q76 72 90 58 Q68 52 50 70Z" fill="${c}" opacity=".6"/><ellipse cx="50" cy="78" rx="30" ry="5" fill="#fff" opacity=".2"/>`,
  kappa: (c, d) => `<ellipse cx="50" cy="64" rx="24" ry="26" fill="${c}"/><ellipse cx="50" cy="66" rx="16" ry="18" fill="${d}" opacity=".5"/><circle cx="50" cy="32" r="16" fill="${c}"/><ellipse cx="50" cy="20" rx="10" ry="4" fill="#9ad8ff"/><path d="M40 20 l-4 -6 M60 20 l4 -6 M50 16 v-6" stroke="${c}" stroke-width="2"/><circle cx="44" cy="34" r="2.5" fill="#000"/><circle cx="56" cy="34" r="2.5" fill="#000"/><path d="M44 42 Q50 46 56 42" stroke="#000" stroke-width="2" fill="none"/>`,
  dragon: (c) => `<path d="M14 80 Q30 40 50 60 Q70 80 80 50 Q86 30 70 20 Q80 34 70 42 Q60 50 52 40 Q40 22 24 40 Q14 52 14 80Z" fill="${c}"/><circle cx="72" cy="26" r="2" fill="#000"/><path d="M78 22 Q92 16 94 6 M74 18 Q84 8 80 2" stroke="${c}" stroke-width="2" fill="none"/><path d="M30 46 l-4 -8 M40 40 l-2 -9 M54 48 l2 -8" stroke="${c}" stroke-width="3"/>`,
  oni: (c, d) => `<path d="M26 40 Q26 14 50 14 Q74 14 74 40 Q74 70 50 74 Q26 70 26 40Z" fill="#c0392b"/><path d="M30 20 L22 4 L36 16Z M70 20 L78 4 L64 16Z" fill="#f4e7c6"/><path d="M34 34 L46 38 M66 34 L54 38" stroke="#000" stroke-width="3"/><circle cx="40" cy="42" r="3" fill="#ffde59"/><circle cx="60" cy="42" r="3" fill="#ffde59"/><path d="M36 58 Q50 66 64 58" stroke="#000" stroke-width="3" fill="none"/><path d="M40 58 l2 6 M60 58 l-2 6" stroke="#fff" stroke-width="2"/><path d="M20 92 Q30 74 50 74 Q70 74 80 92Z" fill="${c}"/>`,
  torii: (c) => `<path d="M10 24 Q50 14 90 24 L88 32 Q50 24 12 32Z" fill="#d23a2a"/><rect x="18" y="38" width="64" height="6" fill="#d23a2a"/><rect x="26" y="30" width="8" height="64" fill="#d23a2a"/><rect x="66" y="30" width="8" height="64" fill="#d23a2a"/><rect x="46" y="32" width="8" height="10" fill="#d23a2a"/><circle cx="50" cy="66" r="12" fill="${c}" opacity=".5"/>`,
  monkey: (c, d) => `<circle cx="50" cy="32" r="14" fill="#b07a3c"/><ellipse cx="50" cy="36" rx="9" ry="8" fill="#f0c89a"/><circle cx="36" cy="30" r="5" fill="#f0c89a"/><circle cx="64" cy="30" r="5" fill="#f0c89a"/><path d="M34 22 Q50 14 66 22" stroke="#ffd34d" stroke-width="3" fill="none"/><path d="M26 92 Q30 52 50 50 Q70 52 74 92Z" fill="${c}"/><path d="M10 82 L90 22" stroke="#c9a227" stroke-width="5"/><circle cx="46" cy="34" r="1.6" fill="#000"/><circle cx="54" cy="34" r="1.6" fill="#000"/>`,
  sun: (c) => `<circle cx="50" cy="50" r="18" fill="${c}"/><g stroke="${c}" stroke-width="4">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="50" y1="22" x2="50" y2="8" transform="rotate(${a} 50 50)"/>`).join('')}</g><circle cx="50" cy="50" r="10" fill="#fff" opacity=".5"/>`,
};

// Scenery layers drawn behind the motif, per faction.
const SCENE = {
  neutral: (c) => `<path d="M0 72 Q25 60 50 70 T100 66 V100 H0Z" fill="${c}" opacity=".18"/><circle cx="78" cy="22" r="9" fill="${c}" opacity=".2"/>`,
  chrome: (c) => `<g opacity=".22" stroke="${c}" stroke-width=".6">${[60, 66, 74, 84, 96].map(y => `<line x1="0" y1="${y}" x2="100" y2="${y}"/>`).join('')}${[-60, -30, 0, 30, 60].map(x => `<line x1="50" y1="56" x2="${50 + x * 3}" y2="100"/>`).join('')}</g><path d="M0 56 V30 H8 V40 H14 V22 H22 V46 H30 V34 H36 V56 M64 56 V36 H70 V18 H78 V40 H86 V28 H94 V56" fill="${c}" opacity=".14"/>`,
  avalon: (c) => `<path d="M0 74 L20 52 L34 64 L56 40 L76 62 L90 50 L100 60 V100 H0Z" fill="${c}" opacity=".16"/><circle cx="22" cy="20" r="10" fill="${c}" opacity=".18"/>`,
  abyss: (c) => `<path d="M0 80 Q25 72 50 80 T100 80 V100 H0Z" fill="${c}" opacity=".2"/><circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width=".7" opacity=".25"/><circle cx="50" cy="50" r="32" fill="none" stroke="${c}" stroke-width=".4" opacity=".25" stroke-dasharray="2 3"/>`,
  jade: (c) => `<path d="M0 70 Q12 50 24 66 Q36 44 52 62 Q66 40 80 60 Q90 48 100 58 V100 H0Z" fill="${c}" opacity=".16"/><circle cx="76" cy="24" r="12" fill="#d23a2a" opacity=".25"/>`,
};

let uid = 0;
export function artSvg(motif, faction = 'neutral', { scene = true, vary = null } = {}) {
  const f = FACTIONS[faction] || FACTIONS.neutral;
  const c = f.color, d = f.dark;
  const g = `g${uid++}`;
  const draw = M[motif] || M.rift;
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" class="art">
<defs><radialGradient id="${g}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${c}" stop-opacity=".45"/><stop offset=".55" stop-color="${d}"/><stop offset="1" stop-color="#05060a"/></radialGradient></defs>
<rect width="100" height="100" fill="url(#${g})"/>${scene ? `<g ${vary?.flip ? 'transform="translate(100 0) scale(-1 1)"' : ''}>${(SCENE[faction] || SCENE.neutral)(c)}</g>` : ''}${vary?.glow === 2 ? `<circle cx="50" cy="50" r="30" fill="${c}" opacity=".18"/>` : ''}<g ${vary ? `transform="translate(${50 + vary.dx} ${50 + vary.dy}) scale(${vary.flip ? -vary.scale : vary.scale} ${vary.scale}) translate(-50 -50)" style="filter: hue-rotate(${vary.hue}deg) drop-shadow(0 2px 2px rgba(0,0,0,.6))"` : 'style="filter: drop-shadow(0 2px 2px rgba(0,0,0,.6))"'}>${draw(c, d)}</g></svg>`;
}

// Per-card variation so cards sharing a motif still look distinct.
function hash(str) { let x = 2166136261; for (const ch of str) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return x >>> 0; }
export const cardArt = id => {
  const d = CARDS[id];
  const k = hash(id || '');
  return artSvg(d?.art, d?.faction, { vary: { hue: (k % 61) - 30, flip: (k >> 6) & 1, scale: 0.86 + ((k >> 7) % 25) / 100, dx: ((k >> 12) % 13) - 6, dy: ((k >> 16) % 9) - 2, glow: (k >> 20) % 3 } });
};

// Hero / commander portraits: portrait key → [motif, faction]
const PORTRAITS = {
  hero_chrome: ['hacker', 'chrome'], hero_avalon: ['helm', 'avalon'], hero_abyss: ['detective', 'abyss'], hero_jade: ['ninja', 'jade'],
  foe_chrome: ['drone', 'chrome'], elite_chrome: ['tank', 'chrome'], boss_chrome: ['mech', 'chrome'],
  foe_avalon: ['bow', 'avalon'], elite_avalon: ['helm', 'avalon'], boss_avalon: ['fairy', 'avalon'],
  foe_abyss: ['cultist', 'abyss'], elite_abyss: ['tentacle', 'abyss'], boss_abyss: ['eye', 'abyss'],
  foe_jade: ['monk', 'jade'], elite_jade: ['fox', 'jade'], boss_jade: ['dragon', 'jade'],
};
export function portraitSvg(key) {
  const [m, f] = PORTRAITS[key] || ['wanderer', 'neutral'];
  return artSvg(m, f);
}
export const factionIcon = f => artSvg({ chrome: 'chip', avalon: 'castle', abyss: 'eye', jade: 'torii', neutral: 'rift' }[f] || 'rift', f, { scene: false });
