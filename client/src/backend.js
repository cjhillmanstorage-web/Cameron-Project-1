// Two interchangeable backends with the same call(method, args) shape:
//  - HttpBackend: inside Discord, the server owns the profile.
//  - LocalBackend: outside Discord (browser preview), the same engine runs
//    here and the profile lives in localStorage.
import { handle, publicProfile } from '../../shared/api.js';

export class HttpBackend {
  constructor(token) { this.token = token; this.mode = 'discord'; }
  async call(method, args = {}) {
    const r = await fetch('/api/call', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.token}` },
      body: JSON.stringify({ method, args }),
    });
    let j;
    try { j = await r.json(); } catch { j = { error: `Server error (${r.status}).` }; }
    if (!r.ok && !j.error) j.error = `Server error (${r.status}).`;
    return j;
  }
  async leaderboard() { try { return (await (await fetch('/api/leaderboard')).json()).rows; } catch { return []; } }
}

const KEY = 'riftwalkers.profile.v2';
export class LocalBackend {
  constructor(name = 'Riftwalker') { this.name = name; this.mode = 'local'; }
  // Falls back to memory when storage is blocked (sandboxed frames, private mode).
  load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return this.mem ? structuredClone(this.mem) : null; } }
  save(p) { this.mem = structuredClone(p); try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage blocked */ } }
  async call(method, args = {}) {
    const before = this.load();
    const out = handle(before, method, args, { userId: 'local', name: this.name, now: new Date() });
    if (out.profile && !out.error) this.save(out.profile);
    return { profile: publicProfile(out.profile), result: out.result || null, events: out.events || [], error: out.error || null };
  }
  async leaderboard() {
    const p = this.load();
    return p ? [{ name: p.name, faction: p.faction, maxTier: p.maxTier, level: publicProfile(p).level, wins: p.stats.wins }] : [];
  }
  reset() { try { localStorage.removeItem(KEY); } catch { /* storage blocked */ } }
}
