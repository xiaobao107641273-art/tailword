// Tailword — the hand-in program.
//
// What this file does, and all it does: it delivers the game to the
// grader. The game itself is the static site under game/ (open
// game/index.html in a browser and play; there is no build step).
// Handing it in means three things end up in the output directory:
//
//   1. a copy of game/, exactly as it sits in this repository;
//   2. a copy of screenshots/, the maker's renders of the game;
//   3. dossier.json, the judge's one document about the entry.
//
// The dossier is not written by hand here. The dossier house's own
// library (vendor/makefun-game.ts, vendored unchanged) builds it from
// game/ and screenshots/, and the gate later rebuilds it with the same
// library and compares the two byte for byte — so this program feeds
// the library the house's gate caps, taken from the bounty rules:
//
//   - the dossier's source text is capped at 160 KiB of UTF-8;
//   - at most 4 screenshots, each at most 256 KiB;
//   - game/ holds at most 993 files and directories and 48 MiB in
//     all, and every path in it is at most 1,000 UTF-8 bytes.
//
// Where the output goes: the grader mounts this repository read-only
// and gives the program a writable /output. Off the grader,
// MAKEFUN_OUTPUT_DIR names the stand-in for /output, which is how the
// runs during development were aimed at a scratch directory.
//
// The program is plain Node (22 or later, which reads TypeScript as
// it stands) and standard library only: nothing is installed before
// it runs, and it needs no network.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as dossierHouse from './vendor/makefun-game.ts';

// This file sits at the repository's root, so its own directory is
// the entry directory: the place game/ and screenshots/ live.
const entryDir = dirname(fileURLToPath(import.meta.url));

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier house's caps, as described in the header.
const houseCaps: dossierHouse.DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

// Copy one of the entry's two payload trees into the output,
// keeping its name: game/ lands at <output>/game and screenshots/
// at <output>/screenshots.
function deliverTree(name: 'game' | 'screenshots'): void {
  cpSync(join(entryDir, name), join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
deliverTree('game');
deliverTree('screenshots');

// Build the dossier from the repository copies (not the delivered
// ones: the library reads <dir>/game and <dir>/screenshots, and the
// entry directory is that dir) and write it beside the two trees.
const dossier = dossierHouse.buildDossier(entryDir, houseCaps);
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

console.log(`tailword: handed in game/ and screenshots/, dossier.json ${dossier.length} bytes -> ${dossierPath}`);
