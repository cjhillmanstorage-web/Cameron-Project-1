import 'dotenv/config';
import path from 'node:path';
import { createApp, ROOT } from './app.js';
import { Store } from './store.js';

const store = new Store(path.resolve(ROOT, process.env.DATA_FILE || 'data/profiles.json'));
const app = createApp({
  store,
  clientId: process.env.DISCORD_CLIENT_ID || process.env.VITE_DISCORD_CLIENT_ID,
  clientSecret: process.env.DISCORD_CLIENT_SECRET,
  devAuth: process.env.DEV_AUTH === '1',
  staticDir: path.join(ROOT, 'client/dist'),
});
const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Riftwalkers server on http://localhost:${port}`));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { store.flush(); process.exit(0); });
