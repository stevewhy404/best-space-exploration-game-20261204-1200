[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/stevewhy404/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/leaderboard)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/stevewhy404/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Starlight Survey

A complete, original space exploration game that plays offline in a desktop browser from static files — no network requests, no libraries, all art drawn and all sound synthesized in code.

You fly the survey ship **SS Lantern** across a sector of five charted star systems (Hearth, Verdant, Cinder, Pale — and a sixth, **The Veil**, hidden until you decode a signal on the moon Whisper). Scan planets, moons and stations, then hold position to survey them for data and credits. Fuel makes every route a decision: thrust burns it, stations sell it, and running dry between the stars ends the mission.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts with inertia)
- **Click a planet, moon or station** — set a navigation course; the autopilot flies you there
- **SPACE** — scan the nearest body in range (reveals what it is, +2 survey data)
- **E (hold)** — survey a scanned body up close (+data and +credits, takes 3 seconds)
- **R** — refuel at a station (costs credits)
- **M** — mute sound

**Goal:** collect **100 survey data** to complete the mission. **You lose** if your hull is destroyed or your fuel runs out while adrift.

## What makes it a game

- **Route decisions:** fuel is finite and stations are few — a long leg to a rich system costs fuel you may need to get home.
- **Discoveries change the plan:** surveying the moon Whisper decodes a signal that charts the hidden Veil system with the richest worlds in the sector; the dead world Relic pays an archive bounty.
- **Hazards:** three asteroid belts punish careless shortcuts, and solar flares periodically scorch any ship lingering near a star.
- **A living map:** planets drift along their orbits, the minimap tracks what you have scanned and surveyed, and the discovery log records every find with a mission timestamp.
- **Feel:** thrust flame and drift you can see, a scan pulse that answers, a two-note chime when a discovery lands, and WebAudio bleeps synthesized live — no audio files.

## Play it

Serve `game/` with any static server and open `game/index.html`, for example:

```sh
python3 -m http.server --directory game 8080
```

Then open http://localhost:8080 in desktop Chrome.

## Files

- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning), `worldgen.js` (star systems), `ship.js` (flight + fuel), `input.js` (keyboard/mouse), `audio.js` (synthesized sound), `discoverylog.js` (the log), `render.js` (canvas + HUD), `main.js` (rules + loop)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — four real renders of the game: cover, scan, survey complete, and a voyage through an asteroid belt
- `vendor/makefun-game.ts` — the kit's library, copied unchanged
