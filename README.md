# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zevabagus-spec/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zevabagus-spec/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Prism Panic** — an original arena arcade game. The Glooms, grey shapes with
stolen colour at their core, drank the colour out of the world. You are the
last prism ship: burst the Glooms, catch the colour shards they drop, and the
arena literally blooms back into colour as your score climbs.

One rule, learned in ten seconds: shoot the grey things, grab what they drop.
The depth is in the scoring. Every shard you chain raises your multiplier
(×1 to ×8), and a near miss — a Gloom sliding past your hull — pays a GRAZE
bonus at that multiplier. Playing safe keeps you alive; playing close makes
you rich. Getting hit costs a shield and resets the multiplier, so every run
is a wager between the two.

Six Gloom kinds arrive across escalating waves, each readable at a glance:
drifting orbs, homing diamonds, a splitting hexagon that sheds minis, a
sine-weaving ring, and a dart that paints a red warning line before it lunges
— no death is ever a surprise. Three shields, instant restarts, synthesized
sound (no audio files), and a HUD that never moves: score top-left, wave
top-centre, shields top-right.

**How it is built.** Plain static files under `game/`, no build step and no
network: `game/index.html` loads ES modules from `game/src/`, one job each —
`config.js` (tuning), `input.js` (keyboard/mouse), `audio.js` (WebAudio
synth), `sprites.js` (all art is canvas vector drawing), `world.js` (waves,
physics, collisions, scoring), `render.js` (arena, HUD, screens),
`shots.js` (deterministic screenshot staging) and `main.js` (the loop and
screen flow). `main.ts` hands the entry in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library in `vendor/`. The screenshots are real renders of
the game itself, staged through `shots.json` (`?shot=play&seed=7` and
friends), never edited.

## Run it

```sh
node serve.ts   # play at http://localhost:8080 (or open game/index.html via any static server)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in: out/game, out/screenshots, out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=pkrtjm47&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
