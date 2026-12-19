# SKYLANTERN POST — dawn mail over the Lantern Archipelago

[![make.fun competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Tiannuryadins/makefun-best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Tiannuryadins/makefun-best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Entered in the make.fun bounty **best-flight-game-20261219-1200**:
https://make.fun/bounty/best-flight-game-20261219-1200

Fly the Mothwing K-7, a lantern-lit mail plane, across eight island routes
from first light to star mail. Thread glowing rings for combo bonuses, drop
parcels — love letters, fever medicine, festival kites, clockwork hearts —
onto village squares, and land silk-soft on the destination field.

## Systems

- **Flight model**: throttle discipline, cargo-weight stall, bank turns that
  answer at every speed, gusts that shove you off line, fuel that turns a
  sortie into decisions, bird strikes and fragile cargo that hates hard banks.
- **Missions**: 8 routes (dawn, trade-wind noon, golden hour, squall line,
  lantern dusk, star mail), each with its own rings, drop zones, wind and hold.
- **Two cameras**: chase view with the aircraft in frame, and a cockpit with
  six lit brass gauges (altitude, speed, heading, fuel, hull, wind) plus an
  artificial horizon. HUD carries altitude, speed and heading tapes, a compass
  tape, an objective arrow and an archipelago minimap.
- **Progression**: earn coin per route, fit six workshop upgrades (engine,
  long tank, gull wings, padded hold, lantern lamp, storm rudder), climb the
  pilot ranks from post fledgling to Mothwing legend.
- **World**: deterministic archipelago of 26 islands with peaks, lit towns,
  lighthouses, sailboats, birds and clouds — recognisable terrain under a
  runway or a target ring ahead.

## Play

Open `game/index.html` in a desktop browser (no network, no build step), or:

```sh
node serve.ts        # then open http://127.0.0.1:8080/
```

Arrows pitch & bank · R/F throttle · Space drop parcel · C chase/cockpit ·
P pause · M mute · Enter start.

## Layout

- `game/` — the playable game as static files (`src/config.js` routes & cargo,
  `src/world.js` archipelago, `src/flight.js` flight model, `src/render.js`
  chase/cockpit/HUD, `src/main.js` loop & campaign, `src/audio.js` chimes)
- `main.ts` — hands in game, screenshots and dossier via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (cover, cockpit, route board, landing)

MIT licensed. Original idea, art, sounds and names.
