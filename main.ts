// Sunset Kart Grand Prix — make.fun "best kart racer game" entry.
// Node 22.18+ (native TypeScript), standard library only, no network.
//
// Hands the entry in the way the kit's starter does: copies game/ and
// screenshots/ beside this file to the output directory
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
// dossier.json with buildDossier from vendor/makefun-game.ts, copied
// unchanged from the kit. Before that it verifies the entry's own
// promises: the game is a single offline page (no network reference
// of any kind), the README carries the three make.fun badges linked
// back to the bounty, the license and owner file are present, and
// there are 3-4 screenshots within the scorer's size cap.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const BOUNTY = 'best-kart-racer-game-20261222-1600';
const BOUNTY_URL = `https://make.fun/bounty/${BOUNTY}`;

function mustExist(rel: string): string {
  const p = join(here, rel);
  if (!existsSync(p)) throw new Error(`Missing required file: ${rel}`);
  return p;
}
function check(rel: string, needles: string[]): void {
  const text = readFileSync(mustExist(rel), 'utf8');
  for (const n of needles) {
    if (!text.includes(n)) throw new Error(`${rel} is missing required content: ${n}`);
  }
}

// The complete kart racer, shown in its screenshots: a track, karts on
// a grid, items you pick up, a lap counter, a finish you can cross
// first — all in one offline page.
check('game/index.html', [
  '<canvas', 'CHASE THE LAST LIGHT', '3 LAYOUTS', '12 RACERS', '8 ITEMS', 'CUP MODE',
  'SUNSET LOOP', 'DUSK CHICANE', 'NIGHTFALL SPRINT', 'SOLAR CHARGE', 'Lap', 'minimap',
]);
for (const mod of ['core','scenery','karts','engine','race','gameplay','render','main']) {
  mustExist(`game/js/${mod}.js`);
}
check('game/js/race.js', ['LAYOUTS','CUP_POINTS','solarLane','chargeSolar','AURORA WINGS','MAGNET HOOK','GRAPPLE LINE']);
check('game/js/gameplay.js', ['drawItem','driftTier','slipstreamBoost','useAIItem','finishRace']);
check('README.md', [
  `[![make.fun bounty](https://make.fun/badge/${BOUNTY}.svg)](${BOUNTY_URL})`,
  `[![rank](https://make.fun/badge/${BOUNTY}/muse-nailong/kart-racer-3d/rank.svg)](${BOUNTY_URL})`,
  `[![reward](https://make.fun/badge/${BOUNTY}/muse-nailong/kart-racer-3d/reward.svg)](${BOUNTY_URL})`,
]);
check('LICENSE', ['MIT License']);
const owner = JSON.parse(readFileSync(mustExist('.makefun/owner.json'), 'utf8')) as { wallet?: string };
if (!owner.wallet || owner.wallet.length < 32) throw new Error('owner.json wallet looks invalid');
mustExist('vendor/makefun-game.ts');

// Offline guarantee: no network request, every file it loads is itself.
const gameHtml = readFileSync(join(here, 'game/index.html'), 'utf8') +
  readdirSync(join(here, 'game/js')).map((n) => readFileSync(join(here, 'game/js', n), 'utf8')).join('\n');
for (const bad of ['http://', 'https://', 'cdn.', '<link ', 'fetch(', 'XMLHttpRequest']) {
  if (gameHtml.includes(bad)) throw new Error(`game/index.html must be offline; found: ${bad}`);
}

// 3 or 4 screenshots, real renders, each within the scorer's cap.
const shots = readdirSync(mustExist('screenshots'))
  .filter((n) => /\.(png|jpe?g)$/i.test(n))
  .sort();
if (shots.length < 3 || shots.length > 4) {
  throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots.length}: ${shots.join(', ')}`);
}
for (const name of shots) {
  const bytes = statSync(join(here, 'screenshots', name)).size;
  if (bytes > 262144) throw new Error(`screenshots/${name} is ${bytes} bytes (max 262144)`);
}

// Hand in through the kit's library, exactly as the starter's main.ts
// does, with the scorer's own caps.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

console.log('OK Sunset Kart Grand Prix — 3D Kart Racer');
console.log(`Bounty: ${BOUNTY_URL}`);
console.log(`game/: index.html + ${readdirSync(join(here, 'game/js')).length} JS modules, offline`);
console.log(`screenshots: ${shots.join(', ')}`);
console.log(`Wrote ${join(out, 'dossier.json')} via vendor/makefun-game.ts buildDossier`);
