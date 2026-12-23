# Sunset Kart GP — chase the last light to charge your boost · 3 layouts · 12 racers · 8 items · cup mode

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/muse-nailong/kart-racer-3d/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/muse-nailong/kart-racer-3d/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

An original 3D kart racer built for the make.fun bounty
[best-kart-racer-game-20261222-1600](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
Pure hand-written WebGL1, split into readable modules under `game/js/` — every mesh (circuit, karts,
trees, buildings, grandstand, mountains, clouds, balloons) is generated from
geometry in code. **No CDN, no external assets, no network: it plays fully
offline in desktop Chrome.**

## Play

Open `game/index.html` in desktop Chrome (double-click it — no server needed),
pick a layout card + kart colour, and hit **START SUNSET CUP**.

**Unique mechanic — Chase the Light:** a glowing golden band weaves down the
circuit. Stay in it to fill **Solar Charge +18%/s** (shadow drains −6%/s);
at **100%** you auto-fire a **2.8s Solar Boost**. Sharp AI chase the band too.

You start 12th against 11 AI rivals over 3 laps, across a **3-round Sunset
Cup** (points 15-12-10-8-6-5-4-3-2-1-1-1): **🌇 Sunset Loop** (wide band,
18 ? crates), **🌆 Dusk Chicane** (pre-laid oil slicks, faster weave, 24
crates), **🌙 Nightfall Sprint** (dark sky, narrow band at +26%/s, 30 crates).

## Controls

| Input | Action |
| --- | --- |
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake / reverse |
| `A` `D` / `←` `→` | Steer |
| Mouse move | Steer |
| Mouse click / `Space` | Use item |
| `Shift` + steer | Drift (release for a boost) |
| `R` | Reset to track |
| `P` / `Esc` | Pause |
| `M` | Mute |
| `Enter` | Start / race again |

## Features

- 12-kart starting grid, countdown, chequered start line and gantry; 3 layout cards + cup standings on the menu/results screens
- Fair AI: identical top speed, boost, acceleration and braking to the
  player, no rubber-banding. Challenge comes from driving — apex racing
  lines, per-rival cornering technique, launch reaction, overtaking,
  oil dodging, light-band chasing and item timing. AI pick up "?" crates and
  automatically use all 8 items
- "?" item crates, **8 items** with comeback weighting for back-markers:
  ☀ Solar Surge, 🫧 Aegis Bubble, 🌞 Solar Flare, 🛢 Oil Slick,
  🧨 Ember Bomb (lobbed ahead, area spin-out), 🧲 Magnet Hook (pull to the
  kart ahead), 🪝 Grapple Line (slingshot +35% solar), 🪽 Aurora Wings
  (3.6s boost + shield comeback flight)
- Lap counter, live race position, race timer, best lap, final-lap callout
- HUD: speedometer with boost bar, item slot, live minimap with all racers
- Start screen with kart-colour picker, pause screen, finish/results screen
  with full standings and confetti
- 3-tier drift boost (longer drift = bigger boost), slipstream tow behind rivals, off-track slowdown, substepped barrier collision with
  wall-sliding (scrapes deflect along the barrier, never wedge inside
  it), kart-to-kart bumps, boost flames, drift sparks, dust, camera
  shake, engine hum and beeps (WebAudio, generated — no audio files)
- Detailed code-built scenery: tiered pines, blossom and leafy trees
  with branches and fallen petals; city towers with setback crowns,
  lit windows on all sides, balconies, entrances and roof plant;
  cottages with porches, chimneys, flower boxes and picket fences

## Build / verify

Requires Node 22.18+ (native TypeScript support), no dependencies:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This verifies the game file, README badges, license and owner file, checks
the game contains no network references and the screenshots are within the
scorer's caps, copies `game/` and `screenshots/` to the output directory,
and writes `dossier.json` there with `buildDossier` from
`vendor/makefun-game.ts` (copied unchanged from the make.fun kit), exactly
as the kit's starter hands an entry in.

## Layout

```
main.ts                  entry builder / verifier (Node 22.18+)
vendor/makefun-game.ts   make.fun kit library, unchanged
game/index.html          entry page: menu with 3 layout cards, HUD, solar bar
game/js/core.js          RNG, matrices, geometry builder, track spline
game/js/scenery.js       circuit + scenery meshes
game/js/karts.js         kart model, wheels, sparkles
game/js/engine.js        WebGL setup / shaders / buffers
game/js/race.js          12 racers, 8 items, 3 layouts, cup, solar charge, HUD
game/js/gameplay.js      items, AI, drift tiers, slipstream, collisions
game/js/render.js        dynamic meshes (golden light band), main loop
game/js/main.js          input, layout picker, screenshot poses
screenshots/             4 real renders of the game (first is the cover)
README.md                this file
LICENSE                  MIT
.makefun/owner.json
```

## License

MIT — see [LICENSE](LICENSE).
