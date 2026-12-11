// Deterministic, serializable RNG (mulberry32). State lives on the object passed in
// (holder.rng) so combats and runs survive a restart and replay identically.
export function next(holder) {
  let t = (holder.rng = (holder.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const int = (h, min, max) => min + Math.floor(next(h) * (max - min + 1));
export const pick = (h, arr) => arr[Math.floor(next(h) * arr.length)];
export function shuffle(h, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(next(h) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export function weighted(h, entries) { // entries: [[value, weight], ...]
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = next(h) * total;
  for (const [v, w] of entries) { if ((r -= w) < 0) return v; }
  return entries[entries.length - 1][0];
}
export const newSeed = () => (Math.random() * 2 ** 31) | 0;
