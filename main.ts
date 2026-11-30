// TWINHOLM's hand-in program. The game is the game/ folder beside this file: static files a
// desktop browser opens, three.js vendored under game/vendor, and nothing fetched from anywhere
// else. This program copies game/ and screenshots/ into the output directory and writes
// dossier.json, the source outline the judge reads, with make.fun's vendored library.
//
// Open the game locally with `node serve.ts`, then http://localhost:8080.
// Outside the grader, make the output directory yourself:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps (its gate.json). Only text_max_bytes shapes the dossier's bytes; the rest
// are here so this program refuses the same entries the scorer would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The entry's two parts, beside this program, land side by side in the output. What an earlier
// run left behind is cleared first: a stale screenshot would otherwise still count toward the
// scorer's four-image cap.
for (const part of ['game', 'screenshots']) {
  rmSync(join(output, part), { recursive: true, force: true });
  mkdirSync(join(output, part), { recursive: true });
  if (existsSync(join(here, part))) cpSync(join(here, part), join(output, part), { recursive: true });
}

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // A refused entry is worth stopping for: the scorer keeps its own run's output, so this is the
  // one place to read why. Name the cap that refused it, when there is one.
  const capName = error.limit === null ? 'the entry itself' : `cap ${error.limit}`;
  console.error(`main.ts: no dossier.json written (${capName}): ${error.message}`);
  process.exitCode = 1;
}
