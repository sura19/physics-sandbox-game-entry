[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/sura19/physics-sandbox-game-entry/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/sura19/physics-sandbox-game-entry/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

# TumbleWorks — Physics Sandbox

Build it. Break it. Build it better. **TumbleWorks** is an original 2D physics sandbox
that runs entirely offline in a desktop browser: snap wooden and steel beams between
joints, stack crates, bolt on motor wheels, tie balloons to your creations, and then press
play and watch gravity, wind, bombs and earthquakes do their work.

Entry for the [make.fun "Make the best physics sandbox game" bounty](https://make.fun/c/best-physics-sandbox-game-20261129-0300) ($100, 50 paid places).

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server).
No network requests, no build step.

| Tool | Key | What it does |
| --- | --- | --- |
| Wood beam | `1` | Drag between joints to snap a beam. Beams flex and snap under strain. |
| Steel beam | `2` | Heavier, far harder to snap. |
| Crate | `3` | Drag a rectangle to drop a wooden crate. |
| Motor wheel | `4` | Click near a beam end to bolt on a wheel. `M` spins the motors. |
| Ball | `5` | Click to drop a bouncy ball. |
| Balloon | `6` | Click near a structure to tie a balloon to it — it lifts what it holds. |
| Bomb | `7` | Click to plant a bomb; click a live bomb to set it off now. |
| Rope | `8` | Drag between two points. Holds when pulled, slack when pushed. |
| Grab | `9` | Drag any part, even while the game runs. |
| Eraser | `0` | Click a part to remove it. |

**Actions:** `Space` play/pause · `M` motors · `F` wind · `E` earthquake ·
`G` gravity (normal / moon / heavy) · `R` reset · `C` clear.

## Goals

Free play has a point — three goals tracked in the panel on the right:

1. **Reach the star** — build anything that touches the star line at the top of the sky.
2. **Cross the gap** — get a wheel or ball you built onto the far side of the gap.
3. **Topple the stack** — knock every red target crate off its platform.

## How it works

A small Verlet point-and-stick engine written for this game (`game/src/physics.js`):
points carry position and previous position, sticks hold them at a rest length and snap
past a strain limit, ropes only pull, and static segments (ground, ramp, platform) plus
point–point collision make balls roll and wheels grip. The source is split into files
with one clear job each: `config.js` (constants), `random.js` (seeded RNG),
`physics.js` (the engine), `parts.js` (part factories), `scenes.js` (worlds),
`audio.js` (synthesised WebAudio sounds), `input.js` (mouse + keyboard),
`render.js` (canvas drawing), `challenges.js` (goals), `shots.js` (screenshot staging),
`main.js` (boot + game loop).

## Screenshots

Four real renders of the game's own code (`?shot=…&seed=7`, fixed steps, no edits):

1. `1-tower.jpg` — a four-storey tower mid-collapse under the wrecking ball.
2. `2-vehicle.jpg` — a player-built motor cart flying the gap.
3. `3-build.jpg` — build mode: a bridge half-way across the gap, ghost beam waiting.
4. `4-playground.jpg` — sandbox chaos: balloons lifting, balls bouncing, a bomb popping.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
