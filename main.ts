// Sunpatch Garden — hand-in program (Node 22, standard library only).
//
// The game itself is the plain static files in game/ beside this file:
// game/index.html plus its ES modules, no library and no network request.
// This program copies game/ and screenshots/ into the output directory and
// writes output/dossier.json, the summary the judge reads, using the vendored
// make.fun library (vendor/makefun-game.ts, the kit's copy, unchanged).
//
// Run it from this directory:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader's container MAKEFUN_OUTPUT_DIR stands in for /output;
// with no variable set, the program writes to /output. The run is
// deterministic: the same game/ and screenshots/ always give the same bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps (from the kit's gate): the text of the dossier is capped
// at 160 KiB, at most 4 screenshots of at most 256 KiB each, and game/ holds
// at most 993 files and directories totalling at most 48 MiB, with no path
// over 1000 bytes. buildDossier enforces them and refuses otherwise.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print its words and exit 1 so a
  // local run (above) shows the problem before anything is submitted.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
