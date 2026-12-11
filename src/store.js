// Tiny JSON-file persistence. Fine for one bot process and a few thousand players;
// swap for SQLite/Postgres if the bot grows. Writes are atomic (tmp file + rename)
// and coalesced so a burst of button clicks costs one write.
import fs from 'node:fs';
import path from 'node:path';

export class Store {
  constructor(file) {
    this.file = file;
    this.data = { version: 1, users: {} };
    this.timer = null;
    if (fs.existsSync(file)) {
      this.data = JSON.parse(fs.readFileSync(file, 'utf8'));
    } else {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      this.flush();
    }
  }
  getUser(id) { return this.data.users[id] || null; }
  setUser(profile) { this.data.users[profile.id] = profile; this.save(); }
  allUsers() { return Object.values(this.data.users); }
  save() {
    if (this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; this.flush(); }, 250);
  }
  flush() {
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
  }
  close() { if (this.timer) { clearTimeout(this.timer); this.timer = null; } this.flush(); }
}
