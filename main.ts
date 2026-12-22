// TUMPUK submission entrypoint. Node 22, standard library only.
// Copies the static game and its screenshots into the output folder,
// then writes the dossier exactly as the kit library builds it.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countShots(dir: string): number {
  return readdirSync(dir).filter(
    (name) => !name.startsWith('.') && statSync(join(dir, name)).isFile(),
  ).length;
}

function handInTumpuk(): void {
  const indexPage = join(ROOT, 'game', 'index.html');
  if (!existsSync(indexPage)) throw new Error('game/index.html is missing');
  const shots = countShots(join(ROOT, 'screenshots'));
  if (shots < 3 || shots > 4) throw new Error(`need 3 or 4 screenshots, found ${shots}`);
  mkdirSync(OUT, { recursive: true });
  cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  cpSync(join(ROOT, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  console.log(`TUMPUK dossier written: ${dossier.length} bytes, ${shots} screenshots`);
}

try {
  handInTumpuk();
} catch (err) {
  console.error(err instanceof DossierError ? `DossierError: ${err.message}` : String(err));
  process.exitCode = 1;
}
