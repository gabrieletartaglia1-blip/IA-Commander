// Compila main e preload di Electron e copia l'app web costruita.
import { build } from 'esbuild';
import { cpSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const common = { bundle: true, platform: 'node', format: 'cjs', target: 'node22', external: ['electron'], logLevel: 'info' };
await build({ ...common, entryPoints: [resolve(here, 'src/main.ts')], outfile: resolve(here, 'dist/main.cjs') });
await build({ ...common, entryPoints: [resolve(here, 'src/preload.ts')], outfile: resolve(here, 'dist/preload.cjs') });
rmSync(resolve(here, 'web'), { recursive: true, force: true });
cpSync(resolve(here, '../web/dist'), resolve(here, 'web'), { recursive: true });
