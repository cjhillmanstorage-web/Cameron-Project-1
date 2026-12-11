// Riftwalkers Activity server: OAuth token exchange for the Discord Embedded
// App SDK, the authoritative game API, and the built client.
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle, publicProfile } from '../shared/api.js';
import { levelOf } from '../shared/progression.js';

const DISCORD_API = 'https://discord.com/api';

export function createApp({ store, clientId, clientSecret, devAuth = false, staticDir, fetchImpl = fetch }) {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // ---- OAuth: exchange the code from commands.authorize() for an access token
  app.post('/api/token', async (req, res) => {
    const code = req.body?.code;
    if (!code) return res.status(400).json({ error: 'Missing code.' });
    if (!clientId || !clientSecret) return res.status(500).json({ error: 'Server is missing DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET.' });
    try {
      const r = await fetchImpl(`${DISCORD_API}/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'authorization_code', code }),
      });
      const j = await r.json();
      if (!r.ok || !j.access_token) return res.status(401).json({ error: 'Token exchange failed.' });
      res.json({ access_token: j.access_token });
    } catch (e) {
      console.error('token exchange', e);
      res.status(502).json({ error: 'Could not reach Discord.' });
    }
  });

  // ---- who is calling? Verify the bearer token against Discord (cached).
  const users = new Map(); // token -> { user, until }
  async function whoami(req) {
    const h = req.get('authorization') || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return null;
    if (devAuth && token.startsWith('dev:')) { const id = token.slice(4).slice(0, 40) || 'dev'; return { id: `dev_${id}`, name: id }; }
    const hit = users.get(token);
    if (hit && hit.until > Date.now()) return hit.user;
    const r = await fetchImpl(`${DISCORD_API}/users/@me`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return null;
    const u = await r.json();
    const user = { id: u.id, name: u.global_name || u.username || 'Riftwalker', avatar: u.avatar };
    if (users.size > 5000) users.clear();
    users.set(token, { user, until: Date.now() + 10 * 60_000 });
    return user;
  }

  // ---- one endpoint for every game action; requests per user are serialized
  const queues = new Map();
  const serialize = (id, fn) => {
    const prev = queues.get(id) || Promise.resolve();
    const next = prev.then(fn, fn);
    queues.set(id, next.finally(() => { if (queues.get(id) === next) queues.delete(id); }));
    return next;
  };

  app.post('/api/call', async (req, res) => {
    let user;
    try { user = await whoami(req); } catch { return res.status(502).json({ error: 'Could not reach Discord.' }); }
    if (!user) return res.status(401).json({ error: 'Not signed in.' });
    const { method, args } = req.body || {};
    if (typeof method !== 'string') return res.status(400).json({ error: 'Bad request.' });
    await serialize(user.id, () => {
      const before = store.get(user.id);
      let out;
      try {
        out = handle(before, method, args && typeof args === 'object' ? args : {}, { userId: user.id, name: user.name, now: new Date() });
      } catch (e) {
        console.error('handle', method, e);
        return res.status(500).json({ error: 'Something went wrong.' });
      }
      if (out.profile && !out.error) store.set(user.id, out.profile);
      res.json({ profile: publicProfile(out.profile), result: out.result || null, events: out.events || [], error: out.error || null });
    });
  });

  app.get('/api/leaderboard', (req, res) => {
    const rows = store.all()
      .map(p => ({ name: p.name, faction: p.faction, maxTier: p.maxTier, level: levelOf(p.xp), wins: p.stats?.wins || 0 }))
      .sort((a, b) => b.maxTier - a.maxTier || b.level - a.level || b.wins - a.wins)
      .slice(0, 25);
    res.json({ rows });
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  if (staticDir) {
    app.use(express.static(staticDir, { index: 'index.html' }));
    app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  }
  return app;
}

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
