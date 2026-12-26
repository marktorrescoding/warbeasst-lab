import { randomInt } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from './app.ts';
import { filesIn } from './files.ts';
import { postgres } from './postgres.ts';
import { Ring } from './ring.ts';
import { Memory } from './store.ts';

// DATABASE_URL: any Postgres; render.yaml fills it in. PORT: given by the hosting. MEMORY=yes instead of a database is for trying things out: everything is gone when it stops.
const { DATABASE_URL: address = '', PORT: port = '10000', MEMORY: memory = '' } = process.env;
if (address === '' && memory !== 'yes') throw new Error('DATABASE_URL is not set, see DEPLOY.md');
const folder = fileURLToPath(new URL('../game/dist', import.meta.url));
if (!existsSync(folder)) throw new Error('the game is not built yet: cd game && VITE_SAVES=/ npm run build');

const store = address === '' ? new Memory() : await postgres(address);
const ring = new Ring({ seed: () => randomInt(1, 2 ** 31 - 1) });
setInterval(() => {
  try { ring.tick(); } catch (error) { console.error(error); } // one fight that goes wrong must not end the others
}, 1000);
serve({ store, ring, files: filesIn(folder) }).listen(Number(port), '0.0.0.0', () => { console.log(`the game is on port ${port}${address === '' ? ', and forgets everything when it stops' : ''}`); });
