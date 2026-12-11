// Small synthesized sound effects (no audio files to ship).
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } } };
let ctx = null, on = ls.get('riftwalkers.sfx') !== '0';
export { ls };
export const enabled = () => on;
export function toggle() { on = !on; ls.set('riftwalkers.sfx', on ? '1' : '0'); }
function ac() { if (!ctx) { try { ctx = new AudioContext(); } catch { return null; } } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
function tone(freq, dur = 0.1, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur = 0.12, vol = 0.15, delay = 0) {
  const a = ac(); if (!a) return;
  const b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 1400;
  s.buffer = b; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + delay);
}
const SOUNDS = {
  click: () => tone(660, 0.05, 'triangle', 0.06),
  draw: () => tone(520, 0.06, 'triangle', 0.05, 200),
  play: () => { tone(220, 0.12, 'triangle', 0.1, 220); noise(0.08, 0.05); },
  cast: () => { tone(440, 0.25, 'sine', 0.08, 600); tone(660, 0.25, 'sine', 0.05, 900, 0.05); },
  hit: () => { noise(0.1, 0.18); tone(140, 0.1, 'square', 0.05, -60); },
  hero: () => { noise(0.18, 0.22); tone(90, 0.2, 'sawtooth', 0.08, -40); },
  death: () => { tone(300, 0.3, 'sawtooth', 0.06, -250); noise(0.25, 0.08); },
  heal: () => { tone(520, 0.15, 'sine', 0.06, 300); tone(780, 0.15, 'sine', 0.04, 300, 0.07); },
  buff: () => tone(400, 0.15, 'triangle', 0.07, 400),
  shield: () => tone(1200, 0.12, 'triangle', 0.06, -600),
  level: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, 0, i * 0.08)),
  clash: () => { noise(0.3, 0.2); tone(110, 0.35, 'sawtooth', 0.08, -50); },
  round: () => tone(330, 0.2, 'sine', 0.06, 110),
  pass: () => tone(260, 0.08, 'sine', 0.05),
  win: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, 0, i * 0.12)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'sine', 0.08, 0, i * 0.15)),
  reward: () => [659, 784, 988].forEach((f, i) => tone(f, 0.15, 'triangle', 0.07, 0, i * 0.06)),
  pack: () => { noise(0.3, 0.12); tone(300, 0.3, 'sine', 0.06, 500); },
  flip: () => tone(700, 0.06, 'triangle', 0.06, 300),
  rare: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'sine', 0.07, 0, i * 0.07)),
  error: () => tone(180, 0.15, 'square', 0.05),
};
export function play(name) { if (on && SOUNDS[name]) try { SOUNDS[name](); } catch { /* ignore */ } }
