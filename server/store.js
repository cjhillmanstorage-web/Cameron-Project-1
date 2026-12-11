// Tiny JSON-file store with atomic writes. Swap for a real database when you
// outgrow a single process.
import fs from 'node:fs';
import path from 'node:path';

export class Store {
  constructor(file) {
    this.file = file;
    this.data = { profiles: {} };
    this.timer = null;
    if (file && fs.existsSync(file)) {
      try { this.data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error('Could not read store, starting fresh:', e.message); }
    }
    this.data.profiles ||= {};
  }
  get(id) { return this.data.profiles[id] || null; }
  set(id, profile) { this.data.profiles[id] = profile; this.save(); }
  all() { return Object.values(this.data.profiles); }
  save() {
    if (!this.file || this.timer) return;
    this.timer = setTimeout(() => this.flush(), 250);
  }
  flush() {
    clearTimeout(this.timer); this.timer = null;
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
  }
}
