// Prism Panic — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in a desktop
// browser, it plays offline). This program packages an entry: it copies game/
// and screenshots/ into the output directory and writes dossier.json there with
// the vendored make.fun library, exactly as the bounty's scorer rebuilds it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR names the output directory:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own caps (from the kit's RULES.txt): only text_max_bytes shapes the
// dossier's bytes; the rest make this program refuse what the scorer would
// refuse, here where the refusal can still be read and fixed.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  const shots = join(repoRoot, 'screenshots');
  if (existsSync(shots)) {
    mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
    cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outputDir, gateCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${join(outputDir, 'dossier.json')} (${dossier.length} bytes)`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: entry refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
