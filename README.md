# Dead Letter Orbit

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/xeraaGH/dead-letter-orbit/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/xeraaGH/dead-letter-orbit/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Six letters froze forty years ago. The colonies did not wait.

You pilot the last mail tug in the Kite Arm, carrying a cold hold of
cryo-frozen letters to eight colonies that may not match their addresses
any more. Scan a colony before you dock: the recipient may still be home,
may have moved on and left a forwarding address, or may be gone for good.
Every answer redraws your route, and the letters are thawing the whole time.

Propellant is short enough that the direct burn is often a lie. The route
planner prices each leg before you light it, offers the depot detour when
the tanks fall short, and the solar-wind lanes are free velocity if you
plan a leg to ride one — straight through the asteroid belts, if you dare.

## Play

Open `game/index.html` in a desktop browser. No build step, no network.

- **WASD / arrows / hold mouse** — burn (the tug drifts; nothing stops it but you)
- **X** — brake burn
- **SPACE** — scan the nearest colony (costs battery, answers honestly)
- **E** — dock slow: deliver, pick up a forwarding address, stamp a return, refuel
- **TAB / click a colony** — plot a route and price the burn
- **Wheel** — zoom from cockpit to chart · **M** — mute · **R** — another shift

Resolve all six letters before the cold clock runs out. Five can be signed
for. One is only ever going halfway.

## Source layout

- `game/src/world-data.js` — colonies, letters and their hidden truths, belts, wind lanes
- `game/src/ship-physics.js` — thrust, drift, brake, collisions
- `game/src/route-planner.js` — burn estimates and depot detours
- `game/src/scan-and-delivery.js` — the scan that answers, the dock that stamps
- `game/src/render-space.js` — planets, postmarks, route line, the tug itself
- `game/src/render-hud.js` — gauges, cold clock, delivery ledger
- `game/src/input-controls.js`, `game/src/audio-post.js`, `game/src/shot-scenes.js`
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`

Built for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
MIT licensed; see `LICENSE`.
