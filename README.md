# When the Mountain Calls — The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) [![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/syarifuddin14okt-svg/make-fun-mountain-roguelike-01/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard) [![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/syarifuddin14okt-svg/make-fun-mountain-roguelike-01/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

A seeded ASCII roguelike in the browser. One adventurer (`@`), nine connected
regions of mountain pass, one quest per seed — and the way back is not the
way you came.

## How to play

Open `game/index.html` in a desktop browser (works offline, no network).
Type a seed or take the default; the same seed always builds the same pass.

- **Move:** arrows / WASD / vi keys. Bump a beast to strike it.
- **B** brace — blunt the next hit and arm a +2 counter.
- **T** throw a stone (range 5). **Shift+H** drink a tonic. **.** wait.
- Cross east through the gates (`>`), finish the quest, then return west
  through the changed pass and out the trailhead gate (`<`). Death ends the
  run with an outcome report; **R** starts a new seed, **Enter** replays.

## Features vs the brief

- **Seeded pass of nine connected regions** — Trailhead Pines to Far Cairn,
  each with its own hazard, shown on the 1–9 pass strip in the panel.
- **One quest per seed** — recover the Sun Bell, break the Hollow Curse, or
  drive out the White Beast, with a **true clue** naming the region and the
  guardian's weakness, always on screen.
- **Gear gates danger** — Crampons before the ice, Storm Lantern before the
  dark, Climbing Rope before the chasm, Windcloak before the gale, Iron
  Pick for harder strikes. Without the gear, the hazard slides, shoves,
  blinds or blocks you.
- **Ordinary encounters are a tactical choice** — every beast telegraphs its
  next move (ram CHARGE down its row, sentry HURL, wolf LUNGE, wraith
  DRAIN). Step aside, brace-and-counter, throw a stone, or strike first:
  each ends the fight differently.
- **The return journey changes the pass** — storm rockfall, fresh wardens,
  reversed gale; every region is marked CHANGED on the way back.
- **Death ends the run** with an outcome report (seed, quest, turns, kills,
  regions seen, gear carried); winning reports the same.

## Run

```sh
# play: open game/index.html, or serve it
python3 -m http.server -d game 8000
# tests (pure engine, headless)
node test-headless.mjs
# hand-in dossier (Node 22+)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split by job: `game/src/rng.js` (seeded RNG), `data.js` (regions,
gear, beasts, quests), `engine.js` (pure rules), `render.js` (ASCII +
panel), `shots.js` (screenshot scenarios), `main.js` (boot + keyboard).

## Credits

Original ASCII art and code by syarifuddin14okt-svg — no external assets,
no libraries. MIT licensed (see LICENSE).
