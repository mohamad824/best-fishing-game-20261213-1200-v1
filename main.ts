// Lantern Tide — hand-in entry point.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json via the kit vendor library. Deterministic: two runs into
// fresh directories produce byte-identical trees. The output directory
// itself is never deleted; only the artefacts this script owns inside it
// are refreshed.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function refreshCopy(sourceName: string): void {
  const source = join(here, sourceName);
  const target = join(outputDir, sourceName);
  if (existsSync(target)) {
    rmSync(target, { recursive: true, force: true });
  }
  cpSync(source, target, { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  refreshCopy('game');
  refreshCopy('screenshots');
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Lantern Tide hand-in written to ${outputDir}`);
}

main();
