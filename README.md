# EMBERFALL — Survive the Wilds

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/onichan179/best-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/onichan179/best-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A complete survival game that plays offline in a desktop browser from its own
files. You are the last survivor in the ember-lit wilds: gather by day, build
by dusk, and outlast the wolves by night. **Survive 3 dawns to win.**

## How to play

Serve the game and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

| Key | Action |
| --- | --- |
| WASD / Arrows | Move |
| E | Gather (chop pine, mine rock, pick berries, pick healing herbs) |
| Q | Eat a berry or wolf meat — or use a healing herb when hurt |
| Space / Click | Swing the axe at wolves |
| 1 | Build a campfire (5 wood, 3 stone) |
| 2 | Build a shelter (8 wood, 4 stone) |
| P / Esc | Pause |

## The rules

- **One day lasts 75 seconds**: 50 seconds of daylight, then 25 seconds of
  night. At nightfall the wolves come — one more each night.
- **The Alpha**: from the second night on, a great grey Alpha hunts with the
  pack. It is bigger, faster and harder-hitting, takes 6 axe hits, and drops
  2 meat when it falls.
- **Daily quests**: one quest a day pays bonus score — build a campfire
  before nightfall (+50), slay 2 wolves (+75), slay the Alpha wolf (+100).
- **Health and hunger**: hunger drains all the time. Eat berries (or wolf
  meat) to stay fed; starving drains health. Healing herbs mend 30 health —
  press Q to use one when hurt.
- **Gather**: pines give wood, rocks give stone, bushes give berries, herb
  plants give healing herbs. Nodes regrow at dawn.
- **Build**: a campfire's light keeps wolves back, and standing near it heals
  you. A shelter lets you rest at dawn to recover health and hunger.
- **Fight**: three axe swings bring a wolf down, and it drops meat.
- **Win** by surviving 3 dawns. Fall to a wolf's bite or an empty belly and
  the wilds take you.

## Layout

- `game/` — the playable game as static files (`index.html` + `src/`: one
  module per job: config, random, input, sound, world, render, shots, main).
  No network request, no build step, no library.
- `screenshots/` — 4 real renders of the game's own code (start, play, night,
  dawn), taken with `shots.json` as the shot list.
- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `/output/dossier.json` with
  `buildDossier` from `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.

## Entry

Built for the make.fun bounty
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200).
