# makefun-best-spot-the-difference-game-20261215-0400

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/vienridehcm-art/makefun-best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/vienridehcm-art/makefun-best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Twinlight Atlas** — a spot-the-difference game of two near-identical pictures side by side: **128 procedural scenes** (16 per world, every cast unique) across **8 worlds** (Lantern Harbor, Paper Garden, Clockwork Market, Coral Reef, Alpine Village, Desert Observatory, Rainy Bookshop, Moonlit Farm), **1,088 declared differences** (5–12 per scene) in 8 mutation kinds (vanish, appear, recolour, resize, move, tilt, swap, flip), 65 prop kinds, and **6 modes** (Classic Atlas, Blitz, Zen Garden, Expert Eye, Daily Twin, Marathon). Bounty: [make.fun/bounty/best-spot-the-difference-game-20261215-0400](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400).

Mechanics: click either picture to mark a find (green rings + ✓ on both panels, big "found · remain" counter), combo streaks with rising-pitch chimes, miss penalties and screen shake, two-stage hints (glowing quarter, then an exact gold ring), a 2.2× magnifier lens (hold Z), full keyboard play (arrows/WASD cursor, Tab switches picture, Enter marks), time bar and low-time ticks, star ratings with a persistent 128-scene atlas map, synthesized WebAudio sound, reveal-all, and a daily scene that is the same for everyone. Playable in the first 30 seconds: the game opens straight into a scene.

## Audited, not asserted

Every difference is machine-checked three ways — run them yourself:

| Check | Command | Result |
|---|---|---|
| Structure + visibility strength | `node tools/validate.mjs` | 128 scenes, 1,088/1,088 spots real, in bounds, spaced ≥52px, nothing else changed; recolours ΔRGB ≥170; 128/128 unique casts |
| Rendered pixel visibility | `node tools/visibility.mjs` | Both panels of **all 128 scenes** rendered in headless Chromium and pixel-diffed: **1,088/1,088 differences visible** (>40 strong-diff pixels inside the ring; min 47, median 739), **0 stray pixels** of 939,792 differing |
| Logic + input tests | `node tools/test.mjs` | 11/11 pass, incl. hint exact-ring regression, letterboxed-click mapping at any aspect, Marathon time-bar clamp, every scene winnable in every mode |
| Screenshots + real play-test | `node tools/shoot.mjs` | 4 screenshots from real play states; letterboxed click registers a find; two hint presses render the exact gold ring (2,378 gold pixels counted on the live canvas in the recorded run); 0 network requests, 0 page errors |

## Run it

```sh
# play: open game/index.html in a desktop browser (static files, no network)
# hand in / build the dossier:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# verify:
node tools/validate.mjs && node tools/test.mjs && node tools/visibility.mjs
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
