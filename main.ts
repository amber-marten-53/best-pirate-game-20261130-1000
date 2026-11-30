// program/v1 — Node 22.18+, one CPU, no network, no installation.
// Only /output (or MAKEFUN_OUTPUT_DIR) is written. The repository is read-only.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { createScene, SCREENSHOT_SCENES } from './game/src/scenes.js';
import { renderVoyage } from './game/src/renderer.js';
import { encodePng } from './src/png.ts';

const root = fileURLToPath(new URL('.',import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const fromRoot = relative(root,output);
if (!fromRoot.startsWith('..') && !fromRoot.startsWith('/')) throw new Error('Choose an output directory outside the source repository.');
mkdirSync(output,{ recursive: true });
cpSync(join(root,'game'),join(output,'game'),{ recursive: true });
mkdirSync(join(output,'screenshots'),{ recursive: true });
for (const scene of SCREENSHOT_SCENES) {
  const framebuffer = renderVoyage(createScene(scene.scene));
  const png = encodePng(1280,800,framebuffer.rgba(2));
  writeFileSync(join(output,'screenshots',scene.file),png);
}
const dossier = buildDossier(output,{
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(output,'dossier.json'),dossier);
